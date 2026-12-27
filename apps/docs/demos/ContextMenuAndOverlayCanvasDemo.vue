<script setup lang="ts">
import { createTopoEngine } from '@kaiyangjs/core';

import { useDemoTheme } from './_theme-helper';
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue';
import type { ElementId, HitTarget, Point, TopoEngineInstance, ViewportState } from '@kaiyangjs/core';
import { computeMinimapProjection, minimapPointToCamera } from '@kaiyangjs/plugin-minimap';
import { createTopoCanvas, type TopoCanvasInstance } from '@kaiyangjs/canvas';
import { createItNetDemoDocument, itNetPack } from '@kaiyangjs/preset-itnet';

const { isDark, topoTheme, topoLocale, localizeDoc } = useDemoTheme();

const doc = localizeDoc(createItNetDemoDocument());
const topoRef = ref<TopoCanvasInstance | null>(null);
const engineRef = shallowRef<TopoEngineInstance | null>(null);
const selectedIds = shallowRef<readonly ElementId[]>([]);
const canUndo = ref(false);
const canRedo = ref(false);
const viewport = ref<ViewportState>({ x: 0, y: 0, zoom: 1, lodLevel: 3 });
const docVersion = ref(0);
let seq = 1;

interface MenuAction {
  label: string;
  danger?: boolean;
  run: () => void;
}

const contextMenu = ref<{ x: number; y: number; title: string; actions: MenuAction[] } | null>(null);

const MINIMAP_W = 168;
const MINIMAP_H = 104;
const demoRootRef = ref<HTMLElement | null>(null);
const canvasSize = ref({ width: 760, height: 480 });
let resizeObserver: ResizeObserver | null = null;

onMounted(() => {
  const el = demoRootRef.value;
  if (!el) return;
  const updateSize = () => {
    const rect = el.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      canvasSize.value = { width: Math.round(rect.width), height: Math.round(rect.height) };
    }
  };
  updateSize();
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(el);
  }
});

onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
});

const minimapProj = computed(() => {
  void docVersion.value;
  const engine = engineRef.value;
  if (!engine) return null;
  const cur = engine.getDocument();
  const pos = cur.views[cur.activeView]?.positions ?? {};
  return computeMinimapProjection({
    minimapWidth: MINIMAP_W,
    minimapHeight: MINIMAP_H,
    canvasWidth: canvasSize.value.width,
    canvasHeight: canvasSize.value.height,
    camera: { tx: viewport.value.x, ty: viewport.value.y, zoom: viewport.value.zoom },
    nodes: cur.graph.nodes.map((n) => ({
      id: n.id,
      x: pos[n.id]?.[0] ?? 0,
      y: pos[n.id]?.[1] ?? 0,
    })),
  });
});

function onMinimapClick(e: MouseEvent) {
  const proj = minimapProj.value;
  if (!proj) return;
  const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
  const nextCam = minimapPointToCamera(
    { x: e.clientX - rect.left, y: e.clientY - rect.top },
    proj,
    canvasSize.value.width,
    canvasSize.value.height,
    viewport.value.zoom
  );
  topoRef.value?.setViewport({ zoom: nextCam.zoom, x: -nextCam.tx / nextCam.zoom, y: -nextCam.ty / nextCam.zoom });
}

// 根据右键命中的对象类型，仅保留当前上下文支持的操作项
function onContextMenu(payload: { target: HitTarget; world: Point; screen: Point }) {
  const engine = engineRef.value;
  if (!engine) return;
  const { target, world, screen } = payload;

  if (target.kind === 'node' && target.id) {
    const node = engine.state.getNode(target.id);
    if (!node) return;
    const isPinned = Boolean(engine.getDocument().views[engine.state.activeView]?.pinned[target.id]);
    contextMenu.value = {
      x: screen.x,
      y: screen.y,
      title: `节点 · ${node.label ?? node.id}`,
      actions: [
        { label: '聚焦居中', run: () => canvasRef.value?.fitView() },
        {
          label: isPinned ? '取消钉住' : '硬钉位置 (Hard Pin)',
          run: () =>
            engine.execute('node.pin', {
              ids: [target.id!],
              pin: isPinned ? null : { kind: 'hard', source: 'user' },
            }),
        },
        {
          label: '删除节点（级联删边）',
          danger: true,
          run: () =>
            engine.execute('graph.applyPatch', {
              removeNodes: [target.id!],
              attrsMerge: 'shallow-merge',
              cascade: 'remove-edges',
            }),
        },
      ],
    };
    return;
  }

  if ((target.kind === 'edge' || target.kind === 'edge-label') && target.id) {
    contextMenu.value = {
      x: screen.x,
      y: screen.y,
      title: `连线 · ${target.id}`,
      actions: [
        {
          label: '设为 90° 正交折线',
          run: () =>
            engine.execute('edge.setRoute', { edgeId: target.id!, route: { mode: 'orthogonal', cornerRadius: 6 } }),
        },
        {
          label: '设为直线',
          run: () => engine.execute('edge.setRoute', { edgeId: target.id!, route: { mode: 'straight' } }),
        },
        {
          label: '恢复自动曲线',
          run: () => engine.execute('edge.setRoute', { edgeId: target.id!, route: { mode: 'auto-curve' } }),
        },
      ],
    };
    return;
  }

  if ((target.kind === 'group' || target.kind === 'group-header') && target.id) {
    const phase = engine.groups.getPhase(target.id).phase;
    contextMenu.value = {
      x: screen.x,
      y: screen.y,
      title: `分组 · ${engine.state.getGroup(target.id)?.label ?? target.id}`,
      actions: [
        {
          label: phase === 'collapsed' ? '展开分组' : '折叠分组',
          run: () =>
            engine.execute('group.toggle', {
              groupId: target.id!,
              state: phase === 'collapsed' ? 'expanded' : 'collapsed',
            }),
        },
        {
          label: '解散分组（保留成员）',
          danger: true,
          run: () => engine.execute('group.dissolve', { groupId: target.id!, keepChildren: true }),
        },
      ],
    };
    return;
  }

  // 空白画布右键
  contextMenu.value = {
    x: screen.x,
    y: screen.y,
    title: '画布操作',
    actions: [
      {
        label: '在此处新建服务器节点',
        run: () => {
          const id = `srv-ctx-${seq++}`;
          engine.transaction(`create:${id}`, (apply) => {
            apply({
              op: 'node.add',
              node: {
                id,
                type: 'device-card',
                label: `新建节点-${seq - 1}`,
                groupId: null,
                attrs: { deviceType: 'server', mgmtIp: `10.99.0.${seq}`, status: 'up', metrics: { cpu: 20 } },
              },
            });
            apply({
              op: 'position.set',
              view: engine.state.activeView,
              id,
              value: [Math.round(world.x), Math.round(world.y)],
            });
          });
        },
      },
      { label: '全局适配居中', run: () => canvasRef.value?.fitView() },
    ],
  };
}

function runAction(action: MenuAction) {
  action.run();
  contextMenu.value = null;
}

const stageRef = ref<HTMLDivElement | null>(null);
const canvasRef = ref<TopoCanvasInstance | null>(null);
let canvas: TopoCanvasInstance | null = null;

onMounted(() => {
  if (!stageRef.value) return;
  const engine = createTopoEngine({ domainPacks: [itNetPack] });
  canvas = createTopoCanvas(stageRef.value, {
    engine,
    theme: topoTheme.value,
    locale: topoLocale.value,
    document: doc,
    selection: selectedIds.value,
    autoFit: true,
    onSelectionChange: (ids) => {
      selectedIds.value = ids;
    },
    onChange: () => {
      docVersion.value += 1;
    },
    onHistoryChange: (h) => {
      canUndo.value = h.canUndo;
      canRedo.value = h.canRedo;
    },
    onViewportChange: (vp) => {
      viewport.value = vp;
    },
  });
  canvasRef.value = canvas;
  topoRef.value = canvas;
  engineRef.value = engine;
});

onBeforeUnmount(() => {
  const eng = canvas?.engine;
  canvas?.dispose();
  canvas = null;
  canvasRef.value = null;
  eng?.dispose();
});

watch(topoTheme, (v) => canvas?.update({ theme: v }), { deep: false });
watch(topoLocale, (v) => canvas?.update({ locale: v }), { deep: false });
watch(
  () => doc,
  (v) => canvas?.update({ document: v }),
  { deep: false }
);
watch(selectedIds, (v) => {
  if (!canvas) return;
  canvas.engine.selection.set(v ?? [], 'external');
});
</script>

<template>
  <div ref="demoRootRef" class="overlay-demo" @click="contextMenu = null">
    <div ref="stageRef" class="ky-canvas-stage" />
  </div>
</template>

<style scoped>
.overlay-demo {
  position: relative;
  height: 480px;
  border: 1px solid var(--tk-demo-border);
  border-radius: 8px;
  overflow: hidden;
}
.hud-toolbar {
  position: absolute;
  top: 12px;
  left: 12px;
  display: flex;
  gap: 6px;
  align-items: center;
  padding: 6px 8px;
  border-radius: 8px;
  background: var(--tk-demo-popover-bg);
  border: 1px solid var(--tk-demo-btn-border);
  pointer-events: auto;
}
.hud-btn {
  padding: 3px 8px;
  border-radius: 5px;
  border: 1px solid var(--tk-demo-btn-border);
  background: var(--tk-demo-btn-bg);
  color: var(--tk-demo-text);
  font-size: 12px;
  cursor: pointer;
}
.hud-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.hud-zoom {
  font-size: 11px;
  font-weight: 600;
  color: var(--tk-demo-accent-border);
  min-width: 38px;
  text-align: right;
}
.minimap-box {
  position: absolute;
  right: 12px;
  bottom: 12px;
  border-radius: 6px;
  background: var(--tk-demo-popover-bg);
  border: 1px solid var(--tk-demo-btn-border);
  box-shadow: var(--tk-demo-shadow);
  backdrop-filter: blur(6px);
  overflow: hidden;
  cursor: crosshair;
  pointer-events: auto;
}
.ctx-menu {
  position: absolute;
  z-index: 30;
  min-width: 176px;
  padding: 4px;
  border-radius: 6px;
  background: var(--tk-demo-bar-bg);
  border: 1px solid var(--tk-demo-btn-border);
  box-shadow: var(--tk-demo-shadow);
  pointer-events: auto;
}
.ctx-title {
  padding: 4px 8px;
  font-size: 11px;
  color: var(--tk-demo-muted);
  border-bottom: 1px solid var(--tk-demo-border);
  margin-bottom: 3px;
}
.ctx-item {
  display: block;
  width: 100%;
  text-align: left;
  padding: 6px 8px;
  border: none;
  border-radius: 4px;
  background: transparent;
  color: var(--tk-demo-text);
  font-size: 12px;
  cursor: pointer;
}
.ctx-item:hover {
  background: var(--tk-demo-btn-bg);
}
.ctx-item.danger {
  color: #f87171;
}

.ky-canvas-stage {
  position: relative;
  width: 100%;
  height: 100%;
}
</style>
