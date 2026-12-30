import type { Point, Size } from '@kaiyangjs/core';

export interface OrthogonalRouteOptions {
  sourceSize?: Size;
  targetSize?: Size;
  /** 平行边槽位序号 (0..slotCount-1) */
  slotIndex?: number;
  /** 平行边总数 */
  slotCount?: number;
  /** 平行正交通道间距（默认 18 wu） */
  slotGap?: number;
  /** 用户拖拽中段通道的偏移量（世界单位） */
  orthoOffset?: number;
  /** 可选：强制指定中段主干轴向（'x' 水平出线可左右拖，'y' 垂直出线可上下拖） */
  preferredAxis?: 'auto' | 'x' | 'y';
  /** 可选：用户自由拖拽的 2D 中继点（支持上下+左右双向自由微调且保持严格 90°） */
  viaPoint?: Point;
}

export interface OrthogonalRouteResult {
  /** 严格正交折线顶点序列 [x0,y0, x1,y1, ...] */
  points: Float32Array;
  /** 中段主干的可拖拽轴：'x' 表示竖直主干左右平移，'y' 表示水平主干上下平移 */
  trunkAxis: 'x' | 'y';
  /** 默认基准主干坐标（不含 orthoOffset），用于反向计算新 orthoOffset = dragCoord - baseTrunkCoord */
  baseTrunkCoord: number;
  /** 中段主干拖拽手柄中心 */
  handlePos: Point;
  /** 边标签建议锚点 */
  labelPos: Point;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * 90° 正交曼哈顿连线路由器（零 DOM 依赖）
 * - 自动按端点主方向选择 Z 型（横-竖-横）或 N 型（竖-横-竖）端口出线；
 * - 支持 `viaPoint` 2D 自由中继点：无论两节点是水平还是垂直分布，用户都可同时上下与左右拖拽调整走线且严格保持 90°；
 * - 支持多条平行边自动分槽（端口错位 + 中段通道错位，互不重叠）。
 */
export function routeOrthogonalEdge(
  sourceCenter: Point,
  targetCenter: Point,
  opts?: OrthogonalRouteOptions
): OrthogonalRouteResult {
  const sw = (opts?.sourceSize?.width ?? 164) * 0.5;
  const sh = (opts?.sourceSize?.height ?? 64) * 0.5;
  const tw = (opts?.targetSize?.width ?? 164) * 0.5;
  const th = (opts?.targetSize?.height ?? 64) * 0.5;

  const count = Math.max(1, opts?.slotCount ?? 1);
  const idx = clamp(opts?.slotIndex ?? 0, 0, count - 1);
  const k = idx - (count - 1) * 0.5;
  const gap = opts?.slotGap ?? 18;
  const userOffset = opts?.orthoOffset ?? 0;
  const slotShift = k * gap;
  const preferred = opts?.preferredAxis ?? 'auto';

  const dx = targetCenter.x - sourceCenter.x;
  const dy = targetCenter.y - sourceCenter.y;

  // 0. 用户自由拖拽了 2D 中继点（viaPoint）：同时支持上下与左右自由移动，严格 90° 折线，
  //    且当 viaPoint 处于默认主干范围内时保持与自动路由完全一致的出线轴向与端口，杜绝点击/初拖跳动。
  if (opts?.viaPoint) {
    const vx = opts.viaPoint.x;
    const vy = opts.viaPoint.y;

    const baseHorizontal =
      (preferred === 'x' && Math.abs(dx) > 4) ||
      (preferred === 'auto' && Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) > sw + tw + 16);
    const baseVertical =
      !baseHorizontal &&
      ((preferred === 'y' && Math.abs(dy) > 4) || (preferred === 'auto' && Math.abs(dy) > sh + th + 16));

    const cleanOrthoPoints = (rawPts: Point[]): Point[] => {
      // 对齐 < 0.5 的微小轴偏差（防止丢弃拐点后产生微斜线段）
      const snapped: Point[] = [];
      for (const pt of rawPts) {
        const prev = snapped[snapped.length - 1];
        if (!prev) {
          snapped.push({ x: pt.x, y: pt.y });
          continue;
        }
        const ax = Math.abs(pt.x - prev.x) <= 0.5 ? prev.x : pt.x;
        const ay = Math.abs(pt.y - prev.y) <= 0.5 ? prev.y : pt.y;
        if (Math.hypot(ax - prev.x, ay - prev.y) <= 0.5) continue;
        snapped.push({ x: ax, y: ay });
      }
      const clean: Point[] = [];
      for (const pt of snapped) {
        while (clean.length >= 2) {
          const p1 = clean[clean.length - 2]!;
          const p2 = clean[clean.length - 1]!;
          const isVia = Math.abs(p2.x - vx) < 0.5 && Math.abs(p2.y - vy) < 0.5;
          if (isVia) break;
          const sameX = Math.abs(p1.x - p2.x) < 0.5 && Math.abs(p2.x - pt.x) < 0.5;
          const sameY = Math.abs(p1.y - p2.y) < 0.5 && Math.abs(p2.y - pt.y) < 0.5;
          if (sameX || sameY) clean.pop();
          else break;
        }
        clean.push(pt);
      }
      return clean;
    };

    const toResult = (pts: Point[], trunkAxis: 'x' | 'y', baseTrunkCoord: number): OrthogonalRouteResult => {
      const flat = new Float32Array(pts.length * 2);
      pts.forEach((p, i) => {
        flat[i * 2] = p.x;
        flat[i * 2 + 1] = p.y;
      });
      return {
        points: flat,
        trunkAxis,
        baseTrunkCoord,
        handlePos: { x: vx, y: vy },
        labelPos: { x: vx, y: vy },
      };
    };

    // 0a. 水平主导 Z 型：仅当 viaPoint 的 y 严格在 [min(sy,ty), max(sy,ty)] 单调区间内时使用单竖直主干，
    //     否则从上下边缘绕行或使用双段平滑折线，杜绝 180° 原路折返毛刺。
    if (baseHorizontal) {
      const dir = dx >= 0 ? 1 : -1;
      const sx = sourceCenter.x + dir * sw;
      const tx = targetCenter.x - dir * tw;
      const sy = sourceCenter.y + (sh > 8 ? clamp(k * 10, -sh + 8, sh - 8) : 0);
      const ty = targetCenter.y + (th > 8 ? clamp(k * 10, -th + 8, th - 8) : 0);
      const monoMinY = Math.min(sy, ty) - 0.5;
      const monoMaxY = Math.max(sy, ty) + 0.5;
      const minXBetween = Math.min(sx, tx) - 4;
      const maxXBetween = Math.max(sx, tx) + 4;
      if (vx >= minXBetween && vx <= maxXBetween && vy >= monoMinY && vy <= monoMaxY) {
        const rawPts: Point[] = [
          { x: sx, y: sy },
          { x: vx, y: sy },
          { x: vx, y: vy },
          { x: vx, y: ty },
          { x: tx, y: ty },
        ];
        return toResult(cleanOrthoPoints(rawPts), 'x', (sx + tx) * 0.5 + slotShift);
      }
      // 超出 [min(sy, ty), max(sy, ty)] 单调区间时：若在两节点水平跨度内，从朝向 viaPoint 的上下边缘绕行；
      // 否则用左右水平出口到两段竖直臂的 U 型正交折线（零 180° 折返）。
      const sExitY = sourceCenter.y + (vy >= sourceCenter.y ? sh : -sh);
      const tEntryY = targetCenter.y + (vy >= targetCenter.y ? th : -th);
      const sExitX = sourceCenter.x + clamp(k * 12, -sw + 10, sw - 10);
      const tEntryX = targetCenter.x + clamp(k * 12, -tw + 10, tw - 10);
      const rawPts: Point[] =
        vx >= minXBetween && vx <= maxXBetween
          ? [
              { x: sExitX, y: sExitY },
              { x: sExitX, y: vy },
              { x: vx, y: vy },
              { x: tEntryX, y: vy },
              { x: tEntryX, y: tEntryY },
            ]
          : [
              { x: sx, y: sy },
              { x: (sx + vx) * 0.5, y: sy },
              { x: (sx + vx) * 0.5, y: vy },
              { x: vx, y: vy },
              { x: (vx + tx) * 0.5, y: vy },
              { x: (vx + tx) * 0.5, y: ty },
              { x: tx, y: ty },
            ];
      return toResult(cleanOrthoPoints(rawPts), 'x', (sx + tx) * 0.5 + slotShift);
    }

    // 0b. 垂直主导 N 型：仅当 viaPoint 的 x 严格在 [min(sx,tx), max(sx,tx)] 单调区间内时使用单水平主干，
    //     否则从左右边缘绕行或使用双段平滑折线，杜绝 180° 原路折返毛刺。
    if (baseVertical) {
      const dir = dy >= 0 ? 1 : -1;
      const sy = sourceCenter.y + dir * sh;
      const ty = targetCenter.y - dir * th;
      const sx = sourceCenter.x + (sw > 10 ? clamp(k * 14, -sw + 10, sw - 10) : 0);
      const tx = targetCenter.x + (tw > 10 ? clamp(k * 14, -tw + 10, tw - 10) : 0);
      const monoMinX = Math.min(sx, tx) - 0.5;
      const monoMaxX = Math.max(sx, tx) + 0.5;
      const minYBetween = Math.min(sy, ty) - 4;
      const maxYBetween = Math.max(sy, ty) + 4;
      if (vy >= minYBetween && vy <= maxYBetween && vx >= monoMinX && vx <= monoMaxX) {
        const rawPts: Point[] = [
          { x: sx, y: sy },
          { x: sx, y: vy },
          { x: vx, y: vy },
          { x: tx, y: vy },
          { x: tx, y: ty },
        ];
        return toResult(cleanOrthoPoints(rawPts), 'y', (sy + ty) * 0.5 + slotShift);
      }
      const sExitX = sourceCenter.x + (vx >= sourceCenter.x ? sw : -sw);
      const tEntryX = targetCenter.x + (vx >= targetCenter.x ? tw : -tw);
      const sExitY = sourceCenter.y + clamp(k * 10, -sh + 8, sh - 8);
      const tEntryY = targetCenter.y + clamp(k * 10, -th + 8, th - 8);
      const rawPts: Point[] =
        vy >= minYBetween && vy <= maxYBetween
          ? [
              { x: sExitX, y: sExitY },
              { x: vx, y: sExitY },
              { x: vx, y: vy },
              { x: vx, y: tEntryY },
              { x: tEntryX, y: tEntryY },
            ]
          : [
              { x: sx, y: sy },
              { x: sx, y: (sy + vy) * 0.5 },
              { x: vx, y: (sy + vy) * 0.5 },
              { x: vx, y: vy },
              { x: vx, y: (vy + ty) * 0.5 },
              { x: tx, y: (vy + ty) * 0.5 },
              { x: tx, y: ty },
            ];
      return toResult(cleanOrthoPoints(rawPts), 'y', (sy + ty) * 0.5 + slotShift);
    }

    // 0c. 近距离重叠退化：朝向 viaPoint 同侧绕行
    const sdx = vx - sourceCenter.x;
    const sdy = vy - sourceCenter.y;
    const sHorizontal = Math.abs(sdx) >= Math.abs(sdy);
    const sx = sHorizontal ? sourceCenter.x + (sdx >= 0 ? sw : -sw) : sourceCenter.x + clamp(k * 12, -sw + 10, sw - 10);
    const sy = sHorizontal ? sourceCenter.y + clamp(k * 10, -sh + 8, sh - 8) : sourceCenter.y + (sdy >= 0 ? sh : -sh);

    const tdx = vx - targetCenter.x;
    const tdy = vy - targetCenter.y;
    const tHorizontal = Math.abs(tdx) >= Math.abs(tdy);
    const tx = tHorizontal ? targetCenter.x + (tdx >= 0 ? tw : -tw) : targetCenter.x + clamp(k * 12, -tw + 10, tw - 10);
    const ty = tHorizontal ? targetCenter.y + clamp(k * 10, -th + 8, th - 8) : targetCenter.y + (tdy >= 0 ? th : -th);

    const rawPts: Point[] = [{ x: sx, y: sy }];
    if (sHorizontal) rawPts.push({ x: vx, y: sy }, { x: vx, y: vy });
    else rawPts.push({ x: sx, y: vy }, { x: vx, y: vy });
    if (tHorizontal) rawPts.push({ x: vx, y: ty }, { x: tx, y: ty });
    else rawPts.push({ x: tx, y: vy }, { x: tx, y: ty });

    return toResult(cleanOrthoPoints(rawPts), sHorizontal ? 'x' : 'y', sHorizontal ? (sx + tx) * 0.5 : (sy + ty) * 0.5);
  }

  // 1. 水平主导（或强制 preferredAxis='x'）且水平间距足够：横 - 竖 - 横 (Z 型，可左右平移)
  if (
    (preferred === 'x' && Math.abs(dx) > 4) ||
    (preferred === 'auto' && Math.abs(dx) >= Math.abs(dy) && Math.abs(dx) > sw + tw + 16)
  ) {
    const dir = dx >= 0 ? 1 : -1;
    const sx = sourceCenter.x + dir * sw;
    const tx = targetCenter.x - dir * tw;
    const sy = sourceCenter.y + (sh > 8 ? clamp(k * 10, -sh + 8, sh - 8) : 0);
    const ty = targetCenter.y + (th > 8 ? clamp(k * 10, -th + 8, th - 8) : 0);
    const baseMidX = (sx + tx) * 0.5 + slotShift;
    const midX = baseMidX + userOffset;

    return {
      points: new Float32Array([sx, sy, midX, sy, midX, ty, tx, ty]),
      trunkAxis: 'x',
      baseTrunkCoord: baseMidX,
      handlePos: { x: midX, y: (sy + ty) * 0.5 },
      labelPos: { x: midX, y: (sy + ty) * 0.5 },
    };
  }

  // 2. 垂直主导（或强制 preferredAxis='y'）且垂直间距足够：竖 - 横 - 竖 (N 型，可上下平移)
  if ((preferred === 'y' && Math.abs(dy) > 4) || (preferred === 'auto' && Math.abs(dy) > sh + th + 16)) {
    const dir = dy >= 0 ? 1 : -1;
    const sy = sourceCenter.y + dir * sh;
    const ty = targetCenter.y - dir * th;
    const sx = sourceCenter.x + (sw > 10 ? clamp(k * 14, -sw + 10, sw - 10) : 0);
    const tx = targetCenter.x + (tw > 10 ? clamp(k * 14, -tw + 10, tw - 10) : 0);
    const baseMidY = (sy + ty) * 0.5 + slotShift;
    const midY = baseMidY + userOffset;

    return {
      points: new Float32Array([sx, sy, sx, midY, tx, midY, tx, ty]),
      trunkAxis: 'y',
      baseTrunkCoord: baseMidY,
      handlePos: { x: (sx + tx) * 0.5, y: midY },
      labelPos: { x: (sx + tx) * 0.5, y: midY },
    };
  }

  // 3. 近距离重叠退化：从同侧绕行 U 型正交折线
  const sx = sourceCenter.x + sw;
  const tx = targetCenter.x + tw;
  const sy = sourceCenter.y + (sh > 8 ? clamp(k * 10, -sh + 8, sh - 8) : 0);
  const ty = targetCenter.y + (th > 8 ? clamp(k * 10, -th + 8, th - 8) : 0);
  const baseMidX = Math.max(sx, tx) + 28 + slotShift;
  const midX = baseMidX + userOffset;

  return {
    points: new Float32Array([sx, sy, midX, sy, midX, ty, tx, ty]),
    trunkAxis: 'x',
    baseTrunkCoord: baseMidX,
    handlePos: { x: midX, y: (sy + ty) * 0.5 },
    labelPos: { x: midX, y: (sy + ty) * 0.5 },
  };
}

/**
 * 将正交折线顶点转为 SVG <path d="...">（支持可选转角小圆角 cornerRadius，0 表示严格直角）
 */
export function buildOrthogonalSvgPath(points: Float32Array, cornerRadius = 6): string {
  if (points.length < 4) return '';
  const nPts = Math.floor(points.length / 2);
  if (cornerRadius <= 0 || nPts <= 2) {
    const segs: string[] = [`M ${points[0]!.toFixed(1)} ${points[1]!.toFixed(1)}`];
    for (let i = 1; i < nPts; i++) {
      segs.push(`L ${points[i * 2]!.toFixed(1)} ${points[i * 2 + 1]!.toFixed(1)}`);
    }
    return segs.join(' ');
  }

  const cmds: string[] = [`M ${points[0]!.toFixed(1)} ${points[1]!.toFixed(1)}`];
  for (let i = 1; i < nPts - 1; i++) {
    const px = points[(i - 1) * 2]!;
    const py = points[(i - 1) * 2 + 1]!;
    const cx = points[i * 2]!;
    const cy = points[i * 2 + 1]!;
    const nx = points[(i + 1) * 2]!;
    const ny = points[(i + 1) * 2 + 1]!;

    const len1 = Math.hypot(cx - px, cy - py);
    const len2 = Math.hypot(nx - cx, ny - cy);
    const r = Math.min(cornerRadius, len1 * 0.45, len2 * 0.45);
    if (r < 0.5) {
      cmds.push(`L ${cx.toFixed(1)} ${cy.toFixed(1)}`);
      continue;
    }
    const inX = cx - ((cx - px) / len1) * r;
    const inY = cy - ((cy - py) / len1) * r;
    const outX = cx + ((nx - cx) / len2) * r;
    const outY = cy + ((ny - cy) / len2) * r;
    cmds.push(`L ${inX.toFixed(1)} ${inY.toFixed(1)}`);
    cmds.push(`Q ${cx.toFixed(1)} ${cy.toFixed(1)} ${outX.toFixed(1)} ${outY.toFixed(1)}`);
  }
  cmds.push(`L ${points[(nPts - 1) * 2]!.toFixed(1)} ${points[(nPts - 1) * 2 + 1]!.toFixed(1)}`);
  return cmds.join(' ');
}
