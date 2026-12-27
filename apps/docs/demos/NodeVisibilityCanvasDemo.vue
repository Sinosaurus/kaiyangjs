<script setup lang="ts">
import { createTopoEngine } from '@kaiyangjs/core';

import { useDemoTheme } from './_theme-helper';
import { ref, shallowRef, onMounted, onBeforeUnmount, watch } from 'vue';
import type { ElementId, TopoEngineInstance } from '@kaiyangjs/core';
import { createTopoCanvas, type TopoCanvasInstance } from '@kaiyangjs/canvas';
import { createItNetDemoDocument, itNetPack } from '@kaiyangjs/preset-itnet';

const { topoTheme, topoLocale, localizeDoc } = useDemoTheme();
const doc = shallowRef(localizeDoc(createItNetDemoDocument()));
const topoRef = ref<TopoCanvasInstance | null>(null);
const engineRef = shallowRef<TopoEngineInstance | null>(null);
const selectedIds = shallowRef<readonly ElementId[]>([]);
const hiddenNodes = ref<ElementId[]>([]);
const hiddenGroups = ref<ElementId[]>([]);
const nodeItems = ref<Array<{ id: ElementId; label: string }>>([]);
const groupItems = ref<Array<{ id: ElementId; label: string }>>([]);

function syncLists() {
  const eng = engineRef.value;
  if (!eng) return;
  const h = eng.visibility.getHiddenIds();
  hiddenNodes.value = h.nodes;
  hiddenGroups.value = h.groups;
  const d = eng.getDocument();
  nodeItems.value = d.graph.nodes.map((n) => ({ id: n.id, label: n.label || n.id }));
  groupItems.value = d.groups.map((g) => ({ id: g.id, label: g.label || g.id }));
}

function onReady(engine: TopoEngineInstance) {
  engineRef.value = engine;
  engine.events.on('change', syncLists);
  syncLists();
  window.setTimeout(() => canvasRef.value?.fitView({ padding: 48 }), 32);
}

function toggleNode(id: ElementId) {
  const eng = engineRef.value;
  if (!eng) return;
  eng.visibility.setVisible([id], !eng.visibility.isNodeVisible(id));
}

function toggleGroup(id: ElementId) {
  const eng = engineRef.value;
  if (!eng) return;
  eng.visibility.setVisible([id], !eng.visibility.isGroupVisible(id));
}

function hideSelected() {
  if (selectedIds.value.length === 0) return;
  engineRef.value?.visibility.hide(selectedIds.value);
}

function showAll() {
  engineRef.value?.visibility.showAll();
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
    document: doc.value,
    selection: selectedIds.value,
    autoFit: true,
    onSelectionChange: (ids) => {
      selectedIds.value = ids;
    },
  });
  canvasRef.value = canvas;
  topoRef.value = canvas;
  engineRef.value = engine;
  onReady(engine);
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
watch(doc, (v) => canvas?.update({ document: v }), { deep: false });
watch(selectedIds, (v) => {
  if (!canvas) return;
  canvas.engine.selection.set(v ?? [], 'external');
});
</script>

<template>
  <div class="vis-demo">
    <div class="bar">
      <button class="demo-btn" :disabled="selectedIds.length === 0" @click="hideSelected">
        隐藏选中 ({{ selectedIds.length }})
      </button>
      <button class="demo-btn" :disabled="hiddenNodes.length + hiddenGroups.length === 0" @click="showAll">
        全部显示 ({{ hiddenNodes.length + hiddenGroups.length }})
      </button>
      <span class="sep">|</span>
      <button
        v-for="g in groupItems"
        :key="g.id"
        class="demo-btn"
        :class="{ 'is-hidden': hiddenGroups.includes(g.id) }"
        @click="toggleGroup(g.id)"
      >
        {{ hiddenGroups.includes(g.id) ? '已隐' : '显' }} · {{ g.label }}
      </button>
    </div>
    <div class="body">
      <div class="side">
        <div class="side-title">节点显隐清单</div>
        <button
          v-for="n in nodeItems"
          :key="n.id"
          class="node-row"
          :class="{ 'is-off': hiddenNodes.includes(n.id) }"
          @click="toggleNode(n.id)"
        >
          <span>{{ n.label }}</span>
          <small>{{ hiddenNodes.includes(n.id) ? '显示' : '隐藏' }}</small>
        </button>
      </div>
      <div class="stage">
        <div ref="stageRef" class="ky-canvas-stage" />
      </div>
    </div>
  </div>
</template>

<style scoped>
.vis-demo {
  display: flex;
  flex-direction: column;
  height: 460px;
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
.demo-btn {
  padding: 4px 9px;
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
.demo-btn.is-hidden {
  opacity: 0.55;
  text-decoration: line-through;
}
.sep {
  color: var(--tk-demo-muted);
  opacity: 0.4;
}
.body {
  flex: 1;
  display: flex;
  min-height: 0;
}
.side {
  width: 175px;
  border-right: 1px solid var(--tk-demo-border);
  padding: 8px;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
  background: var(--tk-demo-bar-bg);
}
.side-title {
  font-size: 11px;
  font-weight: 600;
  color: var(--tk-demo-muted);
  margin-bottom: 4px;
}
.node-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 4px 6px;
  border-radius: 5px;
  border: 1px solid var(--tk-demo-btn-border);
  background: var(--tk-demo-btn-bg);
  color: var(--tk-demo-text);
  font-size: 11.5px;
  cursor: pointer;
  text-align: left;
}
.node-row.is-off {
  opacity: 0.5;
}
.node-row small {
  color: #0284c7;
  font-size: 10.5px;
}
.stage {
  flex: 1;
  min-height: 0;
}

.ky-canvas-stage {
  position: relative;
  width: 100%;
  height: 100%;
}
</style>
