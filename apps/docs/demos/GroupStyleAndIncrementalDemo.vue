<script setup lang="ts">
import { ref, shallowRef } from 'vue';
import type { ElementId, TopoEngineInstance } from '@kaiyangjs/core';
import { TopoView } from '@kaiyangjs/vue';
import { itNetPack } from '@kaiyangjs/preset-itnet';
import { createDemoDoc } from './_doc-helper';
import { useDemoTheme } from './_theme-helper';

const { topoTheme, topoLocale } = useDemoTheme();

const doc = createDemoDoc({
  id: 'demo-group-style-inc',
  title: '分组双色自定义样式与原子增量追加',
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

const topoRef = shallowRef<InstanceType<typeof TopoView> | null>(null);
const engineRef = shallowRef<TopoEngineInstance | null>(null);
const headerFill = ref('#0284c7');
const bodyFill = ref('#e0f2fe');
const borderColor = ref('#0284c7');
const incCount = ref(0);
const addedGroupIds = ref<ElementId[]>([]);
const statusText = ref('可实时切换分组标题/主体双色背景，或一键原子增量追加新分组、节点与连线（原有节点 0 位移）。');

function applyPreset(preset: (typeof PRESETS)[number]) {
  const engine = engineRef.value;
  if (!engine) return;
  const grp = engine.state.getGroup('grp-core-dual');
  if (!grp) return;
  headerFill.value = preset.header;
  borderColor.value = preset.border;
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
  statusText.value = `已应用「${preset.label}」双色主题：headerFill=${preset.header}`;
}

function updateGroupAttr(key: 'headerFill' | 'bodyFill' | 'borderColor', val: string) {
  const engine = engineRef.value;
  if (!engine) return;
  const grp = engine.state.getGroup('grp-core-dual');
  if (!grp) return;
  if (key === 'headerFill') headerFill.value = val;
  if (key === 'bodyFill') bodyFill.value = val;
  if (key === 'borderColor') borderColor.value = val;
  engine.transaction(`group:set-${key}`, (apply) => {
    apply({ op: 'group.update', id: grp.id, patch: { attrs: { ...grp.attrs, [key]: val } } });
  });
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

  engine.execute(
    'graph.applyPatch',
    {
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
    },
    { txLabel: 'graph:incremental-add-demo' }
  );
  addedGroupIds.value = [...addedGroupIds.value, newGid];
  topoRef.value?.fitView?.({ animate: true, durationMs: 260 });
  statusText.value = `已原子追加「增量分组-${idx}」+ 2 节点 + 1 连线，原有节点坐标保持 0 位移`;
}

function removeLatestGroupKeepChildren() {
  const engine = engineRef.value;
  if (!engine || addedGroupIds.value.length === 0) return;
  const targetGid = addedGroupIds.value[addedGroupIds.value.length - 1]!;
  engine.execute('graph.applyPatch', {
    removeGroups: [targetGid],
    keepGroupChildren: true,
    attrsMerge: 'deep-merge',
    cascade: 'remove-edges',
  });
  addedGroupIds.value = addedGroupIds.value.slice(0, -1);
  statusText.value = `已移除「${targetGid}」（keepGroupChildren=true），成员节点已提升至根画布且位置不变`;
}

function undoLast() {
  engineRef.value?.history.undo();
  statusText.value = '已撤销上一步事务';
}
</script>

<template>
  <div class="demo-box">
    <div class="bar">
      <span class="grp">双色预设</span>
      <button v-for="p in PRESETS" :key="p.label" class="demo-btn" @click="applyPreset(p)">
        <span class="swatch" :style="{ background: p.header }"></span>{{ p.label }}
      </button>
      <label class="picker">
        <span>标题</span>
        <input
          type="color"
          :value="headerFill"
          @input="updateGroupAttr('headerFill', ($event.target as HTMLInputElement).value)"
        />
      </label>
      <label class="picker">
        <span>主体</span>
        <input
          type="color"
          :value="bodyFill"
          @input="updateGroupAttr('bodyFill', ($event.target as HTMLInputElement).value)"
        />
      </label>
      <label class="picker">
        <span>边框</span>
        <input
          type="color"
          :value="borderColor"
          @input="updateGroupAttr('borderColor', ($event.target as HTMLInputElement).value)"
        />
      </label>

      <span class="sep"></span>
      <button class="demo-btn primary" @click="appendIncrementalBatch">+ 原子增量追加分组/节点/边</button>
      <button class="demo-btn" :disabled="addedGroupIds.length === 0" @click="removeLatestGroupKeepChildren">
        移除最新分组(保留节点)
      </button>
      <button class="demo-btn" @click="undoLast">撤销</button>
    </div>

    <div class="tip-bar">{{ statusText }}</div>

    <div class="stage">
      <TopoView
        ref="topoRef"
        :theme="topoTheme"
        :locale="topoLocale"
        :document="doc"
        :engine-options="{ domainPacks: [itNetPack] }"
        :connectable="true"
        @ready="(e) => (engineRef = e)"
      />
    </div>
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
.grp {
  font-size: 11px;
  font-weight: 600;
  color: var(--tk-demo-muted);
}
.sep {
  width: 1px;
  height: 16px;
  background: var(--tk-demo-border);
  margin: 0 3px;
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
.demo-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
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
.picker {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 11px;
  color: var(--tk-demo-muted);
}
.picker input[type='color'] {
  width: 20px;
  height: 20px;
  padding: 0;
  border: none;
  background: transparent;
  cursor: pointer;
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
