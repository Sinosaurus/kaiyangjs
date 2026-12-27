<script setup lang="ts">
import { createTopoEngine } from '@kaiyangjs/core';

import { useDemoTheme } from './_theme-helper';
import { computed, ref, shallowRef, onMounted, onBeforeUnmount, watch } from 'vue';
import type { ElementId, TopoEngineInstance } from '@kaiyangjs/core';
import { computeNHopNeighborhood, findKShortestPaths, type ShortestPathEntry } from '@kaiyangjs/plugin-pathfinder';
import { buildDynamicLegend, evaluateTopologyFilter, type DynamicLegendItem } from '@kaiyangjs/plugin-legend-filter';
import { createTopoCanvas, type TopoCanvasInstance } from '@kaiyangjs/canvas';
import { createItNetDemoDocument, getItNetLegendLabels, itNetPack } from '@kaiyangjs/preset-itnet';

const { topoTheme, topoLocale, localizeDoc } = useDemoTheme();

const doc = localizeDoc(createItNetDemoDocument());
const engineRef = shallowRef<TopoEngineInstance | null>(null);
const selectedIds = shallowRef<readonly ElementId[]>([]);
const disabledLegendKeys = ref<Set<string>>(new Set());
const keyword = ref('');
const pathHighlights = shallowRef<ReadonlySet<ElementId> | undefined>(undefined);
const pathResultText = ref('');

const legendItems = computed<DynamicLegendItem[]>(() => {
  const cur = engineRef.value?.getDocument() ?? doc;
  return buildDynamicLegend(cur, { labels: getItNetLegendLabels('zh-CN') });
});

const dimmedIds = computed<ReadonlySet<ElementId> | undefined>(() => {
  const cur = engineRef.value?.getDocument() ?? doc;
  if (disabledLegendKeys.value.size === 0 && !keyword.value.trim()) {
    return undefined;
  }
  const res = evaluateTopologyFilter(cur, {
    disabledLegendKeys: disabledLegendKeys.value,
    keyword: keyword.value,
    keepNeighbors: 0,
    unmatchedBehavior: 'dim',
  });
  return new Set([...res.dimmedNodes, ...res.dimmedEdges]);
});

function toggleLegendKey(key: string) {
  const next = new Set(disabledLegendKeys.value);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  disabledLegendKeys.value = next;
}

function highlightTwoHop() {
  const engine = engineRef.value;
  const seed = selectedIds.value[0];
  if (!engine || !seed) return;
  const nhop = computeNHopNeighborhood(engine.getDocument(), [seed], { maxHops: 2, direction: 'both' });
  pathHighlights.value = new Set([...nhop.nodeIds, ...nhop.edgeIds]);
  pathResultText.value = `2 跳邻域：${nhop.nodeIds.size} 节点 / ${nhop.edgeIds.size} 链路`;
}

function highlightShortestPaths() {
  const engine = engineRef.value;
  if (!engine) return;
  const paths: ShortestPathEntry[] = findKShortestPaths(engine.getDocument(), 'rt-wan-01', 'srv-db-01', { k: 2 });
  if (paths.length === 0) {
    pathResultText.value = '未找到可达路径';
    return;
  }
  const best = paths[0]!;
  pathHighlights.value = new Set([...best.nodeIds, ...best.edgeIds]);
  pathResultText.value = `最优路径：${best.nodeIds.join(' → ')}`;
}

function clearAnalysis() {
  pathHighlights.value = undefined;
  pathResultText.value = '';
}

const stageRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<TopoCanvasInstance | null>(null);
let canvas: TopoCanvasInstance | null = null;

onMounted(() => {
  if (!stageRef.value) return;
  const engine = createTopoEngine({ domainPacks: [itNetPack] });
  canvas = createTopoCanvas(stageRef.value, {
    engine,
    theme: topoTheme.value,
    locale: topoLocale.value,
    document: doc,
    highlightedIds: pathHighlights.value,
    dimmedIds: dimmedIds.value,
    selection: selectedIds.value,
    autoFit: true,
    onSelectionChange: (ids) => {
      selectedIds.value = ids;
    },
  });
  canvasRef.value = canvas;
  engineRef.value = engine;
});

onBeforeUnmount(() => {
  const eng = canvas?.engine;
  canvas?.dispose();
  canvas = null;
  canvasRef.value = null;
  eng?.dispose();
});

watch(topoTheme, (v) => canvas?.update({ theme: v }), { deep: false });
watch(topoLocale, (v) => canvas?.update({ locale: v }), { deep: false });
watch(
  () => doc,
  (v) => canvas?.update({ document: v }),
  { deep: false }
);
watch(pathHighlights, (v) => canvas?.update({ highlightedIds: v }), { deep: false });
watch(dimmedIds, (v) => canvas?.update({ dimmedIds: v }), { deep: false });
watch(selectedIds, (v) => {
  if (!canvas) return;
  canvas.engine.selection.set(v ?? [], 'external');
});
</script>

<template>
  <div class="analysis-demo">
    <div class="bar">
      <input v-model="keyword" class="search-input" placeholder="搜索节点名或 IP..." />
      <button class="demo-btn" :disabled="selectedIds.length === 0" @click="highlightTwoHop">选中节点 2 跳邻域</button>
      <button class="demo-btn" @click="highlightShortestPaths">路由 → 主库最短路</button>
      <button v-if="pathHighlights" class="demo-btn" @click="clearAnalysis">清除高亮</button>
      <span class="info">{{ pathResultText }}</span>
    </div>
    <div class="body">
      <div class="stage">
        <div ref="stageRef" class="ky-canvas-stage" />
      </div>
      <aside class="legend-panel">
        <div class="legend-title">动态图例过滤</div>
        <button
          v-for="item in legendItems"
          :key="item.key"
          class="legend-item"
          :class="{ off: disabledLegendKeys.has(item.key) }"
          @click="toggleLegendKey(item.key)"
        >
          <span>{{ item.label }}</span>
          <span class="count">{{ item.count }}</span>
        </button>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.analysis-demo {
  display: flex;
  flex-direction: column;
  height: 480px;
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
.search-input {
  padding: 4px 8px;
  border-radius: 6px;
  border: 1px solid var(--tk-demo-btn-border);
  background: var(--tk-demo-btn-bg);
  color: var(--tk-demo-text);
  font-size: 12px;
  width: 150px;
}
.demo-btn {
  padding: 4px 10px;
  border-radius: 6px;
  border: 1px solid var(--tk-demo-btn-border);
  background: var(--tk-demo-btn-bg);
  color: var(--tk-demo-text);
  cursor: pointer;
  font-size: 12px;
}
.demo-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.info {
  font-size: 12px;
  color: #38bdf8;
}
.body {
  display: flex;
  flex: 1;
  min-height: 0;
}
.stage {
  flex: 1;
  min-width: 0;
}
.legend-panel {
  width: 188px;
  padding: 10px;
  background: var(--tk-demo-bar-bg);
  border-left: 1px solid var(--tk-demo-border);
  display: flex;
  flex-direction: column;
  gap: 6px;
  overflow-y: auto;
}
.legend-title {
  font-size: 12px;
  font-weight: 600;
  color: var(--tk-demo-muted);
  margin-bottom: 2px;
}
.legend-item {
  display: flex;
  justify-content: space-between;
  padding: 5px 8px;
  border-radius: 6px;
  border: 1px solid var(--tk-demo-border);
  background: var(--tk-demo-btn-bg);
  color: var(--tk-demo-text);
  font-size: 12px;
  cursor: pointer;
}
.legend-item.off {
  opacity: 0.4;
  text-decoration: line-through;
}
.count {
  font-weight: 600;
  color: #38bdf8;
}

.ky-canvas-stage {
  position: relative;
  width: 100%;
  height: 100%;
}
</style>
