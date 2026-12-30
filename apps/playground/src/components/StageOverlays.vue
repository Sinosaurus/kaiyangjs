<script setup lang="ts">
import { ref } from 'vue';
import type { ElementId, TelemetrySnapshot } from '@kaiyangjs/core';
import type { MinimapProjection } from '@kaiyangjs/plugin-minimap';
import type { DrillDownOptions, MacroConstellationVisualStyle } from '@kaiyangjs/vue';
import UiIcon from '../UiIcon.vue';

const legendExpanded = ref(true);

export interface LegendDisplayItem {
  key: string;
  label: string;
  count: number;
  tokenOrColor: string;
}

export interface InspectorDetail {
  kind: string;
  title: string;
  rows: Array<[string, string]>;
}

export type LodTierId = 'L0' | 'L1' | 'L2' | 'L3' | 'L3+';

defineProps<{
  light: boolean;
  macroConstellation: boolean;
  macroVisualStyle?: MacroConstellationVisualStyle;
  drillDownGroupId: ElementId | null;
  drillDownOptions: DrillDownOptions;
  activeLodTier: LodTierId;
  groupCount: number;
  macroAlertCount: number;
  liveTelemetryActive: boolean;
  liveTelemetryVersion: number;
  diffActive: boolean;
  diffSummaryText: string;
  hiddenElementsCount: number;
  isReadonly: boolean;
  legendTitle: string;
  legendItems: LegendDisplayItem[];
  disabledLegendKeys: Set<string>;
  getLegendSwatchColor: (tokenOrColor: string) => string;
  currentZoom: number;
  showLodJumpers: boolean;
  showMinimap: boolean;
  minimapProj: (MinimapProjection & { nodesPath?: string }) | null;
  minimapW: number;
  minimapH: number;
  selectedIds: readonly ElementId[];
  showInspector: boolean;
  hideInspector?: boolean;
  hideLegend?: boolean;
  selectedPrimaryDetail: InspectorDetail | null;
  activeBackend: string;
  statsSummary: { nodes: number; edges: number; groups: number };
  telemetrySnap: TelemetrySnapshot | null;
  hudAria: string;
  zoomOutTitle: string;
  resetZoomTitle: string;
  zoomInTitle: string;
  inspectorRuntimeLabel: string;
  inspectorBackendLabel: string;
  inspectorCountsLabel: string;
  inspectorFrameMsLabel: string;
  inspectorHitMsLabel: string;
  inspectorHelpLinkLabel: string;
  t: (key: string, params?: Record<string, string | number>) => string;
}>();

const emit = defineEmits<{
  'focus-macro-alert': [];
  'reset-macro': [];
  'exit-macro': [];
  'select-macro-style': [style: MacroConstellationVisualStyle];
  'drill-quick': [kind: 'tiny' | 'mega'];
  'update-drill-options': [patch: Partial<DrillDownOptions>];
  'stop-live-telemetry': [];
  'toggle-diff-panel': [];
  'clear-diff': [];
  'open-visibility': [];
  'show-all-hidden': [];
  'toggle-legend': [key: string];
  'step-zoom': [factor: number];
  'reset-zoom': [];
  'toggle-lod-jumpers': [];
  'jump-lod-tier': [tier: LodTierId];
  'toggle-minimap': [];
  'close-inspector': [];
  'open-help': [];
  'minimap-down': [e: PointerEvent];
  'minimap-move': [e: PointerEvent];
  'minimap-up': [e: PointerEvent];
}>();

const LOD_TIERS: readonly LodTierId[] = ['L0', 'L1', 'L2', 'L3', 'L3+'];

const MACRO_STYLE_PRESETS: ReadonlyArray<{ id: MacroConstellationVisualStyle; labelKey: string }> = [
  { id: 'orbital', labelKey: 'stage.style.orbital' },
  { id: 'observatory', labelKey: 'stage.style.observatory' },
  { id: 'micro-constellation', labelKey: 'stage.style.micro-constellation' },
  { id: 'isometric-25d', labelKey: 'stage.style.isometric-25d' },
  { id: 'nebula-glass', labelKey: 'stage.style.nebula-glass' },
  { id: 'atlas-mesh', labelKey: 'stage.style.atlas-mesh' },
];
</script>

<template>
  <div
    v-if="macroConstellation || drillDownGroupId || liveTelemetryActive || diffActive || hiddenElementsCount > 0"
    class="mode-pills-bar"
    :class="{ 'is-light': light }"
  >
    <span v-if="macroConstellation && !drillDownGroupId" class="mode-pill">
      <UiIcon name="sparkle" :size="12" /> {{ t('stage.macroLabel', { tier: activeLodTier, groups: groupCount })
      }}{{ macroAlertCount > 0 ? t('stage.macroAlerts', { n: macroAlertCount }) : '' }}
      <span class="mode-pill-sep"></span>
      <button
        v-for="preset in MACRO_STYLE_PRESETS"
        :key="preset.id"
        type="button"
        class="mode-pill-x"
        :class="{ active: (macroVisualStyle ?? 'orbital') === preset.id }"
        @click="emit('select-macro-style', preset.id)"
      >
        {{ t(preset.labelKey) }}
      </button>
      <span class="mode-pill-sep"></span>
      <button
        type="button"
        class="mode-pill-x"
        :title="t('stage.tinyClusterTitle')"
        @click="emit('drill-quick', 'tiny')"
      >
        {{ t('stage.tinyCluster') }}
      </button>
      <button
        type="button"
        class="mode-pill-x"
        :title="t('stage.megaClusterTitle')"
        @click="emit('drill-quick', 'mega')"
      >
        {{ t('stage.megaCluster') }}
      </button>
      <button v-if="macroAlertCount > 0" type="button" class="mode-pill-x" @click="emit('focus-macro-alert')">
        {{ t('stage.focusAlert') }}
      </button>
      <button type="button" class="mode-pill-x" @click="emit('reset-macro')">{{ t('stage.overview') }}</button>
      <button type="button" class="mode-pill-x" @click="emit('exit-macro')">{{ t('stage.exit') }}</button>
    </span>
    <span v-if="drillDownGroupId" class="mode-pill drill">
      <span>{{ t('stage.external') }}</span>
      <button
        type="button"
        class="mode-pill-x"
        :class="{ active: (drillDownOptions.externalMode ?? 'aggregate') === 'aggregate' }"
        :title="t('stage.extAggregateTitle')"
        @click="emit('update-drill-options', { externalMode: 'aggregate' })"
      >
        {{ t('stage.extAggregate') }}
      </button>
      <button
        type="button"
        class="mode-pill-x"
        :class="{ active: drillDownOptions.externalMode === 'hidden' }"
        :title="t('stage.extHiddenTitle')"
        @click="emit('update-drill-options', { externalMode: 'hidden' })"
      >
        {{ t('stage.extHidden') }}
      </button>
      <button
        type="button"
        class="mode-pill-x"
        :class="{ active: drillDownOptions.externalMode === 'direct' }"
        :title="t('stage.extDirectTitle')"
        @click="emit('update-drill-options', { externalMode: 'direct' })"
      >
        {{ t('stage.extDirect') }}
      </button>
      <span class="mode-pill-sep"></span>
      <span>{{ t('stage.bundle') }}</span>
      <button
        type="button"
        class="mode-pill-x"
        :class="{ active: (drillDownOptions.intraEdgeBundleStrength ?? 0) === 0 }"
        @click="emit('update-drill-options', { intraEdgeBundleStrength: 0 })"
      >
        {{ t('stage.off') }}
      </button>
      <button
        type="button"
        class="mode-pill-x"
        :class="{ active: (drillDownOptions.intraEdgeBundleStrength ?? 0) === 0.45 }"
        @click="emit('update-drill-options', { intraEdgeBundleStrength: 0.45 })"
      >
        {{ t('stage.mid') }}
      </button>
      <button
        type="button"
        class="mode-pill-x"
        :class="{ active: (drillDownOptions.intraEdgeBundleStrength ?? 0) === 0.7 }"
        @click="emit('update-drill-options', { intraEdgeBundleStrength: 0.7 })"
      >
        {{ t('stage.strong') }}
      </button>
      <span class="mode-pill-sep"></span>
      <button
        type="button"
        class="mode-pill-x"
        :class="{ active: (drillDownOptions.denseEdgeThreshold ?? 80) > 0 }"
        :title="t('stage.denseDenoiseTitle')"
        @click="
          emit('update-drill-options', {
            denseEdgeThreshold: (drillDownOptions.denseEdgeThreshold ?? 80) > 0 ? 0 : 80,
          })
        "
      >
        {{
          t('stage.denseDenoise', {
            state: (drillDownOptions.denseEdgeThreshold ?? 80) > 0 ? t('stage.on') : t('stage.off'),
          })
        }}
      </button>
    </span>
    <span v-if="liveTelemetryActive" class="mode-pill live">
      <UiIcon name="zap" :size="12" /> {{ t('stage.liveTelemetry', { v: liveTelemetryVersion }) }}
      <button type="button" class="mode-pill-x" @click="emit('stop-live-telemetry')">{{ t('stage.stop') }}</button>
    </span>
    <span v-if="diffActive" class="mode-pill diff">
      <button
        type="button"
        class="mode-pill-link"
        :title="t('diff.pillToggleTitle')"
        @click="emit('toggle-diff-panel')"
      >
        <UiIcon name="diff" :size="12" /> {{ t('stage.diffCompare', { text: diffSummaryText }) }}
      </button>
      <button type="button" class="mode-pill-x" @click="emit('clear-diff')">{{ t('stage.exit') }}</button>
    </span>
    <span v-if="hiddenElementsCount > 0" class="mode-pill">
      <UiIcon name="eye-off" :size="12" /> {{ t('stage.hiddenCount', { n: hiddenElementsCount }) }}
      <button type="button" class="mode-pill-x" @click="emit('open-visibility')">{{ t('stage.manage') }}</button>
      <button v-if="!isReadonly" type="button" class="mode-pill-x" @click="emit('show-all-hidden')">
        {{ t('stage.showAll') }}
      </button>
    </span>
  </div>

  <aside v-if="!hideLegend" class="legend-panel" :class="{ 'is-light': light, 'is-collapsed': !legendExpanded }">
    <button
      type="button"
      class="legend-header"
      :title="legendExpanded ? 'Collapse legend' : 'Expand legend'"
      @click="legendExpanded = !legendExpanded"
    >
      <span class="legend-title">{{ legendTitle }}</span>
      <span class="legend-chevron">{{ legendExpanded ? '−' : '+' }}</span>
    </button>
    <div v-if="legendExpanded" class="legend-list">
      <button
        v-for="item in legendItems"
        :key="item.key"
        type="button"
        class="legend-row"
        :class="{ 'is-off': disabledLegendKeys.has(item.key) }"
        @click="emit('toggle-legend', item.key)"
      >
        <span class="legend-row-main">
          <span class="legend-swatch" :style="{ background: getLegendSwatchColor(item.tokenOrColor) }"></span>
          <span class="legend-row-label">{{ item.label }}</span>
        </span>
        <span class="legend-row-count">{{ item.count }}</span>
      </button>
    </div>
  </aside>

  <div
    class="lod-hud"
    :class="{ 'above-minimap': showMinimap && minimapProj, 'is-light': light }"
    role="region"
    :aria-label="hudAria"
  >
    <button type="button" class="lod-btn" :title="zoomOutTitle" @click="emit('step-zoom', 1 / 1.25)">−</button>
    <button type="button" class="lod-zoom-readout" :title="resetZoomTitle" @click="emit('reset-zoom')">
      {{ Math.round(currentZoom * 100) }}%
    </button>
    <button type="button" class="lod-btn" :title="zoomInTitle" @click="emit('step-zoom', 1.25)">+</button>
    <div class="lod-sep"></div>
    <button
      type="button"
      class="lod-pill"
      :data-tier="activeLodTier"
      :title="t('lod.toggleJumpers')"
      @click="emit('toggle-lod-jumpers')"
    >
      {{ activeLodTier }} ▾
    </button>
    <template v-if="showLodJumpers">
      <button
        v-for="tier in LOD_TIERS"
        :key="tier"
        type="button"
        class="lod-tier-btn"
        :class="{ active: activeLodTier === tier }"
        @click="emit('jump-lod-tier', tier)"
      >
        {{ tier }}
      </button>
    </template>
    <div class="lod-sep"></div>
    <button
      type="button"
      class="lod-btn"
      :title="showMinimap ? t('lod.hideMinimap') : t('lod.showMinimap')"
      @click="emit('toggle-minimap')"
    >
      <UiIcon name="map" :size="13" />
    </button>
  </div>

  <aside v-if="showInspector && !hideInspector" class="inspector" :class="{ 'is-light': light }">
    <div v-if="selectedPrimaryDetail" class="panel-section">
      <h4>
        <span>{{ selectedPrimaryDetail.kind }}: {{ selectedPrimaryDetail.title }}</span>
        <button type="button" class="inspector-close" @click="emit('close-inspector')">✕</button>
      </h4>
      <div v-for="[k, v] in selectedPrimaryDetail.rows" :key="k" class="kv-row">
        <span>{{ k }}</span><code>{{ v }}</code>
      </div>
    </div>
    <div class="panel-section">
      <h4>
        <span>{{ inspectorRuntimeLabel }}</span>
        <button v-if="!selectedPrimaryDetail" type="button" class="inspector-close" @click="emit('close-inspector')">
          ✕
        </button>
      </h4>
      <div class="kv-row"><span>{{ inspectorBackendLabel }}</span><code>{{ activeBackend.toUpperCase() }}</code></div>
      <div class="kv-row">
        <span>{{ inspectorCountsLabel }}</span
        ><code>{{ statsSummary.nodes }} / {{ statsSummary.edges }} / {{ statsSummary.groups }}</code>
      </div>
      <div v-if="telemetrySnap" class="kv-row">
        <span>{{ inspectorFrameMsLabel }}</span>
        <code
          >{{ telemetrySnap.metrics.frameMs.p50.toFixed(1) }} /
          {{ telemetrySnap.metrics.frameMs.p95.toFixed(1) }} ms</code
        >
      </div>
      <div v-if="telemetrySnap" class="kv-row">
        <span>{{ inspectorHitMsLabel }}</span>
        <code>{{ telemetrySnap.metrics.hitTestMs.p95.toFixed(2) }} ms</code>
      </div>
      <div class="kv-row">
        <span>{{ t('inspector.shortcuts') }}</span
        ><a href="#" @click.prevent="emit('open-help')">{{ inspectorHelpLinkLabel }}</a>
      </div>
    </div>
  </aside>

  <div
    v-if="showMinimap && minimapProj"
    class="minimap-card"
    :class="{ 'is-light': light }"
    :style="{ width: `${minimapW}px`, height: `${minimapH}px` }"
    @pointerdown="emit('minimap-down', $event)"
    @pointermove="emit('minimap-move', $event)"
    @pointerup="emit('minimap-up', $event)"
  >
    <svg :width="minimapW" :height="minimapH">
      <rect
        v-for="z in minimapProj.zones"
        :key="z.key"
        :x="z.rect.x"
        :y="z.rect.y"
        :width="z.rect.width"
        :height="z.rect.height"
        fill="rgba(56, 189, 248, 0.08)"
        stroke="rgba(148, 163, 184, 0.35)"
        stroke-width="1"
      />
      <path v-if="minimapProj.nodesPath" :d="minimapProj.nodesPath" fill="#94A3B8" />
      <template v-if="selectedIds.length > 0">
        <rect
          v-for="n in minimapProj.nodes.filter((item) => selectedIds.includes(item.id))"
          :key="n.id"
          :x="n.rect.x"
          :y="n.rect.y"
          :width="n.rect.width"
          :height="n.rect.height"
          rx="1.5"
          fill="#38BDF8"
        />
      </template>
      <rect
        :x="minimapProj.viewportRect.x"
        :y="minimapProj.viewportRect.y"
        :width="minimapProj.viewportRect.width"
        :height="minimapProj.viewportRect.height"
        rx="2"
        fill="rgba(29, 78, 216, 0.12)"
        stroke="#1d4ed8"
        stroke-width="1.5"
      />
    </svg>
    <span class="minimap-tag">{{ t('lod.minimapTag') }}</span>
  </div>
</template>

<style scoped src="../styles/stage-overlays.css"></style>
