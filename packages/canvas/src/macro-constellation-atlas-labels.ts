import type { I18nProvider } from '@kaiyangjs/core';
import { drawRoundRectPath, truncateText } from './canvas-primitives';
import type { AtlasCategory, AtlasNode } from './macro-constellation-atlas-layout';
import { hexOrCssWithAlpha } from './macro-constellation-paint';
import { ScreenSpaceCollisionGrid, type MacroConstellationFrame } from './macro-constellation-model';

export const LIGHT_FILL_INDEX = 2;

/**
 * 将长标签按词/分隔符优雅折成 1~3 行，用于大圆盘内部及左下卡片框居中排版。
 */
export function wrapAtlasLabelLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 3
): string[] {
  const cleaned = text.replace(/·/g, ' · ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (ctx.measureText(cleaned).width <= maxWidth) return [cleaned];

  const hasSpaces = cleaned.includes(' ');
  const tokens = hasSpaces
    ? cleaned.split(' ').filter((t) => t.length > 0 && t !== '·')
    : (cleaned.match(/[A-Za-z0-9_]+|-\d+|[\u4e00-\u9fff]+|[^\s]/g) ?? Array.from(cleaned));
  const sep = hasSpaces ? ' ' : '';

  const lines: string[] = [];
  let current = '';
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    const candidate = current ? `${current}${sep}${tok}` : tok;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        if (lines.length === maxLines - 1) {
          const rest = tokens.slice(i).join(sep);
          lines.push(truncateText(ctx, rest, maxWidth, 'ellipsis'));
          return lines;
        }
        current = ctx.measureText(tok).width <= maxWidth ? tok : truncateText(ctx, tok, maxWidth, 'ellipsis');
      } else {
        lines.push(truncateText(ctx, tok, maxWidth, 'ellipsis'));
        if (lines.length >= maxLines) return lines;
      }
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

export interface AtlasAnchorBarRect {
  anchor: AtlasCategory;
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * 绘制双级无重叠标签（大圆盘内居中折行文案 + 中等/重要节点白底引线胶囊标签）。
 */
export function drawAtlasTwoTierLabels(params: {
  ctx: CanvasRenderingContext2D;
  frame: MacroConstellationFrame;
  nodes: readonly AtlasNode[];
  drawOrder: Uint32Array;
  sxArr: Float64Array;
  syArr: Float64Array;
  srArr: Float64Array;
  nodeLevels: ReadonlyArray<'none' | 'hub' | 'warn' | 'critical'>;
  barRects: readonly AtlasAnchorBarRect[];
  secBoxRect: { x: number; y: number; w: number; h: number } | null;
  focusNodeIndices: ReadonlySet<number>;
  focusNeighbors: ReadonlySet<number>;
  hasSpotlight: boolean;
  dimNodeSet: ReadonlySet<number>;
  cssW: number;
  cssH: number;
  alpha: number;
  isLightTheme: boolean;
  palette: readonly string[];
  textPrim: string;
}): Map<number, { x: number; y: number; w: number; h: number }> {
  const {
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
  } = params;

  const grid = new ScreenSpaceCollisionGrid();
  for (let i = 0; i < barRects.length; i++) {
    const br = barRects[i]!;
    grid.reserve(br.x - 4, br.y - 24, br.w + 8, br.h + 28);
  }
  if (secBoxRect) grid.reserve(secBoxRect.x - 4, secBoxRect.y - 4, secBoxRect.w + 8, secBoxRect.h + 8);
  for (let i = 0; i < nodes.length; i++) {
    const r = srArr[i]!;
    if (r >= 13) {
      grid.reserve(sxArr[i]! - r - 1, syArr[i]! - r - 1, (r + 1) * 2, (r + 1) * 2);
    }
  }

  // Tier 1: 大圆盘内部居中折行文案
  const labeledInsideSet = new Set<number>();
  const insideLabelBoxes: Array<{ x: number; y: number; r: number }> = [];
  for (let k = drawOrder.length - 1; k >= 0; k--) {
    const i = drawOrder[k]!;
    const r = srArr[i]!;
    if (r < 20) continue;
    const n = nodes[i]!;
    const sx = sxArr[i]!;
    const sy = syArr[i]!;
    if (sx + r < 0 || sx - r > cssW || sy + r < 0 || sy - r > cssH) continue;

    let overlapsPrev = false;
    for (let j = 0; j < insideLabelBoxes.length; j++) {
      const b = insideLabelBoxes[j]!;
      if (Math.hypot(sx - b.x, sy - b.y) < (r + b.r) * 0.78) {
        overlapsPrev = true;
        break;
      }
    }
    if (overlapsPrev) continue;

    const isFocused = focusNodeIndices.has(i);
    const isDimmed = (hasSpotlight && !isFocused && !focusNeighbors.has(i)) || (!isFocused && dimNodeSet.has(i));
    const fontSize = r >= 30 ? 10.5 : r >= 24 ? 9.5 : 8.5;
    ctx.save();
    ctx.globalAlpha = alpha * (isDimmed ? 0.28 : 1);
    ctx.font = `600 ${fontSize}px "PingFang SC", system-ui, sans-serif`;
    const lines = wrapAtlasLabelLines(ctx, n.shortLabel, r * 1.68, r >= 25 ? 3 : 2);
    const lh = fontSize + 2.2;
    const startY = sy - lines.length * lh * 0.5 + lh * 0.5;
    ctx.fillStyle = n.colorIndex === LIGHT_FILL_INDEX ? '#1E293B' : '#FFFFFF';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let li = 0; li < lines.length; li++) {
      ctx.fillText(lines[li]!, sx, startY + li * lh);
    }
    ctx.restore();
    labeledInsideSet.add(i);
    insideLabelBoxes.push({ x: sx, y: sy, r });
  }

  // Tier 2: 中等/重要节点白底引线胶囊标签（严格遵循 enableVisualEscape 与 maxEscapeLabels）
  const allowAutoCallouts = frame.config.enableVisualEscape && frame.config.maxEscapeLabels > 0;
  const maxCallouts = allowAutoCallouts ? Math.max(0, Math.min(80, frame.config.maxEscapeLabels)) : 0;

  const calloutCandidates: number[] = [];
  for (let i = 0; i < nodes.length; i++) {
    if (labeledInsideSet.has(i)) continue;
    const isForce = focusNodeIndices.has(i);
    const lv = nodeLevels[i]!;
    if (isForce || (allowAutoCallouts && (lv === 'critical' || lv === 'warn' || nodes[i]!.isHub || srArr[i]! >= 7.5))) {
      calloutCandidates.push(i);
    }
  }
  calloutCandidates.sort((a, b) => {
    const aFocus = Number(focusNodeIndices.has(a));
    const bFocus = Number(focusNodeIndices.has(b));
    if (aFocus !== bFocus) return bFocus - aFocus;
    const aCrit = Number(nodeLevels[a] === 'critical');
    const bCrit = Number(nodeLevels[b] === 'critical');
    if (aCrit !== bCrit) return bCrit - aCrit;
    return srArr[b]! - srArr[a]!;
  });

  const pillBoxByIdx = new Map<number, { x: number; y: number; w: number; h: number }>();
  let placedCallouts = 0;
  for (let k = 0; k < calloutCandidates.length; k++) {
    const i = calloutCandidates[k]!;
    const n = nodes[i]!;
    const forceShow = focusNodeIndices.has(i);
    if (!forceShow && placedCallouts >= maxCallouts) break;
    const sx = sxArr[i]!;
    const sy = syArr[i]!;
    const r = srArr[i]!;
    if (sx < 16 || sx > cssW - 16 || sy < 48 || sy > cssH - 48) continue;

    const isDimmed = (hasSpotlight && !forceShow && !focusNeighbors.has(i)) || (!forceShow && dimNodeSet.has(i));
    if (isDimmed && !forceShow) continue;

    ctx.save();
    ctx.font = forceShow
      ? '700 10px "PingFang SC", system-ui, sans-serif'
      : '600 9.5px "PingFang SC", system-ui, sans-serif';
    const text = truncateText(ctx, n.shortLabel, forceShow ? 148 : 98, 'ellipsis');
    const pw = Math.ceil(ctx.measureText(text).width) + 10;
    const ph = 15;
    const gap = Math.max(8, r + 6);
    const slots: Array<[number, number]> = [
      [sx + gap, sy - ph * 0.5],
      [sx - pw - gap, sy - ph * 0.5],
      [sx - pw * 0.5, sy - r - ph - 7],
      [sx - pw * 0.5, sy + r + 7],
      [sx + gap, sy - ph - 6],
      [sx - pw - gap, sy - ph - 6],
      [sx + gap, sy + 6],
      [sx - pw - gap, sy + 6],
    ];
    let chosen: [number, number] | null = null;
    for (let sIdx = 0; sIdx < slots.length; sIdx++) {
      const [bx, by] = slots[sIdx]!;
      if (bx < 8 || by < 48 || bx + pw > cssW - 8 || by + ph > cssH - 54) continue;
      if (grid.tryPlace(bx, by, pw, ph, 2.5)) {
        chosen = [bx, by];
        break;
      }
    }
    if (!chosen && forceShow) {
      chosen = [Math.min(cssW - pw - 10, sx + gap), Math.max(50, sy - ph * 0.5)];
      grid.reserve(chosen[0], chosen[1], pw, ph);
    }
    if (chosen) {
      if (!forceShow) placedCallouts += 1;
      const [bx, by] = chosen;
      pillBoxByIdx.set(i, { x: bx, y: by, w: pw, h: ph });
      const ax = Math.max(bx + 2, Math.min(bx + pw - 2, sx));
      const ay = Math.max(by + 2, Math.min(by + ph - 2, sy));
      const edgeLen = Math.hypot(ax - sx, ay - sy);

      ctx.globalAlpha = alpha;
      const nodeAccent = nodeLevels[i] === 'critical' ? '#DC2626' : palette[n.colorIndex % palette.length]!;
      if (edgeLen > r + 3) {
        const ux = (ax - sx) / edgeLen;
        const uy = (ay - sy) / edgeLen;
        ctx.strokeStyle = forceShow
          ? hexOrCssWithAlpha(nodeAccent, isLightTheme ? 0.65 : 0.8)
          : isLightTheme
            ? 'rgba(100, 116, 139, 0.52)'
            : 'rgba(148, 163, 184, 0.52)';
        ctx.lineWidth = forceShow ? 1.05 : 0.75;
        ctx.beginPath();
        ctx.moveTo(sx + ux * (r + 1.5), sy + uy * (r + 1.5));
        ctx.lineTo(ax, ay);
        ctx.stroke();
      }

      ctx.fillStyle = isLightTheme ? 'rgba(255, 255, 255, 0.96)' : 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = forceShow
        ? hexOrCssWithAlpha(nodeAccent, isLightTheme ? 0.7 : 0.85)
        : isLightTheme
          ? 'rgba(148, 163, 184, 0.35)'
          : 'rgba(100, 116, 139, 0.42)';
      ctx.lineWidth = forceShow ? 1.1 : 0.65;
      drawRoundRectPath(ctx, { x: bx, y: by, width: pw, height: ph }, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = textPrim;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, bx + 5, by + ph * 0.53);
    }
    ctx.restore();
  }

  return pillBoxByIdx;
}

/**
 * 绘制左下极简出版级分类图例条（仅在 includeOverlays 为真时绘制，防止污染分片导出 PNG）。
 */
export function drawAtlasLegendPill(params: {
  ctx: CanvasRenderingContext2D;
  categories: readonly AtlasCategory[];
  topAnchorCount: number;
  nodeCount: number;
  edgeCount: number;
  cssW: number;
  cssH: number;
  alpha: number;
  isLightTheme: boolean;
  palette: readonly string[];
  barFill: string;
  textPrim: string;
  textMuted: string;
  i18n?: I18nProvider;
}): void {
  const {
    ctx,
    categories,
    topAnchorCount,
    nodeCount,
    edgeCount,
    cssW,
    cssH,
    alpha,
    isLightTheme,
    palette,
    barFill,
    textPrim,
    textMuted,
    i18n,
  } = params;
  if (cssW < 420 || cssH < 320) return;

  ctx.save();
  ctx.globalAlpha = alpha;
  const legendX = 16;
  const legendY = cssH - 64;
  const items = categories.slice(0, 5);
  ctx.font = '600 10.5px "PingFang SC", system-ui, sans-serif';

  let contentW = 0;
  const measured: Array<{ label: string; col: string; w: number }> = [];
  const maxLegendW = Math.max(200, cssW - 280);
  for (let i = 0; i < items.length; i++) {
    const cat = items[i]!;
    const txt = `${cat.label} (${cat.count})`;
    const itemW = 14 + Math.ceil(ctx.measureText(txt).width);
    if (contentW + itemW + (measured.length > 0 ? 18 : 0) > maxLegendW) break;
    if (measured.length > 0) contentW += 18;
    contentW += itemW;
    measured.push({ label: txt, col: palette[cat.colorIndex % palette.length]!, w: itemW });
  }

  const line1 = i18n ? i18n.t('macro.atlas.internalMesh', { count: edgeCount }) : `Internal mesh (${edgeCount})`;
  const line2 = i18n
    ? i18n.t('macro.atlas.anchorSplines', { anchors: topAnchorCount, nodes: nodeCount })
    : `Anchor splines (${topAnchorCount} anchors · ${nodeCount} nodes)`;
  ctx.font = '500 10px "PingFang SC", system-ui, sans-serif';
  const sw1W = 18 + Math.ceil(ctx.measureText(line1).width);
  const sw2W = 18 + Math.ceil(ctx.measureText(line2).width);
  const showEdgeRowOnRight = contentW + 24 + sw1W + 14 + sw2W < maxLegendW;
  const pillW = showEdgeRowOnRight ? contentW + 24 + sw1W + 14 + sw2W + 20 : contentW + 20;
  const pillH = 26;

  ctx.fillStyle = isLightTheme ? 'rgba(255, 255, 255, 0.9)' : 'rgba(15, 23, 42, 0.86)';
  ctx.strokeStyle = isLightTheme ? 'rgba(148, 163, 184, 0.35)' : 'rgba(100, 116, 139, 0.4)';
  ctx.lineWidth = 1;
  drawRoundRectPath(ctx, { x: legendX, y: legendY - pillH * 0.5, width: pillW, height: pillH }, 13);
  ctx.fill();
  ctx.stroke();

  ctx.font = '600 10.5px "PingFang SC", system-ui, sans-serif';
  let cx = legendX + 10;
  for (let i = 0; i < measured.length; i++) {
    const m = measured[i]!;
    ctx.fillStyle = m.col;
    ctx.beginPath();
    ctx.arc(cx + 4.5, legendY, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = textPrim;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.label, cx + 13, legendY + 0.5);
    cx += m.w + 18;
  }

  if (showEdgeRowOnRight) {
    cx += 6;
    ctx.strokeStyle = isLightTheme ? 'rgba(148, 163, 184, 0.45)' : 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 10, legendY - 6);
    ctx.lineTo(cx - 10, legendY + 6);
    ctx.stroke();

    ctx.font = '500 10px "PingFang SC", system-ui, sans-serif';
    ctx.strokeStyle = isLightTheme ? 'rgba(100, 116, 139, 0.72)' : 'rgba(148, 163, 184, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(cx, legendY);
    ctx.lineTo(cx + 13, legendY);
    ctx.stroke();
    ctx.fillStyle = textMuted;
    ctx.fillText(line1, cx + 18, legendY + 0.5);
    cx += sw1W + 14;

    ctx.strokeStyle = barFill;
    ctx.lineWidth = 2.1;
    ctx.beginPath();
    ctx.moveTo(cx, legendY);
    ctx.lineTo(cx + 13, legendY);
    ctx.stroke();
    ctx.fillText(line2, cx + 18, legendY + 0.5);
  }
  ctx.restore();
}
