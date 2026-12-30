<script setup lang="ts">
import type { BuiltinLocaleId } from '@kaiyangjs/core';
import type { ActiveRenderBackend, LodThresholdConfig, RendererPreference, WheelMode } from '@kaiyangjs/vue';
import UiIcon from '../UiIcon.vue';
import UiSelect from './UiSelect.vue';
import type { ToolbarMenuId } from '../types';

defineProps<{
  openMenu: ToolbarMenuId | null;
  exportScale: number;
  wheelMode: WheelMode;
  rendererPref: RendererPreference;
  activeBackend: ActiveRenderBackend;
  themeId: 'dark' | 'light';
  locale: BuiltinLocaleId;
  isReadonly: boolean;
  resizable: boolean;
  autoGroupCollapseOnZoom: boolean;
  lodConfig: LodThresholdConfig;
  t: (key: string, params?: Record<string, string | number>) => string;
}>();

const emit = defineEmits<{
  'toggle-menu': [id: ToolbarMenuId];
  'close-menus': [];
  'export-svg': [];
  'export-png': [];
  'update:exportScale': [val: number];
  'update:wheelMode': [val: WheelMode];
  'update:rendererPref': [val: RendererPreference];
  'toggle-theme': [];
  'toggle-locale': [];
  'update:isReadonly': [val: boolean];
  'update:resizable': [val: boolean];
  'update:autoGroupCollapseOnZoom': [val: boolean];
  'reset-lod': [];
  'restore-demo': [];
  'open-help': [];
}>();
</script>

<template>
  <div class="menu-wrap">
    <button
      type="button"
      class="menu-trigger"
      :class="{ active: openMenu === 'export' }"
      @click="emit('toggle-menu', 'export')"
    >
      <UiIcon name="download" :size="14" /><span>{{ t('menu.export') }}</span>
    </button>
    <div v-if="openMenu === 'export'" class="menu-panel">
      <div class="menu-section">{{ t('menu.exportSection') }}</div>
      <button
        type="button"
        class="menu-item"
        @click="
          emit('export-svg');
          emit('close-menus');
        "
      >
        <span class="ic-label"><UiIcon name="fit" /><span>{{ t('menu.exportSvg') }}</span></span>
        <span class="menu-hint">{{ t('menu.exportSvgHint') }}</span>
      </button>
      <div class="menu-row">
        <span class="menu-label">{{ t('menu.pngScale') }}</span>
        <UiSelect
          size="sm"
          align="right"
          style="flex: 1; min-width: 0"
          :model-value="exportScale"
          :options="[
            { value: 1, label: t('menu.png1x') },
            { value: 2, label: t('menu.png2x') },
            { value: 4, label: t('menu.png4x') },
          ]"
          :min-menu-width="148"
          @update:model-value="emit('update:exportScale', Number($event))"
        />
      </div>
      <button
        type="button"
        class="menu-item accent-item"
        @click="
          emit('export-png');
          emit('close-menus');
        "
      >
        <span class="ic-label"><UiIcon name="image" /><span>{{ t('menu.exportPng') }}</span></span>
        <span class="menu-hint">{{ exportScale }}x</span>
      </button>
    </div>
  </div>

  <div class="menu-wrap">
    <button
      type="button"
      class="menu-trigger"
      :class="{ active: openMenu === 'settings' }"
      @click="emit('toggle-menu', 'settings')"
    >
      <UiIcon name="settings" :size="14" /><span>{{ t('menu.settings') }}</span>
    </button>
    <div v-if="openMenu === 'settings'" class="menu-panel menu-panel-right menu-panel-wide">
      <div class="menu-section">{{ t('menu.gestureRender') }}</div>
      <div class="menu-row">
        <span class="menu-label">{{ t('menu.wheelMode') }}</span>
        <UiSelect
          size="sm"
          align="right"
          style="flex: 1; min-width: 0"
          :model-value="wheelMode"
          :options="[
            { value: 'auto', label: t('wheel.auto') },
            { value: 'zoom', label: t('wheel.zoom') },
            { value: 'pan', label: t('wheel.pan') },
          ]"
          :min-menu-width="160"
          @update:model-value="emit('update:wheelMode', $event as WheelMode)"
        />
      </div>
      <div class="menu-row">
        <span class="menu-label">{{ t('menu.renderer') }}</span>
        <UiSelect
          size="sm"
          align="right"
          style="flex: 1; min-width: 0"
          :model-value="rendererPref"
          :options="[
            { value: 'auto', label: `Auto (${activeBackend.toUpperCase()})` },
            { value: 'webgl2', label: 'WebGL2' },
            { value: 'canvas2d', label: 'Canvas2D' },
          ]"
          :min-menu-width="168"
          @update:model-value="emit('update:rendererPref', $event as RendererPreference)"
        />
      </div>
      <div class="menu-divider"></div>
      <div class="menu-section">{{ t('menu.uiMode') }}</div>
      <div class="menu-pills">
        <button type="button" @click="emit('toggle-theme')">
          {{ themeId === 'dark' ? t('menu.themeDark') : t('menu.themeLight') }}
        </button>
        <button type="button" @click="emit('toggle-locale')">{{ t('menu.langLabel') }}</button>
      </div>
      <label class="menu-check-row">
        <input
          :checked="isReadonly"
          type="checkbox"
          @change="emit('update:isReadonly', ($event.target as HTMLInputElement).checked)"
        />
        <span>{{ t('menu.readonly') }}</span>
      </label>
      <label class="menu-check-row">
        <input
          :checked="resizable"
          type="checkbox"
          @change="emit('update:resizable', ($event.target as HTMLInputElement).checked)"
        />
        <span>{{ t('menu.resizable') }}</span>
      </label>
      <div class="menu-divider"></div>
      <div class="menu-section">{{ t('menu.lodSection') }}</div>
      <label class="menu-check-row">
        <input
          :checked="autoGroupCollapseOnZoom"
          type="checkbox"
          @change="emit('update:autoGroupCollapseOnZoom', ($event.target as HTMLInputElement).checked)"
        />
        <span>{{ t('menu.autoGroupCollapse') }}</span>
      </label>
      <div class="lod-grid">
        <label class="lod-field"
          ><span>{{ t('lod.l0Max') }}</span
          ><input v-model.number="lodConfig.l0MaxZoom" type="number" step="0.05" min="0.1" max="2.0"
        /></label>
        <label class="lod-field"
          ><span>{{ t('lod.l1Max') }}</span
          ><input v-model.number="lodConfig.l1MaxZoom" type="number" step="0.05" min="0.15" max="2.5"
        /></label>
        <label class="lod-field"
          ><span>{{ t('lod.l2Max') }}</span
          ><input v-model.number="lodConfig.l2MaxZoom" type="number" step="0.05" min="0.2" max="3.0"
        /></label>
        <label class="lod-field"
          ><span>{{ t('lod.detailMin') }}</span
          ><input v-model.number="lodConfig.detailMinZoom" type="number" step="0.05" min="0.5" max="3.5"
        /></label>
      </div>
      <button type="button" class="menu-item" @click="emit('reset-lod')">
        <span class="ic-label"><UiIcon name="reset" /><span>{{ t('lod.reset') }}</span></span>
      </button>
      <div class="menu-divider"></div>
      <button
        type="button"
        class="menu-item"
        @click="
          emit('restore-demo');
          emit('close-menus');
        "
      >
        <span class="ic-label"><UiIcon name="reset" /><span>{{ t('menu.restoreDemo') }}</span></span>
      </button>
      <button
        type="button"
        class="menu-item accent-item"
        @click="
          emit('open-help');
          emit('close-menus');
        "
      >
        <span class="ic-label"><UiIcon name="help" /><span>{{ t('menu.help') }}</span></span>
      </button>
    </div>
  </div>
</template>

<style scoped>
.lod-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  padding: 4px 6px;
}
.lod-field {
  display: flex;
  flex-direction: column;
  gap: 3px;
  font-size: 11px;
}
.lod-field span {
  color: var(--pg-text-muted);
}
.lod-field input {
  width: 100%;
  box-sizing: border-box;
  height: 25px;
  padding: 0 7px;
  border-radius: 6px;
  border: 1px solid var(--pg-border);
  background: var(--pg-fill);
  color: var(--pg-text);
  font-size: 11.5px;
  font-variant-numeric: tabular-nums;
  outline: none;
}
.lod-field input:focus {
  border-color: var(--pg-accent);
}
</style>
