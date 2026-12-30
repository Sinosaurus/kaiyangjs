<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { createTopoEngine, type ElementId, type TopoEngineInstance } from '@kaiyangjs/core';
import { createTopoCanvas, type TopoCanvasInstance } from '@kaiyangjs/canvas';
import { itNetPack } from '@kaiyangjs/preset-itnet';
import { createDemoDoc } from './_doc-helper';
import { useDemoTheme } from './_theme-helper';

const { topoTheme, topoLocale } = useDemoTheme();

const doc = createDemoDoc({
  id: 'demo-group-style-inc-canvas',
  title: '分组双色样式与原子增量追加（Canvas）',
  groups: [
    {
      id: 'grp-core-dual',
      parentId: null,
      label: '核心交易域（双色样式）',
      type: 'default-group',
      attrs: {
        headerFill: '#0284c7',
        bodyFill: 'rgba(14, 165, 233, 0.08)',
        headerColor: '#ffffff',
        borderColor: '#0284c7',
        borderWidth: 1.8,
        borderStyle: 'solid',
        borderRadius: 10,
      },
      expandPolicy: { mode: 'manual', expandPx: 480, collapsePx: 320, manualStickiness: 'ancestor-collapse' },
      aggregateEdges: 'merge-by-type',
      emptyPolicy: 'keep',
    },
  ],
  nodes: [
    {
      id: 'gsi-gw',
      type: 'device-card',
      label: '交易网关-01',
      groupId: 'grp-core-dual',
      attrs: { deviceType: 'router', ip: '10.90.0.1', status: 'up', cpu: 38 },
    },
    {
      id: 'gsi-app',
      type: 'device-card',
      label: '订单服务-01',
      groupId: 'grp-core-dual',
      attrs: { deviceType: 'server', ip: '10.90.0.12', status: 'up', cpu: 52 },
    },
  ],
  edges: [
    {
      id: 'e-gsi-1',
      type: 'physical-link',
      source: 'gsi-gw',
      target: 'gsi-app',
      label: '10GE',
      directed: true,
      attrs: {},
    },
  ],
  positions: {
    'gsi-gw': [190, 190],
    'gsi-app': [410, 190],
  },
});

const PRESETS = [
  { label: '海湾蓝', header: '#0284c7', body: 'rgba(14, 165, 233, 0.08)', border: '#0284c7', text: '#ffffff' },
  { label: '翡翠绿', header: '#059669', body: 'rgba(16, 185, 129, 0.08)', border: '#059669', text: '#ffffff' },
  { label: '琥珀金', header: '#d97706', body: 'rgba(245, 158, 11, 0.09)', border: '#d97706', text: '#ffffff' },
  { label: '石板灰', header: '#334155', body: 'rgba(148, 163, 184, 0.12)', border: '#475569', text: '#ffffff' },
];

const containerEl = ref<HTMLDivElement | null>(null);
const engineRef = shallowRef<TopoEngineInstance | null>(null);
const canvasRef = shallowRef<TopoCanvasInstance | null>(null);
const incCount = ref(0);
const addedGroupIds = ref<ElementId[]>([]);
const statusText = ref('通过原生 @kaiyangjs/canvas 挂载：支持双色分组样式与 graph.applyPatch 原子增量追加。');

onMounted(() => {
  if (!containerEl.value) return;
  const engine = createTopoEngine({ theme: topoTheme.value, domainPacks: [itNetPack] });
  engine.load(doc);
  engineRef.value = engine;
  canvasRef.value = createTopoCanvas(containerEl.value, {
    engine,
    locale: topoLocale.value,
    connectable: true,
  });
});

watch(topoTheme, (next) => {
  engineRef.value?.theme.apply(next);
});

watch(topoLocale, (next) => {
  canvasRef.value?.update({ locale: next });
});

onBeforeUnmount(() => {
  canvasRef.value?.dispose();
  engineRef.value?.dispose();
});

function applyPreset(preset: (typeof PRESETS)[number]) {
  const engine = engineRef.value;
  if (!engine) return;
  const grp = engine.state.getGroup('grp-core-dual');
  if (!grp) return;
  engine.transaction('group:dual-tone-preset', (apply) => {
    apply({
      op: 'group.update',
      id: grp.id,
      patch: {
        attrs: {
          ...grp.attrs,
          headerFill: preset.header,
          bodyFill: preset.body,
          borderColor: preset.border,
          headerColor: preset.text,
          borderStyle: 'solid',
        },
      },
    });
  });
  statusText.value = `已应用「${preset.label}」双色主题`;
}

function appendIncrementalBatch() {
  const engine = engineRef.value;
  if (!engine) return;
  incCount.value += 1;
  const idx = incCount.value;
  const newGid = `grp-inc-${idx}`;
  const n1 = `gsi-inc-${idx}-a`;
  const n2 = `gsi-inc-${idx}-b`;
  const preset = PRESETS[idx % PRESETS.length]!;
  const colX = 410 + idx * 240;

  engine.execute('graph.applyPatch', {
    upsertGroups: [
      {
        id: newGid,
        parentId: null,
        label: `增量分组-${idx}`,
        type: 'default-group',
        attrs: {
          headerFill: preset.header,
          bodyFill: preset.body,
          headerColor: preset.text,
          borderColor: preset.border,
          borderWidth: 1.6,
          borderStyle: 'solid',
          borderRadius: 10,
        },
        expandPolicy: { mode: 'manual', expandPx: 480, collapsePx: 320, manualStickiness: 'ancestor-collapse' },
        aggregateEdges: 'merge-by-type',
        emptyPolicy: 'keep',
      },
    ],
    upsertNodes: [
      {
        id: n1,
        type: 'device-card',
        label: `新增节点-${idx}A`,
        groupId: newGid,
        attrs: { deviceType: 'server', ip: `10.91.${idx}.11`, status: 'up', cpu: 28 },
      },
      {
        id: n2,
        type: 'device-card',
        label: `新增节点-${idx}B`,
        groupId: newGid,
        attrs: { deviceType: 'server', ip: `10.91.${idx}.12`, status: 'up', cpu: 41 },
      },
    ],
    upsertEdges: [
      {
        id: `e-gsi-inc-${idx}`,
        type: 'physical-link',
        source: 'gsi-app',
        target: n1,
        label: '10GE',
        directed: true,
        attrs: {},
      },
    ],
    positions: {
      [n1]: [colX, 130],
      [n2]: [colX, 250],
    },
    attrsMerge: 'deep-merge',
    cascade: 'remove-edges',
  });
  addedGroupIds.value = [...addedGroupIds.value, newGid];
  canvasRef.value?.fitView();
  statusText.value = `已原子追加「增量分组-${idx}」+ 2 节点 + 1 连线（原有节点 0 位移）`;
}
</script>

<template>
  <div class="demo-box">
    <div class="bar">
      <button v-for="p in PRESETS" :key="p.label" class="demo-btn" @click="applyPreset(p)">
        <span class="swatch" :style="{ background: p.header }"></span>{{ p.label }}
      </button>
      <button class="demo-btn primary" @click="appendIncrementalBatch">+ 原子增量追加分组/节点/边</button>
    </div>
    <div class="tip-bar">{{ statusText }}</div>
    <div ref="containerEl" class="stage"></div>
  </div>
</template>

<style scoped>
.demo-box {
  display: flex;
  flex-direction: column;
  height: 490px;
  border: 1px solid var(--tk-demo-border);
  border-radius: 8px;
  overflow: hidden;
}
.bar {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  align-items: center;
  padding: 8px 12px;
  background: var(--tk-demo-bar-bg);
}
.demo-btn {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 6px;
  border: 1px solid var(--tk-demo-btn-border);
  background: var(--tk-demo-btn-bg);
  color: var(--tk-demo-text);
  cursor: pointer;
  font-size: 12px;
}
.demo-btn.primary {
  background: #0284c7;
  border-color: #0284c7;
  color: #ffffff;
}
.swatch {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.tip-bar {
  padding: 6px 12px;
  background: var(--tk-demo-bar-bg);
  border-top: 1px solid var(--tk-demo-border);
  font-size: 12px;
  color: #0284c7;
  font-family: ui-monospace, SFMono-Regular, monospace;
}
.stage {
  flex: 1;
  min-height: 0;
}
</style>
