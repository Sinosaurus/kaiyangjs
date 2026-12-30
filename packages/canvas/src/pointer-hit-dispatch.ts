import type { ElementId, HitTarget, Point, TopoDocument, TopoEngineInstance } from '@kaiyangjs/core';
import type { LodThresholdConfig } from '@kaiyangjs/scene';
import {
  getActiveMacroAnchorSpotlight,
  getMacroRenderedHits,
  hitTestMacroClusterBubble,
  hitTestMacroClusterLink,
  hitTestMacroEscapeNode,
  hitTestRenderedMacroAnchor,
  isMacroConstellationL0Active,
  setActiveMacroAnchorSpotlight,
} from './macro-constellation';
import type { PickSnapshotResult } from './scene-builder';
import type { ViewProjectionState } from './view-projection';
import type { InteractionMutableState, MacroConstellationConfig } from './canvas-types';
import type { MutableBox } from './runtime-ref';

export interface MacroPointerDownArgs {
  e: PointerEvent;
  ix: InteractionMutableState;
  engine: TopoEngineInstance;
  selectionMirror: MutableBox<readonly ElementId[]>;
  cam: { tx: number; ty: number; zoom: number };
  doc: TopoDocument;
  snap: PickSnapshotResult;
  macroCfg: boolean | MacroConstellationConfig;
  lodCfg: LodThresholdConfig;
  viewProjection?: ViewProjectionState;
}

/** 处理宏观星图 L0 模式下的 pointerdown；返回 true 表示事件已消费 */
export function tryHandleMacroPointerDown(args: MacroPointerDownArgs): boolean {
  const { e, ix, engine, selectionMirror, cam, doc, snap, macroCfg, lodCfg, viewProjection } = args;
  const macroL0Active = isMacroConstellationL0Active({
    zoom: cam.zoom,
    rawConfig: macroCfg,
    lodCfg,
    doc,
    engine,
    snapshot: snap,
  });
  if (!macroL0Active) return false;

  const escNodeId = hitTestMacroEscapeNode(snap, ix.downScreen.x, ix.downScreen.y, 5);
  if (escNodeId) {
    setActiveMacroAnchorSpotlight(snap, null);
    ix.downHit = { kind: 'node', id: escNodeId, world: ix.downWorld };
    const curSel = selectionMirror.value;
    if (e.shiftKey) {
      engine.selection.set(
        curSel.includes(escNodeId) ? curSel.filter((id) => id !== escNodeId) : [...curSel, escNodeId]
      );
    } else {
      engine.selection.set([escNodeId]);
    }
    ix.readonlyPanCandidate = true;
    return true;
  }

  const bubbleGroupId = hitTestMacroClusterBubble({
    screenX: ix.downScreen.x,
    screenY: ix.downScreen.y,
    zoom: cam.zoom,
    tx: cam.tx,
    ty: cam.ty,
    viewProjection,
    rawConfig: macroCfg,
    lodCfg,
    doc,
    engine,
    snapshot: snap,
  });
  if (bubbleGroupId) {
    setActiveMacroAnchorSpotlight(snap, null);
    ix.downHit = { kind: 'group-header', id: bubbleGroupId, world: ix.downWorld, index: -1 };
    const curSel = selectionMirror.value;
    if (e.shiftKey) {
      engine.selection.set(
        curSel.includes(bubbleGroupId) ? curSel.filter((id) => id !== bubbleGroupId) : [...curSel, bubbleGroupId]
      );
    } else if (curSel.length === 1 && curSel[0] === bubbleGroupId) {
      engine.selection.clear();
    } else {
      engine.selection.set([bubbleGroupId]);
    }
    ix.readonlyPanCandidate = true;
    return true;
  }

  // 兼容多组合并出的顶部锚点条（无单一 groupId）：单击切换聚光高亮而不向 engine.selection 写入伪造 ID
  const renderedReg = getMacroRenderedHits(snap);
  if (renderedReg?.visualStyle === 'atlas-mesh') {
    const anchor = hitTestRenderedMacroAnchor(snap, ix.downScreen.x, ix.downScreen.y, 6);
    if (anchor && !anchor.groupId) {
      if (selectionMirror.value.length > 0) engine.selection.clear();
      const prevAnchor = getActiveMacroAnchorSpotlight(snap);
      setActiveMacroAnchorSpotlight(snap, prevAnchor === anchor.clusterId ? null : anchor.clusterId);
      ix.readonlyPanCandidate = true;
      return true;
    }
  }

  if (e.shiftKey) {
    ix.dragMode = 'brush';
    ix.brushRect = { x: ix.downWorld.x, y: ix.downWorld.y, width: 0, height: 0 };
  } else {
    setActiveMacroAnchorSpotlight(snap, null);
    if (selectionMirror.value.length > 0) engine.selection.clear();
    ix.dragMode = 'pan';
    ix.dragThresholdPassed = true;
  }
  return true;
}

export interface HandleInteractionStartArgs {
  hit: HitTarget;
  ix: InteractionMutableState;
  engine: TopoEngineInstance;
  doc: TopoDocument;
  snap: PickSnapshotResult;
  zoneOffsets: Record<string, [number, number]>;
}

/** 处理分组折叠开关与各编辑手柄（旋转/端口/缩放/正交/折点/连接/端点）的 pointerdown 启动 */
export function tryStartHandleInteraction(args: HandleInteractionStartArgs): boolean {
  const { hit, ix, engine, doc, snap, zoneOffsets } = args;

  if (hit.kind === 'group-toggle' && hit.id) {
    const curPhase = engine.groups.getPhase(hit.id).phase;
    engine.execute('group.toggle', {
      groupId: hit.id,
      state: curPhase === 'collapsed' ? 'expanded' : 'collapsed',
    });
    return true;
  }

  if (hit.kind === 'rotate-handle' && hit.id && !engine.isReadonly()) {
    const targetNode = snap.nodes.find((n) => n.id === hit.id && !n.isCollapsedGroup);
    if (targetNode) {
      const cx = targetNode.bounds.x + targetNode.bounds.width * 0.5;
      const cy = targetNode.bounds.y + targetNode.bounds.height * 0.5;
      const startAngle = (Math.atan2(ix.downWorld.y - cy, ix.downWorld.x - cx) * 180) / Math.PI;
      const startRotation = targetNode.rotation ?? 0;
      ix.dragMode = 'rotate';
      ix.rotatingState = {
        nodeId: hit.id,
        center: { x: cx, y: cy },
        startAngle,
        startRotation,
        previewRotation: startRotation,
      };
      return true;
    }
  }

  if (hit.kind === 'port' && hit.id && hit.primitiveId && !engine.isReadonly()) {
    const portHandle = snap.handles.find(
      (h) => h.kind === 'port' && h.id === hit.id && h.primitiveId === hit.primitiveId
    );
    ix.dragMode = 'connect';
    ix.connectingState = {
      sourceNodeId: hit.id,
      sourceHandleIndex: null,
      sourcePortId: hit.primitiveId,
      sourceWorld: portHandle ? { x: portHandle.pos.x, y: portHandle.pos.y } : ix.downWorld,
      previewWorld: ix.downWorld,
      hoverNodeId: null,
      hoverPortId: null,
    };
    return true;
  }

  if (hit.kind === 'resize-handle' && hit.id && !engine.isReadonly()) {
    const handleIdx = hit.index ?? 4;
    const targetNode = snap.nodes.find((n) => n.id === hit.id && !n.isCollapsedGroup);
    if (targetNode) {
      const nodeZone = engine.zones.getProjection().nodeZone.get(hit.id);
      const zOff: [number, number] = nodeZone ? (zoneOffsets[nodeZone] ?? [0, 0]) : [0, 0];
      ix.dragMode = 'resize';
      ix.resizingState = {
        kind: 'node',
        id: hit.id,
        handleIndex: handleIdx,
        startRect: { ...targetNode.bounds },
        previewRect: { ...targetNode.bounds },
        zoneOffset: zOff,
      };
      return true;
    }
    const targetFrag = snap.vis.groupFragments.find((f) => f.groupId === hit.id && f.total === 1);
    if (targetFrag) {
      ix.dragMode = 'resize';
      ix.resizingState = {
        kind: 'group',
        id: hit.id,
        handleIndex: handleIdx,
        startRect: { ...targetFrag.frame },
        previewRect: { ...targetFrag.frame },
        zoneOffset: [0, 0],
      };
      return true;
    }
  }

  if (hit.kind === 'overlay-handle' && hit.id && !engine.isReadonly()) {
    const meta = snap.edgeMeta.get(hit.id);
    if (meta?.ortho) {
      ix.dragMode = 'ortho';
      ix.draggingOrtho = {
        edgeId: hit.id,
        previewVia: { ...meta.ortho.handlePos },
      };
      return true;
    }
  }

  if (hit.kind === 'edge-bend' && hit.id && !engine.isReadonly()) {
    const ov = doc.views[doc.activeView]?.edgeRoutes?.[hit.id];
    const idx = hit.index ?? 0;
    const smooth = idx === -1 ? ov?.mode !== 'straight' : (ov?.bends?.[idx]?.smooth ?? true);
    const bendHandle = snap.handles.find((h) => h.kind === 'edge-bend' && h.id === hit.id && (h.index ?? 0) === idx);
    const meta = snap.edgeMeta.get(hit.id);
    // auto-curve 首次拖动中点手柄时以当前控制点为起点，避免按下瞬间曲线从弦外跳向中点
    const initialWorld =
      idx === -1 && ov?.mode !== 'straight' && meta?.mode === 'auto-curve' && meta.arrowFrom
        ? { x: meta.arrowFrom.x, y: meta.arrowFrom.y }
        : bendHandle
          ? { x: bendHandle.pos.x, y: bendHandle.pos.y }
          : ix.downWorld;
    ix.dragMode = 'bend';
    ix.draggingBend = { edgeId: hit.id, index: idx, previewWorld: initialWorld, smooth };
    return true;
  }

  if (hit.kind === 'connect-handle' && hit.id && !engine.isReadonly()) {
    const connHandle = snap.handles.find(
      (h) => h.kind === 'connect-handle' && h.id === hit.id && h.index === (hit.index ?? 1)
    );
    const hPos = connHandle ? { x: connHandle.pos.x, y: connHandle.pos.y } : ix.downWorld;
    ix.dragMode = 'connect';
    ix.connectingState = {
      sourceNodeId: hit.id,
      sourceHandleIndex: hit.index ?? null,
      sourceWorld: hPos,
      previewWorld: ix.downWorld,
      hoverNodeId: null,
    };
    return true;
  }

  if (hit.kind === 'edge-endpoint' && hit.id && !engine.isReadonly()) {
    ix.dragMode = 'endpoint';
    ix.draggingEndpoint = {
      edgeId: hit.id,
      end: hit.index === 0 ? 'source' : 'target',
      previewWorld: ix.downWorld,
      hoverNodeId: null,
    };
    return true;
  }

  return false;
}

export interface ResolveHoverHitArgs {
  engine: TopoEngineInstance;
  doc: TopoDocument;
  snap: PickSnapshotResult;
  curScreen: Point;
  curWorld: Point;
  cam: { tx: number; ty: number; zoom: number };
  macroCfg: boolean | MacroConstellationConfig | undefined;
  lodCfg: LodThresholdConfig | undefined;
  viewProjection?: ViewProjectionState;
  runSpatialHitTest: (worldPt: Point, snap: PickSnapshotResult) => HitTarget;
}

/** 统一计算 pointermove 悬浮命中（兼容宏观星图 L0 气泡/逃逸节点/聚簇连线与常规空间命中） */
export function resolvePointerHoverHit(args: ResolveHoverHitArgs): HitTarget {
  const { engine, doc, snap, curScreen, curWorld, cam, macroCfg, lodCfg, viewProjection, runSpatialHitTest } = args;
  let macroL0Active = false;
  let escHoverId: ElementId | null = null;
  let bubbleHoverId: ElementId | null = null;
  let linkHoverId: string | null = null;
  let syntheticAnchorHoverId: string | null = null;
  if (macroCfg && lodCfg) {
    macroL0Active = isMacroConstellationL0Active({
      zoom: cam.zoom,
      rawConfig: macroCfg,
      lodCfg,
      doc,
      engine,
      snapshot: snap,
    });
    if (macroL0Active) {
      escHoverId = hitTestMacroEscapeNode(snap, curScreen.x, curScreen.y, 4);
      if (!escHoverId) {
        bubbleHoverId = hitTestMacroClusterBubble({
          screenX: curScreen.x,
          screenY: curScreen.y,
          zoom: cam.zoom,
          tx: cam.tx,
          ty: cam.ty,
          viewProjection,
          rawConfig: macroCfg,
          lodCfg,
          doc,
          engine,
          snapshot: snap,
        });
      }
      if (!escHoverId && !bubbleHoverId) {
        const reg = getMacroRenderedHits(snap);
        if (reg?.visualStyle === 'atlas-mesh') {
          const anchorHit = hitTestRenderedMacroAnchor(snap, curScreen.x, curScreen.y, 5);
          if (anchorHit && !anchorHit.groupId) syntheticAnchorHoverId = anchorHit.clusterId;
        }
      }
      if (!escHoverId && !bubbleHoverId && !syntheticAnchorHoverId) {
        linkHoverId = hitTestMacroClusterLink(snap, curScreen.x, curScreen.y, 8)?.linkId ?? null;
      }
    }
  }
  if (escHoverId) return { kind: 'node', id: escHoverId, world: curWorld };
  if (bubbleHoverId) return { kind: 'group-header', id: bubbleHoverId, world: curWorld, index: -1 };
  if (syntheticAnchorHoverId) return { kind: 'group-header', id: syntheticAnchorHoverId, world: curWorld, index: -1 };
  if (linkHoverId) return { kind: 'edge', id: linkHoverId, world: curWorld };
  if (macroL0Active) return { kind: 'canvas', id: null, world: curWorld, index: -1 };
  return runSpatialHitTest(curWorld, snap);
}
