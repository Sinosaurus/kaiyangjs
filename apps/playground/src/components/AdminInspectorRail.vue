<script setup lang="ts">
import type { TelemetrySnapshot } from '@kaiyangjs/core';
import UiIcon from '../UiIcon.vue';
import type { InspectorDetail } from './StageOverlays.vue';

defineProps<{
  selectedPrimaryDetail: InspectorDetail | null;
  activeBackend: string;
  statsSummary: { nodes: number; edges: number; groups: number };
  telemetrySnap: TelemetrySnapshot | null;
  inspectorRuntimeLabel: string;
  inspectorBackendLabel: string;
  inspectorCountsLabel: string;
  inspectorFrameMsLabel: string;
  inspectorHitMsLabel: string;
  inspectorHelpLinkLabel: string;
  shortcutsLabel: string;
}>();

const emit = defineEmits<{
  close: [];
  'open-help': [];
}>();
</script>

<template>
  <aside class="admin-right-rail" aria-label="Property inspector">
    <div class="rail-header">
      <span>{{
        selectedPrimaryDetail ? `${selectedPrimaryDetail.kind}: ${selectedPrimaryDetail.title}` : inspectorRuntimeLabel
      }}</span>
      <button type="button" class="rail-icon-btn" @click="emit('close')">
        <UiIcon name="x" :size="13" />
      </button>
    </div>

    <div class="rail-scroll">
      <div v-if="selectedPrimaryDetail" class="rail-section">
        <div v-for="[k, v] in selectedPrimaryDetail.rows" :key="k" class="rail-kv">
          <span>{{ k }}</span><code>{{ v }}</code>
        </div>
      </div>

      <div class="rail-section">
        <div class="rail-section-title"><span>{{ inspectorRuntimeLabel }}</span></div>
        <div class="rail-kv">
          <span>{{ inspectorBackendLabel }}</span><code>{{ activeBackend.toUpperCase() }}</code>
        </div>
        <div class="rail-kv">
          <span>{{ inspectorCountsLabel }}</span>
          <code>{{ statsSummary.nodes }} / {{ statsSummary.edges }} / {{ statsSummary.groups }}</code>
        </div>
        <div v-if="telemetrySnap" class="rail-kv">
          <span>{{ inspectorFrameMsLabel }}</span>
          <code
            >{{ telemetrySnap.metrics.frameMs.p50.toFixed(1) }} /
            {{ telemetrySnap.metrics.frameMs.p95.toFixed(1) }} ms</code
          >
        </div>
        <div v-if="telemetrySnap" class="rail-kv">
          <span>{{ inspectorHitMsLabel }}</span>
          <code>{{ telemetrySnap.metrics.hitTestMs.p95.toFixed(2) }} ms</code>
        </div>
        <div class="rail-kv">
          <span>{{ shortcutsLabel }}</span>
          <a href="#" @click.prevent="emit('open-help')">{{ inspectorHelpLinkLabel }}</a>
        </div>
      </div>
    </div>
  </aside>
</template>
