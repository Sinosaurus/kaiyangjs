<script setup lang="ts">
import type { ElementId, LayoutAlgorithmName } from '@kaiyangjs/core';
import UiIcon from '../UiIcon.vue';
import UiSelect from './UiSelect.vue';
import { LAYOUT_OPTIONS, type ToolbarMenuId } from '../types';
import { SPACING_PRESETS, type SpacingPresetId } from '../composables/useGraphOperations';

defineProps<{
  openMenu: ToolbarMenuId | null;
  isReadonly: boolean;
  selectedLayout: LayoutAlgorithmName;
  selectedNodeIds: readonly ElementId[];
  drillDownGroupId: ElementId | null;
  spacingScale: number;
  layoutNodeGap: number;
  layoutRankGap: number;
  zoneDim: string | null;
  t: (key: string, params?: Record<string, string | number>) => string;
}>();

const emit = defineEmits<{
  'toggle-menu': [id: ToolbarMenuId];
  'close-menus': [];
  'update:selectedLayout': [val: LayoutAlgorithmName];
  'update:layoutNodeGap': [val: number];
  'update:layoutRankGap': [val: number];
  'scale-spacing': [scale: number];
  'apply-spacing-preset': [preset: SpacingPresetId];
  'run-layout': [algo: LayoutAlgorithmName];
  'run-selection-layout': [algo: LayoutAlgorithmName];
  'run-incremental-layout': [];
  'demo-incremental-add': [];
  'simulate-ai-layout': [];
  'update:zoneDim': [val: string | null];
}>();
</script>

<template>
  <div class="menu-wrap">
    <button
      type="button"
      class="menu-trigger"
      :class="{ active: openMenu === 'layout' }"
      @click="emit('toggle-menu', 'layout')"
    >
      <UiIcon name="layout" :size="14" /><span>{{ t('menu.layout') }}</span>
      <span v-if="selectedNodeIds.length >= 2" class="menu-badge">{{
        t('menu.selectedBadge', { n: selectedNodeIds.length })
      }}</span>▾
    </button>
    <div v-if="openMenu === 'layout'" class="menu-panel menu-panel-wide">
      <div class="menu-section">{{ t('menu.layoutAlgo') }}</div>
      <div class="menu-row">
        <UiSelect
          size="sm"
          style="flex: 1; min-width: 0"
          :model-value="selectedLayout"
          :disabled="isReadonly"
          :options="LAYOUT_OPTIONS"
          :min-menu-width="196"
          @update:model-value="emit('update:selectedLayout', $event as LayoutAlgorithmName)"
        />
        <button
          type="button"
          class="accent"
          :disabled="isReadonly"
          @click="
            emit('run-layout', selectedLayout);
            emit('close-menus');
          "
        >
          {{ t('menu.layoutRunAll') }}
        </button>
      </div>
      <div class="menu-divider"></div>
      <div class="menu-section" style="display: flex; align-items: center; justify-content: space-between">
        <span>{{ t('menu.spacingSection') }}</span>
        <span class="menu-hint" style="font-weight: 500; text-transform: none">{{
          selectedNodeIds.length >= 2
            ? t('menu.spacingScopeSel', { n: selectedNodeIds.length })
            : drillDownGroupId
              ? t('menu.spacingScopeDrill')
              : t('menu.spacingScopeAll')
        }}</span>
      </div>
      <div class="menu-pills">
        <button
          type="button"
          :disabled="isReadonly"
          :class="{ accent: Math.abs(spacingScale - SPACING_PRESETS.compact.scale) < 0.03 }"
          @click="emit('apply-spacing-preset', 'compact')"
        >
          {{ t('menu.spacingCompact') }}
        </button>
        <button
          type="button"
          :disabled="isReadonly"
          :class="{ accent: Math.abs(spacingScale - SPACING_PRESETS.standard.scale) < 0.03 }"
          @click="emit('apply-spacing-preset', 'standard')"
        >
          {{ t('menu.spacingStandard') }}
        </button>
        <button
          type="button"
          :disabled="isReadonly"
          :class="{ accent: Math.abs(spacingScale - SPACING_PRESETS.spacious.scale) < 0.03 }"
          @click="emit('apply-spacing-preset', 'spacious')"
        >
          {{ t('menu.spacingSpacious') }}
        </button>
      </div>
      <div class="menu-row" style="gap: 8px; padding-top: 2px">
        <span class="menu-label" style="white-space: nowrap">{{ t('menu.spacingLiveScale') }}</span>
        <input
          :value="spacingScale"
          :disabled="isReadonly"
          type="range"
          min="0.5"
          max="1.8"
          step="0.05"
          style="flex: 1; accent-color: var(--pg-accent); cursor: pointer"
          :title="t('menu.spacingLiveScaleTitle')"
          @input="emit('scale-spacing', Number(($event.target as HTMLInputElement).value))"
        />
        <button
          type="button"
          :disabled="isReadonly"
          style="min-width: 44px; padding: 2px 6px; font-size: 11px"
          :title="t('menu.spacingResetScaleTitle')"
          @click="emit('scale-spacing', 1)"
        >
          {{ spacingScale.toFixed(2) }}x
        </button>
      </div>
      <div class="menu-row" style="gap: 8px; padding-top: 2px">
        <span class="menu-label" style="white-space: nowrap">{{ t('menu.spacingNodeGap') }}</span>
        <input
          :value="layoutNodeGap"
          :disabled="isReadonly"
          type="range"
          min="80"
          max="360"
          step="5"
          style="flex: 1; accent-color: var(--pg-accent); cursor: pointer"
          :title="t('menu.spacingNodeGapTitle')"
          @input="emit('update:layoutNodeGap', Number(($event.target as HTMLInputElement).value))"
        />
        <button
          type="button"
          :disabled="isReadonly"
          style="min-width: 44px; padding: 2px 6px; font-size: 11px"
          :title="t('menu.spacingResetNodeGapTitle')"
          @click="emit('update:layoutNodeGap', SPACING_PRESETS.standard.nodeGap)"
        >
          {{ layoutNodeGap }}px
        </button>
      </div>
      <div class="menu-row" style="gap: 8px; padding-top: 2px">
        <span class="menu-label" style="white-space: nowrap">{{ t('menu.spacingRankGap') }}</span>
        <input
          :value="layoutRankGap"
          :disabled="isReadonly"
          type="range"
          min="60"
          max="280"
          step="5"
          style="flex: 1; accent-color: var(--pg-accent); cursor: pointer"
          :title="t('menu.spacingRankGapTitle')"
          @input="emit('update:layoutRankGap', Number(($event.target as HTMLInputElement).value))"
        />
        <button
          type="button"
          :disabled="isReadonly"
          style="min-width: 44px; padding: 2px 6px; font-size: 11px"
          :title="t('menu.spacingResetRankGapTitle')"
          @click="emit('update:layoutRankGap', SPACING_PRESETS.standard.rankGap)"
        >
          {{ layoutRankGap }}px
        </button>
      </div>
      <div class="menu-divider"></div>
      <div class="menu-section">{{ t('menu.layoutLocal') }}</div>
      <button
        type="button"
        class="menu-item"
        :disabled="isReadonly || selectedNodeIds.length < 2"
        @click="
          emit('run-selection-layout', selectedLayout);
          emit('close-menus');
        "
      >
        <span class="ic-label"><UiIcon name="square" /><span>{{ t('menu.layoutSubgraph') }}</span></span>
        <span class="menu-hint">{{
          selectedNodeIds.length >= 2
            ? t('menu.layoutSubgraphHint', { n: selectedNodeIds.length })
            : t('menu.layoutSubgraphNeed')
        }}</span>
      </button>
      <button
        type="button"
        class="menu-item"
        :disabled="isReadonly"
        @click="
          emit('run-incremental-layout');
          emit('close-menus');
        "
      >
        <span class="ic-label"><UiIcon name="sparkle" /><span>{{ t('menu.layoutIncremental') }}</span></span>
        <span class="menu-hint">{{
          selectedNodeIds.length
            ? t('menu.layoutIncrementalSel', { n: selectedNodeIds.length })
            : t('menu.layoutIncrementalAuto')
        }}</span>
      </button>
      <button
        type="button"
        class="menu-item accent-item"
        :disabled="isReadonly"
        @click="
          emit('demo-incremental-add');
          emit('close-menus');
        "
      >
        <span class="ic-label"><UiIcon name="plus" /><span>{{ t('menu.layoutDemoAdd') }}</span></span>
        <span class="menu-hint">{{ t('menu.layoutDemoAddHint') }}</span>
      </button>
      <div class="menu-divider"></div>
      <div class="menu-section">{{ t('menu.layoutAiSection') }}</div>
      <button
        type="button"
        class="menu-item"
        :disabled="isReadonly"
        @click="
          emit('simulate-ai-layout');
          emit('close-menus');
        "
      >
        <span class="ic-label"><UiIcon name="cpu" /><span>{{ t('menu.layoutAiDemo') }}</span></span>
        <span class="menu-hint">{{ t('menu.layoutAiHint') }}</span>
      </button>
      <div class="menu-row">
        <span class="menu-label">{{ t('menu.zoneDim') }}</span>
        <UiSelect
          size="sm"
          style="flex: 1; min-width: 0"
          :model-value="zoneDim ?? ''"
          :options="[
            { value: '', label: t('zone.none') },
            { value: 'securityDomain', label: t('zone.securityDomain') },
            { value: 'subnet', label: t('zone.subnet') },
            { value: 'deviceType', label: t('zone.deviceType') },
          ]"
          :min-menu-width="176"
          @update:model-value="
            emit('update:zoneDim', ($event as string) || null);
            emit('close-menus');
          "
        />
      </div>
    </div>
  </div>
</template>
