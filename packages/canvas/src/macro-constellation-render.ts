import type { ElementId, HitTarget, I18nProvider } from '@kaiyangjs/core';
import { projectWorldToScreen } from '@kaiyangjs/scene';
import { drawRoundRectPath, truncateText } from './canvas-primitives';
import {
  clearMacroRenderedHits,
  recordMacroRenderedHits,
  type RenderedMacroLinkHit,
  type RenderedMacroOrbHit,
} from './macro-constellation-hits';
import { renderAtlasMeshOverlay } from './macro-constellation-atlas';
import { renderMacroEscapeBeacons } from './macro-constellation-escape';
import {
  adaptColorForTheme,
  computeArcControlPoint,
  drawHealthRing,
  evalQuadPoint,
  hexOrCssWithAlpha,
} from './macro-constellation-paint';
import {
  drawClusterInnerConstellation,
  drawIsometricFaultBeacon,
  drawMacroStyleBackdrop,
  drawObservatoryTargetBrackets,
  trimQuadraticEndpointsToCircles,
} from './macro-constellation-styles';
import {
  computeClusterBubbleScreenRadius,
  ScreenSpaceCollisionGrid,
  type MacroClusterEntry,
  type MacroConstellationFrame,
} from './macro-constellation-model';
import type { PickSnapshotResult } from './scene-builder';
import type { DrawSceneOptions } from './canvas-types';

/**
 * 在 Canvas2D 叠加层绘制 L0 宏观星图（支持 6 种视觉风格预设：orbital / observatory / micro-constellation /
 * isometric-25d / nebula-glass / atlas-mesh），包含背景星轨/星云、聚合跨簇主干光弧、聚簇气泡、聚光灯与逃逸信标。
 * 兼容 WebGL2 与 Canvas2D 双渲染后端，并记录最新像素级热区供指针交互精准命中。
 */
export function renderMacroConstellationOverlay(params: {
  ctx: CanvasRenderingContext2D;
  opts: DrawSceneOptions;
  frame: MacroConstellationFrame;
  snapshot?: PickSnapshotResult;
  isLightTheme: boolean;
  flowPhase: number;
  selectedSet: ReadonlySet<ElementId>;
  dimSet: ReadonlySet<ElementId>;
  hoverTarget?: HitTarget | null;
  accentCss?: string;
  i18n?: I18nProvider;
}): void {
  const {
    ctx,
    opts,
    frame,
    snapshot,
    isLightTheme,
    flowPhase,
    selectedSet,
    dimSet,
    hoverTarget,
    accentCss = '#38BDF8',
    i18n,
  } = params;
  const { lodState, clusters, clusterById, clusterLinks, clusterAdjacency, escapedNodes, config } = frame;
  const style = config.visualStyle;
  const cssW = opts.pixelWidth / opts.dpr;
  const cssH = opts.pixelHeight / opts.dpr;

  const shouldDrawBubbles = config.showClusterBubbles && lodState.clusterMix > 0.02 && clusters.length > 0;
  const shouldDrawEscape = config.enableVisualEscape && (lodState.clusterMix > 0.06 || lodState.showEscapeLabels);
  if (!shouldDrawBubbles && !shouldDrawEscape) {
    if (snapshot) clearMacroRenderedHits(snapshot);
    return;
  }

  // 第六种预设「星阵脉络（atlas-mesh）」采用全量个体圆云 + 双层连线 + 顶部锚点扇出样条束
  if (style === 'atlas-mesh' && shouldDrawBubbles) {
    renderAtlasMeshOverlay({
      ctx,
      opts,
      frame,
      snapshot,
      isLightTheme,
      flowPhase,
      selectedSet,
      dimSet,
      hoverTarget,
      accentCss,
      i18n,
    });
    return;
  }

  const viewProj = opts.viewProjection;
  const toScreen = (wx: number, wy: number): [number, number] => {
    if (viewProj?.active) {
      const sp = projectWorldToScreen(viewProj, wx, wy, 0);
      return [sp.x, sp.y];
    }
    return [wx * opts.zoom + opts.tx, wy * opts.zoom + opts.ty];
  };

  // 计算当前聚光灯源：优先使用单击选中的星团或悬停的星团/逃逸节点所属星团
  const hoveredGroupId =
    opts.includeOverlays && hoverTarget?.kind === 'group-header' && hoverTarget.id ? hoverTarget.id : null;
  const hoveredLinkId =
    opts.includeOverlays && hoverTarget?.kind === 'edge' && hoverTarget.id?.startsWith('agg:mc:')
      ? hoverTarget.id
      : null;
  const hoveredEscapeNodeId =
    opts.includeOverlays && hoverTarget?.kind === 'node' && hoverTarget.id && frame.escapedNodeSet.has(hoverTarget.id)
      ? hoverTarget.id
      : null;

  const selectedClusterIds = new Set<string>();
  if (selectedSet.size > 0 && lodState.clusterMix > 0.08) {
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i]!;
      if (c.groupId && selectedSet.has(c.groupId)) selectedClusterIds.add(c.id);
    }
  }
  const activeFocusClusterIds = new Set<string>(selectedClusterIds);
  if (activeFocusClusterIds.size === 0 && hoveredGroupId && lodState.clusterMix > 0.08) {
    activeFocusClusterIds.add(`grp:${hoveredGroupId}`);
  }
  if (activeFocusClusterIds.size === 0 && hoveredEscapeNodeId && lodState.clusterMix > 0.08) {
    const c = frame.nodeClusterMap.get(hoveredEscapeNodeId);
    if (c) activeFocusClusterIds.add(c.id);
  }
  const hasClusterSpotlight = activeFocusClusterIds.size > 0;
  const neighborClusterIds = new Set<string>();
  if (hasClusterSpotlight) {
    for (const cid of activeFocusClusterIds) {
      const adj = clusterAdjacency.get(cid);
      if (!adj) continue;
      for (const nid of adj) neighborClusterIds.add(nid);
    }
  }

  // 预计算气泡屏幕坐标与动态缩放半径（及浅色主题对比度适配色）
  const screenPosByCluster = new Map<string, { sx: number; sy: number; r: number }>();
  const clusterColorMap = new Map<string, string>();
  const renderedOrbs: RenderedMacroOrbHit[] = [];
  const renderedOrbByClusterId = new Map<string, RenderedMacroOrbHit>();
  const renderedLinks: RenderedMacroLinkHit[] = [];
  const themeAccent = adaptColorForTheme(accentCss, isLightTheme);

  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i]!;
    const [sx, sy] = toScreen(c.cx, c.cy);
    const isHovered = Boolean(hoveredGroupId && c.groupId === hoveredGroupId);
    let baseR = computeClusterBubbleScreenRadius(c.memberCount, opts.zoom);
    if (style === 'micro-constellation') {
      baseR = Math.min(54, baseR * 1.18);
    }
    const r = isHovered ? baseR + 2.5 : baseR;
    screenPosByCluster.set(c.id, { sx, sy, r });
    clusterColorMap.set(c.id, adaptColorForTheme(c.accentColor, isLightTheme));
  }

  const [gcx, gcy] = toScreen(frame.graphCenter.x, frame.graphCenter.y);

  ctx.save();
  ctx.setTransform(opts.dpr, 0, 0, opts.dpr, 0, 0);

  const grid = new ScreenSpaceCollisionGrid();
  const pulse = 0.5 + 0.5 * Math.sin(flowPhase * 4.2);

  // 0) 风格专属宏观背景层（雷达极坐标网 / 同心轨道环 / 深空星云光雾 / 2.5D 等距区域垫层）
  if (shouldDrawBubbles) {
    drawMacroStyleBackdrop({
      ctx,
      style,
      cssW,
      cssH,
      gcx,
      gcy,
      clusterMix: lodState.clusterMix,
      isLightTheme,
      clusters,
      screenPosByCluster,
      clusterColorMap,
    });
  }

  // 1) 宏观星云密度光晕（底层柔和扩散）
  if (shouldDrawBubbles && style !== 'micro-constellation' && style !== 'isometric-25d') {
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i]!;
      const sp = screenPosByCluster.get(c.id)!;
      const auraScale = style === 'nebula-glass' ? 1.5 : style === 'observatory' ? 1.25 : 0.95;
      const auraR = Math.max(46, Math.min(240, c.worldRadius * opts.zoom * auraScale));
      if (sp.sx + auraR < -40 || sp.sx - auraR > cssW + 40 || sp.sy + auraR < -40 || sp.sy - auraR > cssH + 40) {
        continue;
      }

      const isFocus = activeFocusClusterIds.has(c.id);
      const isNeighbor = neighborClusterIds.has(c.id);
      const isClusterDim = hasClusterSpotlight && !isFocus && !isNeighbor;
      const orbColor = clusterColorMap.get(c.id) ?? c.accentColor;
      const auraColor = isFocus ? themeAccent : c.alertCount > 0 ? '#EF4444' : orbColor;
      const basePeak =
        style === 'orbital'
          ? isLightTheme
            ? 0.08
            : 0.16
          : style === 'nebula-glass'
            ? isLightTheme
              ? 0.14
              : 0.28
            : isLightTheme
              ? 0.12
              : 0.24;
      const peakAlpha = basePeak * lodState.clusterMix * (isFocus ? 1.48 : isNeighbor ? 1.08 : isClusterDim ? 0.18 : 1);
      const grad = ctx.createRadialGradient(sp.sx, sp.sy, auraR * 0.1, sp.sx, sp.sy, auraR);
      grad.addColorStop(0, hexOrCssWithAlpha(auraColor, peakAlpha));
      grad.addColorStop(0.5, hexOrCssWithAlpha(auraColor, peakAlpha * 0.34));
      grad.addColorStop(1, hexOrCssWithAlpha(auraColor, 0));

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sp.sx, sp.sy, auraR, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 2) 聚合跨簇主干光弧（严格吸附至圆盘外环边缘，杜绝穿心与悬空线）
  if (shouldDrawBubbles && clusterLinks.length > 0 && lodState.clusterMix > 0.22) {
    const arcMix = Math.min(1, (lodState.clusterMix - 0.22) / 0.56);
    const maxEdgeCount = Math.max(1, clusterLinks[0]!.edgeCount);
    const linkLabelsToDraw: Array<{
      mx: number;
      my: number;
      text: string;
      color: string;
      isStrong: boolean;
      hasAlert: boolean;
      hasWarn: boolean;
    }> = [];

    for (let i = 0; i < clusterLinks.length; i++) {
      const link = clusterLinks[i]!;
      const srcC = clusterById.get(link.sourceClusterId);
      const tgtC = clusterById.get(link.targetClusterId);
      const sp0 = screenPosByCluster.get(link.sourceClusterId);
      const sp2 = screenPosByCluster.get(link.targetClusterId);
      if (!srcC || !tgtC || !sp0 || !sp2) continue;

      const isLinkHover = hoveredLinkId === link.id;
      const isFocusLink =
        isLinkHover ||
        (hasClusterSpotlight &&
          (activeFocusClusterIds.has(link.sourceClusterId) || activeFocusClusterIds.has(link.targetClusterId)));
      const isLinkDim = hasClusterSpotlight && !isFocusLink;

      let [cx, cy] = computeArcControlPoint(
        sp0.sx,
        sp0.sy,
        sp2.sx,
        sp2.sy,
        gcx,
        gcy,
        0.72 + config.bundleStrength * 0.45
      );
      // 方案四（2.5D 等距分层）：将连线控制点向屏幕上方抬升，形成优雅的空中飞弧
      if (style === 'isometric-25d') {
        const chordDist = Math.hypot(sp2.sx - sp0.sx, sp2.sy - sp0.sy);
        cx = (sp0.sx + sp2.sx) * 0.5;
        cy = (sp0.sy + sp2.sy) * 0.5 - Math.min(92, Math.max(26, chordDist * 0.26));
      }

      const [ax0, ay0, ax2, ay2] = trimQuadraticEndpointsToCircles(
        sp0.sx,
        sp0.sy,
        cx,
        cy,
        sp2.sx,
        sp2.sy,
        style === 'isometric-25d' ? sp0.r * 0.55 : sp0.r + 1.5,
        style === 'isometric-25d' ? sp2.r * 0.55 : sp2.r + 1.5
      );

      renderedLinks.push({
        linkId: link.id,
        sourceClusterId: link.sourceClusterId,
        targetClusterId: link.targetClusterId,
        sourceGroupId: link.sourceGroupId,
        targetGroupId: link.targetGroupId,
        x0: ax0,
        y0: ay0,
        cx,
        cy,
        x2: ax2,
        y2: ay2,
        edgeCount: link.edgeCount,
      });

      const weightNorm = Math.log2(1 + link.edgeCount) / Math.log2(1 + maxEdgeCount);
      const baseWidth =
        style === 'micro-constellation'
          ? 1.8 + weightNorm * 4.2
          : style === 'orbital'
            ? 1.35 + weightNorm * 2.6
            : 1.25 + weightNorm * 3.2;
      const lineW = isLinkHover ? baseWidth + 1.6 : isFocusLink ? baseWidth + 0.9 : baseWidth;
      const alpha =
        arcMix *
        (isLinkHover
          ? 0.96
          : isFocusLink
            ? 0.9
            : isLinkDim
              ? 0.08
              : style === 'orbital'
                ? isLightTheme
                  ? 0.26 + weightNorm * 0.34
                  : 0.22 + weightNorm * 0.32
                : isLightTheme
                  ? 0.32 + weightNorm * 0.36
                  : 0.26 + weightNorm * 0.36);

      if (alpha < 0.025) continue;

      const srcColor = clusterColorMap.get(srcC.id) ?? srcC.accentColor;
      const tgtColor = clusterColorMap.get(tgtC.id) ?? tgtC.accentColor;
      const hasAlert = link.alertEdgeCount > 0;
      const hasWarn = link.warnEdgeCount > 0;

      ctx.save();
      ctx.lineCap = 'round';

      // 方案四：地面虚线投影增加 2.5D 悬浮立体感
      if (style === 'isometric-25d' && !isLinkDim) {
        ctx.strokeStyle = isLightTheme
          ? hexOrCssWithAlpha('#64748B', alpha * 0.18)
          : hexOrCssWithAlpha('#020617', alpha * 0.45);
        ctx.lineWidth = Math.max(1, lineW * 0.65);
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(ax0, ay0 + 6);
        ctx.lineTo(ax2, ay2 + 6);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 柔和外光晕 / 液态玻璃光学弥散
      const drawHalo =
        !isLinkDim &&
        (isFocusLink ||
          weightNorm > 0.5 ||
          hasAlert ||
          style === 'nebula-glass' ||
          style === 'observatory' ||
          style === 'micro-constellation');
      if (drawHalo) {
        const haloColor = hasAlert ? '#EF4444' : isFocusLink ? themeAccent : srcColor;
        const haloAlpha =
          style === 'nebula-glass'
            ? alpha * (isFocusLink ? 0.36 : 0.22)
            : style === 'micro-constellation'
              ? alpha * 0.2
              : alpha * (isFocusLink ? 0.28 : 0.15);
        ctx.strokeStyle = hexOrCssWithAlpha(haloColor, haloAlpha);
        ctx.lineWidth = lineW + (style === 'nebula-glass' ? 7 : isFocusLink ? 5 : 3.2);
        ctx.beginPath();
        ctx.moveTo(ax0, ay0);
        ctx.quadraticCurveTo(cx, cy, ax2, ay2);
        ctx.stroke();
      }

      // 主光弧
      if (hasAlert) {
        ctx.strokeStyle = hexOrCssWithAlpha('#EF4444', isFocusLink ? alpha : alpha * 0.88);
      } else if (isLinkHover || (isFocusLink && !hasWarn)) {
        const grad = ctx.createLinearGradient(ax0, ay0, ax2, ay2);
        grad.addColorStop(0, hexOrCssWithAlpha(srcColor, alpha));
        grad.addColorStop(0.5, hexOrCssWithAlpha(themeAccent, alpha));
        grad.addColorStop(1, hexOrCssWithAlpha(tgtColor, alpha));
        ctx.strokeStyle = grad;
      } else {
        const grad = ctx.createLinearGradient(ax0, ay0, ax2, ay2);
        grad.addColorStop(0, hexOrCssWithAlpha(srcColor, alpha));
        grad.addColorStop(1, hexOrCssWithAlpha(tgtColor, alpha));
        ctx.strokeStyle = grad;
      }
      ctx.lineWidth = lineW;
      ctx.beginPath();
      ctx.moveTo(ax0, ay0);
      ctx.quadraticCurveTo(cx, cy, ax2, ay2);
      ctx.stroke();

      // 方案二/方案六：光纤高光内芯
      if ((style === 'observatory' || style === 'nebula-glass') && !isLinkDim && (isFocusLink || hasAlert)) {
        ctx.strokeStyle = hasAlert
          ? hexOrCssWithAlpha('#FECACA', alpha * 0.85)
          : hexOrCssWithAlpha('#E0F2FE', alpha * 0.82);
        ctx.lineWidth = Math.max(0.8, lineW * 0.35);
        ctx.beginPath();
        ctx.moveTo(ax0, ay0);
        ctx.quadraticCurveTo(cx, cy, ax2, ay2);
        ctx.stroke();
      }

      // 方案三：气泡边界端口小圆点，直观呈现“聚合带锚定在星团边界”
      if (style === 'micro-constellation' && !isLinkDim) {
        const portColor = hasAlert ? '#EF4444' : isFocusLink ? themeAccent : srcColor;
        ctx.fillStyle = hexOrCssWithAlpha(portColor, Math.min(1, alpha + 0.15));
        ctx.beginPath();
        ctx.arc(ax0, ay0, isFocusLink ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.arc(ax2, ay2, isFocusLink ? 3.2 : 2.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // 聚光灯或悬停时在弧线中点准备链路数徽章 & 流动光点
      if (isFocusLink) {
        const tFlow = (((flowPhase * 0.42 + i * 0.17) % 1) + 1) % 1;
        const [px, py] = evalQuadPoint(ax0, ay0, cx, cy, ax2, ay2, tFlow);
        ctx.fillStyle = hasAlert ? '#FCA5A5' : isLightTheme ? themeAccent : '#E0F2FE';
        ctx.globalAlpha = Math.min(1, arcMix * 0.95);
        ctx.beginPath();
        ctx.arc(px, py, isLinkHover ? 3.4 : 2.6, 0, Math.PI * 2);
        ctx.fill();

        const [mx, my] = evalQuadPoint(ax0, ay0, cx, cy, ax2, ay2, 0.5);
        linkLabelsToDraw.push({
          mx,
          my,
          text: isLinkHover ? `${link.edgeCount} 条链路` : String(link.edgeCount),
          color: hasAlert ? '#EF4444' : themeAccent,
          isStrong: isLinkHover,
          hasAlert,
          hasWarn,
        });
      }

      ctx.restore();
    }

    // 在弧线顶层绘制聚光/悬停链路计数胶囊
    if (linkLabelsToDraw.length > 0 && lodState.clusterMix > 0.3) {
      for (let i = 0; i < linkLabelsToDraw.length; i++) {
        const lbl = linkLabelsToDraw[i]!;
        if (lbl.mx < 16 || lbl.mx > cssW - 16 || lbl.my < 16 || lbl.my > cssH - 16) continue;
        ctx.save();
        const badgeLabel =
          style === 'observatory' && !lbl.isStrong
            ? lbl.hasAlert
              ? `! ${lbl.text}`
              : lbl.hasWarn
                ? `▲ ${lbl.text}`
                : lbl.text
            : lbl.text;
        ctx.font = lbl.isStrong
          ? '700 10.5px ui-monospace, system-ui, sans-serif'
          : '700 9.5px ui-monospace, system-ui, sans-serif';
        const tw = Math.ceil(ctx.measureText(badgeLabel).width) + 11;
        const th = 17;
        const lx = lbl.mx - tw * 0.5;
        const ly = lbl.my - th * 0.5;
        ctx.globalAlpha = arcMix;
        if (isLightTheme) {
          ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
          ctx.shadowBlur = 4;
          ctx.shadowOffsetY = 1;
        }
        ctx.fillStyle = isLightTheme ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.92)';
        ctx.strokeStyle = hexOrCssWithAlpha(lbl.color, lbl.isStrong ? 0.95 : 0.72);
        ctx.lineWidth = lbl.isStrong ? 1.4 : 1.0;
        drawRoundRectPath(ctx, { x: lx, y: ly, width: tw, height: th }, 8.5);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.stroke();
        ctx.fillStyle = isLightTheme ? '#0F172A' : '#F8FAFC';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeLabel, lbl.mx, lbl.my + 0.5);
        ctx.restore();
      }
    }
  }

  // 3) L0 聚簇节点（按 5 种视觉风格差异化绘制 + 外置无截断名称胶囊）
  const pendingClusterLabels: Array<{
    c: MacroClusterEntry;
    sx: number;
    sy: number;
    r: number;
    alpha: number;
    isFocus: boolean;
    isHovered: boolean;
  }> = [];

  if (shouldDrawBubbles) {
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i]!;
      const sp = screenPosByCluster.get(c.id)!;
      const { sx, sy, r } = sp;
      if (sx + r < -40 || sx - r > cssW + 40 || sy + r < -40 || sy - r > cssH + 40) continue;

      const orbHit: RenderedMacroOrbHit = { clusterId: c.id, groupId: c.groupId, sx, sy, radius: r };
      renderedOrbs.push(orbHit);
      renderedOrbByClusterId.set(c.id, orbHit);

      const isSelected = selectedClusterIds.has(c.id);
      const isFocus = activeFocusClusterIds.has(c.id);
      const isNeighbor = neighborClusterIds.has(c.id);
      const isClusterDim = hasClusterSpotlight && !isFocus && !isNeighbor;
      const isHovered = Boolean(hoveredGroupId && c.groupId === hoveredGroupId);
      const orbColor = clusterColorMap.get(c.id) ?? c.accentColor;
      const orbAlpha = lodState.clusterMix * (isClusterDim && !isHovered ? 0.26 : isNeighbor && !isFocus ? 0.92 : 1);

      ctx.save();
      ctx.globalAlpha = orbAlpha;

      // 方案二：深空指挥台故障星团红色雷达波纹 + 聚焦四角准星框
      if (style === 'observatory') {
        if (c.alertCount > 0 && !isClusterDim) {
          const rp = (flowPhase * 0.75 + i * 0.21) % 1;
          ctx.strokeStyle = hexOrCssWithAlpha('#EF4444', (1 - rp) * 0.55);
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(sx, sy, r + 4 + rp * 18, 0, Math.PI * 2);
          ctx.stroke();
        }
        if (isSelected || isFocus) {
          drawObservatoryTargetBrackets(ctx, sx, sy, r, themeAccent);
        }
      }

      // 通用聚光外环
      if (style !== 'observatory' && (isSelected || isFocus || isHovered || (isNeighbor && hasClusterSpotlight))) {
        ctx.strokeStyle = hexOrCssWithAlpha(
          isSelected || isFocus ? themeAccent : orbColor,
          isSelected ? 0.88 + pulse * 0.1 : isFocus || isHovered ? 0.72 : 0.42
        );
        ctx.lineWidth = isSelected ? 2.4 : isFocus || isHovered ? 1.8 : 1.2;
        if ((isHovered || isNeighbor) && !isSelected) ctx.setLineDash([4, 3]);
        ctx.beginPath();
        if (style === 'isometric-25d') {
          ctx.ellipse(sx, sy, r + 6, (r + 6) * 0.66, 0, 0, Math.PI * 2);
        } else {
          ctx.arc(sx, sy, r + (isSelected ? 5.5 : 4), 0, Math.PI * 2);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (style === 'isometric-25d') {
        // 方案四：2.5D 立体悬浮圆盘（底影 + 圆柱厚度侧壁 + 磨砂顶盘 + 分段状态环 + 垂直故障信标）
        const rx = r;
        const ry = r * 0.66;
        const depth = 8;

        // 地面投影
        ctx.fillStyle = isLightTheme ? 'rgba(15, 23, 42, 0.12)' : 'rgba(2, 6, 23, 0.55)';
        ctx.beginPath();
        ctx.ellipse(sx, sy + depth + 5, rx * 0.96, ry * 0.94, 0, 0, Math.PI * 2);
        ctx.fill();

        // 3D 圆柱侧壁厚度
        const wallGrad = ctx.createLinearGradient(sx - rx, sy, sx + rx, sy);
        const rimCol = c.alertCount > 0 ? '#EF4444' : isFocus ? themeAccent : orbColor;
        wallGrad.addColorStop(0, hexOrCssWithAlpha(rimCol, isLightTheme ? 0.32 : 0.48));
        wallGrad.addColorStop(0.5, hexOrCssWithAlpha(rimCol, isLightTheme ? 0.18 : 0.28));
        wallGrad.addColorStop(1, hexOrCssWithAlpha(rimCol, isLightTheme ? 0.36 : 0.52));
        ctx.fillStyle = wallGrad;
        ctx.beginPath();
        ctx.ellipse(sx, sy + depth, rx, ry, 0, 0, Math.PI);
        ctx.lineTo(sx - rx, sy);
        ctx.ellipse(sx, sy, rx, ry, 0, Math.PI, 0, true);
        ctx.closePath();
        ctx.fill();

        // 顶部玻璃圆盘
        const topGrad = ctx.createRadialGradient(sx - rx * 0.2, sy - ry * 0.25, rx * 0.1, sx, sy, rx);
        if (isLightTheme) {
          topGrad.addColorStop(0, '#FFFFFF');
          topGrad.addColorStop(1, hexOrCssWithAlpha(rimCol, 0.14));
        } else {
          topGrad.addColorStop(0, 'rgba(38, 52, 76, 0.96)');
          topGrad.addColorStop(1, 'rgba(15, 23, 42, 0.95)');
        }
        ctx.fillStyle = topGrad;
        ctx.beginPath();
        ctx.ellipse(sx, sy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        // 顶面状态描边
        ctx.strokeStyle = hexOrCssWithAlpha(rimCol, isFocus ? 0.95 : 0.78);
        ctx.lineWidth = isFocus ? 2.6 : 2.0;
        ctx.stroke();

        // 盘面数字
        ctx.fillStyle = isLightTheme ? '#0F172A' : '#F8FAFC';
        ctx.font = `700 ${r >= 34 ? 14.5 : 12.5}px ui-monospace, SFMono-Regular, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(c.memberCount), sx, sy - 3);
        ctx.fillStyle = isLightTheme ? '#64748B' : '#94A3B8';
        ctx.font = '600 8.5px "PingFang SC", system-ui, sans-serif';
        ctx.fillText('节点', sx, sy + 8.5);

        // 垂直红色故障信标
        if (c.alertCount > 0) {
          const beaconBox = drawIsometricFaultBeacon({
            ctx,
            sx,
            sy,
            r: ry,
            alertCount: c.alertCount,
            pulse,
            isLightTheme,
          });
          grid.reserve(beaconBox.x, beaconBox.y, beaconBox.w, beaconBox.h);
        }
      } else if (style === 'micro-constellation') {
        // 方案三：微缩星云气泡（干净通透圆盘 + 簇内真实成员点阵与微连线预览）
        if (isLightTheme) {
          ctx.shadowColor = isFocus ? hexOrCssWithAlpha(themeAccent, 0.24) : 'rgba(15, 23, 42, 0.08)';
          ctx.shadowBlur = isFocus ? 18 : 10;
          ctx.shadowOffsetY = 2;
        }
        const bodyGrad = ctx.createRadialGradient(sx - r * 0.22, sy - r * 0.22, r * 0.1, sx, sy, r);
        if (isLightTheme) {
          bodyGrad.addColorStop(0, 'rgba(255, 255, 255, 0.97)');
          bodyGrad.addColorStop(1, isFocus ? 'rgba(224, 242, 254, 0.92)' : 'rgba(248, 250, 252, 0.94)');
        } else {
          bodyGrad.addColorStop(0, 'rgba(30, 41, 59, 0.92)');
          bodyGrad.addColorStop(1, 'rgba(15, 23, 42, 0.94)');
        }
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // 绘制簇内真实成员微缩点阵
        drawClusterInnerConstellation({
          ctx,
          style,
          sx,
          sy,
          r,
          dots: c.memberDots,
          orbColor,
          isLightTheme,
        });

        // 细锐外环
        ctx.strokeStyle = isFocus
          ? themeAccent
          : c.alertCount > 0
            ? hexOrCssWithAlpha('#EF4444', 0.55)
            : isLightTheme
              ? 'rgba(148, 163, 184, 0.55)'
              : 'rgba(148, 163, 184, 0.35)';
        ctx.lineWidth = isFocus ? 2.2 : 1.3;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // 方案一（orbital · 默认）、方案二（observatory）、方案六（nebula-glass）
        if (isLightTheme) {
          ctx.shadowColor = isFocus ? hexOrCssWithAlpha(themeAccent, 0.2) : 'rgba(15, 23, 42, 0.08)';
          ctx.shadowBlur = isHovered || isFocus ? 16 : 9;
          ctx.shadowOffsetY = 2;
        } else if (style === 'nebula-glass' || style === 'observatory') {
          ctx.shadowColor =
            c.alertCount > 0 ? 'rgba(239, 68, 68, 0.45)' : hexOrCssWithAlpha(isFocus ? themeAccent : orbColor, 0.42);
          ctx.shadowBlur = isFocus ? 22 : 14;
        }

        const bodyGrad = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.32, r * 0.1, sx, sy, r);
        if (style === 'nebula-glass') {
          if (isLightTheme) {
            bodyGrad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
            bodyGrad.addColorStop(0.65, hexOrCssWithAlpha(orbColor, 0.12));
            bodyGrad.addColorStop(1, hexOrCssWithAlpha(orbColor, 0.24));
          } else {
            const tint = c.alertCount > 0 ? '#EF4444' : isFocus ? '#38BDF8' : orbColor;
            bodyGrad.addColorStop(0, hexOrCssWithAlpha(tint, 0.34));
            bodyGrad.addColorStop(0.55, 'rgba(17, 24, 39, 0.88)');
            bodyGrad.addColorStop(1, hexOrCssWithAlpha(tint, 0.26));
          }
        } else if (style === 'observatory') {
          if (isLightTheme) {
            bodyGrad.addColorStop(0, '#FFFFFF');
            bodyGrad.addColorStop(1, hexOrCssWithAlpha(orbColor, 0.12));
          } else {
            bodyGrad.addColorStop(0, isHovered || isFocus ? 'rgba(30, 48, 76, 0.96)' : 'rgba(15, 23, 42, 0.94)');
            bodyGrad.addColorStop(1, 'rgba(6, 11, 22, 0.96)');
          }
        } else {
          // 方案一（orbital · 默认）：瑞士极简浅色磨砂底板
          if (isLightTheme) {
            bodyGrad.addColorStop(0, '#FFFFFF');
            bodyGrad.addColorStop(0.75, '#F8FAFC');
            bodyGrad.addColorStop(1, hexOrCssWithAlpha(orbColor, isHovered || isFocus ? 0.12 : 0.06));
          } else {
            bodyGrad.addColorStop(0, isHovered || isFocus ? 'rgba(36, 50, 74, 0.95)' : 'rgba(22, 32, 50, 0.92)');
            bodyGrad.addColorStop(1, 'rgba(10, 16, 28, 0.94)');
          }
        }

        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.shadowBlur = 0;
        ctx.shadowOffsetY = 0;

        // 内部微星点纹理（极淡，增强星团质感不抢数字焦点）
        drawClusterInnerConstellation({
          ctx,
          style,
          sx,
          sy,
          r,
          dots: c.memberDots,
          orbColor,
          isLightTheme,
        });

        // 顶部液态玻璃高光月牙弧
        ctx.strokeStyle =
          style === 'nebula-glass'
            ? isLightTheme
              ? 'rgba(255, 255, 255, 0.95)'
              : 'rgba(255, 255, 255, 0.36)'
            : isLightTheme
              ? 'rgba(255, 255, 255, 0.88)'
              : 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = style === 'nebula-glass' ? 1.8 : 1.2;
        ctx.beginPath();
        ctx.arc(sx, sy, Math.max(6, r - 3), -Math.PI * 0.84, -Math.PI * 0.18);
        ctx.stroke();

        // 外围健康度比例环
        drawHealthRing(ctx, sx, sy, r, c, orbColor, isLightTheme, isSelected || isFocus, themeAccent);

        // 成员总数（居中醒目等宽数字）
        ctx.fillStyle = isLightTheme ? '#0F172A' : '#F8FAFC';
        ctx.font = `700 ${r >= 34 ? 16 : r >= 26 ? 13.5 : 11.5}px ui-monospace, SFMono-Regular, system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(c.memberCount), sx, r >= 28 ? sy - 2 : sy + 0.5);

        if (r >= 28) {
          ctx.fillStyle = isLightTheme ? '#64748B' : '#94A3B8';
          ctx.font = '600 9px "PingFang SC", system-ui, sans-serif';
          ctx.fillText('节点', sx, sy + 11.5);
        }

        // 告警/警告右上角紧凑角标
        if (c.alertCount > 0 || c.warnCount > 0) {
          const badgeText =
            c.alertCount > 0 && c.warnCount > 0
              ? `! ${c.alertCount} · ▲ ${c.warnCount}`
              : c.alertCount > 0
                ? `! ${c.alertCount}`
                : `▲ ${c.warnCount}`;
          const badgeFill = c.alertCount > 0 ? '#EF4444' : '#D97706';
          ctx.font = '700 9.5px ui-monospace, system-ui, sans-serif';
          const bw = Math.max(24, ctx.measureText(badgeText).width + 10);
          const bh = 16;
          const bx = sx + r * 0.56 - bw * 0.3;
          const by = sy - r * 0.86 - bh * 0.35;
          ctx.fillStyle = badgeFill;
          drawRoundRectPath(ctx, { x: bx, y: by, width: bw, height: bh }, 8);
          ctx.fill();
          ctx.strokeStyle = isLightTheme ? '#FFFFFF' : '#0B101B';
          ctx.lineWidth = 1.4;
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(badgeText, bx + bw * 0.5, by + bh * 0.52);
          grid.reserve(bx - 2, by - 2, bw + 4, bh + 4);
        }
      }

      ctx.restore();

      const reserveY = style === 'isometric-25d' ? r * 0.66 + 10 : r;
      grid.reserve(sx - r - 2, sy - reserveY - 2, (r + 2) * 2, (reserveY + 2) * 2);
      pendingClusterLabels.push({ c, sx, sy, r: reserveY, alpha: orbAlpha, isFocus, isHovered });
    }

    // 统一在气泡圆盘外绘制无截断名称胶囊（悬停或聚焦星团优先占坑）
    pendingClusterLabels.sort((a, b) => Number(b.isHovered || b.isFocus) - Number(a.isHovered || a.isFocus));
    for (let i = 0; i < pendingClusterLabels.length; i++) {
      const item = pendingClusterLabels[i]!;
      const { c, sx, sy, r, alpha, isFocus, isHovered } = item;
      const orbColor = clusterColorMap.get(c.id) ?? c.accentColor;
      ctx.save();
      ctx.globalAlpha = alpha;
      const hint = isHovered && c.groupId && lodState.clusterMix > 0.25 ? ' · 双击下钻' : '';
      const alertInline =
        style === 'micro-constellation'
          ? ` · ${c.memberCount}${c.alertCount > 0 ? ` · !${c.alertCount}` : c.warnCount > 0 ? ` · ▲${c.warnCount}` : ''}`
          : '';
      const rawName = `${c.label}${alertInline}${hint}`;
      ctx.font =
        isFocus || isHovered
          ? '700 10.5px "PingFang SC", system-ui, sans-serif'
          : '600 10.5px "PingFang SC", system-ui, sans-serif';
      const titleText = isHovered
        ? rawName
        : truncateText(ctx, rawName, style === 'micro-constellation' ? 186 : 156, 'ellipsis');
      const pw = Math.ceil(ctx.measureText(titleText).width) + 14;
      const ph = 19;

      const labelSlots: Array<[number, number]> = [
        [sx - pw * 0.5, sy + r + 8],
        [sx - pw * 0.5, sy - r - ph - 8],
        [sx + r + 8, sy - ph * 0.5],
        [sx - r - pw - 8, sy - ph * 0.5],
      ];
      let chosen: [number, number] | null = null;
      for (let sIdx = 0; sIdx < labelSlots.length; sIdx++) {
        const [lx, ly] = labelSlots[sIdx]!;
        if (lx < 4 || ly < 4 || lx + pw > cssW - 4 || ly + ph > cssH - 4) continue;
        if (isFocus || isHovered || grid.tryPlace(lx, ly, pw, ph, 2)) {
          chosen = [lx, ly];
          if (isFocus || isHovered) grid.reserve(lx, ly, pw, ph);
          break;
        }
      }
      if (chosen) {
        const [lx, ly] = chosen;
        const orbHit = renderedOrbByClusterId.get(c.id);
        if (orbHit) orbHit.labelBox = { x: lx, y: ly, w: pw, h: ph };
        if (isLightTheme) {
          ctx.shadowColor = 'rgba(15, 23, 42, 0.06)';
          ctx.shadowBlur = 4;
          ctx.shadowOffsetY = 1;
        }
        ctx.fillStyle = isLightTheme
          ? isHovered || isFocus
            ? 'rgba(255, 255, 255, 0.99)'
            : 'rgba(255, 255, 255, 0.94)'
          : isHovered || isFocus
            ? 'rgba(15, 23, 42, 0.96)'
            : 'rgba(11, 16, 27, 0.82)';
        ctx.strokeStyle =
          isFocus || isHovered
            ? hexOrCssWithAlpha(themeAccent, 0.9)
            : isLightTheme
              ? hexOrCssWithAlpha(orbColor, 0.32)
              : hexOrCssWithAlpha(orbColor, 0.42);
        ctx.lineWidth = isFocus || isHovered ? 1.3 : 1;
        drawRoundRectPath(ctx, { x: lx, y: ly, width: pw, height: ph }, 9.5);
        ctx.fill();
        if (isLightTheme) {
          ctx.shadowColor = 'transparent';
          ctx.shadowBlur = 0;
          ctx.shadowOffsetY = 0;
        }
        ctx.stroke();

        ctx.fillStyle = isLightTheme ? '#0F172A' : '#E2E8F0';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(titleText, lx + pw * 0.5, ly + ph * 0.53);
      }
      ctx.restore();
    }
  }

  // 4) 视觉逃逸信标与防重叠引导线胶囊标签
  const renderedEscapes =
    shouldDrawEscape && escapedNodes.length > 0
      ? renderMacroEscapeBeacons({
          ctx,
          frame,
          cssW,
          cssH,
          isLightTheme,
          flowPhase,
          pulse,
          themeAccent,
          shouldDrawBubbles,
          selectedSet,
          dimSet,
          hoveredEscapeNodeId,
          hasClusterSpotlight,
          activeFocusClusterIds,
          neighborClusterIds,
          screenPosByCluster,
          toScreen,
          grid,
        })
      : [];

  ctx.restore();

  if (snapshot) {
    recordMacroRenderedHits(snapshot, {
      orbs: renderedOrbs,
      escapes: renderedEscapes,
      links: renderedLinks,
      active: lodState.clusterMix > 0.12 && clusters.length > 1,
    });
  }
}
