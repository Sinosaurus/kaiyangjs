<script setup lang="ts">
import type { ElementId, TelemetrySnapshot } from '@kaiyangjs/core';
import type { MacroConstellationVisualStyle, ViewMode } from '@kaiyangjs/vue';
import UiIcon from '../UiIcon.vue';
import kaiyangLogo from '../assets/kaiyang-logo.svg';
import type { LegendDisplayItem } from './StageOverlays.vue';

export interface DisplayAlertNode {
  id: ElementId;
  label: string;
  severity: 'critical' | 'warn';
  detail: string;
}

defineProps<{
  scenarioLabel: string;
  activeLodTier: string;
  activeBackend: string;
  macroConstellation: boolean;
  macroVisualStyle: MacroConstellationVisualStyle;
  viewMode: ViewMode;
  statsSummary: { nodes: number; edges: number; groups: number };
  telemetrySnap: TelemetrySnapshot | null;
  alertNodes: DisplayAlertNode[];
  selectedIds: readonly ElementId[];
  legendTitle: string;
  legendItems: LegendDisplayItem[];
  disabledLegendKeys: Set<string>;
  getLegendSwatchColor: (tokenOrColor: string) => string;
  consoleOpen: boolean;
  touring: boolean;
  flowActive: boolean;
  dockIdle: boolean;
  st: (key: string) => string;
  t: (key: string, params?: Record<string, string | number>) => string;
}>();

const emit = defineEmits<{
  'exit-display': [];
  'toggle-console': [];
  'toggle-tour': [];
  'focus-next-alert': [];
  'focus-node': [id: ElementId];
  'toggle-view-25d': [];
  'toggle-flow': [];
  'toggle-macro': [];
  'select-macro-style': [style: MacroConstellationVisualStyle];
  'toggle-legend': [key: string];
}>();

const MACRO_PRESETS: ReadonlyArray<{ id: MacroConstellationVisualStyle; labelKey: string }> = [
  { id: 'orbital', labelKey: 'stage.style.orbital' },
  { id: 'observatory', labelKey: 'stage.style.observatory' },
  { id: 'micro-constellation', labelKey: 'stage.style.micro-constellation' },
  { id: 'isometric-25d', labelKey: 'stage.style.isometric-25d' },
  { id: 'nebula-glass', labelKey: 'stage.style.nebula-glass' },
  { id: 'atlas-mesh', labelKey: 'stage.style.atlas-mesh' },
];
</script>

<template>
  <!-- Top Perimeter Telemetry Band -->
  <div class="display-topbar">
    <div class="display-title-card">
      <img :src="kaiyangLogo" alt="Kaiyang" class="brand-logo" width="26" height="26" />
      <div>
        <div class="display-title-main">Kaiyang · {{ scenarioLabel }}</div>
        <div class="display-title-sub">
          {{ macroConstellation ? macroVisualStyle : 'standard' }} · {{ activeLodTier }} ·
          {{ activeBackend.toUpperCase() }}
        </div>
      </div>
    </div>

    <div class="display-right-group">
      <div class="display-kpi-strip" role="status" aria-live="polite">
        <div class="display-kpi-item">
          <span class="display-kpi-label">{{ st('kpiNodes') }}</span>
          <span class="display-kpi-val">{{ statsSummary.nodes }}</span>
        </div>
        <span class="display-kpi-sep"></span>
        <div class="display-kpi-item">
          <span class="display-kpi-label">{{ st('kpiHealth') }}</span>
          <span class="display-kpi-val is-ok">
            {{
              statsSummary.nodes > 0
                ? `${(((statsSummary.nodes - alertNodes.length) / statsSummary.nodes) * 100).toFixed(1)}%`
                : '100%'
            }}
          </span>
        </div>
        <span class="display-kpi-sep"></span>
        <div class="display-kpi-item">
          <span class="display-kpi-label">{{ st('kpiAlerts') }}</span>
          <span class="display-kpi-val" :class="alertNodes.length > 0 ? 'is-alert' : 'is-ok'">
            {{ alertNodes.length }}
          </span>
        </div>
        <template v-if="telemetrySnap">
          <span class="display-kpi-sep"></span>
          <div class="display-kpi-item">
            <span class="display-kpi-label">{{ st('kpiFrameP95') }}</span>
            <span class="display-kpi-val">{{ telemetrySnap.metrics.frameMs.p95.toFixed(1) }} ms</span>
          </div>
        </template>
      </div>

      <button
        type="button"
        class="display-action-btn"
        :class="{ active: consoleOpen }"
        :title="st('openConsoleTitle')"
        @click="emit('toggle-console')"
      >
        <UiIcon name="sliders" :size="14" />
        <span>{{ st('openConsole') }}</span>
      </button>
      <button type="button" class="display-action-btn" :title="st('exitDisplayTitle')" @click="emit('exit-display')">
        <UiIcon name="x" :size="14" />
        <span>{{ st('exitDisplay') }}</span>
      </button>
    </div>
  </div>

  <!-- Right Floating Alert Spotlight & Compact Legend -->
  <aside class="display-alert-card" aria-label="Alert spotlight">
    <div class="display-alert-head">
      <span class="rail-row-main">
        <UiIcon name="alert-triangle" :size="13" />
        <span>{{ st('alertTitle') }} ({{ alertNodes.length }})</span>
      </span>
      <button v-if="alertNodes.length > 0" type="button" class="rail-chip" @click="emit('focus-next-alert')">
        {{ st('nextAlert') }}
      </button>
    </div>

    <div v-if="alertNodes.length === 0" class="rail-kv">
      <span>{{ st('alertEmpty') }}</span>
    </div>
    <button
      v-for="item in alertNodes.slice(0, 5)"
      :key="item.id"
      type="button"
      class="display-alert-item"
      :class="{ 'is-crit': item.severity === 'critical' || selectedIds.includes(item.id) }"
      @click="emit('focus-node', item.id)"
    >
      <div style="font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap">
        {{ item.label }}
      </div>
      <div style="font-size: 11px; color: var(--pg-text-muted); margin-top: 2px">{{ item.detail }}</div>
    </button>

    <div
      v-if="legendItems.length > 0"
      class="rail-section"
      style="padding-top: 8px; border-top: 1px solid var(--pg-border)"
    >
      <div class="rail-section-title"><span>{{ legendTitle }}</span></div>
      <button
        v-for="item in legendItems"
        :key="item.key"
        type="button"
        class="rail-row-btn"
        :class="{ 'is-off': disabledLegendKeys.has(item.key) }"
        @click="emit('toggle-legend', item.key)"
      >
        <span class="rail-row-main">
          <span class="rail-swatch" :style="{ background: getLegendSwatchColor(item.tokenOrColor) }"></span>
          <span class="rail-row-label">{{ item.label }}</span>
        </span>
        <span class="rail-count">{{ item.count }}</span>
      </button>
    </div>
  </aside>

  <!-- Bottom Presentation Control Dock -->
  <div class="display-bottom-dock" :class="{ 'is-idle': dockIdle }" role="toolbar">
    <button type="button" class="display-dock-btn" :class="{ active: touring }" @click="emit('toggle-tour')">
      <UiIcon :name="touring ? 'pause' : 'play'" :size="13" />
      <span>{{ touring ? st('tourStop') : st('tourStart') }}</span>
    </button>
    <button v-if="alertNodes.length > 0" type="button" class="display-dock-btn" @click="emit('focus-next-alert')">
      <UiIcon name="target" :size="13" />
      <span>{{ st('focusAlert') }}</span>
    </button>
    <button
      type="button"
      class="display-dock-btn"
      :class="{ active: viewMode === '2.5d' }"
      @click="emit('toggle-view-25d')"
    >
      <UiIcon name="layout" :size="13" />
      <span>{{ viewMode === '2.5d' ? '2.5D' : '2D' }}</span>
    </button>
    <button type="button" class="display-dock-btn" :class="{ active: flowActive }" @click="emit('toggle-flow')">
      <UiIcon name="activity" :size="13" />
      <span>{{ t('menu.startFlow') }}</span>
    </button>
    <span class="display-dock-sep"></span>
    <button
      type="button"
      class="display-dock-btn"
      :class="{ active: macroConstellation }"
      @click="emit('toggle-macro')"
    >
      <UiIcon name="sparkle" :size="13" />
      <span>{{ t('toolbar.macro') }}</span>
    </button>
    <button
      v-for="preset in MACRO_PRESETS"
      :key="preset.id"
      type="button"
      class="display-dock-btn"
      :class="{ active: macroConstellation && macroVisualStyle === preset.id }"
      @click="emit('select-macro-style', preset.id)"
    >
      {{ t(preset.labelKey) }}
    </button>
  </div>
</template>
