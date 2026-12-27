<script setup lang="ts">
import { createTopoEngine } from '@kaiyangjs/core';

import { useDemoTheme } from './_theme-helper';
import { computed, ref, shallowRef, onMounted, onBeforeUnmount, watch } from 'vue';
import {
  TOPO_PROTOCOL_VERSION,
  VIEW_KEY_NONE,
  type EdgeRecord,
  type ElementId,
  type GroupRecord,
  type NodeRecord,
  type TopoDocument,
  type Vec2,
  type ViewportState,
} from '@kaiyangjs/core';
import { DEFAULT_LOD_THRESHOLDS } from '@kaiyangjs/scene';
import {
  createTopoCanvas,
  type TopoCanvasInstance,
  DEFAULT_VIEW_3D_CONFIG,
  type DrillDownExternalMode,
  type DrillDownOptions,
  type MacroConstellationConfig,
  type MacroConstellationVisualStyle,
  type ViewMode,
} from '@kaiyangjs/canvas';
import { itNetPack } from '@kaiyangjs/preset-itnet';

const { topoTheme, topoLocale } = useDemoTheme();

interface StylePresetMeta {
  id: MacroConstellationVisualStyle;
  label: string;
  tag: string;
  theme: 'light' | 'dark';
  viewMode: ViewMode;
  desc: string;
}

const STYLE_PRESETS: readonly StylePresetMeta[] = [
  {
    id: 'orbital',
    label: '方案一 · 轨道星环',
    tag: '默认',
    theme: 'light',
    viewMode: '2d',
    desc: '浅色极简磨砂气泡 + 分段健康比例环 + 柔和吸附光弧',
  },
  {
    id: 'observatory',
    label: '方案二 · 深空指挥台',
    tag: '暗黑',
    theme: 'dark',
    viewMode: '2d',
    desc: '深空极坐标雷达网 + 霓虹星环 + 聚焦准星框与故障波纹',
  },
  {
    id: 'micro-constellation',
    label: '方案三 · 微缩星云',
    tag: '点阵',
    theme: 'light',
    viewMode: '2d',
    desc: '圆盘内直接呈现真实成员微缩点阵与内部连接，消除“有线无点”违和感',
  },
  {
    id: 'isometric-25d',
    label: '方案四 · 2.5D 等距分层',
    tag: '2.5D',
    theme: 'light',
    viewMode: '2.5d',
    desc: '立体悬浮圆盘 + 区域垫层 + 垂直故障信标 + 空中飞弧',
  },
  {
    id: 'nebula-glass',
    label: '方案六 · 液态玻璃星云',
    tag: '星云',
    theme: 'dark',
    viewMode: '2d',
    desc: '深空星云光雾 + 磨砂高光玻璃球体 + 光学弥散流光弧线',
  },
];

function buildConstellationDoc(): { doc: TopoDocument; alertIds: string[] } {
  // 分组节点数量跨度极大（8 节点极小高外联簇 ~ 220 节点超大高内联簇），并内置热点高连线节点
  const clusters = [
    { id: 'mc-g0', label: 'AWS API Gateway', cx: 0, cy: 0, count: 8, color: '#0D9488', hotspots: 0 },
    { id: 'mc-g1', label: 'AWS us-east-1 VPC', cx: 2650, cy: -160, count: 96, color: '#0284C7', hotspots: 2 },
    { id: 'mc-g2', label: 'AWS EKS 支付集群', cx: 5600, cy: 60, count: 220, color: '#059669', hotspots: 3 },
    { id: 'mc-g3', label: 'AWS us-west-2 Transit GW', cx: 360, cy: 2300, count: 22, color: '#6366F1', hotspots: 0 },
    { id: 'mc-g4', label: 'AWS Aurora 主库群', cx: 2800, cy: 2350, count: 140, color: '#7C3AED', hotspots: 2 },
    { id: 'mc-g5', label: 'AWS ap-southeast-1 灾备', cx: 5650, cy: 2400, count: 38, color: '#2563EB', hotspots: 0 },
  ];
  const groups: GroupRecord[] = [];
  const nodes: NodeRecord[] = [];
  const edges: EdgeRecord[] = [];
  const positions: Record<string, Vec2> = {};
  const overrides: TopoDocument['styles']['overrides'] = {};
  const hubs: string[] = [];
  const memberIds: string[][] = [];
  const alertIds: string[] = [];
  let eSeq = 1;

  clusters.forEach((c, cIdx) => {
    groups.push({
      id: c.id,
      parentId: null,
      label: c.label,
      type: 'default-group',
      attrs: {},
      expandPolicy: { mode: 'manual', expandPx: 480, collapsePx: 320, manualStickiness: 'ancestor-collapse' },
      aggregateEdges: 'merge-by-type',
      emptyPolicy: 'keep',
      zIndex: cIdx + 1,
    });
    overrides[c.id] = { stroke: { literal: c.color } };

    const memberCount = Math.max(1, c.count - 1);
    const cellW = 195;
    const cellH = 105;
    const idealCols = Math.sqrt(memberCount * (cellH / cellW));
    const loCols = Math.max(1, Math.min(memberCount, Math.floor(idealCols)));
    const hiCols = Math.max(1, Math.min(memberCount, Math.ceil(idealCols)));
    const loRatio = Math.max(
      (loCols * cellW) / (Math.ceil(memberCount / loCols) * cellH),
      (Math.ceil(memberCount / loCols) * cellH) / (loCols * cellW)
    );
    const hiRatio = Math.max(
      (hiCols * cellW) / (Math.ceil(memberCount / hiCols) * cellH),
      (Math.ceil(memberCount / hiCols) * cellH) / (hiCols * cellW)
    );
    const cols = hiRatio <= loRatio + 1e-6 ? hiCols : loCols;
    const ids: string[] = [];
    for (let i = 0; i < c.count; i++) {
      const id = `mc-n-${cIdx}-${i}`;
      ids.push(id);
      const isHub = i === 0;
      const isHotspot = !isHub && c.hotspots > 0 && i <= c.hotspots;
      const isCrit = !isHub && !isHotspot && i === Math.min(3, c.count - 1) && (cIdx === 0 || cIdx === 2 || cIdx === 4);
      const isWarn = !isHub && !isCrit && !isHotspot && i === Math.min(6, c.count - 1) && cIdx % 2 === 1;
      if (isCrit) alertIds.push(id);

      const row = Math.floor((i - 1) / cols);
      const col = (i - 1) % cols;
      positions[id] = isHub ? [c.cx, c.cy - 220] : [c.cx - ((cols - 1) * 195) / 2 + col * 195, c.cy - 90 + row * 105];

      nodes.push({
        id,
        type: 'device-card',
        label: isCrit
          ? `${c.label}·故障-${i}`
          : isWarn
            ? `${c.label}·告警-${i}`
            : isHub
              ? `${c.label}·核心`
              : isHotspot
                ? `${c.label}·热点汇聚-${i}`
                : `N-${cIdx + 1}-${i}`,
        groupId: c.id,
        attrs: {
          deviceType: isHub || isHotspot ? 'router' : i % 3 === 0 ? 'switch' : 'server',
          status: isCrit ? 'down' : isWarn ? 'degraded' : 'up',
          severity: isCrit ? 'critical' : isWarn ? 'warning' : 'normal',
          alarmCount: isCrit ? 2 : 0,
          isHub: isHub || isHotspot,
          mgmtIp: `10.${10 + cIdx}.0.${i + 1}`,
        },
      });
      if (!isHub) {
        const mIdx = i - 1;
        const parentIdx = mIdx < cols ? 0 : 1 + (mIdx % cols);
        edges.push({
          id: `mc-e-${eSeq++}`,
          type: 'physical-link',
          source: ids[parentIdx]!,
          target: id,
          directed: false,
          attrs: {},
        });
      }
    }

    // 大簇内热点节点高扇出连线（每热点 35~48 条）
    if (c.hotspots > 0 && ids.length > 20) {
      const fanout = Math.min(48, Math.floor(ids.length * 0.25));
      for (let h = 1; h <= c.hotspots; h++) {
        const hotId = ids[h]!;
        const step = Math.max(2, Math.floor((ids.length - c.hotspots - 2) / fanout));
        for (let k = 0; k < fanout; k++) {
          const targetIdx = c.hotspots + 1 + ((k * step + h * 3) % (ids.length - c.hotspots - 1));
          const targetId = ids[targetIdx];
          if (!targetId || targetId === hotId) continue;
          edges.push({
            id: `mc-e-${eSeq++}`,
            type: k % 3 === 0 ? 'physical-link' : 'logical-link',
            source: hotId,
            target: targetId,
            directed: false,
            attrs: {},
          });
        }
      }
    }

    hubs.push(ids[0]!);
    memberIds.push(ids);
  });

  // 常规跨簇链路 + 极小簇 mc-g0（8 节点）对外扇出 40 条跨簇连线
  const pairs: Array<[number, number, number]> = [
    [0, 1, 8],
    [0, 2, 8],
    [0, 3, 8],
    [0, 4, 8],
    [0, 5, 8],
    [1, 2, 6],
    [1, 4, 6],
    [2, 5, 5],
    [3, 4, 5],
    [4, 5, 5],
    [2, 4, 6],
  ];
  for (const [a, b, count] of pairs) {
    edges.push({
      id: `mc-e-${eSeq++}`,
      type: 'physical-link',
      source: hubs[a]!,
      target: hubs[b]!,
      directed: true,
      attrs: {},
    });
    const listA = memberIds[a]!;
    const listB = memberIds[b]!;
    for (let k = 1; k <= count; k++) {
      edges.push({
        id: `mc-e-${eSeq++}`,
        type: 'logical-link',
        source: listA[k % listA.length]!,
        target: listB[(k * 3) % listB.length]!,
        directed: false,
        attrs: {},
      });
    }
  }

  return {
    alertIds,
    doc: {
      protocolVersion: TOPO_PROTOCOL_VERSION,
      id: 'doc-macro-demo',
      meta: {
        title: '宏观星图演示（5 种视觉方案对比）',
        createdAt: '2026-12-22T00:00:00Z',
        updatedAt: '2026-12-27T00:00:00Z',
        domainPacks: [{ name: itNetPack.name, version: itNetPack.version }],
        revision: 1,
      },
      graph: { attrsPolicy: 'external', nodes, edges },
      groups,
      zoneDimensions: [],
      activeView: VIEW_KEY_NONE,
      views: {
        [VIEW_KEY_NONE]: {
          viewKey: VIEW_KEY_NONE,
          positions,
          pinned: {},
          edgeRoutes: {},
          layoutSpec: {
            root: { algorithm: 'grid' },
            incremental: {
              neighborhoodHops: 1,
              maxDisplacement: 120,
              stability: 0.85,
              fullRelayoutRatio: 0.3,
              compactOnRemove: false,
            },
          },
          layoutSeed: 42,
          settings: {
            crossZoneGroup: 'fragment',
            zoneDropPolicy: 'clamp',
            autoPinOnDrag: false,
            snapToGrid: false,
            gridSize: 10,
            maxParallelEdges: 4,
          },
        },
      },
      styles: {
        classes: [],
        encodings: itNetPack.encodings ? [...itNetPack.encodings] : [],
        classAssignments: {},
        overrides,
      },
      theme: { themeId: 'light', densityId: 'comfortable', overridePolicy: 'auto-contrast' },
    },
  };
}

const built = buildConstellationDoc();
const doc = shallowRef<TopoDocument>(built.doc);
const topoRef = ref<TopoCanvasInstance | null>(null);
const enabled = ref(true);
/** 默认采用方案一（轨道星环） */
const visualStyle = ref<MacroConstellationVisualStyle>('orbital');
const viewMode = ref<ViewMode>('2d');
const lodLevel = ref(0);
const zoom = ref(0.2);
const drillDownGroupId = ref<ElementId | null>(null);
const drillDownOptions = ref<DrillDownOptions>({
  externalMode: 'aggregate',
  maxStubsPerSide: 4,
  denseEdgeThreshold: 80,
  denseEdgeMinAlpha: 0.22,
  intraEdgeBundleStrength: 0,
  fitExcludeExternalStubs: true,
});
let alertCursor = 0;

const activePreset = computed(() => STYLE_PRESETS.find((p) => p.id === visualStyle.value) ?? STYLE_PRESETS[0]!);

const effectiveTheme = computed<'light' | 'dark'>(() => activePreset.value.theme || topoTheme.value);

const macroConfig = computed<boolean | MacroConstellationConfig>(() => {
  if (!enabled.value) return false;
  return {
    enabled: true,
    visualStyle: visualStyle.value,
  };
});

function selectPreset(preset: StylePresetMeta) {
  visualStyle.value = preset.id;
  viewMode.value = preset.viewMode;
  enabled.value = true;
}

function onViewportChange(vp: ViewportState) {
  zoom.value = vp.zoom;
  lodLevel.value = vp.lodLevel;
}

function jumpTier(tier: 'L0' | 'L1' | 'L2' | 'L3') {
  const z = tier === 'L0' ? 0.14 : tier === 'L1' ? 0.42 : tier === 'L2' ? 0.72 : 1.08;
  canvasRef.value?.setViewport({ zoom: z });
}

function focusNextAlert() {
  const id = built.alertIds[alertCursor % built.alertIds.length];
  alertCursor += 1;
  if (!id) return;
  canvasRef.value?.fitView();
  canvasRef.value?.fitView();
}

function setExternalMode(mode: DrillDownExternalMode) {
  drillDownOptions.value = { ...drillDownOptions.value, externalMode: mode };
}

function setBundleStrength(strength: number) {
  drillDownOptions.value = { ...drillDownOptions.value, intraEdgeBundleStrength: strength };
}

function toggleDenseFade() {
  const cur = drillDownOptions.value.denseEdgeThreshold ?? 80;
  drillDownOptions.value = { ...drillDownOptions.value, denseEdgeThreshold: cur > 0 ? 0 : 80 };
}

const stageRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<TopoCanvasInstance | null>(null);
let canvas: TopoCanvasInstance | null = null;

onMounted(() => {
  if (!stageRef.value) return;
  const engine = createTopoEngine({ domainPacks: [itNetPack] });
  canvas = createTopoCanvas(stageRef.value, {
    engine,
    theme: effectiveTheme.value,
    locale: topoLocale.value,
    document: doc.value,
    minZoom: 0.04,
    lodThresholds: DEFAULT_LOD_THRESHOLDS,
    macroConstellation: macroConfig.value,
    viewMode: viewMode.value,
    view3D: DEFAULT_VIEW_3D_CONFIG,
    autoFit: true,
    onViewportChange: (vp) => onViewportChange(vp),
  });
  canvasRef.value = canvas;
  topoRef.value = canvas;
});

onBeforeUnmount(() => {
  const eng = canvas?.engine;
  canvas?.dispose();
  canvas = null;
  canvasRef.value = null;
  eng?.dispose();
});

watch(effectiveTheme, (v) => canvas?.update({ theme: v }), { deep: false });
watch(topoLocale, (v) => canvas?.update({ locale: v }), { deep: false });
watch(doc, (v) => canvas?.update({ document: v }), { deep: false });
watch(
  () => 0.04,
  (v) => canvas?.update({ minZoom: v }),
  { deep: false }
);
watch(
  () => DEFAULT_LOD_THRESHOLDS,
  (v) => canvas?.update({ lodThresholds: v }),
  { deep: false }
);
watch(macroConfig, (v) => canvas?.update({ macroConstellation: v }), { deep: false });
watch(viewMode, (v) => canvas?.update({ viewMode: v }), { deep: false });
watch(
  () => DEFAULT_VIEW_3D_CONFIG,
  (v) => canvas?.update({ view3D: v }),
  { deep: false }
);
</script>

<template>
  <div class="mc-demo">
    <div class="bar preset-bar">
      <span class="sub-label">视觉方案：</span>
      <button
        v-for="p in STYLE_PRESETS"
        :key="p.id"
        class="demo-btn preset-btn"
        :class="{ active: visualStyle === p.id }"
        :title="p.desc"
        @click="selectPreset(p)"
      >
        {{ p.label }}
        <span class="preset-tag">{{ p.tag }}</span>
      </button>
    </div>
    <div class="bar">
      <button class="demo-btn" :class="{ active: enabled }" @click="enabled = !enabled">
        {{ enabled ? '宏观星图：开' : '宏观星图：关' }}
      </button>
      <span class="sep">|</span>
      <button v-for="tier in ['L0', 'L1', 'L2', 'L3'] as const" :key="tier" class="demo-btn" @click="jumpTier(tier)">
        {{ tier }}
      </button>
      <button class="demo-btn" @click="focusNextAlert">定位故障</button>
      <button
        class="demo-btn"
        @click="
          topoRef?.fitView();
          canvasRef?.fitView({ animate: true });
        "
      >
        全景
      </button>
      <span class="sep">|</span>
      <button class="demo-btn" :class="{ active: drillDownGroupId === 'mc-g0' }" @click="topoRef?.fitView()">
        下钻小簇(8点·高外联)
      </button>
      <button class="demo-btn" :class="{ active: drillDownGroupId === 'mc-g2' }" @click="topoRef?.fitView()">
        下钻大簇(220点·热点)
      </button>
      <span class="meta">LOD: <strong>L{{ lodLevel }}</strong> · 缩放: {{ Math.round(zoom * 100) }}%</span>
    </div>
    <div v-if="drillDownGroupId" class="bar sub-bar">
      <span class="sub-label">外部跨界边：</span>
      <button
        v-for="m in ['aggregate', 'hidden', 'direct'] as DrillDownExternalMode[]"
        :key="m"
        class="demo-btn"
        :class="{ active: (drillDownOptions.externalMode ?? 'aggregate') === m }"
        @click="setExternalMode(m)"
      >
        {{ m === 'aggregate' ? '聚合主干(默认)' : m === 'hidden' ? '完全隐藏' : '原始直连(对比)' }}
      </button>
      <span class="sep">|</span>
      <span class="sub-label">组内边捆绑：</span>
      <button
        v-for="s in [0, 0.45, 0.7]"
        :key="s"
        class="demo-btn"
        :class="{ active: Math.abs((drillDownOptions.intraEdgeBundleStrength ?? 0) - s) < 0.01 }"
        @click="setBundleStrength(s)"
      >
        {{ s === 0 ? '关' : s === 0.45 ? '中(0.45)' : '强(0.7)' }}
      </button>
      <span class="sep">|</span>
      <button
        class="demo-btn"
        :class="{ active: (drillDownOptions.denseEdgeThreshold ?? 80) > 0 }"
        @click="toggleDenseFade"
      >
        高密淡化：{{ (drillDownOptions.denseEdgeThreshold ?? 80) > 0 ? '开' : '关' }}
      </button>
    </div>
    <div class="stage" :class="{ 'is-dark-stage': effectiveTheme === 'dark' }">
      <div ref="stageRef" class="ky-canvas-stage" />
      <div class="preset-hint" :class="{ 'is-dark': effectiveTheme === 'dark' }">
        <strong>{{ activePreset.label }}</strong> · {{ activePreset.desc }}
      </div>
    </div>
  </div>
</template>

<style scoped>
.mc-demo {
  display: flex;
  flex-direction: column;
  height: 580px;
  border: 1px solid var(--tk-demo-border);
  border-radius: 8px;
  overflow: hidden;
}
.bar {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  align-items: center;
  padding: 8px 12px;
  padding-right: 84px;
  background: var(--tk-demo-bar-bg);
}
.preset-bar {
  border-bottom: 1px solid var(--tk-demo-border);
}
.sub-bar {
  border-top: 1px solid var(--tk-demo-border);
  padding: 6px 12px;
}
.sub-label {
  font-size: 12px;
  color: var(--tk-demo-muted);
}
.demo-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 6px;
  border: 1px solid var(--tk-demo-btn-border);
  background: var(--tk-demo-btn-bg);
  color: var(--tk-demo-text);
  cursor: pointer;
  font-size: 12px;
}
.demo-btn.active {
  border-color: #0284c7;
  background: #0284c7;
  color: #fff;
}
.preset-tag {
  font-size: 10px;
  padding: 0 4px;
  border-radius: 4px;
  background: rgba(148, 163, 184, 0.2);
}
.demo-btn.active .preset-tag {
  background: rgba(255, 255, 255, 0.24);
}
.sep {
  color: var(--tk-demo-muted);
  opacity: 0.4;
}
.meta {
  margin-left: auto;
  font-size: 12px;
  color: var(--tk-demo-muted);
}
.meta strong {
  color: #0284c7;
}
.stage {
  position: relative;
  flex: 1;
  min-height: 0;
}
.stage.is-dark-stage {
  background: #090e1a;
}
.preset-hint {
  position: absolute;
  left: 12px;
  bottom: 12px;
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 11.5px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.3);
  color: #334155;
  backdrop-filter: blur(8px);
  pointer-events: none;
}
.preset-hint.is-dark {
  background: rgba(15, 23, 42, 0.85);
  border-color: rgba(148, 163, 184, 0.25);
  color: #cbd5e1;
}

.ky-canvas-stage {
  position: relative;
  width: 100%;
  height: 100%;
}
</style>
