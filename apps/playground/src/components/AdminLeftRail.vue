<script setup lang="ts">
import { ref } from 'vue';
import type { ElementId, LayoutAlgorithmName } from '@kaiyangjs/core';
import UiIcon from '../UiIcon.vue';
import UiSelect from './UiSelect.vue';
import { LAYOUT_OPTIONS, type UiEdgeStyle } from '../types';
import { SPACING_PRESETS, type SpacingPresetId } from '../composables/useGraphOperations';
import type { LegendDisplayItem } from './StageOverlays.vue';

export interface RailGroupItem {
  id: ElementId;
  label: string;
  count: number;
}

defineProps<{
  isReadonly: boolean;
  legendTitle: string;
  legendItems: LegendDisplayItem[];
  disabledLegendKeys: Set<string>;
  getLegendSwatchColor: (tokenOrColor: string) => string;
  groups: RailGroupItem[];
  hiddenElementsCount: number;
  selectedIds: readonly ElementId[];
  selectedNodeIds: readonly ElementId[];
  selectedEdgeIds: readonly ElementId[];
  canDetachSelection: boolean;
  selectedLayout: LayoutAlgorithmName;
  spacingScale: number;
  layoutNodeGap: number;
  layoutRankGap: number;
  zoneDim: string | null;
  edgeAnchorMode: 'edge' | 'center';
  edgeWidthScale: number;
  parallelGap: number;
  st: (key: string) => string;
  t: (key: string, params?: Record<string, string | number>) => string;
}>();

const emit = defineEmits<{
  collapse: [];
  'toggle-legend': [key: string];
  'focus-group': [id: ElementId];
  'toggle-visibility': [];
  'open-collab': [];
  'open-bench': [];
  'open-help': [];
  'update:selectedLayout': [val: LayoutAlgorithmName];
  'run-layout': [algo: LayoutAlgorithmName];
  'run-selection-layout': [algo: LayoutAlgorithmName];
  'apply-spacing-preset': [preset: SpacingPresetId];
  'scale-spacing': [scale: number];
  'update:layoutNodeGap': [val: number];
  'update:layoutRankGap': [val: number];
  'run-incremental-layout': [];
  'demo-incremental-add': [];
  'simulate-ai-layout': [];
  'update:zoneDim': [val: string | null];
  'inject-alarm': [];
  'create-group': [];
  'detach-group': [];
  'toggle-all-groups': [collapse: boolean];
  'copy-selection': [];
  'cut-selection': [];
  'paste-clipboard': [];
  'align-nodes': [type: 'left' | 'right' | 'top' | 'bottom' | 'center-x' | 'center-y'];
  'distribute-nodes': [axis: 'horizontal' | 'vertical'];
  'rotate-nodes': [deg: number, relative: boolean];
  'toggle-node-ports': [];
  'apply-edge-style': [style: UiEdgeStyle];
  'toggle-edge-anchor': [];
  'update:edgeWidthScale': [val: number];
  'update:parallelGap': [val: number];
}>();

const activeTab = ref<'layers' | 'layout' | 'edit'>('layers');
</script>

<template>
  <aside class="admin-left-rail" aria-label="Resource and tool rail">
    <div class="rail-tabs" role="tablist">
      <button
        type="button"
        role="tab"
        class="rail-tab"
        :class="{ active: activeTab === 'layers' }"
        :aria-selected="activeTab === 'layers'"
        @click="activeTab = 'layers'"
      >
        {{ st('tabLayers') }}
      </button>
      <button
        type="button"
        role="tab"
        class="rail-tab"
        :class="{ active: activeTab === 'layout' }"
        :aria-selected="activeTab === 'layout'"
        @click="activeTab = 'layout'"
      >
        {{ st('tabLayout') }}
      </button>
      <button
        type="button"
        role="tab"
        class="rail-tab"
        :class="{ active: activeTab === 'edit' }"
        :aria-selected="activeTab === 'edit'"
        @click="activeTab = 'edit'"
      >
        {{ st('tabEdit') }}
      </button>
    </div>

    <div class="rail-scroll">
      <template v-if="activeTab === 'layers'">
        <div class="rail-section">
          <div class="rail-section-title">
            <span>{{ st('groupsTitle') }}</span>
            <button type="button" class="rail-icon-btn" :title="st('closeLeftRail')" @click="emit('collapse')">
              <UiIcon name="panel-left" :size="14" />
            </button>
          </div>
          <div v-if="groups.length === 0" class="rail-kv">
            <span>{{ st('noGroups') }}</span>
          </div>
          <button v-for="g in groups" :key="g.id" type="button" class="rail-row-btn" @click="emit('focus-group', g.id)">
            <span class="rail-row-main">
              <UiIcon name="folder" :size="14" />
              <span class="rail-row-label">{{ g.label }}</span>
            </span>
            <span class="rail-count">{{ g.count }}</span>
          </button>
        </div>

        <div class="rail-section">
          <div class="rail-section-title">
            <span>{{ st('quickTools') }}</span>
          </div>
          <button type="button" class="rail-row-btn" @click="emit('toggle-visibility')">
            <span class="rail-row-main">
              <UiIcon :name="hiddenElementsCount > 0 ? 'eye-off' : 'eye'" :size="14" />
              <span>{{ t('menu.visibilityManage') }}</span>
            </span>
            <span v-if="hiddenElementsCount > 0" class="rail-count">{{ hiddenElementsCount }}</span>
          </button>
          <button type="button" class="rail-row-btn" @click="emit('open-collab')">
            <span class="rail-row-main">
              <UiIcon name="users" :size="14" />
              <span>{{ t('menu.collab') }}</span>
            </span>
            <span class="rail-count">CRDT</span>
          </button>
          <button type="button" class="rail-row-btn" @click="emit('open-bench')">
            <span class="rail-row-main">
              <UiIcon name="activity" :size="14" />
              <span>{{ t('menu.bench') }}</span>
            </span>
            <span class="rail-count">Bench</span>
          </button>
          <button type="button" class="rail-row-btn" @click="emit('open-help')">
            <span class="rail-row-main">
              <UiIcon name="help" :size="14" />
              <span>{{ t('menu.help') }}</span>
            </span>
          </button>
        </div>
      </template>

      <template v-else-if="activeTab === 'layout'">
        <div class="rail-section">
          <div class="rail-section-title">
            <span>{{ st('layoutQuickTitle') }}</span>
            <button type="button" class="rail-icon-btn" :title="st('closeLeftRail')" @click="emit('collapse')">
              <UiIcon name="panel-left" :size="13" />
            </button>
          </div>
          <UiSelect
            block
            size="sm"
            :model-value="selectedLayout"
            :disabled="isReadonly"
            :options="LAYOUT_OPTIONS"
            :min-menu-width="210"
            @update:model-value="emit('update:selectedLayout', $event as LayoutAlgorithmName)"
          />
          <div class="rail-grid-2">
            <button
              type="button"
              class="rail-chip accent"
              :disabled="isReadonly"
              @click="emit('run-layout', selectedLayout)"
            >
              {{ t('menu.layoutRunAll') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="isReadonly || selectedNodeIds.length < 2"
              @click="emit('run-selection-layout', selectedLayout)"
            >
              {{ t('menu.layoutSubgraph') }}
            </button>
          </div>
        </div>

        <div class="rail-section">
          <div class="rail-section-title"><span>{{ t('menu.spacingSection') }}</span></div>
          <div class="rail-grid-3">
            <button
              type="button"
              class="rail-chip"
              :class="{ active: Math.abs(spacingScale - SPACING_PRESETS.compact.scale) < 0.03 }"
              :disabled="isReadonly"
              @click="emit('apply-spacing-preset', 'compact')"
            >
              {{ t('menu.spacingCompact') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :class="{ active: Math.abs(spacingScale - SPACING_PRESETS.standard.scale) < 0.03 }"
              :disabled="isReadonly"
              @click="emit('apply-spacing-preset', 'standard')"
            >
              {{ t('menu.spacingStandard') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :class="{ active: Math.abs(spacingScale - SPACING_PRESETS.spacious.scale) < 0.03 }"
              :disabled="isReadonly"
              @click="emit('apply-spacing-preset', 'spacious')"
            >
              {{ t('menu.spacingSpacious') }}
            </button>
          </div>
          <div class="rail-slider-row">
            <span>{{ spacingScale.toFixed(2) }}x</span>
            <input
              type="range"
              min="0.5"
              max="1.8"
              step="0.05"
              :value="spacingScale"
              :disabled="isReadonly"
              @input="emit('scale-spacing', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
          <div class="rail-slider-row">
            <span>{{ layoutNodeGap }}px</span>
            <input
              type="range"
              min="80"
              max="360"
              step="5"
              :value="layoutNodeGap"
              :disabled="isReadonly"
              @input="emit('update:layoutNodeGap', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
          <div class="rail-slider-row">
            <span>{{ layoutRankGap }}px</span>
            <input
              type="range"
              min="60"
              max="280"
              step="5"
              :value="layoutRankGap"
              :disabled="isReadonly"
              @input="emit('update:layoutRankGap', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
        </div>

        <div class="rail-section">
          <button type="button" class="rail-row-btn" :disabled="isReadonly" @click="emit('run-incremental-layout')">
            <span class="rail-row-main"
              ><UiIcon name="sparkle" :size="13" /><span>{{ t('menu.layoutIncremental') }}</span></span
            >
          </button>
          <button type="button" class="rail-row-btn" :disabled="isReadonly" @click="emit('demo-incremental-add')">
            <span class="rail-row-main"
              ><UiIcon name="plus" :size="13" /><span>{{ t('menu.layoutDemoAdd') }}</span></span
            >
          </button>
          <button type="button" class="rail-row-btn" :disabled="isReadonly" @click="emit('simulate-ai-layout')">
            <span class="rail-row-main"><UiIcon name="cpu" :size="13" /><span>{{ t('menu.layoutAiDemo') }}</span></span>
          </button>
        </div>

        <div class="rail-section">
          <div class="rail-section-title"><span>{{ t('menu.zoneDim') }}</span></div>
          <UiSelect
            block
            size="sm"
            :model-value="zoneDim ?? ''"
            :options="[
              { value: '', label: t('zone.none') },
              { value: 'securityDomain', label: t('zone.securityDomain') },
              { value: 'subnet', label: t('zone.subnet') },
              { value: 'deviceType', label: t('zone.deviceType') },
            ]"
            :min-menu-width="190"
            @update:model-value="emit('update:zoneDim', ($event as string) || null)"
          />
        </div>
      </template>

      <template v-else>
        <div class="rail-section">
          <div class="rail-section-title">
            <span>{{ st('editQuickTitle') }}</span>
            <button type="button" class="rail-icon-btn" :title="st('closeLeftRail')" @click="emit('collapse')">
              <UiIcon name="panel-left" :size="13" />
            </button>
          </div>
          <button type="button" class="rail-row-btn" :disabled="isReadonly" @click="emit('inject-alarm')">
            <span class="rail-row-main"><UiIcon name="zap" :size="13" /><span>{{ t('menu.injectAlarm') }}</span></span>
          </button>
          <div class="rail-grid-2">
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedIds.length === 0 || isReadonly"
              @click="emit('create-group')"
            >
              {{ t('menu.createGroup', { n: selectedIds.length }) }}
            </button>
            <button type="button" class="rail-chip" :disabled="!canDetachSelection" @click="emit('detach-group')">
              {{ t('menu.detachGroup') }}
            </button>
            <button type="button" class="rail-chip" @click="emit('toggle-all-groups', true)">
              {{ t('menu.collapseAll') }}
            </button>
            <button type="button" class="rail-chip" @click="emit('toggle-all-groups', false)">
              {{ t('menu.expandAll') }}
            </button>
          </div>
        </div>

        <div class="rail-section">
          <div class="rail-section-title"><span>{{ t('menu.clipboardSection') }}</span></div>
          <div class="rail-grid-3">
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedNodeIds.length === 0"
              @click="emit('copy-selection')"
            >
              {{ t('menu.copy') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedNodeIds.length === 0 || isReadonly"
              @click="emit('cut-selection')"
            >
              {{ t('menu.cut') }}
            </button>
            <button type="button" class="rail-chip" :disabled="isReadonly" @click="emit('paste-clipboard')">
              {{ t('menu.paste') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedNodeIds.length < 2 || isReadonly"
              @click="emit('align-nodes', 'left')"
            >
              {{ t('menu.alignLeft') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedNodeIds.length < 2 || isReadonly"
              @click="emit('align-nodes', 'center-x')"
            >
              {{ t('menu.alignCenterX') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedNodeIds.length < 2 || isReadonly"
              @click="emit('align-nodes', 'top')"
            >
              {{ t('menu.alignTop') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedNodeIds.length < 3 || isReadonly"
              @click="emit('distribute-nodes', 'horizontal')"
            >
              {{ t('menu.distH') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedNodeIds.length < 3 || isReadonly"
              @click="emit('distribute-nodes', 'vertical')"
            >
              {{ t('menu.distV') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedNodeIds.length !== 1 || isReadonly"
              @click="emit('toggle-node-ports')"
            >
              {{ t('menu.togglePorts') }}
            </button>
          </div>
          <div class="rail-grid-2">
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedNodeIds.length === 0 || isReadonly"
              @click="emit('rotate-nodes', 15, true)"
            >
              {{ t('menu.rotatePlus15') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="selectedNodeIds.length === 0 || isReadonly"
              @click="emit('rotate-nodes', 0, false)"
            >
              {{ t('menu.rotateReset') }}
            </button>
          </div>
        </div>

        <div class="rail-section">
          <div class="rail-section-title">
            <span>{{ st('edgeStyleTitle') }}</span>
            <span class="rail-count">{{ selectedEdgeIds.length || 'All' }}</span>
          </div>
          <div class="rail-grid-2">
            <button
              type="button"
              class="rail-chip"
              :disabled="isReadonly"
              @click="emit('apply-edge-style', 'auto-curve')"
            >
              {{ t('edge.curve') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="isReadonly"
              @click="emit('apply-edge-style', 'straight')"
            >
              {{ t('edge.straight') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="isReadonly"
              @click="emit('apply-edge-style', 'orthogonal')"
            >
              {{ t('edge.orthogonal') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :disabled="isReadonly"
              @click="emit('apply-edge-style', 'sharp-polyline')"
            >
              {{ t('edge.sharp') }}
            </button>
          </div>
          <button type="button" class="rail-row-btn" @click="emit('toggle-edge-anchor')">
            <span>{{ t('menu.edgeAnchor') }}</span>
            <span class="rail-count">{{
              edgeAnchorMode === 'edge' ? t('edge.anchorEdge') : t('edge.anchorCenter')
            }}</span>
          </button>
          <div class="rail-slider-row">
            <span>{{ edgeWidthScale.toFixed(1) }}x</span>
            <input
              type="range"
              min="0.4"
              max="3.0"
              step="0.1"
              :value="edgeWidthScale"
              @input="emit('update:edgeWidthScale', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
          <div class="rail-slider-row">
            <span>{{ parallelGap }}px</span>
            <input
              type="range"
              min="10"
              max="64"
              step="2"
              :value="parallelGap"
              @input="emit('update:parallelGap', Number(($event.target as HTMLInputElement).value))"
            />
          </div>
        </div>
      </template>
    </div>
  </aside>
</template>
