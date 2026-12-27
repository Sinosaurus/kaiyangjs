import type { MacroConstellationVisualStyle } from './canvas-types';
import { drawRoundRectPath } from './canvas-primitives';
import type { MacroClusterEntry, MacroClusterMemberDot } from './macro-constellation-types';
import { hexOrCssWithAlpha } from './macro-constellation-paint';

/** 裁剪二次贝塞尔端点到圆盘外环边缘，避免连线穿透透明气泡中心 */
export function trimQuadraticEndpointsToCircles(
  x0: number,
  y0: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  r0: number,
  r2: number
): [number, number, number, number] {
  const d0x = cx - x0;
  const d0y = cy - y0;
  const len0 = Math.hypot(d0x, d0y) || 1;
  const sx0 = x0 + (d0x / len0) * r0;
  const sy0 = y0 + (d0y / len0) * r0;

  const d2x = cx - x2;
  const d2y = cy - y2;
  const len2 = Math.hypot(d2x, d2y) || 1;
  const sx2 = x2 + (d2x / len2) * r2;
  const sy2 = y2 + (d2y / len2) * r2;

  return [sx0, sy0, sx2, sy2];
}

/** 绘制各风格专属宏观背景层（极坐标雷达网 / 微缩星云同心环 / 液态玻璃星云光雾 / 2.5D 等距区域底台） */
export function drawMacroStyleBackdrop(params: {
  ctx: CanvasRenderingContext2D;
  style: MacroConstellationVisualStyle;
  cssW: number;
  cssH: number;
  gcx: number;
  gcy: number;
  clusterMix: number;
  isLightTheme: boolean;
  clusters: readonly MacroClusterEntry[];
  screenPosByCluster: ReadonlyMap<string, { sx: number; sy: number; r: number }>;
  clusterColorMap: ReadonlyMap<string, string>;
}): void {
  const { ctx, style, cssW, cssH, gcx, gcy, clusterMix, isLightTheme, clusters, screenPosByCluster, clusterColorMap } =
    params;
  if (clusterMix <= 0.05) return;

  ctx.save();
  const alpha = Math.min(1, clusterMix);

  if (style === 'observatory') {
    // 方案二：深空雷达极坐标同心圆 + 30° 辐射线 + 角度刻度
    const maxR = Math.hypot(Math.max(gcx, cssW - gcx), Math.max(gcy, cssH - gcy));
    const ringStep = Math.max(90, Math.min(180, Math.min(cssW, cssH) * 0.22));
    ctx.strokeStyle = isLightTheme
      ? `rgba(15, 23, 42, ${(0.06 * alpha).toFixed(3)})`
      : `rgba(148, 163, 184, ${(0.11 * alpha).toFixed(3)})`;
    ctx.lineWidth = 1;
    for (let r = ringStep; r < maxR; r += ringStep) {
      ctx.beginPath();
      ctx.arc(gcx, gcy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.strokeStyle = isLightTheme
      ? `rgba(15, 23, 42, ${(0.045 * alpha).toFixed(3)})`
      : `rgba(148, 163, 184, ${(0.075 * alpha).toFixed(3)})`;
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      ctx.beginPath();
      ctx.moveTo(gcx, gcy);
      ctx.lineTo(gcx + Math.cos(rad) * maxR, gcy + Math.sin(rad) * maxR);
      ctx.stroke();
    }
    const tickR = Math.min(cssW, cssH) * 0.42;
    ctx.fillStyle = isLightTheme
      ? `rgba(71, 85, 105, ${(0.45 * alpha).toFixed(3)})`
      : `rgba(148, 163, 184, ${(0.45 * alpha).toFixed(3)})`;
    ctx.font = '500 10px ui-monospace, SFMono-Regular, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let deg = 0; deg < 360; deg += 30) {
      const rad = (deg * Math.PI) / 180;
      const tx = gcx + Math.cos(rad) * tickR;
      const ty = gcy + Math.sin(rad) * tickR;
      if (tx > 24 && tx < cssW - 24 && ty > 24 && ty < cssH - 24) {
        ctx.fillText(`${deg}°`, tx, ty);
      }
    }
  } else if (style === 'micro-constellation') {
    // 方案三：轻盈同心轨道参考环
    const ringStep = Math.max(100, Math.min(cssW, cssH) * 0.24);
    const maxR = Math.hypot(cssW, cssH) * 0.6;
    ctx.strokeStyle = isLightTheme
      ? `rgba(148, 163, 184, ${(0.18 * alpha).toFixed(3)})`
      : `rgba(148, 163, 184, ${(0.12 * alpha).toFixed(3)})`;
    ctx.lineWidth = 1;
    for (let r = ringStep; r < maxR; r += ringStep) {
      ctx.beginPath();
      ctx.arc(gcx, gcy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (style === 'nebula-glass') {
    // 方案六：深空液态星云光雾 + 极坐标弱环 + 细微星尘
    const ringStep = Math.max(110, Math.min(cssW, cssH) * 0.26);
    const maxR = Math.hypot(cssW, cssH) * 0.62;
    ctx.strokeStyle = isLightTheme
      ? `rgba(99, 102, 241, ${(0.08 * alpha).toFixed(3)})`
      : `rgba(129, 140, 248, ${(0.11 * alpha).toFixed(3)})`;
    ctx.lineWidth = 1;
    for (let r = ringStep; r < maxR; r += ringStep) {
      ctx.beginPath();
      ctx.arc(gcx, gcy, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    // 星云柔和云团
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i]!;
      const sp = screenPosByCluster.get(c.id);
      if (!sp) continue;
      const nebR = Math.max(110, sp.r * 3.6);
      const col = c.alertCount > 0 ? '#F43F5E' : (clusterColorMap.get(c.id) ?? '#6366F1');
      const grad = ctx.createRadialGradient(sp.sx, sp.sy, nebR * 0.08, sp.sx, sp.sy, nebR);
      grad.addColorStop(0, hexOrCssWithAlpha(col, (isLightTheme ? 0.1 : 0.19) * alpha));
      grad.addColorStop(0.48, hexOrCssWithAlpha('#6366F1', (isLightTheme ? 0.04 : 0.08) * alpha));
      grad.addColorStop(1, hexOrCssWithAlpha(col, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(sp.sx, sp.sy, nebR, 0, Math.PI * 2);
      ctx.fill();
    }
    // 确定性星尘点（零每帧随机抖动）
    ctx.fillStyle = isLightTheme
      ? `rgba(99, 102, 241, ${(0.16 * alpha).toFixed(3)})`
      : `rgba(226, 232, 240, ${(0.28 * alpha).toFixed(3)})`;
    for (let i = 0; i < 42; i++) {
      const sx = ((i * 197.3 + 43) % 1000) * 0.001 * cssW;
      const sy = ((i * 313.7 + 89) % 1000) * 0.001 * cssH;
      const sr = i % 5 === 0 ? 1.4 : 0.85;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'isometric-25d') {
    // 方案四：2.5D 等距区域底台（为每个星团群落铺设轻盈的立体倾斜托盘）
    for (let i = 0; i < clusters.length; i++) {
      const c = clusters[i]!;
      const sp = screenPosByCluster.get(c.id);
      if (!sp) continue;
      if (sp.sx < -160 || sp.sx > cssW + 160 || sp.sy < -160 || sp.sy > cssH + 160) continue;
      const padRx = sp.r * 1.9;
      const padRy = sp.r * 1.12;
      const col = c.alertCount > 0 ? '#EF4444' : (clusterColorMap.get(c.id) ?? '#3B82F6');
      ctx.save();
      ctx.globalAlpha = alpha * (isLightTheme ? 0.55 : 0.42);
      // 柔和地面托盘投影
      ctx.fillStyle = isLightTheme ? 'rgba(148, 163, 184, 0.12)' : 'rgba(2, 6, 23, 0.45)';
      ctx.beginPath();
      ctx.ellipse(sp.sx, sp.sy + 11, padRx, padRy, 0, 0, Math.PI * 2);
      ctx.fill();
      // 玻璃区域垫层
      ctx.fillStyle = isLightTheme ? 'rgba(255, 255, 255, 0.72)' : 'rgba(30, 41, 59, 0.52)';
      ctx.strokeStyle = hexOrCssWithAlpha(col, isLightTheme ? 0.28 : 0.36);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(sp.sx, sp.sy + 4, padRx, padRy, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();
}

/** 绘制星团内部的微缩节点点阵（方案三高密点阵 + 内部微连线；方案一/六柔和背景微星纹理） */
export function drawClusterInnerConstellation(params: {
  ctx: CanvasRenderingContext2D;
  style: MacroConstellationVisualStyle;
  sx: number;
  sy: number;
  r: number;
  dots: readonly MacroClusterMemberDot[] | undefined;
  orbColor: string;
  isLightTheme: boolean;
}): void {
  const { ctx, style, sx, sy, r, dots, orbColor, isLightTheme } = params;
  if (!dots || dots.length === 0) return;

  const innerR = r * (style === 'micro-constellation' ? 0.82 : 0.74);

  ctx.save();
  if (style === 'micro-constellation') {
    // 方案三：清晰微缩内部连接网 + 彩色真实成员节点点阵
    const linkLimit = Math.min(dots.length, 28);
    ctx.strokeStyle = isLightTheme ? 'rgba(100, 116, 139, 0.16)' : 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    for (let i = 0; i < linkLimit; i++) {
      const a = dots[i]!;
      const b = dots[(i + 1) % linkLimit]!;
      const c = dots[(i + 3) % linkLimit]!;
      ctx.moveTo(sx + a.nx * innerR, sy + a.ny * innerR);
      ctx.lineTo(sx + b.nx * innerR, sy + b.ny * innerR);
      if (i % 2 === 0) {
        ctx.moveTo(sx + a.nx * innerR, sy + a.ny * innerR);
        ctx.lineTo(sx + c.nx * innerR, sy + c.ny * innerR);
      }
    }
    ctx.stroke();

    const dotR = dots.length > 50 ? 1.9 : dots.length > 20 ? 2.4 : 3.0;
    for (let i = 0; i < dots.length; i++) {
      const d = dots[i]!;
      const dx = sx + d.nx * innerR;
      const dy = sy + d.ny * innerR;
      ctx.fillStyle =
        d.status === 'critical'
          ? '#EF4444'
          : d.status === 'warn'
            ? '#F59E0B'
            : i % 4 === 0
              ? orbColor
              : isLightTheme
                ? '#3B82F6'
                : '#60A5FA';
      ctx.beginPath();
      ctx.arc(dx, dy, d.status !== 'ok' ? dotR + 0.9 : dotR, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // 方案一（orbital）/ 方案二（observatory）/ 方案六（nebula-glass）：极淡背景微星点纹理，增强星团内部层次感但不抢数字焦点
    const limit = Math.min(dots.length, 22);
    ctx.strokeStyle = isLightTheme ? hexOrCssWithAlpha(orbColor, 0.08) : hexOrCssWithAlpha('#94A3B8', 0.11);
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    for (let i = 0; i < limit; i++) {
      const a = dots[i]!;
      const b = dots[(i + 2) % limit]!;
      ctx.moveTo(sx + a.nx * innerR, sy + a.ny * innerR);
      ctx.lineTo(sx + b.nx * innerR, sy + b.ny * innerR);
    }
    ctx.stroke();

    for (let i = 0; i < limit; i++) {
      const d = dots[i]!;
      ctx.fillStyle =
        d.status === 'critical'
          ? hexOrCssWithAlpha('#EF4444', 0.55)
          : d.status === 'warn'
            ? hexOrCssWithAlpha('#F59E0B', 0.5)
            : isLightTheme
              ? hexOrCssWithAlpha(orbColor, 0.2)
              : hexOrCssWithAlpha('#E2E8F0', 0.28);
      ctx.beginPath();
      ctx.arc(sx + d.nx * innerR, sy + d.ny * innerR, 1.35, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

/** 方案二（深空指挥台）专属：聚焦星团四角雷达准星框 */
export function drawObservatoryTargetBrackets(
  ctx: CanvasRenderingContext2D,
  sx: number,
  sy: number,
  r: number,
  color: string
): void {
  const half = r + 9;
  const arm = 8;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.8;
  ctx.lineCap = 'square';
  ctx.beginPath();
  // Top-left
  ctx.moveTo(sx - half, sy - half + arm);
  ctx.lineTo(sx - half, sy - half);
  ctx.lineTo(sx - half + arm, sy - half);
  // Top-right
  ctx.moveTo(sx + half - arm, sy - half);
  ctx.lineTo(sx + half, sy - half);
  ctx.lineTo(sx + half, sy - half + arm);
  // Bottom-right
  ctx.moveTo(sx + half, sy + half - arm);
  ctx.lineTo(sx + half, sy + half);
  ctx.lineTo(sx + half - arm, sy + half);
  // Bottom-left
  ctx.moveTo(sx - half + arm, sy + half);
  ctx.lineTo(sx - half, sy + half);
  ctx.lineTo(sx - half, sy + half - arm);
  ctx.stroke();
  ctx.restore();
}

/** 方案四（2.5D 等距分层）专属：升空垂直红色故障信标 */
export function drawIsometricFaultBeacon(params: {
  ctx: CanvasRenderingContext2D;
  sx: number;
  sy: number;
  r: number;
  alertCount: number;
  pulse: number;
  isLightTheme: boolean;
}): { x: number; y: number; w: number; h: number } {
  const { ctx, sx, sy, r, alertCount, pulse, isLightTheme } = params;
  const stemTopY = sy - r - 28;
  const text = `! ${alertCount}`;
  ctx.save();
  ctx.font = '700 10px ui-monospace, SFMono-Regular, system-ui, sans-serif';
  const pw = Math.max(30, Math.ceil(ctx.measureText(text).width) + 14);
  const ph = 18;
  const bx = sx - pw * 0.5;
  const by = stemTopY - ph;

  // 垂直发光细杆
  const stemGrad = ctx.createLinearGradient(sx, sy - r * 0.3, sx, stemTopY);
  stemGrad.addColorStop(0, 'rgba(239, 68, 68, 0.25)');
  stemGrad.addColorStop(1, 'rgba(239, 68, 68, 0.95)');
  ctx.strokeStyle = stemGrad;
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(sx, sy - r * 0.35);
  ctx.lineTo(sx, stemTopY);
  ctx.stroke();

  // 底部锚点小光斑
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(sx, sy - r * 0.35, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // 顶部脉冲光晕
  ctx.fillStyle = hexOrCssWithAlpha('#EF4444', 0.16 + pulse * 0.12);
  drawRoundRectPath(ctx, { x: bx - 4, y: by - 4, width: pw + 8, height: ph + 8 }, 12);
  ctx.fill();

  // 顶部胶囊信标
  ctx.fillStyle = isLightTheme ? 'rgba(255, 241, 242, 0.96)' : 'rgba(69, 10, 10, 0.92)';
  ctx.strokeStyle = '#EF4444';
  ctx.lineWidth = 1.4;
  drawRoundRectPath(ctx, { x: bx, y: by, width: pw, height: ph }, 9);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = isLightTheme ? '#DC2626' : '#FCA5A5';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, sx, by + ph * 0.52);
  ctx.restore();

  return { x: bx - 4, y: by - 4, w: pw + 8, h: ph + 8 };
}
