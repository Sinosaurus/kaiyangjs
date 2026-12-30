<script setup lang="ts">
import { ref } from 'vue';
import type { BuiltinLocaleId, ElementId, LayoutAlgorithmName } from '@kaiyangjs/core';
import type {
  ActiveRenderBackend,
  LodThresholdConfig,
  MacroConstellationVisualStyle,
  RendererPreference,
  WheelMode,
} from '@kaiyangjs/vue';
import UiIcon from '../UiIcon.vue';
import UiSelect from './UiSelect.vue';
import { LAYOUT_OPTIONS, type UiEdgeStyle } from '../types';
import type { LegendDisplayItem } from './StageOverlays.vue';

const props = defineProps<{
  macroConstellation: boolean;
  macroVisualStyle: MacroConstellationVisualStyle;
  denseEdgeThreshold: number;
  legendTitle: string;
  legendItems: LegendDisplayItem[];
  disabledLegendKeys: Set<string>;
  getLegendSwatchColor: (tokenOrColor: string) => string;
  hasFlowAnim: boolean;
  parallelReflowActive: boolean;
  selectedNodeIds: readonly ElementId[];
  analysisHighlightSize: number;
  liveTelemetryActive: boolean;
  liveTelemetryVersion: number;
  hasDiffBaseline: boolean;
  diffActive: boolean;
  diffSummaryText: string;
  showTacticalDock: boolean;
  showVisibilityPanel: boolean;
  isReadonly: boolean;
  resizable: boolean;
  selectedLayout: LayoutAlgorithmName;
  zoneDim: string | null;
  edgeAnchorMode: 'edge' | 'center';
  exportScale: number;
  wheelMode: WheelMode;
  rendererPref: RendererPreference;
  activeBackend: ActiveRenderBackend;
  themeId: 'dark' | 'light';
  locale: BuiltinLocaleId;
  autoGroupCollapseOnZoom: boolean;
  lodConfig: LodThresholdConfig;
  st: (key: string) => string;
  t: (key: string, params?: Record<string, string | number>) => string;
}>();

const emit = defineEmits<{
  close: [];
  'toggle-macro': [];
  'select-macro-style': [style: MacroConstellationVisualStyle];
  'drill-quick': [kind: 'tiny' | 'mega'];
  'toggle-dense-denoise': [];
  'toggle-legend': [key: string];
  'toggle-tactical': [];
  'toggle-visibility': [];
  'start-flow': [];
  'stop-flow': [];
  'toggle-parallel-reflow': [];
  'run-nhop': [];
  'run-shortest-path': [];
  'clear-highlight': [];
  'open-command-palette': [];
  'toggle-live-telemetry': [];
  'capture-diff-baseline': [];
  'toggle-diff-compare': [];
  'open-collab': [];
  'open-bench': [];
  'update:selectedLayout': [val: LayoutAlgorithmName];
  'run-layout': [algo: LayoutAlgorithmName];
  'run-incremental-layout': [];
  'demo-incremental-add': [];
  'simulate-ai-layout': [];
  'update:zoneDim': [val: string | null];
  'inject-alarm': [];
  'toggle-all-groups': [collapse: boolean];
  'apply-edge-style': [style: UiEdgeStyle];
  'toggle-edge-anchor': [];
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

const tab = ref<'macro' | 'analyze' | 'edit' | 'settings'>('macro');

const MACRO_STYLES: ReadonlyArray<{ id: MacroConstellationVisualStyle; labelKey: string }> = [
  { id: 'orbital', labelKey: 'stage.style.orbital' },
  { id: 'observatory', labelKey: 'stage.style.observatory' },
  { id: 'micro-constellation', labelKey: 'stage.style.micro-constellation' },
  { id: 'isometric-25d', labelKey: 'stage.style.isometric-25d' },
  { id: 'nebula-glass', labelKey: 'stage.style.nebula-glass' },
  { id: 'atlas-mesh', labelKey: 'stage.style.atlas-mesh' },
];
</script>

<template>
  <aside class="display-console-drawer" aria-label="Full feature console">
    <div class="rail-header">
      <span>{{ st('consoleTitle') }}</span>
      <button type="button" class="rail-icon-btn" @click="emit('close')">
        <UiIcon name="x" :size="13" />
      </button>
    </div>

    <div class="display-console-tabs" role="tablist">
      <button type="button" class="display-console-tab" :class="{ active: tab === 'macro' }" @click="tab = 'macro'">
        {{ st('consoleTabMacro') }}
      </button>
      <button type="button" class="display-console-tab" :class="{ active: tab === 'analyze' }" @click="tab = 'analyze'">
        {{ st('consoleTabAnalyze') }}
      </button>
      <button type="button" class="display-console-tab" :class="{ active: tab === 'edit' }" @click="tab = 'edit'">
        {{ st('consoleTabEdit') }}
      </button>
      <button
        type="button"
        class="display-console-tab"
        :class="{ active: tab === 'settings' }"
        @click="tab = 'settings'"
      >
        {{ st('consoleTabSettings') }}
      </button>
    </div>

    <div class="rail-scroll">
      <template v-if="tab === 'macro'">
        <div class="rail-section">
          <div class="rail-section-title"><span>{{ st('macroPresets') }}</span></div>
          <button
            type="button"
            class="rail-row-btn"
            :class="{ 'is-active': props.macroConstellation }"
            @click="emit('toggle-macro')"
          >
            <span class="rail-row-main"><UiIcon name="sparkle" :size="13" /><span>{{ t('toolbar.macro') }}</span></span>
            <span class="rail-count">{{ props.macroConstellation ? t('stage.on') : t('stage.off') }}</span>
          </button>
          <div class="rail-grid-2">
            <button
              v-for="preset in MACRO_STYLES"
              :key="preset.id"
              type="button"
              class="rail-chip"
              :class="{ active: props.macroVisualStyle === preset.id }"
              @click="emit('select-macro-style', preset.id)"
            >
              {{ t(preset.labelKey) }}
            </button>
          </div>
          <div class="rail-grid-2">
            <button type="button" class="rail-chip" @click="emit('drill-quick', 'tiny')">{{ st('drillTiny') }}</button>
            <button type="button" class="rail-chip" @click="emit('drill-quick', 'mega')">{{ st('drillMega') }}</button>
            <button
              type="button"
              class="rail-chip"
              :class="{ active: props.denseEdgeThreshold > 0 }"
              @click="emit('toggle-dense-denoise')"
            >
              {{ t('stage.denseDenoise', { state: props.denseEdgeThreshold > 0 ? t('stage.on') : t('stage.off') }) }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :class="{ active: props.showTacticalDock }"
              @click="emit('toggle-tactical')"
            >
              {{ t('toolbar.tactical') }}
            </button>
          </div>
        </div>

        <div class="rail-section">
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
      </template>

      <template v-else-if="tab === 'analyze'">
        <div class="rail-section">
          <div class="rail-section-title"><span>{{ t('menu.analyzeFlow') }}</span></div>
          <button v-if="!hasFlowAnim" type="button" class="rail-row-btn" @click="emit('start-flow')">
            <span class="rail-row-main"><UiIcon name="play" :size="13" /><span>{{ t('menu.startFlow') }}</span></span>
          </button>
          <button v-else type="button" class="rail-row-btn is-active" @click="emit('stop-flow')">
            <span class="rail-row-main"><UiIcon name="stop" :size="13" /><span>{{ t('menu.stopFlow') }}</span></span>
          </button>
          <button
            type="button"
            class="rail-row-btn"
            :class="{ 'is-active': parallelReflowActive }"
            @click="emit('toggle-parallel-reflow')"
          >
            <span class="rail-row-main"
              ><UiIcon name="route" :size="13" /><span>{{
                parallelReflowActive ? t('menu.parallelReflowStop') : t('menu.parallelReflowStart')
              }}</span></span
            >
            <span class="rail-count">ping-pong</span>
          </button>
          <button type="button" class="rail-row-btn" :disabled="selectedNodeIds.length === 0" @click="emit('run-nhop')">
            <span class="rail-row-main"><UiIcon name="search" :size="13" /><span>{{ t('menu.nhop') }}</span></span>
          </button>
          <button
            type="button"
            class="rail-row-btn"
            :disabled="selectedNodeIds.length < 2"
            @click="emit('run-shortest-path')"
          >
            <span class="rail-row-main"
              ><UiIcon name="route" :size="13" /><span>{{ t('menu.shortestPath') }}</span></span
            >
          </button>
          <button v-if="analysisHighlightSize > 0" type="button" class="rail-row-btn" @click="emit('clear-highlight')">
            <span class="rail-row-main"><UiIcon name="x" :size="13" /><span>{{ t('menu.clearHighlight') }}</span></span>
          </button>
        </div>

        <div class="rail-section">
          <div class="rail-section-title"><span>{{ t('menu.microkernelSection') }}</span></div>
          <button type="button" class="rail-row-btn" @click="emit('open-command-palette')">
            <span class="rail-row-main"
              ><UiIcon name="sliders" :size="13" /><span>{{ t('menu.cmdPalette') }}</span></span
            >
            <span class="rail-count">⌘K</span>
          </button>
          <button
            type="button"
            class="rail-row-btn"
            :class="{ 'is-active': liveTelemetryActive }"
            @click="emit('toggle-live-telemetry')"
          >
            <span class="rail-row-main"
              ><UiIcon name="zap" :size="13" /><span>{{
                liveTelemetryActive ? t('menu.liveTelemetryStop') : t('menu.liveTelemetryStart')
              }}</span></span
            >
            <span class="rail-count">{{ liveTelemetryActive ? `v${liveTelemetryVersion}` : 'Off' }}</span>
          </button>
          <button type="button" class="rail-row-btn" @click="emit('capture-diff-baseline')">
            <span class="rail-row-main"><UiIcon name="pin" :size="13" /><span>{{ t('menu.diffBaseline') }}</span></span>
            <span class="rail-count">{{ hasDiffBaseline ? t('menu.diffRecorded') : 'Diff' }}</span>
          </button>
          <button
            type="button"
            class="rail-row-btn"
            :class="{ 'is-active': diffActive }"
            :disabled="!hasDiffBaseline"
            @click="emit('toggle-diff-compare')"
          >
            <span class="rail-row-main"
              ><UiIcon name="diff" :size="13" /><span>{{
                diffActive ? t('menu.diffCompareStop') : t('menu.diffCompareStart')
              }}</span></span
            >
            <span class="rail-count">{{ diffSummaryText || '+/~/-' }}</span>
          </button>
          <button type="button" class="rail-row-btn" @click="emit('open-collab')">
            <span class="rail-row-main"><UiIcon name="users" :size="13" /><span>{{ t('menu.collab') }}</span></span>
            <span class="rail-count">CRDT</span>
          </button>
          <button type="button" class="rail-row-btn" @click="emit('open-bench')">
            <span class="rail-row-main"><UiIcon name="activity" :size="13" /><span>{{ t('menu.bench') }}</span></span>
          </button>
        </div>
      </template>

      <template v-else-if="tab === 'edit'">
        <div class="rail-section">
          <div class="rail-section-title"><span>{{ st('layoutQuickTitle') }}</span></div>
          <UiSelect
            block
            size="sm"
            :model-value="selectedLayout"
            :disabled="isReadonly"
            :options="LAYOUT_OPTIONS"
            :min-menu-width="220"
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
            <button type="button" class="rail-chip" :disabled="isReadonly" @click="emit('run-incremental-layout')">
              {{ t('menu.layoutIncremental') }}
            </button>
            <button type="button" class="rail-chip" :disabled="isReadonly" @click="emit('demo-incremental-add')">
              {{ t('menu.layoutDemoAdd') }}
            </button>
            <button type="button" class="rail-chip" :disabled="isReadonly" @click="emit('simulate-ai-layout')">
              {{ t('menu.layoutAiDemo') }}
            </button>
          </div>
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
            :min-menu-width="200"
            @update:model-value="emit('update:zoneDim', ($event as string) || null)"
          />
        </div>

        <div class="rail-section">
          <div class="rail-section-title"><span>{{ st('editQuickTitle') }}</span></div>
          <div class="rail-grid-2">
            <button type="button" class="rail-chip" :disabled="isReadonly" @click="emit('inject-alarm')">
              {{ t('menu.injectAlarm') }}
            </button>
            <button
              type="button"
              class="rail-chip"
              :class="{ active: showVisibilityPanel }"
              @click="emit('toggle-visibility')"
            >
              {{ t('menu.visibilityManage') }}
            </button>
            <button type="button" class="rail-chip" @click="emit('toggle-all-groups', true)">
              {{ t('menu.collapseAll') }}
            </button>
            <button type="button" class="rail-chip" @click="emit('toggle-all-groups', false)">
              {{ t('menu.expandAll') }}
            </button>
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
              @click="emit('apply-edge-style', 'orthogonal')"
            >
              {{ t('edge.orthogonal') }}
            </button>
          </div>
          <button type="button" class="rail-row-btn" @click="emit('toggle-edge-anchor')">
            <span>{{ t('menu.edgeAnchor') }}</span>
            <span class="rail-count">{{
              edgeAnchorMode === 'edge' ? t('edge.anchorEdge') : t('edge.anchorCenter')
            }}</span>
          </button>
        </div>
      </template>

      <template v-else>
        <div class="rail-section">
          <div class="rail-section-title"><span>{{ st('exportSettingsTitle') }}</span></div>
          <div class="rail-grid-2">
            <button type="button" class="rail-chip" @click="emit('export-svg')">{{ t('menu.exportSvg') }}</button>
            <button type="button" class="rail-chip accent" @click="emit('export-png')">
              {{ t('menu.exportPng') }} {{ exportScale }}x
            </button>
          </div>
          <UiSelect
            block
            size="sm"
            :model-value="exportScale"
            :options="[
              { value: 1, label: t('menu.png1x') },
              { value: 2, label: t('menu.png2x') },
              { value: 4, label: t('menu.png4x') },
            ]"
            :min-menu-width="180"
            @update:model-value="emit('update:exportScale', Number($event))"
          />
          <UiSelect
            block
            size="sm"
            :model-value="wheelMode"
            :options="[
              { value: 'auto', label: t('wheel.auto') },
              { value: 'zoom', label: t('wheel.zoom') },
              { value: 'pan', label: t('wheel.pan') },
            ]"
            :min-menu-width="180"
            @update:model-value="emit('update:wheelMode', $event as WheelMode)"
          />
          <UiSelect
            block
            size="sm"
            :model-value="rendererPref"
            :options="[
              { value: 'auto', label: `Auto (${activeBackend.toUpperCase()})` },
              { value: 'webgl2', label: 'WebGL2' },
              { value: 'canvas2d', label: 'Canvas2D' },
            ]"
            :min-menu-width="180"
            @update:model-value="emit('update:rendererPref', $event as RendererPreference)"
          />
          <div class="rail-grid-2">
            <button type="button" class="rail-chip" @click="emit('toggle-theme')">
              {{ themeId === 'dark' ? t('menu.themeDark') : t('menu.themeLight') }}
            </button>
            <button type="button" class="rail-chip" @click="emit('toggle-locale')">{{ t('menu.langLabel') }}</button>
          </div>
          <button
            type="button"
            class="rail-row-btn"
            :class="{ 'is-active': isReadonly }"
            @click="emit('update:isReadonly', !isReadonly)"
          >
            <span>{{ t('menu.readonly') }}</span>
            <span class="rail-count">{{ isReadonly ? t('stage.on') : t('stage.off') }}</span>
          </button>
          <button
            type="button"
            class="rail-row-btn"
            :class="{ 'is-active': resizable }"
            @click="emit('update:resizable', !resizable)"
          >
            <span>{{ t('menu.resizable') }}</span>
            <span class="rail-count">{{ resizable ? t('stage.on') : t('stage.off') }}</span>
          </button>
          <button
            type="button"
            class="rail-row-btn"
            :class="{ 'is-active': autoGroupCollapseOnZoom }"
            @click="emit('update:autoGroupCollapseOnZoom', !autoGroupCollapseOnZoom)"
          >
            <span>{{ t('menu.autoGroupCollapse') }}</span>
            <span class="rail-count">{{ autoGroupCollapseOnZoom ? t('stage.on') : t('stage.off') }}</span>
          </button>
          <div class="rail-grid-2">
            <button type="button" class="rail-chip" @click="emit('reset-lod')">{{ t('lod.reset') }}</button>
            <button type="button" class="rail-chip" @click="emit('restore-demo')">{{ t('menu.restoreDemo') }}</button>
          </div>
          <button type="button" class="rail-row-btn" @click="emit('open-help')">
            <span class="rail-row-main"><UiIcon name="help" :size="13" /><span>{{ t('menu.help') }}</span></span>
          </button>
        </div>
      </template>
    </div>
  </aside>
</template>
