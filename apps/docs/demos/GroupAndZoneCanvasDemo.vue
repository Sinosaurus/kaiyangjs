<script setup lang="ts">
import { useDemoTheme } from './_theme-helper';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { createTopoCanvas, type TopoCanvasInstance } from '@kaiyangjs/canvas';
import { createTopoEngine } from '@kaiyangjs/core';
import { createItNetDemoDocument, itNetPack } from '@kaiyangjs/preset-itnet';

const { topoTheme, topoLocale, localizeDoc } = useDemoTheme();

const stageRef = ref<HTMLDivElement | null>(null);
const zoneDimension = ref<string | null>('securityDomain');
let canvas: TopoCanvasInstance | null = null;

const dimensions = [
  { id: null, label: '自由视图' },
  { id: 'securityDomain', label: '安全域分区' },
  { id: 'subnet', label: 'IP 网段分区' },
  { id: 'deviceType', label: '设备类型分区' },
] as const;

function switchDimension(id: string | null) {
  zoneDimension.value = id;
  canvas?.update({ zoneDimension: id });
  window.setTimeout(() => canvas?.fitView({ padding: 48 }), 40);
}

function toggleAllGroups(collapse: boolean) {
  const engine = canvas?.engine;
  if (!engine) return;
  for (const g of engine.getDocument().groups) {
    engine.execute('group.toggle', {
      groupId: g.id,
      state: collapse ? 'collapsed' : 'expanded',
    });
  }
  canvas?.invalidate();
  window.setTimeout(() => canvas?.fitView({ padding: 48 }), 40);
}

watch(topoTheme, (theme) => canvas?.update({ theme }));

onMounted(() => {
  if (!stageRef.value) return;
  const engine = createTopoEngine({ domainPacks: [itNetPack] });
  canvas = createTopoCanvas(stageRef.value, {
    engine,
    document: localizeDoc(createItNetDemoDocument()),
    theme: topoTheme.value,
    locale: topoLocale.value,
    zoneDimension: zoneDimension.value,
    autoFit: true,
  });
});

onBeforeUnmount(() => {
  const eng = canvas?.engine;
  canvas?.dispose();
  canvas = null;
  eng?.dispose();
});
</script>

<template>
  <div class="zone-demo">
    <div class="bar">
      <button
        v-for="dim in dimensions"
        :key="String(dim.id)"
        class="demo-btn"
        :class="{ active: zoneDimension === dim.id }"
        @click="switchDimension(dim.id)"
      >
        {{ dim.label }}
      </button>
      <button class="demo-btn" @click="toggleAllGroups(true)">全部折叠</button>
      <button class="demo-btn" @click="toggleAllGroups(false)">全部展开</button>
    </div>
    <div ref="stageRef" class="stage" />
  </div>
</template>

<style scoped>
.zone-demo {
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
  color: var(--tk-demo-text);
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
.demo-btn.active {
  border-color: #38bdf8;
  background: #0284c7;
  color: var(--tk-demo-accent-text);
}
.stage {
  position: relative;
  flex: 1;
  min-height: 0;
}
</style>
