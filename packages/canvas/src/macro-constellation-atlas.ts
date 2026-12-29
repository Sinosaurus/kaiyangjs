import type { ElementId, HitTarget, I18nProvider } from '@kaiyangjs/core';
import { projectWorldToScreen } from '@kaiyangjs/scene';
import { drawRoundRectPath, truncateText } from './canvas-primitives';
import {
  drawAtlasLegendPill,
  drawAtlasTwoTierLabels,
  wrapAtlasLabelLines,
  type AtlasAnchorBarRect,
} from './macro-constellation-atlas-labels';
import {
  buildAtlasMeshLayout,
  type AtlasCategory,
  type AtlasEdge,
  type AtlasMeshLayout,
  type AtlasNode,
  type AtlasSplineTarget,
} from './macro-constellation-atlas-layout';
import {
  getActiveMacroAnchorSpotlight,
  recordMacroRenderedHits,
  type RenderedMacroEscapeHit,
  type RenderedMacroOrbHit,
} from './macro-constellation-hits';
import { hexOrCssWithAlpha } from './macro-constellation-paint';
import type { MacroConstellationFrame } from './macro-constellation-model';
import type { PickSnapshotResult } from './scene-builder';
import type { DrawSceneOptions } from './canvas-types';

export {
  buildAtlasMeshLayout,
  type AtlasCategory,
  type AtlasEdge,
  type AtlasMeshLayout,
  type AtlasNode,
  type AtlasSplineTarget,
};

const ATLAS_PALETTE_LIGHT = ['#4B6EB3', '#886FA8', '#C8B458', '#4E8C7D', '#C97367', '#6E8599'] as const;
const ATLAS_PALETTE_DARK = ['#618BD8', '#A187C7', '#D6C269', '#5FA692', '#DC8578', '#839DB3'] as const;

// 复用屏幕坐标临时 TypedArray，消除 60fps 脉冲动画循环中的每帧堆分配
let scratchSx = new Float64Array(0);
let scratchSy = new Float64Array(0);
let scratchSr = new Float64Array(0);

function ensureScratchCapacity(n: number): void {
  if (scratchSx.length < n) {
    const cap = Math.max(n, 256);
    scratchSx = new Float64Array(cap);
    scratchSy = new Float64Array(cap);
    scratchSr = new Float64Array(cap);
  }
}

/**
 * 渲染第六种宏观星图风格：「星阵脉络（atlas-mesh）」。
 * 特征：全量大小加权节点圆云 + 底层灰网内部连线 + 顶部水平锚点条绿色扇出样条束 + 双级无重叠标签 + 可控 HUD 图例。
 */
export function renderAtlasMeshOverlay(params: {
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
  const { ctx, opts, frame, snapshot, isLightTheme, flowPhase, selectedSet, dimSet, hoverTarget, i18n } = params;
  const { lodState, clusters } = frame;
  const alpha = Math.min(1, lodState.clusterMix);
  if (alpha <= 0.02) return;

  const sharedCategoryLabel = i18n ? i18n.t('macro.atlas.sharedCategory') : 'Shared / Other';
  const layout = buildAtlasMeshLayout(frame, snapshot, { sharedCategoryLabel });
  const { nodes, drawOrder, edges, normalEdgeIndices, trunkEdgeIndices, topAnchors, secondaryAnchor, categories } =
    layout;
  const { splinesByAnchor } = layout;
  if (nodes.length === 0) return;

  const cssW = opts.pixelWidth / opts.dpr;
  const cssH = opts.pixelHeight / opts.dpr;
  const palette = isLightTheme ? ATLAS_PALETTE_LIGHT : ATLAS_PALETTE_DARK;
  const bgWash = isLightTheme ? '#F9F8F5' : '#0D111A';
  const strokeSep = isLightTheme ? '#FFFFFF' : '#0D111A';
  const textPrim = isLightTheme ? '#1E293B' : '#E2E8F0';
  const textMuted = isLightTheme ? '#64748B' : '#94A3B8';
  const barFill = isLightTheme ? '#317357' : '#3B8A6E';
  const barHoverFill = isLightTheme ? '#245842' : '#4EA586';
  const splineColorBase = isLightTheme ? '46, 132, 95' : '94, 194, 158';
  const secSplineBase = isLightTheme ? '132, 122, 108' : '148, 163, 184';

  const viewProj = opts.viewProjection;
  const toScreen = (wx: number, wy: number): [number, number] => {
    if (viewProj?.active) {
      const sp = projectWorldToScreen(viewProj, wx, wy, 0);
      return [sp.x, sp.y];
    }
    return [wx * opts.zoom + opts.tx, wy * opts.zoom + opts.ty];
  };

  // 使用投影向量欧氏长度（兼容 2.5D 任意 yaw 旋转，避免水平分量归零导致缩放坍缩）
  const [gcx, rawGcy] = toScreen(layout.worldCenterX, layout.worldCenterY);
  const [rightSx, rightSy] = toScreen(layout.worldCenterX + layout.worldHalfW, layout.worldCenterY);
  const [bottomSx, bottomSy] = toScreen(layout.worldCenterX, layout.worldCenterY + layout.worldHalfH);
  const screenHalfW = Math.max(80, Math.hypot(rightSx - gcx, rightSy - rawGcy) * 0.84);
  const screenHalfH = Math.max(60, Math.hypot(bottomSx - gcx, bottomSy - rawGcy) * 0.84);
  const gcy = rawGcy + screenHalfH * 0.16;
  const radiusPxScale = Math.min(screenHalfW, screenHalfH / 0.78);

  // 动态读取实时告警/状态等级（与稳定布局几何彻底解耦，2Hz liveMetrics 更新零抖动）
  const liveLevelById = new Map<ElementId, 'hub' | 'warn' | 'critical'>();
  for (let i = 0; i < frame.escapedNodes.length; i++) {
    const en = frame.escapedNodes[i]!;
    liveLevelById.set(en.id, en.level);
  }
  const nodeLevels = new Array<'none' | 'hub' | 'warn' | 'critical'>(nodes.length);

  // L0 -> L1 平滑位置插值系数（消除双世界重影）
  const morphT = alpha >= 0.94 || layout.isSyntheticFallback ? 1 : alpha;
  ensureScratchCapacity(nodes.length);
  const sxArr = scratchSx;
  const syArr = scratchSy;
  const srArr = scratchSr;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!;
    const atlasSx = gcx + n.nx * screenHalfW;
    const atlasSy = gcy + (n.ny / 0.78) * screenHalfH;
    if (morphT < 1) {
      const [realSx, realSy] = toScreen(n.realWX, n.realWY);
      sxArr[i] = realSx + (atlasSx - realSx) * morphT;
      syArr[i] = realSy + (atlasSy - realSy) * morphT;
    } else {
      sxArr[i] = atlasSx;
      syArr[i] = atlasSy;
    }
    srArr[i] = Math.max(1.75, Math.min(44, n.nr * radiusPxScale));
    const liveLv = liveLevelById.get(n.id);
    nodeLevels[i] = liveLv ?? (n.isHub ? 'hub' : 'none');
  }

  // 解析聚光灯目标（支持多选节点、真实 groupId 锚点条、前缀合并无 groupId 锚点条与 dimSet 过滤）
  const hoveredNodeId = opts.includeOverlays && hoverTarget?.kind === 'node' && hoverTarget.id ? hoverTarget.id : null;
  const hoveredAnchorOrGroupId =
    opts.includeOverlays && hoverTarget?.kind === 'group-header' && hoverTarget.id ? hoverTarget.id : null;
  const activeSyntheticAnchorId = snapshot ? getActiveMacroAnchorSpotlight(snapshot) : null;

  const focusNodeIndices = new Set<number>();
  if (hoveredNodeId !== null && layout.nodeIndexById.has(hoveredNodeId)) {
    focusNodeIndices.add(layout.nodeIndexById.get(hoveredNodeId)!);
  }
  if (selectedSet.size > 0) {
    for (const sid of selectedSet) {
      const idx = layout.nodeIndexById.get(sid);
      if (idx !== undefined) focusNodeIndices.add(idx);
    }
  }

  const focusAnchorIdSet = new Set<string>();
  if (hoveredAnchorOrGroupId) {
    for (let i = 0; i < topAnchors.length; i++) {
      const a = topAnchors[i]!;
      if (a.groupId === hoveredAnchorOrGroupId || a.id === hoveredAnchorOrGroupId) focusAnchorIdSet.add(a.id);
    }
    if (
      secondaryAnchor &&
      (secondaryAnchor.groupId === hoveredAnchorOrGroupId || secondaryAnchor.id === hoveredAnchorOrGroupId)
    ) {
      focusAnchorIdSet.add(secondaryAnchor.id);
    }
  }
  if (focusAnchorIdSet.size === 0 && activeSyntheticAnchorId && focusNodeIndices.size === 0) {
    focusAnchorIdSet.add(activeSyntheticAnchorId);
  }
  if (focusAnchorIdSet.size === 0 && selectedSet.size > 0 && focusNodeIndices.size === 0) {
    for (let i = 0; i < topAnchors.length; i++) {
      const a = topAnchors[i]!;
      if (a.groupId && selectedSet.has(a.groupId)) focusAnchorIdSet.add(a.id);
    }
    if (secondaryAnchor?.groupId && selectedSet.has(secondaryAnchor.groupId)) {
      focusAnchorIdSet.add(secondaryAnchor.id);
    }
  }

  const hasNodeSpotlight = focusNodeIndices.size > 0;
  const hasAnchorSpotlight = !hasNodeSpotlight && focusAnchorIdSet.size > 0;
  const hasSpotlight = hasNodeSpotlight || hasAnchorSpotlight;

  const dimNodeSet = new Set<number>();
  if (dimSet.size > 0) {
    for (let i = 0; i < nodes.length; i++) {
      if (dimSet.has(nodes[i]!.id)) dimNodeSet.add(i);
    }
  }

  const focusNeighbors = new Set<number>();
  const focusEdgeIndices: number[] = [];
  if (hasNodeSpotlight) {
    for (const idx of focusNodeIndices) focusNeighbors.add(idx);
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i]!;
      const sHit = focusNodeIndices.has(e.srcIdx);
      const tHit = focusNodeIndices.has(e.tgtIdx);
      if (sHit || tHit) {
        focusEdgeIndices.push(i);
        focusNeighbors.add(e.srcIdx);
        focusNeighbors.add(e.tgtIdx);
      }
    }
  } else if (hasAnchorSpotlight) {
    for (const aid of focusAnchorIdSet) {
      const list = splinesByAnchor.get(aid);
      if (list) {
        for (let k = 0; k < list.length; k++) focusNeighbors.add(list[k]!);
      }
      if (secondaryAnchor && secondaryAnchor.id === aid && secondaryAnchor.sourceClusterId) {
        const srcCid = secondaryAnchor.sourceClusterId;
        for (let i = 0; i < nodes.length; i++) {
          if (nodes[i]!.clusterId === srcCid) focusNeighbors.add(i);
        }
      } else {
        for (let i = 0; i < nodes.length; i++) {
          if (nodes[i]!.categoryId === aid) focusNeighbors.add(i);
        }
      }
    }
  }

  // 计算顶部锚点条布局（绑定世界坐标框架，并按实际总宽居中消除小条下限放大后的右偏）
  const barH = Math.max(8, Math.min(16, screenHalfH * 0.042));
  const barGap = Math.max(12, screenHalfW * 0.048);
  const totalBarAreaW = Math.max(260, screenHalfW * 1.92);
  const barY = gcy - screenHalfH - Math.max(48, screenHalfH * 0.22);
  const weightSum = Math.max(
    1,
    topAnchors.reduce((acc, a) => acc + Math.max(20, a.fanoutWeight), 0)
  );
  const availBarW = Math.max(120, totalBarAreaW - barGap * Math.max(0, topAnchors.length - 1));
  const barWidths = topAnchors.map((a) => Math.max(58, (Math.max(20, a.fanoutWeight) / weightSum) * availBarW));
  const actualTotalW = barWidths.reduce((acc, w) => acc + w, 0) + barGap * Math.max(0, topAnchors.length - 1);
  let curBarX = gcx - actualTotalW * 0.5;
  const barRects: AtlasAnchorBarRect[] = [];
  for (let i = 0; i < topAnchors.length; i++) {
    const w = barWidths[i]!;
    barRects.push({ anchor: topAnchors[i]!, x: curBarX, y: barY, w, h: barH });
    curBarX += w + barGap;
  }

  // 左下辅助卡片框刚性绑定云图坐标框架
  let secBoxRect: { x: number; y: number; w: number; h: number } | null = null;
  if (secondaryAnchor) {
    const bw = Math.max(96, Math.min(148, screenHalfW * 0.34));
    const bh = Math.max(36, Math.min(54, screenHalfH * 0.16));
    secBoxRect = { x: gcx - screenHalfW - bw * 0.42, y: gcy + screenHalfH * 0.54, w: bw, h: bh };
  }

  ctx.save();
  ctx.setTransform(opts.dpr, 0, 0, opts.dpr, 0, 0);

  // 0) 柔和出版物背景衬底
  ctx.fillStyle = hexOrCssWithAlpha(bgWash, alpha * 0.96);
  ctx.fillRect(0, 0, cssW, cssH);

  // 1) 左下外部汇聚框扇出样条束
  if (secondaryAnchor && secBoxRect) {
    const targets = splinesByAnchor.get(secondaryAnchor.id) ?? [];
    const isSecFocus = focusAnchorIdSet.has(secondaryAnchor.id);
    const dimSec = hasSpotlight && !isSecFocus;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineWidth = isSecFocus ? 1.3 : 0.75;
    ctx.strokeStyle = `rgba(${secSplineBase}, ${((isSecFocus ? 0.62 : dimSec ? 0.04 : 0.19) * alpha).toFixed(3)})`;
    ctx.beginPath();
    for (let i = 0; i < targets.length; i++) {
      const nIdx = targets[i]!;
      const frac = targets.length <= 1 ? 0.5 : i / (targets.length - 1);
      const x0 = secBoxRect.x + secBoxRect.w;
      const y0 = secBoxRect.y + 8 + frac * (secBoxRect.h - 16);
      const x2 = sxArr[nIdx]!;
      const y2 = syArr[nIdx]!;
      const dx = x2 - x0;
      ctx.moveTo(x0, y0);
      ctx.bezierCurveTo(x0 + dx * 0.42, y0, x2 - dx * 0.28, y2 + 12, x2, y2);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 2) Layer A: 底层灰色内部连线网格（直接遍历预分桶静态索引，零每帧数组分配）
  const dimMeshFactor = hasSpotlight ? 0.22 : 1;
  if (normalEdgeIndices.length > 0) {
    ctx.strokeStyle = isLightTheme
      ? `rgba(100, 116, 139, ${(0.185 * dimMeshFactor * alpha).toFixed(3)})`
      : `rgba(148, 163, 184, ${(0.145 * dimMeshFactor * alpha).toFixed(3)})`;
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (let k = 0; k < normalEdgeIndices.length; k++) {
      const e = edges[normalEdgeIndices[k]!]!;
      ctx.moveTo(sxArr[e.srcIdx]!, syArr[e.srcIdx]!);
      ctx.lineTo(sxArr[e.tgtIdx]!, syArr[e.tgtIdx]!);
    }
    ctx.stroke();
  }
  if (trunkEdgeIndices.length > 0) {
    ctx.strokeStyle = isLightTheme
      ? `rgba(71, 85, 105, ${(0.26 * dimMeshFactor * alpha).toFixed(3)})`
      : `rgba(203, 213, 225, ${(0.24 * dimMeshFactor * alpha).toFixed(3)})`;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    for (let k = 0; k < trunkEdgeIndices.length; k++) {
      const e = edges[trunkEdgeIndices[k]!]!;
      ctx.moveTo(sxArr[e.srcIdx]!, syArr[e.srcIdx]!);
      ctx.lineTo(sxArr[e.tgtIdx]!, syArr[e.tgtIdx]!);
    }
    ctx.stroke();
  }
  // 动态告警边单独成批
  if (liveLevelById.size > 0) {
    ctx.strokeStyle = isLightTheme
      ? `rgba(220, 68, 55, ${(0.26 * dimMeshFactor * alpha).toFixed(3)})`
      : `rgba(248, 113, 113, ${(0.32 * dimMeshFactor * alpha).toFixed(3)})`;
    ctx.lineWidth = 0.95;
    ctx.beginPath();
    let hasAlertLine = false;
    for (let i = 0; i < edges.length; i++) {
      const e = edges[i]!;
      if (nodeLevels[e.srcIdx] === 'critical' || nodeLevels[e.tgtIdx] === 'critical') {
        ctx.moveTo(sxArr[e.srcIdx]!, syArr[e.srcIdx]!);
        ctx.lineTo(sxArr[e.tgtIdx]!, syArr[e.tgtIdx]!);
        hasAlertLine = true;
      }
    }
    if (hasAlertLine) ctx.stroke();
  }

  // 3) Layer B: 顶部锚点条绿色扇出贝塞尔样条束
  for (let i = 0; i < barRects.length; i++) {
    const br = barRects[i]!;
    const targets = splinesByAnchor.get(br.anchor.id) ?? [];
    if (targets.length === 0) continue;
    const isBarFocus = focusAnchorIdSet.has(br.anchor.id);
    const barDim = hasAnchorSpotlight && !isBarFocus;

    if (!hasNodeSpotlight) {
      ctx.strokeStyle = `rgba(${splineColorBase}, ${((isBarFocus ? 0.62 : barDim ? 0.035 : 0.25) * alpha).toFixed(3)})`;
      ctx.lineWidth = isBarFocus ? 1.25 : 0.85;
      ctx.beginPath();
      for (let k = 0; k < targets.length; k++) {
        const nIdx = targets[k]!;
        const frac = targets.length <= 1 ? 0.5 : k / (targets.length - 1);
        const x0 = br.x + 3 + frac * Math.max(2, br.w - 6);
        const y0 = br.y + br.h;
        const x2 = sxArr[nIdx]!;
        const y2 = syArr[nIdx]!;
        const drop = Math.max(28, y2 - y0);
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x0, y0 + drop * 0.4, x2 + (x0 - x2) * 0.22, y2 - drop * 0.28, x2, y2);
      }
      ctx.stroke();
    } else {
      const directHits: Array<{ x0: number; y0: number; nIdx: number }> = [];
      ctx.strokeStyle = `rgba(${splineColorBase}, ${(0.03 * alpha).toFixed(3)})`;
      ctx.lineWidth = 0.65;
      ctx.beginPath();
      for (let k = 0; k < targets.length; k++) {
        const nIdx = targets[k]!;
        const frac = targets.length <= 1 ? 0.5 : k / (targets.length - 1);
        const x0 = br.x + 3 + frac * Math.max(2, br.w - 6);
        const y0 = br.y + br.h;
        if (focusNodeIndices.has(nIdx)) {
          directHits.push({ x0, y0, nIdx });
          continue;
        }
        const x2 = sxArr[nIdx]!;
        const y2 = syArr[nIdx]!;
        const drop = Math.max(28, y2 - y0);
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x0, y0 + drop * 0.4, x2 + (x0 - x2) * 0.22, y2 - drop * 0.28, x2, y2);
      }
      ctx.stroke();
      for (let h = 0; h < directHits.length; h++) {
        const { x0, y0, nIdx } = directHits[h]!;
        const nx2 = sxArr[nIdx]!;
        const ny2 = syArr[nIdx]!;
        const nr2 = srArr[nIdx]! + 2.5;
        const c2x = nx2 + (x0 - nx2) * 0.22;
        const drop = Math.max(28, ny2 - y0);
        const c2y = ny2 - drop * 0.28;
        const vx = c2x - nx2;
        const vy = c2y - ny2;
        const vLen = Math.hypot(vx, vy) || 1;
        const tx = nx2 + (vx / vLen) * nr2;
        const ty = ny2 + (vy / vLen) * nr2;
        ctx.save();
        ctx.lineCap = 'round';
        ctx.strokeStyle = `rgba(${splineColorBase}, ${(0.2 * alpha).toFixed(3)})`;
        ctx.lineWidth = 4.2;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x0, y0 + drop * 0.4, c2x, c2y, tx, ty);
        ctx.stroke();
        ctx.strokeStyle = `rgba(${splineColorBase}, ${(0.68 * alpha).toFixed(3)})`;
        ctx.lineWidth = 1.45;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.bezierCurveTo(x0, y0 + drop * 0.4, c2x, c2y, tx, ty);
        ctx.stroke();
        ctx.restore();
      }
    }
  }

  // 节点聚焦时高亮 1-hop 邻域连线（两端裁剪至圆盘外缘）
  if (focusEdgeIndices.length > 0) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = isLightTheme
      ? `rgba(71, 85, 105, ${(0.48 * alpha).toFixed(3)})`
      : `rgba(203, 213, 225, ${(0.52 * alpha).toFixed(3)})`;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    for (let k = 0; k < focusEdgeIndices.length; k++) {
      const e = edges[focusEdgeIndices[k]!]!;
      const x0 = sxArr[e.srcIdx]!;
      const y0 = syArr[e.srcIdx]!;
      const x1 = sxArr[e.tgtIdx]!;
      const y1 = syArr[e.tgtIdx]!;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const len = Math.hypot(dx, dy);
      const r0 = srArr[e.srcIdx]! + 2;
      const r1 = srArr[e.tgtIdx]! + 2;
      if (len <= r0 + r1 + 1) continue;
      const ux = dx / len;
      const uy = dy / len;
      ctx.moveTo(x0 + ux * r0, y0 + uy * r0);
      ctx.lineTo(x1 - ux * r1, y1 - uy * r1);
    }
    ctx.stroke();
    ctx.restore();
  }

  // 4) 全量大小加权节点圆盘（小叶子圆按颜色合批减少 85%+ Canvas2D 调用，大圆与聚焦节点独立精绘）
  const pulse = 0.5 + 0.5 * Math.sin(flowPhase * 4.2);
  const leafBatchesActive: number[][] = Array.from({ length: palette.length }, () => []);
  const leafBatchesDim: number[][] = Array.from({ length: palette.length }, () => []);
  const specialOrder: number[] = [];

  for (let k = 0; k < drawOrder.length; k++) {
    const i = drawOrder[k]!;
    const sx = sxArr[i]!;
    const sy = syArr[i]!;
    const r = srArr[i]!;
    if (sx + r < -20 || sx - r > cssW + 20 || sy + r < -20 || sy - r > cssH + 20) continue;
    const isFocused = focusNodeIndices.has(i);
    const isDimmed = (hasSpotlight && !isFocused && !focusNeighbors.has(i)) || (!isFocused && dimNodeSet.has(i));
    if (r < 8 && !isFocused && nodeLevels[i] !== 'critical') {
      const ci = nodes[i]!.colorIndex % palette.length;
      if (isDimmed) leafBatchesDim[ci]!.push(i);
      else leafBatchesActive[ci]!.push(i);
    } else {
      specialOrder.push(i);
    }
  }

  const flushLeafBatches = (batches: number[][], batchAlpha: number) => {
    if (batchAlpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = batchAlpha;
    ctx.strokeStyle = strokeSep;
    ctx.lineWidth = 0.75;
    for (let ci = 0; ci < batches.length; ci++) {
      const list = batches[ci]!;
      if (list.length === 0) continue;
      ctx.fillStyle = palette[ci]!;
      ctx.beginPath();
      for (let j = 0; j < list.length; j++) {
        const idx = list[j]!;
        const x = sxArr[idx]!;
        const y = syArr[idx]!;
        const r = srArr[idx]!;
        ctx.moveTo(x + r, y);
        ctx.arc(x, y, r, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  flushLeafBatches(leafBatchesDim, alpha * 0.28);
  flushLeafBatches(leafBatchesActive, alpha);

  for (let k = 0; k < specialOrder.length; k++) {
    const i = specialOrder[k]!;
    const n = nodes[i]!;
    const sx = sxArr[i]!;
    const sy = syArr[i]!;
    const r = srArr[i]!;
    const lv = nodeLevels[i]!;
    const isFocused = focusNodeIndices.has(i);
    const isDimmed = (hasSpotlight && !isFocused && !focusNeighbors.has(i)) || (!isFocused && dimNodeSet.has(i));
    const fillCol = palette[n.colorIndex % palette.length]!;

    ctx.save();
    ctx.globalAlpha = alpha * (isDimmed ? 0.28 : 1);

    if (lv === 'critical' && !isDimmed && !isFocused) {
      ctx.strokeStyle = hexOrCssWithAlpha('#DC2626', 0.42 + pulse * 0.32);
      ctx.lineWidth = r >= 12 ? 2.0 : 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, r + 3.0 + pulse * 1.6, 0, Math.PI * 2);
      ctx.stroke();
    }

    if (isFocused) {
      const ringAccent = lv === 'critical' ? '#DC2626' : fillCol;
      ctx.fillStyle = hexOrCssWithAlpha(ringAccent, isLightTheme ? 0.14 : 0.22);
      ctx.beginPath();
      ctx.arc(sx, sy, r + 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = hexOrCssWithAlpha(ringAccent, isLightTheme ? 0.72 : 0.9);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(sx, sy, r + 3.2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.fillStyle = fillCol;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = strokeSep;
    ctx.lineWidth = isFocused ? 2.0 : r >= 16 ? 1.8 : 1.25;
    ctx.stroke();
    ctx.restore();
  }

  // 5) 顶部水平锚点条 & 左下外部卡片框
  const renderedOrbs: RenderedMacroOrbHit[] = [];
  for (let i = 0; i < barRects.length; i++) {
    const br = barRects[i]!;
    const isBarFocus = focusAnchorIdSet.has(br.anchor.id);
    ctx.save();
    ctx.globalAlpha = alpha * (hasAnchorSpotlight && !isBarFocus ? 0.35 : 1);
    ctx.fillStyle = isBarFocus ? barHoverFill : barFill;
    ctx.fillRect(br.x, br.y, br.w, br.h);
    if (isBarFocus) {
      ctx.fillStyle = hexOrCssWithAlpha(barHoverFill, 0.2);
      ctx.fillRect(br.x - 2, br.y - 2, br.w + 4, br.h + 4);
      ctx.fillStyle = barHoverFill;
      ctx.fillRect(br.x, br.y, br.w, br.h);
    }
    ctx.font = isBarFocus
      ? '700 11.5px "PingFang SC", system-ui, sans-serif'
      : '600 11px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = textPrim;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    const title = truncateText(ctx, `${br.anchor.label} (${br.anchor.count})`, Math.max(60, br.w + 14), 'ellipsis');
    ctx.fillText(title, br.x, br.y - 5);
    ctx.restore();

    renderedOrbs.push({
      clusterId: br.anchor.id,
      groupId: br.anchor.groupId,
      sx: br.x + br.w * 0.5,
      sy: br.y + br.h * 0.5,
      radius: Math.max(12, br.h),
      labelBox: { x: br.x, y: br.y - 22, w: br.w, h: br.h + 24 },
    });
  }

  if (secondaryAnchor && secBoxRect) {
    const isSecFocus = focusAnchorIdSet.has(secondaryAnchor.id);
    ctx.save();
    ctx.globalAlpha = alpha * (hasAnchorSpotlight && !isSecFocus ? 0.35 : 1);
    ctx.fillStyle = isLightTheme ? '#FFFFFF' : 'rgba(30, 41, 59, 0.94)';
    ctx.strokeStyle = isSecFocus ? textPrim : isLightTheme ? '#CBD5E1' : '#475569';
    ctx.lineWidth = isSecFocus ? 1.6 : 1.1;
    drawRoundRectPath(ctx, { x: secBoxRect.x, y: secBoxRect.y, width: secBoxRect.w, height: secBoxRect.h }, 3);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = textPrim;
    ctx.font = '600 10.5px "PingFang SC", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lines = wrapAtlasLabelLines(ctx, `${secondaryAnchor.label} (${secondaryAnchor.count})`, secBoxRect.w - 14, 2);
    const lh = 13;
    const startY = secBoxRect.y + secBoxRect.h * 0.5 - (lines.length - 1) * lh * 0.5;
    for (let li = 0; li < lines.length; li++) {
      ctx.fillText(lines[li]!, secBoxRect.x + secBoxRect.w * 0.5, startY + li * lh);
    }
    ctx.restore();

    renderedOrbs.push({
      clusterId: secondaryAnchor.id,
      groupId: secondaryAnchor.groupId,
      sx: secBoxRect.x + secBoxRect.w * 0.5,
      sy: secBoxRect.y + secBoxRect.h * 0.5,
      radius: 24,
      labelBox: secBoxRect,
    });
  }

  // 6) 双级无重叠标签
  const pillBoxByIdx = drawAtlasTwoTierLabels({
    ctx,
    frame,
    nodes,
    drawOrder,
    sxArr,
    syArr,
    srArr,
    nodeLevels,
    barRects,
    secBoxRect,
    focusNodeIndices,
    focusNeighbors,
    hasSpotlight,
    dimNodeSet,
    cssW,
    cssH,
    alpha,
    isLightTheme,
    palette,
    textPrim,
  });

  // 7) 底部 HUD 图例（仅在 includeOverlays 为真时绘制，避免污染分片导出的 PNG）
  if (opts.includeOverlays) {
    drawAtlasLegendPill({
      ctx,
      categories,
      topAnchorCount: topAnchors.length,
      nodeCount: nodes.length,
      edgeCount: edges.length,
      cssW,
      cssH,
      alpha,
      isLightTheme,
      palette,
      barFill,
      textPrim,
      textMuted,
      i18n,
    });
  }

  ctx.restore();

  // 记录像素级交互热区（escapes[0] 为顶层最大圆盘，并纳入全部小叶子圆以便点击/悬停）
  if (snapshot) {
    const renderedEscapes: RenderedMacroEscapeHit[] = [];
    for (let k = drawOrder.length - 1; k >= 0; k--) {
      const i = drawOrder[k]!;
      const n = nodes[i]!;
      const r = srArr[i]!;
      const sx = sxArr[i]!;
      const sy = syArr[i]!;
      if (sx + r < -20 || sx - r > cssW + 20 || sy + r < -20 || sy - r > cssH + 20) continue;
      renderedEscapes.push({
        nodeId: n.id,
        clusterId: n.clusterId,
        sx,
        sy,
        beaconRadius: Math.max(2, r),
        pillBox: pillBoxByIdx.get(i),
      });
    }
    recordMacroRenderedHits(snapshot, {
      orbs: renderedOrbs,
      escapes: renderedEscapes,
      links: [],
      active: lodState.clusterMix > 0.12 && clusters.length > 1,
      visualStyle: 'atlas-mesh',
    });
  }
}
