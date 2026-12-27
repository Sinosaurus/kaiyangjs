<script setup lang="ts">
import { useDemoTheme } from './_theme-helper';
import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
import {
  createTopoCanvas,
  DEFAULT_VIEW_3D_CONFIG,
  type TopoCanvasInstance,
  type View3DConfig,
  type ViewMode,
} from '@kaiyangjs/canvas';
import { createTopoEngine } from '@kaiyangjs/core';
import { createItNetDemoDocument, itNetPack } from '@kaiyangjs/preset-itnet';

const { topoTheme, topoLocale, localizeDoc } = useDemoTheme();

const stageRef = ref<HTMLDivElement | null>(null);
const viewMode = ref<ViewMode>('2.5d');
const cfg = ref<View3DConfig>({
  ...DEFAULT_VIEW_3D_CONFIG,
  mode: '2.5d',
});
let canvas: TopoCanvasInstance | null = null;

function syncView3D() {
  canvas?.update({
    viewMode: viewMode.value,
    view3D: { ...cfg.value, mode: viewMode.value },
  });
}

function toggleMode(next: ViewMode) {
  viewMode.value = next;
  syncView3D();
  window.setTimeout(() => canvas?.fitView({ padding: 48 }), 60);
}

function resetAngles() {
  cfg.value = { ...DEFAULT_VIEW_3D_CONFIG, mode: '2.5d' };
  viewMode.value = '2.5d';
  syncView3D();
  window.setTimeout(() => canvas?.fitView({ padding: 48 }), 40);
}

watch(cfg, syncView3D, { deep: true });
watch(topoTheme, (theme) => canvas?.update({ theme }));

onMounted(() => {
  if (!stageRef.value) return;
  const engine = createTopoEngine({ domainPacks: [itNetPack] });
  const doc = localizeDoc(createItNetDemoDocument());
  canvas = createTopoCanvas(stageRef.value, {
    engine,
    document: doc,
    theme: topoTheme.value,
    locale: topoLocale.value,
    viewMode: viewMode.value,
    view3D: { ...cfg.value, mode: viewMode.value },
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
  <div class="v3d-demo">
    <div class="bar">
      <button class="demo-btn" :class="{ active: viewMode === '2d' }" @click="toggleMode('2d')">2D 平面</button>
      <button class="demo-btn" :class="{ active: viewMode === '2.5d' }" @click="toggleMode('2.5d')">2.5D 立体</button>
      <span class="sep">|</span>
      <label class="slider">
        俯仰 {{ cfg.pitch }}°
        <input v-model.number="cfg.pitch" type="range" min="15" max="65" step="1" :disabled="viewMode !== '2.5d'" />
      </label>
      <label class="slider">
        偏航 {{ cfg.yaw }}°
        <input v-model.number="cfg.yaw" type="range" min="-50" max="50" step="1" :disabled="viewMode !== '2.5d'" />
      </label>
      <label class="slider">
        浮空 {{ cfg.nodeElevation }}px
        <input
          v-model.number="cfg.nodeElevation"
          type="range"
          min="0"
          max="36"
          step="1"
          :disabled="viewMode !== '2.5d'"
        />
      </label>
      <label class="slider">
        飞线 {{ cfg.arcLift }}px
        <input v-model.number="cfg.arcLift" type="range" min="0" max="90" step="2" :disabled="viewMode !== '2.5d'" />
      </label>
      <label class="check">
        <input v-model="cfg.billboardNodes" type="checkbox" :disabled="viewMode !== '2.5d'" />
        立牌锐利
      </label>
      <button class="demo-btn" @click="resetAngles">重置</button>
      <button class="demo-btn" @click="canvas?.fitView({ padding: 48 })">居中适配</button>
    </div>
    <div ref="stageRef" class="stage" />
  </div>
</template>

<style scoped>
.v3d-demo {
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
  gap: 8px;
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
.demo-btn.active {
  background: #0284c7;
  border-color: #0284c7;
  color: #fff;
}
.sep {
  color: var(--tk-demo-muted);
}
.slider,
.check {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 12px;
  color: var(--tk-demo-text);
}
.stage {
  position: relative;
  flex: 1;
  min-height: 0;
}
</style>
