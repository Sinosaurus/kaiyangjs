<script setup lang="ts">
import { useDemoTheme } from './_theme-helper';
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import { createTopoCanvas, type TopoCanvasInstance } from '@kaiyangjs/canvas';
import { TOPO_PROTOCOL_VERSION, VIEW_KEY_NONE, type ElementId, type TopoDocument } from '@kaiyangjs/core';

const { topoTheme, topoLocale } = useDemoTheme();

const stageRef = ref<HTMLDivElement | null>(null);
const selectedIds = shallowRef<readonly ElementId[]>([]);
let canvas: TopoCanvasInstance | null = null;

const doc: TopoDocument = {
  protocolVersion: TOPO_PROTOCOL_VERSION,
  id: 'doc-readonly-canvas',
  meta: {
    title: '支付核心链路（@kaiyangjs/canvas 只读展示）',
    createdAt: '2026-12-01T00:00:00Z',
    updatedAt: '2026-12-01T00:00:00Z',
    domainPacks: [],
    revision: 1,
  },
  graph: {
    attrsPolicy: 'collab',
    nodes: [
      {
        id: 'cdn',
        type: 'default-node',
        label: 'AWS CloudFront',
        groupId: null,
        attrs: { status: 'up', qps: '42k/s' },
      },
      { id: 'waf', type: 'default-node', label: 'AWS WAF', groupId: null, attrs: { status: 'up', qps: '38k/s' } },
      {
        id: 'pay-api',
        type: 'default-node',
        label: 'AWS API Gateway',
        groupId: null,
        attrs: { status: 'degraded', qps: '12k/s' },
      },
      {
        id: 'ledger-db',
        type: 'default-node',
        label: 'AWS Aurora 主库',
        groupId: null,
        attrs: { status: 'up', qps: '4.5k/s' },
      },
    ],
    edges: [
      {
        id: 'e1',
        type: 'default-edge',
        source: 'cdn',
        target: 'waf',
        directed: true,
        label: 'HTTPS',
        attrs: { rtt: '4ms' },
      },
      {
        id: 'e2',
        type: 'default-edge',
        source: 'waf',
        target: 'pay-api',
        directed: true,
        label: 'gRPC',
        attrs: { rtt: '9ms' },
      },
      {
        id: 'e3',
        type: 'default-edge',
        source: 'pay-api',
        target: 'ledger-db',
        directed: true,
        label: 'TLS-SQL',
        attrs: { rtt: '21ms' },
      },
    ],
  },
  groups: [],
  zoneDimensions: [],
  activeView: VIEW_KEY_NONE,
  views: {
    [VIEW_KEY_NONE]: {
      viewKey: VIEW_KEY_NONE,
      positions: {
        cdn: [120, 180],
        waf: [340, 180],
        'pay-api': [560, 180],
        'ledger-db': [780, 180],
      },
      pinned: {},
      edgeRoutes: {},
      layoutSpec: {
        root: { algorithm: 'dagre' },
        incremental: {
          neighborhoodHops: 1,
          maxDisplacement: 120,
          stability: 0.85,
          fullRelayoutRatio: 0.3,
          compactOnRemove: false,
        },
      },
      layoutSeed: 42,
      settings: {
        crossZoneGroup: 'fragment',
        zoneDropPolicy: 'clamp',
        autoPinOnDrag: false,
        snapToGrid: false,
        gridSize: 10,
        maxParallelEdges: 6,
      },
    },
  },
  styles: {
    classes: [],
    encodings: [
      {
        id: 'status-border',
        appliesTo: 'node',
        priority: 10,
        channels: {
          stroke: {
            kind: 'categorical',
            path: 'attrs.status',
            mapping: {
              up: { token: 'color.level.normal' },
              degraded: { token: 'color.level.warning' },
              down: { token: 'color.level.critical' },
            },
            fallback: { token: 'color.node.border' },
          },
        },
      },
    ],
    classAssignments: {},
    overrides: {},
  },
  theme: {
    themeId: 'dark',
    densityId: 'comfortable',
    overridePolicy: 'auto-contrast',
  },
};

function focusAlertNode() {
  if (!canvas) return;
  const pos = canvas.engine.getDocument().views[VIEW_KEY_NONE]?.positions['pay-api'];
  if (!pos) return;
  canvas.engine.selection.set(['pay-api'], 'local');
  const w = stageRef.value?.clientWidth || 700;
  const h = stageRef.value?.clientHeight || 360;
  const zoom = 1.25;
  canvas.setViewport({ zoom, x: pos[0] - w / (2 * zoom), y: pos[1] - h / (2 * zoom) });
}

watch(topoTheme, (theme) => {
  canvas?.update({ theme });
});

onMounted(() => {
  if (!stageRef.value) return;
  canvas = createTopoCanvas(stageRef.value, {
    document: doc,
    readonly: true,
    theme: topoTheme.value,
    locale: topoLocale.value,
    autoFit: true,
    onSelectionChange: (ids) => {
      selectedIds.value = ids;
    },
  });
});

onBeforeUnmount(() => {
  canvas?.dispose();
  canvas = null;
});
</script>

<template>
  <div class="viewer-shell">
    <header class="viewer-bar">
      <button class="demo-btn" @click="canvas?.fitView({ padding: 48 })">全局居中</button>
      <button class="demo-btn" @click="focusAlertNode">聚焦告警节点</button>
      <span class="demo-meta">当前选中：{{ selectedIds[0] ?? '无' }}</span>
    </header>
    <div ref="stageRef" class="viewer-canvas" />
  </div>
</template>

<style scoped>
.viewer-shell {
  display: flex;
  flex-direction: column;
  height: 420px;
  border: 1px solid var(--tk-demo-border);
  border-radius: 8px;
  overflow: hidden;
}
.viewer-bar {
  display: flex;
  gap: 8px;
  align-items: center;
  padding: 8px 12px;
  padding-right: 84px;
  background: var(--tk-demo-bar-bg);
  color: var(--tk-demo-text);
  font-size: 12px;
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
.demo-btn:hover {
  border-color: #38bdf8;
}
.demo-meta {
  margin-left: auto;
  color: var(--tk-demo-muted);
}
.viewer-canvas {
  position: relative;
  flex: 1;
  min-height: 0;
}
</style>
