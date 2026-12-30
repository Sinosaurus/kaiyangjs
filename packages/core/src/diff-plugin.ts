import type { NodeRecord, TopoDocument } from '../../../spec/topo-protocol';
import type { TopoPluginDefinition } from './plugin-host';
import { diffDocuments, type DiffDocumentsOptions, type DiffStatus, type TopologyDiffResult } from './diff';

export interface TopologyDiffPluginApi {
  compare(baseDoc: TopoDocument, targetDoc?: TopoDocument, opts?: DiffDocumentsOptions): TopologyDiffResult;
  getActiveDiff(): TopologyDiffResult | null;
  clear(): void;
}

interface DiffCanvas2DLike {
  save(): void;
  restore(): void;
  strokeStyle: string;
  fillStyle: string;
  lineWidth: number;
  font: string;
  textAlign: string;
  textBaseline?: string;
  globalAlpha?: number;
  lineCap?: string;
  lineJoin?: string;
  setLineDash(segments: number[]): void;
  strokeRect(x: number, y: number, w: number, h: number): void;
  fillRect(x: number, y: number, w: number, h: number): void;
  fillText(text: string, x: number, y: number): void;
  beginPath?: () => void;
  moveTo?: (x: number, y: number) => void;
  lineTo?: (x: number, y: number) => void;
  closePath?: () => void;
  arc?: (x: number, y: number, r: number, startAngle: number, endAngle: number) => void;
  roundRect?: (x: number, y: number, w: number, h: number, radii: number) => void;
  stroke?: () => void;
  fill?: () => void;
  measureText?: (text: string) => { width: number };
}

export interface DiffStatusPalette {
  stroke: string;
  halo: string;
  badgeBg: string;
  pillBg: string;
  pillText: string;
  labelColor: string;
  tag: string;
}

export interface TopologyDiffPluginOptions {
  defaultNodeWidth?: number;
  defaultNodeHeight?: number;
  /** 可选自定义各状态颜色；未指定时自动从引擎主题 token（color.level.normal / warning / critical）派生 */
  colors?: Partial<Record<DiffStatus, Partial<DiffStatusPalette>>>;
  /** 可选多语言翻译函数；未指定时自动读取 engine.i18n.t */
  t?: (key: string, params?: Record<string, string | number>) => string;
  /** 可选自定义节点变更摘要标签格式化函数 */
  formatChangedFieldsBadge?: (fields: readonly string[]) => string | null;
}

type DiffTranslateFn = (key: string, params?: Record<string, string | number>) => string;

const DEFAULT_DIFF_FALLBACK_TEXT: Record<string, string> = {
  'diff.field.position': 'Pos',
  'diff.field.label': 'Label',
  'diff.field.style': 'Style',
  'diff.field.attrs': 'Attrs',
  'diff.field.count': '{count} fields',
  'diff.command.compare': 'Compare Topology Snapshots',
  'diff.command.clear': 'Clear Topology Diff Overlay',
};

function defaultDiffTranslate(key: string, params?: Record<string, string | number>): string {
  const raw = DEFAULT_DIFF_FALLBACK_TEXT[key] ?? key;
  if (!params) return raw;
  return raw.replace(/\{([A-Za-z0-9_]+)\}/g, (_m, token: string) =>
    params[token] !== undefined ? String(params[token]) : `{${token}}`
  );
}

function summarizeChangedFieldsBadge(fields: readonly string[], tr: DiffTranslateFn): string | null {
  if (fields.length === 0 || (fields.length === 1 && fields[0] === '*')) return null;
  const hasPos = fields.includes('position');
  const hasLabel = fields.includes('label');
  const hasStyle = fields.some((f) => f.startsWith('style.'));
  const hasAttrs = fields.some((f) => f.startsWith('attrs.'));
  if (fields.length === 1) {
    if (hasPos) return tr('diff.field.position');
    if (hasLabel) return tr('diff.field.label');
    if (hasStyle) return tr('diff.field.style');
    if (hasAttrs) return tr('diff.field.attrs');
    return fields[0]!;
  }
  const tags: string[] = [];
  if (hasLabel) tags.push(tr('diff.field.label'));
  if (hasPos) tags.push(tr('diff.field.position'));
  if (hasStyle) tags.push(tr('diff.field.style'));
  if (hasAttrs) tags.push(tr('diff.field.attrs'));
  if (tags.length > 0 && tags.length <= 2) return tags.join('+');
  return tr('diff.field.count', { count: fields.length });
}

type DiffRgbaTuple = readonly [number, number, number, number];

function tupleToRgb(t: DiffRgbaTuple): string {
  const r = Math.max(0, Math.min(255, Math.round(t[0] <= 1 ? t[0] * 255 : t[0])));
  const g = Math.max(0, Math.min(255, Math.round(t[1] <= 1 ? t[1] * 255 : t[1])));
  const b = Math.max(0, Math.min(255, Math.round(t[2] <= 1 ? t[2] * 255 : t[2])));
  return `rgb(${r}, ${g}, ${b})`;
}

function tupleToRgba(t: DiffRgbaTuple, alpha: number): string {
  const r = Math.max(0, Math.min(255, Math.round(t[0] <= 1 ? t[0] * 255 : t[0])));
  const g = Math.max(0, Math.min(255, Math.round(t[1] <= 1 ? t[1] * 255 : t[1])));
  const b = Math.max(0, Math.min(255, Math.round(t[2] <= 1 ? t[2] * 255 : t[2])));
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function deriveStatusPalette(params: {
  baseColor: DiffRgbaTuple | undefined;
  surfaceColor: DiffRgbaTuple | undefined;
  textColor: DiffRgbaTuple | undefined;
  tag: string;
  isLight: boolean;
  haloAlpha: number;
  override?: Partial<DiffStatusPalette>;
}): DiffStatusPalette {
  const stroke = params.baseColor ? tupleToRgb(params.baseColor) : 'currentColor';
  const halo = params.baseColor ? tupleToRgba(params.baseColor, params.haloAlpha) : 'transparent';
  const pillBg = params.surfaceColor
    ? tupleToRgba(params.surfaceColor, params.isLight ? 0.96 : 0.92)
    : params.baseColor
      ? tupleToRgba(params.baseColor, 0.18)
      : 'transparent';
  const pillText = params.textColor ? tupleToRgb(params.textColor) : stroke;
  return {
    stroke: params.override?.stroke ?? stroke,
    halo: params.override?.halo ?? halo,
    badgeBg: params.override?.badgeBg ?? params.override?.stroke ?? stroke,
    pillBg: params.override?.pillBg ?? pillBg,
    pillText: params.override?.pillText ?? pillText,
    labelColor: params.override?.labelColor ?? params.override?.stroke ?? stroke,
    tag: params.override?.tag ?? params.tag,
  };
}

function isCircularNodeDiff(rec: NodeRecord | undefined, w: number, h: number): boolean {
  if (!rec) return false;
  if (rec.type === 'icon-label-below') return true;
  const rawR = rec.attrs?.shapeRadius;
  if (typeof rawR === 'number' && rawR >= Math.min(w, h) * 0.45) return true;
  return false;
}

function drawDiffShapeOutline(
  g: DiffCanvas2DLike,
  x: number,
  y: number,
  w: number,
  h: number,
  pad: number,
  isCircle: boolean,
  fillRgba: string | null,
  stroke: string,
  lineWidth: number,
  dashed: number[] | null
): void {
  g.strokeStyle = stroke;
  g.lineWidth = lineWidth;
  if (dashed) g.setLineDash(dashed);
  else g.setLineDash([]);

  if (isCircle && g.beginPath && g.arc && g.stroke) {
    const cx = x + w * 0.5;
    const cy = y + h * 0.5;
    const r = Math.max(w, h) * 0.5 + pad;
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    if (fillRgba && g.fill) {
      g.fillStyle = fillRgba;
      g.fill();
    }
    g.stroke();
    return;
  }

  if (g.beginPath && g.roundRect && g.stroke) {
    g.beginPath();
    g.roundRect(x - pad, y - pad, w + pad * 2, h + pad * 2, 10);
    if (fillRgba && g.fill) {
      g.fillStyle = fillRgba;
      g.fill();
    }
    g.stroke();
    return;
  }

  if (fillRgba) {
    g.fillStyle = fillRgba;
    g.fillRect(x - pad, y - pad, w + pad * 2, h + pad * 2);
  }
  g.strokeRect(x - pad, y - pad, w + pad * 2, h + pad * 2);
}

function drawDiffBadge(g: DiffCanvas2DLike, cx: number, cy: number, tag: string, bg: string): void {
  if (g.beginPath && g.arc && g.fill) {
    g.beginPath();
    g.arc(cx, cy, 9.5, 0, Math.PI * 2);
    g.fillStyle = bg;
    g.fill();
    if (g.stroke) {
      g.strokeStyle = '#FFFFFF';
      g.lineWidth = 1.6;
      g.stroke();
    }
  } else {
    g.fillStyle = bg;
    g.fillRect(cx - 9, cy - 9, 18, 18);
  }
  g.fillStyle = '#FFFFFF';
  g.font = '700 12px system-ui, -apple-system, sans-serif';
  g.textAlign = 'center';
  if ('textBaseline' in g) g.textBaseline = 'middle';
  g.fillText(tag, cx, cy + 0.5);
}

function drawDiffArrowHead(
  g: DiffCanvas2DLike,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  color: string
): void {
  if (!g.beginPath || !g.moveTo || !g.lineTo || !g.fill) return;
  const angle = Math.atan2(toY - fromY, toX - fromX);
  const len = 8;
  g.beginPath();
  g.moveTo(toX, toY);
  g.lineTo(toX - len * Math.cos(angle - Math.PI / 6), toY - len * Math.sin(angle - Math.PI / 6));
  g.lineTo(toX - len * Math.cos(angle + Math.PI / 6), toY - len * Math.sin(angle + Math.PI / 6));
  if (g.closePath) g.closePath();
  g.fillStyle = color;
  g.fill();
}

/**
 * 标准拓扑差异对比微内核插件：
 * 注册 `diff.compare` / `diff.clear` 命令，以及 `afterEdges` 连线差异层与 `afterNodes` 节点/分组差异渲染图层。
 * 支持真实节点包围盒贴合、圆形节点光环、位移幽灵轨迹与箭头、删除幽灵框、连线与分组变更标注。
 */
export function createTopologyDiffPlugin(
  options?: TopologyDiffPluginOptions
): TopoPluginDefinition<void, TopologyDiffPluginApi> {
  const defaultW = options?.defaultNodeWidth ?? 156;
  const defaultH = options?.defaultNodeHeight ?? 68;

  return {
    name: '@kaiyangjs/plugin-diff',
    version: '1.0.0',
    setup(ctx) {
      let activeDiff: TopologyDiffResult | null = null;

      type DiffEngineLike = {
        getDocument(): TopoDocument;
        theme: {
          getCurrent(): {
            colorScheme?: 'light' | 'dark';
            colors?: ReadonlyMap<string, DiffRgbaTuple>;
          };
        };
        i18n?: {
          t(key: string, params?: Record<string, string | number>): string;
        };
      };

      const getTranslate = (): DiffTranslateFn => {
        if (options?.t) return options.t;
        const engine = ctx.getEngine<DiffEngineLike>();
        if (engine?.i18n) return (key, params) => engine.i18n!.t(key, params);
        return defaultDiffTranslate;
      };

      const compare = (
        baseDoc: TopoDocument,
        targetDoc?: TopoDocument,
        opts?: DiffDocumentsOptions
      ): TopologyDiffResult => {
        const engine = ctx.getEngine<DiffEngineLike>();
        const target = targetDoc ?? engine?.getDocument();
        if (!target) {
          throw new Error('TopologyDiffPlugin: target TopoDocument is required when engine is unbound');
        }
        activeDiff = diffDocuments(baseDoc, target, opts);
        return activeDiff;
      };

      const clear = (): void => {
        activeDiff = null;
      };

      const getPalette = (engine: DiffEngineLike | null | undefined): Record<DiffStatus, DiffStatusPalette> => {
        const theme = engine?.theme?.getCurrent();
        const isLight = theme?.colorScheme === 'light';
        const colorMap = theme?.colors;
        const surfaceColor = colorMap?.get('color.node.surface');
        const textColor = colorMap?.get('color.text.primary');
        return {
          added: deriveStatusPalette({
            baseColor: colorMap?.get('color.level.normal'),
            surfaceColor,
            textColor,
            tag: '+',
            isLight,
            haloAlpha: isLight ? 0.14 : 0.16,
            override: options?.colors?.added,
          }),
          modified: deriveStatusPalette({
            baseColor: colorMap?.get('color.level.warning'),
            surfaceColor,
            textColor,
            tag: '~',
            isLight,
            haloAlpha: isLight ? 0.13 : 0.15,
            override: options?.colors?.modified,
          }),
          removed: deriveStatusPalette({
            baseColor: colorMap?.get('color.level.critical'),
            surfaceColor,
            textColor,
            tag: '-',
            isLight,
            haloAlpha: isLight ? 0.1 : 0.12,
            override: options?.colors?.removed,
          }),
        };
      };

      ctx.commands.register<
        { baseDoc: TopoDocument; targetDoc?: TopoDocument; options?: DiffDocumentsOptions },
        TopologyDiffResult
      >({
        id: 'diff.compare',
        label: getTranslate()('diff.command.compare'),
        handler: (payload) => compare(payload.baseDoc, payload.targetDoc, payload.options),
      });

      ctx.commands.register<void, void>({
        id: 'diff.clear',
        label: getTranslate()('diff.command.clear'),
        handler: () => clear(),
      });

      ctx.renderLayers.register({
        id: 'topology-diff-edges',
        stage: 'afterEdges',
        order: 90,
        render: (rawCtx, frame) => {
          if (!activeDiff || activeDiff.edges.length === 0) return;
          const g = rawCtx as DiffCanvas2DLike;
          if (!g.beginPath || !g.moveTo || !g.lineTo || !g.stroke) return;
          const engine = ctx.getEngine<DiffEngineLike>();
          const doc = engine?.getDocument();
          if (!doc) return;
          const activePos = frame.nodePositions ?? doc.views[doc.activeView]?.positions ?? {};
          const colors = getPalette(engine);

          for (const entry of activeDiff.edges) {
            const pal = colors[entry.status];
            let pts: ReadonlyArray<readonly [number, number]> | undefined = frame.edgePoints?.[entry.id];
            if (!pts || pts.length < 2) {
              if (entry.status === 'removed') {
                const sp = entry.beforeSourcePosition ?? (entry.before ? activePos[entry.before.source] : undefined);
                const tp = entry.beforeTargetPosition ?? (entry.before ? activePos[entry.before.target] : undefined);
                if (sp && tp) pts = [sp, tp];
              } else if (entry.after) {
                const sp = activePos[entry.after.source];
                const tp = activePos[entry.after.target];
                if (sp && tp) pts = [sp, tp];
              }
            }
            if (!pts || pts.length < 2) continue;

            g.save();
            g.lineCap = 'round';
            g.lineJoin = 'round';
            g.strokeStyle = pal.stroke;
            g.lineWidth = entry.status === 'removed' ? 2.6 : 5.5;
            if (entry.status === 'removed') {
              g.setLineDash([7, 5]);
              if ('globalAlpha' in g) g.globalAlpha = 0.85;
            } else {
              g.setLineDash([]);
              if ('globalAlpha' in g) g.globalAlpha = 0.36;
            }
            g.beginPath();
            g.moveTo(pts[0]![0], pts[0]![1]);
            for (let i = 1; i < pts.length; i++) {
              g.lineTo(pts[i]![0], pts[i]![1]);
            }
            g.stroke();

            if ('globalAlpha' in g) g.globalAlpha = 1;
            const midIdx = Math.floor(pts.length * 0.5);
            const mid =
              pts.length % 2 === 1
                ? pts[midIdx]!
                : [(pts[midIdx - 1]![0] + pts[midIdx]![0]) * 0.5, (pts[midIdx - 1]![1] + pts[midIdx]![1]) * 0.5];
            drawDiffBadge(g, mid[0], mid[1], pal.tag, pal.badgeBg);
            g.restore();
          }
        },
      });

      ctx.renderLayers.register({
        id: 'topology-diff-overlay',
        stage: 'afterNodes',
        order: 90,
        render: (rawCtx, frame) => {
          if (!activeDiff || activeDiff.summary.totalChanges === 0) return;
          const g = rawCtx as DiffCanvas2DLike;
          const engine = ctx.getEngine<DiffEngineLike>();
          const doc = engine?.getDocument();
          if (!doc) return;
          const activePos = frame.nodePositions ?? doc.views[doc.activeView]?.positions ?? {};
          const colors = getPalette(engine);
          const tr = getTranslate();

          // 1) 分组差异虚线框（新增 / 修改）
          if (!frame.onlyNodeIds && frame.groupBounds) {
            for (const entry of activeDiff.groups) {
              if (entry.status === 'removed') continue;
              const gb = frame.groupBounds[entry.id];
              if (!gb) continue;
              const pal = colors[entry.status];
              g.save();
              drawDiffShapeOutline(g, gb.x, gb.y, gb.width, gb.height, 4, false, null, pal.stroke, 2, [8, 5]);
              g.setLineDash([]);
              drawDiffBadge(g, gb.x + gb.width + 2, gb.y - 2, pal.tag, pal.badgeBg);
              g.restore();
            }
          }

          // 2) 节点差异（真实包围盒、圆形光环、位移轨迹幽灵框与箭头、变更摘要徽标）
          for (const entry of activeDiff.nodes) {
            if (entry.status === 'removed') {
              if (frame.onlyNodeIds) continue;
            } else {
              if (frame.excludeNodeIds?.has(entry.id)) continue;
              if (frame.onlyNodeIds && !frame.onlyNodeIds.has(entry.id)) continue;
            }
            const nodeRec = entry.after ?? entry.before;
            const liveBound = entry.status !== 'removed' ? frame.nodeBounds?.[entry.id] : undefined;
            const center = entry.status === 'removed' ? entry.beforePosition : activePos[entry.id];
            if (!liveBound && !center) continue;

            const isCircle = isCircularNodeDiff(nodeRec, liveBound?.width ?? 50, liveBound?.height ?? 50);
            const fallbackW = isCircle ? 50 : defaultW;
            const fallbackH = isCircle ? 50 : defaultH;
            const w = liveBound?.width ?? fallbackW;
            const h = liveBound?.height ?? fallbackH;
            const x = liveBound ? liveBound.x : center![0] - w * 0.5;
            const y = liveBound ? liveBound.y : center![1] - h * 0.5;
            const cx = x + w * 0.5;
            const cy = y + h * 0.5;
            const pal = colors[entry.status];
            const pad = isCircle ? 7 : 6;

            g.save();

            // 位移幽灵轮廓与指示箭头
            if (entry.status === 'modified' && entry.geometryChanged && entry.beforePosition) {
              const bx = entry.beforePosition[0];
              const by = entry.beforePosition[1];
              const dist = Math.hypot(cx - bx, cy - by);
              if (dist > 8) {
                if ('globalAlpha' in g) g.globalAlpha = 0.5;
                drawDiffShapeOutline(g, bx - w * 0.5, by - h * 0.5, w, h, 2, isCircle, null, pal.stroke, 1.6, [5, 4]);
                if (g.beginPath && g.moveTo && g.lineTo && g.stroke) {
                  const angle = Math.atan2(cy - by, cx - bx);
                  const rStart = (isCircle ? w * 0.5 : Math.min(w, h) * 0.5) + 4;
                  const rEnd = (isCircle ? w * 0.5 : Math.min(w, h) * 0.5) + pad + 4;
                  if (dist > rStart + rEnd + 6) {
                    const sx = bx + Math.cos(angle) * rStart;
                    const sy = by + Math.sin(angle) * rStart;
                    const ex = cx - Math.cos(angle) * rEnd;
                    const ey = cy - Math.sin(angle) * rEnd;
                    g.setLineDash([5, 4]);
                    g.lineWidth = 1.6;
                    g.strokeStyle = pal.stroke;
                    g.beginPath();
                    g.moveTo(sx, sy);
                    g.lineTo(ex, ey);
                    g.stroke();
                    g.setLineDash([]);
                    drawDiffArrowHead(g, sx, sy, ex, ey, pal.stroke);
                  }
                }
                if ('globalAlpha' in g) g.globalAlpha = 1;
              }
            }

            // 主高亮光环 / 幽灵轮廓
            drawDiffShapeOutline(
              g,
              x,
              y,
              w,
              h,
              pad,
              isCircle,
              pal.halo,
              pal.stroke,
              2.4,
              entry.status === 'removed' ? [6, 4] : null
            );
            g.setLineDash([]);

            // 右上角 +/~/- 徽标
            const badgeX = isCircle ? cx + (w * 0.5 + pad) * 0.72 : x + w + pad - 2;
            const badgeY = isCircle ? cy - (h * 0.5 + pad) * 0.72 : y - pad + 2;
            drawDiffBadge(g, badgeX, badgeY, pal.tag, pal.badgeBg);

            // modified 节点：在上方补充极简变更标签（自动支持 i18n 与自定义格式化）
            if (entry.status === 'modified') {
              const tagText = options?.formatChangedFieldsBadge
                ? options.formatChangedFieldsBadge(entry.changedFields)
                : summarizeChangedFieldsBadge(entry.changedFields, tr);
              if (tagText && g.measureText) {
                g.font = '600 10px system-ui, -apple-system, sans-serif';
                const tw = g.measureText(tagText).width + 10;
                const th = 16;
                const px = cx - tw * 0.5;
                const py = y - pad - th - 3;
                if (g.beginPath && g.roundRect && g.fill) {
                  g.beginPath();
                  g.roundRect(px, py, tw, th, 8);
                  g.fillStyle = pal.pillBg;
                  g.fill();
                  if (g.stroke) {
                    g.strokeStyle = pal.stroke;
                    g.lineWidth = 1;
                    g.stroke();
                  }
                } else {
                  g.fillStyle = pal.badgeBg;
                  g.fillRect(px, py, tw, th);
                }
                g.fillStyle = pal.pillText;
                g.textAlign = 'center';
                if ('textBaseline' in g) g.textBaseline = 'middle';
                g.fillText(tagText, cx, py + th * 0.5 + 0.5);
              }
            }

            // removed 节点：在幽灵框下方显示原名称
            if (entry.status === 'removed' && nodeRec?.label && g.measureText) {
              g.font = '600 11px system-ui, -apple-system, sans-serif';
              g.fillStyle = pal.labelColor;
              g.textAlign = 'center';
              if ('textBaseline' in g) g.textBaseline = 'top';
              g.fillText(nodeRec.label, cx, y + h + pad + 5);
            }

            g.restore();
          }
        },
      });

      return {
        compare,
        getActiveDiff: () => activeDiff,
        clear,
      };
    },
  };
}
