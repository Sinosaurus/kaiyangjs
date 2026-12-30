import {
  createI18nProvider,
  createTopoEngine,
  type ChangeSet,
  type Disposable,
  type ElementId,
  type HitTarget,
  type I18nProvider,
  type Point,
  type Rect,
  type ThemeDefinition,
  type TopoDocument,
  type TopoEngineInstance,
  type ViewportState,
} from '@kaiyangjs/core';
import {
  normalizeLodThresholds,
  resolveSemanticLodLevel,
  hitTest,
  type EdgeAnchorMode,
  type LodThresholdConfig,
  type RgbaFloat,
} from '@kaiyangjs/scene';
import type {
  ActiveRenderBackend,
  ConnectingEdgeState,
  DragMode,
  EdgeAnimationConfig,
  EdgeCreatePayload,
  FlowAnimationState,
  InteractionMode,
  MacroConstellationConfig,
  NodeAnimationConfig,
  RendererPreference,
} from './canvas-types';
import { isEditableEventTarget } from './geometry-helpers';
import { resolveShortcutAction, type KeyboardBindKeyMap } from './keyboard-shortcuts';
import {
  buildPickSnapshotForDoc,
  computeEffectivePositionsForDoc,
  type PickSnapshotResult,
  type SceneDragViewState,
} from './scene-builder';
import { renderSceneOnContext, type SceneRendererDeps } from './scene-renderer';
import {
  computeProjectedFitCamera,
  normalizeView3DConfig,
  projectWorldToScreen,
  resolveViewProjection,
  unprojectScreenToWorld,
  type View3DConfigInput,
  type ViewMode,
} from './view-projection';
import { cameraToViewportXY, clampZoom, resolveZoomBounds } from './viewport-zoom-helpers';
import { TopoWebGL2Renderer, type WebGL2EdgeInstance, type WebGL2ShapeInstance } from './webgl2-renderer';

export interface TopoCanvasFitOptions {
  padding?: number;
  minZoom?: number;
  maxZoom?: number;
}

export interface TopoCanvasOptions {
  /** Existing engine instance; when omitted, a fresh engine is created automatically. */
  engine?: TopoEngineInstance;
  /** Initial topology document to load into the engine. */
  document?: TopoDocument;
  /** Initial theme id or custom theme definition. */
  theme?: string | ThemeDefinition;
  /** Active zone dimension id, or null to show freeform view. */
  zoneDimension?: string | null;
  /** Disable destructive mutations and node dragging. */
  readonly?: boolean;
  /** Controlled selection element IDs. */
  selection?: readonly ElementId[];
  /** Rendering backend preference (defaults to 'auto'). */
  renderer?: RendererPreference;
  /** Edge anchor mode ('edge' | 'center'). */
  edgeAnchorMode?: EdgeAnchorMode;
  /** Enable interactive connect handles and edge creation. */
  connectable?: boolean;
  /** Pointer interaction mode ('select' | 'pan' | 'connect'). */
  interactionMode?: InteractionMode;
  /** Default edge type when creating edges interactively. */
  defaultEdgeType?: string;
  /** Default directed flag when creating edges interactively. */
  defaultEdgeDirected?: boolean;
  /** Minimum / maximum zoom limits. */
  minZoom?: number;
  maxZoom?: number;
  /** Optional custom LOD threshold overrides. */
  lodThresholds?: Partial<LodThresholdConfig>;
  /** Optional global edge width multiplier. */
  edgeWidthScale?: number;
  /** Enable focus mode dimming non-selected neighborhoods. */
  focusMode?: boolean;
  /** Enable Macro Constellation clustering at low zoom. */
  macroConstellation?: boolean | MacroConstellationConfig;
  /** Active flow animation state. */
  flowAnimation?: FlowAnimationState | null;
  /** Optional element IDs to highlight. */
  highlightedIds?: ReadonlySet<ElementId> | null;
  /** Optional element IDs to dim. */
  dimmedIds?: ReadonlySet<ElementId> | null;
  /** Optional per-node animations. */
  nodeAnimations?: Readonly<Record<ElementId, NodeAnimationConfig>> | null;
  /** Optional per-edge animations. */
  edgeAnimations?: Readonly<Record<ElementId, EdgeAnimationConfig>> | null;
  /** 2D or 2.5D projection mode. */
  viewMode?: ViewMode;
  /** Optional 2.5D tilt / extrusion configuration. */
  view3D?: View3DConfigInput | null;
  /** Optional i18n provider or locale string. */
  i18n?: I18nProvider;
  locale?: string;
  /** Fit graph into viewport automatically after first mount / document load. */
  autoFit?: boolean;
  /** Custom keyboard shortcut bindings. */
  keyboardBindKey?: KeyboardBindKeyMap;
  /** Shortcut action names to disable. */
  keyboardExcludes?: readonly string[];
  onChange?: (changeSet: ChangeSet) => void;
  onSelectionChange?: (ids: readonly ElementId[]) => void;
  onViewportChange?: (viewport: ViewportState) => void;
  onHistoryChange?: (state: { canUndo: boolean; canRedo: boolean }) => void;
  onBackendChange?: (payload: { kind: ActiveRenderBackend; reason: string }) => void;
  onHoverChange?: (target: HitTarget | null) => void;
  onNodeClick?: (payload: { id: ElementId; event: PointerEvent }) => void;
  onNodeDblClick?: (payload: { id: ElementId; event: MouseEvent }) => void;
  onEdgeCreate?: (payload: EdgeCreatePayload) => void;
}

export interface TopoCanvasInstance extends Disposable {
  /** Underlying zero-DOM topology engine. */
  readonly engine: TopoEngineInstance;
  /** Root container passed to createTopoCanvas. */
  readonly container: HTMLElement;
  /** Foreground Canvas2D element. */
  readonly canvas: HTMLCanvasElement;
  /** Update options without remounting the canvas. */
  update(next: Partial<TopoCanvasOptions>): void;
  /** Current active render backend ('webgl2' | 'canvas2d'). */
  getActiveBackend(): ActiveRenderBackend;
  /** Read current camera viewport. */
  getViewport(): ViewportState;
  /** Set camera viewport directly and schedule a render. */
  setViewport(vp: Partial<ViewportState>): void;
  /** Fit all visible nodes into the container viewport. */
  fitView(opts?: TopoCanvasFitOptions): void;
  zoomIn(): void;
  zoomOut(): void;
  resetZoom(): void;
  /** Mark caches dirty and schedule an animation frame render. */
  invalidate(): void;
  /** Execute a synchronous render immediately. */
  renderNow(): void;
  /** Dispose DOM nodes, listeners, observers, WebGL2 context, and engine subscriptions. */
  dispose(): void;
}

const DEFAULT_FIT_PADDING = 48;
const ZOOM_STEP_FACTOR = 1.2;

/**
 * Framework-agnostic standalone interactive topology canvas runtime.
 * Mounts directly onto any HTMLElement with zero Vue/React dependency.
 */
export function createTopoCanvas(container: HTMLElement, options: TopoCanvasOptions = {}): TopoCanvasInstance {
  const ownsEngine = !options.engine;
  const engine = options.engine ?? createTopoEngine();
  let opts: TopoCanvasOptions = { ...options };
  let disposed = false;

  const glCanvas = document.createElement('canvas');
  glCanvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;';
  const canvas = document.createElement('canvas');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;';
  canvas.tabIndex = 0;

  const prevPosition = container.style.position;
  if (!prevPosition || prevPosition === 'static') {
    container.style.position = 'relative';
  }
  container.appendChild(glCanvas);
  container.appendChild(canvas);

  let width = Math.max(1, container.clientWidth || 800);
  let height = Math.max(1, container.clientHeight || 480);
  let dpr = typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1;

  const cam = { tx: 0, ty: 0, zoom: 1 };
  let activeBackend: ActiveRenderBackend = 'canvas2d';
  let glRenderer: TopoWebGL2Renderer | null = null;
  let rafId = 0;
  let dirty = true;
  let hoverTarget: HitTarget | null = null;

  let dragMode: DragMode = 'none';
  let dragStartScreen: Point = { x: 0, y: 0 };
  let dragStartWorld: Point = { x: 0, y: 0 };
  let curDragWorld: Point = { x: 0, y: 0 };
  let dragStartCam = { tx: 0, ty: 0 };
  let draggingIds: ElementId[] = [];
  let movedDuringDrag = false;
  let connectingState: ConnectingEdgeState | null = null;
  let lastFixedHitBoxes: Array<{ id: ElementId; rect: Rect; rotation?: number }> = [];

  let sceneVersion = 0;
  let cachedVersion = -1;
  let cachedStatic: {
    doc: TopoDocument;
    zones: ReturnType<typeof computeEffectivePositionsForDoc>['zones'];
    snap: PickSnapshotResult;
  } | null = null;
  const subs: Disposable[] = [];
  const glCollectors = {
    bgShapes: [] as WebGL2ShapeInstance[],
    edges: [] as WebGL2EdgeInstance[],
    fgShapes: [] as WebGL2ShapeInstance[],
    clearColor: [0.04, 0.06, 0.1, 1] as RgbaFloat,
  };

  const getI18n = (): I18nProvider => opts.i18n ?? createI18nProvider(opts.locale ?? 'zh-CN');

  const getZoomBounds = () => resolveZoomBounds(opts.minZoom, opts.maxZoom);

  const getDragViewState = (zoom = cam.zoom): SceneDragViewState => ({
    dragMode,
    dragDelta: { x: curDragWorld.x - dragStartWorld.x, y: curDragWorld.y - dragStartWorld.y },
    draggingIds,
    draggingGroupIds: [],
    draggingBend: null,
    draggingOrtho: null,
    draggingEndpoint: null,
    resizingState: null,
    preDragGroupFrames: [],
    selection: engine.selection.getIds(),
    zoom,
    edgeAnchorMode: opts.edgeAnchorMode ?? 'edge',
    lodThresholds: opts.lodThresholds,
    connectable: opts.connectable,
    interactionMode: opts.interactionMode ?? 'select',
    hoverNodeId: hoverTarget?.kind === 'node' || hoverTarget?.kind === 'connect-handle' ? hoverTarget.id : null,
  });

  const getEffectiveLodConfig = (): LodThresholdConfig => normalizeLodThresholds(opts.lodThresholds);

  const getProjection = () => {
    const cfg = normalizeView3DConfig(opts.view3D ?? opts.viewMode);
    const active = cfg.mode === '2.5d';
    return resolveViewProjection(cam, width, height, {
      pitchDeg: active ? cfg.pitch : 0,
      yawDeg: active ? cfg.yaw : 0,
      nodeElevation: cfg.nodeElevation,
      groupExtrusion: cfg.groupExtrusion,
      arcLift: cfg.arcLift,
      billboardNodes: cfg.billboardNodes,
    });
  };

  const getStaticScene = (eng: TopoEngineInstance) => {
    const doc = eng.getDocument();
    if (cachedStatic && cachedVersion === sceneVersion) {
      return cachedStatic;
    }
    const eff = computeEffectivePositionsForDoc(eng, doc, false, getDragViewState());
    const snap = buildPickSnapshotForDoc(eng, doc, eff.positions, false, getDragViewState());
    cachedVersion = sceneVersion;
    cachedStatic = { doc, zones: eff.zones, snap };
    return cachedStatic;
  };

  const initBackend = () => {
    const pref = opts.renderer ?? 'auto';
    if (pref === 'canvas2d') {
      glRenderer?.dispose();
      glRenderer = null;
      if (activeBackend !== 'canvas2d') {
        activeBackend = 'canvas2d';
        opts.onBackendChange?.({ kind: 'canvas2d', reason: 'forced' });
      }
      return;
    }
    if (glRenderer) return;
    try {
      glRenderer = new TopoWebGL2Renderer(glCanvas, {
        onContextLost: () => {
          activeBackend = 'canvas2d';
          opts.onBackendChange?.({ kind: 'canvas2d', reason: 'context-lost' });
          scheduleRender();
        },
        onContextRestored: () => {
          activeBackend = 'webgl2';
          opts.onBackendChange?.({ kind: 'webgl2', reason: 'context-restored' });
          scheduleRender();
        },
      });
      activeBackend = 'webgl2';
      opts.onBackendChange?.({ kind: 'webgl2', reason: 'initialized' });
    } catch {
      glRenderer = null;
      activeBackend = 'canvas2d';
      opts.onBackendChange?.({ kind: 'canvas2d', reason: 'webgl2-unavailable' });
    }
  };

  const syncCanvasSizes = () => {
    width = Math.max(1, container.clientWidth || width);
    height = Math.max(1, container.clientHeight || height);
    dpr = typeof window !== 'undefined' ? Math.max(1, window.devicePixelRatio || 1) : 1;
    const pw = Math.round(width * dpr);
    const ph = Math.round(height * dpr);
    if (canvas.width !== pw) canvas.width = pw;
    if (canvas.height !== ph) canvas.height = ph;
    if (glCanvas.width !== pw) glCanvas.width = pw;
    if (glCanvas.height !== ph) glCanvas.height = ph;
  };

  const invalidateStatic = () => {
    sceneVersion += 1;
    cachedVersion = -1;
    cachedStatic = null;
  };

  const getViewport = (): ViewportState => {
    const vpXY = cameraToViewportXY(cam);
    return {
      x: vpXY.x,
      y: vpXY.y,
      zoom: cam.zoom,
      lodLevel: resolveSemanticLodLevel(cam.zoom, getEffectiveLodConfig()),
    };
  };

  const emitViewport = () => {
    opts.onViewportChange?.(getViewport());
  };

  const screenToWorld = (sx: number, sy: number): Point => {
    const proj = getProjection();
    if (proj.active) {
      return unprojectScreenToWorld(proj, sx, sy);
    }
    return { x: (sx - cam.tx) / cam.zoom, y: (sy - cam.ty) / cam.zoom };
  };

  const renderNow = () => {
    if (disposed) return;
    dirty = false;
    rafId = 0;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const proj = getProjection();
    const useGl = !proj.active && activeBackend === 'webgl2' && glRenderer !== null;
    glCanvas.style.visibility = useGl ? 'visible' : 'hidden';
    if (useGl) {
      glCollectors.bgShapes.length = 0;
      glCollectors.edges.length = 0;
      glCollectors.fgShapes.length = 0;
    }

    const deps: SceneRendererDeps = {
      engine,
      getEffectiveLodConfig,
      getI18n,
      getStaticScene,
      computeEffectivePositions: (doc, includeDragDelta = false) => {
        const eff = computeEffectivePositionsForDoc(engine, doc, includeDragDelta, getDragViewState());
        return { positions: eff.positions, zones: eff.zones };
      },
      buildPickSnapshot: (doc, positions, previewDetachNodes = false) =>
        buildPickSnapshotForDoc(engine, doc, positions, previewDetachNodes, getDragViewState()),
      selection: engine.selection.getIds(),
      hoverTarget,
      highlightedIds: opts.highlightedIds,
      dimmedIds: opts.dimmedIds,
      edgeWidthScale: opts.edgeWidthScale,
      focusMode: opts.focusMode,
      macroConstellation: opts.macroConstellation,
      flowAnimation: opts.flowAnimation,
      nodeAnimations: opts.nodeAnimations,
      edgeAnimations: opts.edgeAnimations,
      dragMode,
      curDragWorld,
      draggingIds,
      dropTargetGroupId: null,
      dropTargetZoneKey: null,
      detachFromGroup: false,
      detachFromZone: false,
      draggingEndpoint: null,
      connectingState,
      resizingState: null,
      preDragZoneFrames: [],
      brushRect: null,
      activeSnapGuides: [],
      flowPhase: 0,
      setLastFixedHitBoxes: (boxes) => {
        lastFixedHitBoxes = boxes;
      },
      onImageLoaded: scheduleRender,
    };

    renderSceneOnContext(
      ctx,
      {
        pixelWidth: canvas.width,
        pixelHeight: canvas.height,
        dpr,
        tx: cam.tx,
        ty: cam.ty,
        zoom: cam.zoom,
        includeOverlays: true,
        webglOverlayOnly: useGl,
        viewProjection: proj,
      },
      deps,
      useGl ? glCollectors : undefined
    );

    if (useGl && glRenderer) {
      glRenderer.render({
        cssWidth: width,
        cssHeight: height,
        dpr,
        camera: { tx: cam.tx, ty: cam.ty, zoom: cam.zoom },
        clearColor: glCollectors.clearColor,
        bgShapes: glCollectors.bgShapes,
        edges: glCollectors.edges,
        fgShapes: glCollectors.fgShapes,
      });
    }
  };

  function scheduleRender() {
    if (disposed) return;
    dirty = true;
    if (!rafId && typeof requestAnimationFrame === 'function') {
      rafId = requestAnimationFrame(() => {
        if (dirty) renderNow();
      });
    }
  }

  const fitView = (fitOpts?: TopoCanvasFitOptions) => {
    const doc = engine.getDocument();
    const eff = computeEffectivePositionsForDoc(engine, doc, false, getDragViewState(1));
    const snap = buildPickSnapshotForDoc(engine, doc, eff.positions, false, getDragViewState(1));

    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of snap.nodes) {
      if (n.bounds.x < minX) minX = n.bounds.x;
      if (n.bounds.y < minY) minY = n.bounds.y;
      if (n.bounds.x + n.bounds.width > maxX) maxX = n.bounds.x + n.bounds.width;
      if (n.bounds.y + n.bounds.height > maxY) maxY = n.bounds.y + n.bounds.height;
    }
    for (const f of snap.vis.groupFragments) {
      if (f.frame.x < minX) minX = f.frame.x;
      if (f.frame.y < minY) minY = f.frame.y;
      if (f.frame.x + f.frame.width > maxX) maxX = f.frame.x + f.frame.width;
      if (f.frame.y + f.frame.height > maxY) maxY = f.frame.y + f.frame.height;
    }
    if (!Number.isFinite(minX)) {
      const entries = Object.values(eff.positions);
      if (entries.length === 0) return;
      for (const [x, y] of entries) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x + 160 > maxX) maxX = x + 160;
        if (y + 100 > maxY) maxY = y + 100;
      }
    }
    const pad = fitOpts?.padding ?? DEFAULT_FIT_PADDING;
    const bounds = resolveZoomBounds(fitOpts?.minZoom ?? opts.minZoom, fitOpts?.maxZoom ?? opts.maxZoom);
    const proj = getProjection();
    if (proj.active) {
      const target = computeProjectedFitCamera(
        { x: minX, y: minY, width: Math.max(1, maxX - minX), height: Math.max(1, maxY - minY) },
        width,
        height,
        pad,
        { pitchDeg: proj.pitchDeg, yawDeg: proj.yawDeg, nodeElevation: proj.nodeElevation },
        bounds
      );
      cam.zoom = clampZoom(target.zoom, bounds);
      cam.tx = target.tx;
      cam.ty = target.ty;
    } else {
      const boxW = Math.max(1, maxX - minX);
      const boxH = Math.max(1, maxY - minY);
      const nextZoom = clampZoom(Math.min((width - pad * 2) / boxW, (height - pad * 2) / boxH), bounds);
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;
      cam.zoom = nextZoom;
      cam.tx = width / 2 - cx * nextZoom;
      cam.ty = height / 2 - cy * nextZoom;
    }
    emitViewport();
    scheduleRender();
  };

  const setViewport = (vp: Partial<ViewportState>) => {
    const bounds = getZoomBounds();
    if (vp.zoom !== undefined) cam.zoom = clampZoom(vp.zoom, bounds);
    if (vp.x !== undefined) cam.tx = -vp.x * cam.zoom;
    if (vp.y !== undefined) cam.ty = -vp.y * cam.zoom;
    emitViewport();
    scheduleRender();
  };

  const zoomAt = (factor: number, sx = width / 2, sy = height / 2) => {
    const bounds = getZoomBounds();
    const nextZoom = clampZoom(cam.zoom * factor, bounds);
    if (nextZoom === cam.zoom) return;
    const proj = getProjection();
    if (proj.active) {
      const worldAnchor = unprojectScreenToWorld(proj, sx, sy);
      cam.zoom = nextZoom;
      const nextProj = getProjection();
      const projected = projectWorldToScreen(nextProj, worldAnchor.x, worldAnchor.y);
      cam.tx += sx - projected.x;
      cam.ty += sy - projected.y;
    } else {
      const wx = (sx - cam.tx) / cam.zoom;
      const wy = (sy - cam.ty) / cam.zoom;
      cam.zoom = nextZoom;
      cam.tx = sx - wx * nextZoom;
      cam.ty = sy - wy * nextZoom;
    }
    emitViewport();
    scheduleRender();
  };

  const pickAtScreen = (sx: number, sy: number): HitTarget => {
    const worldPt = screenToWorld(sx, sy);
    for (let i = lastFixedHitBoxes.length - 1; i >= 0; i -= 1) {
      const box = lastFixedHitBoxes[i]!;
      if (
        sx >= box.rect.x &&
        sx <= box.rect.x + box.rect.width &&
        sy >= box.rect.y &&
        sy <= box.rect.y + box.rect.height
      ) {
        return { kind: 'node', id: box.id, world: worldPt };
      }
    }
    const { snap } = getStaticScene(engine);
    return hitTest(worldPt, cam.zoom, snap);
  };

  const localPoint = (e: MouseEvent | PointerEvent | WheelEvent): [number, number] => {
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };

  const onPointerDown = (e: PointerEvent) => {
    canvas.focus({ preventScroll: true });
    const [sx, sy] = localPoint(e);
    const worldPt = screenToWorld(sx, sy);
    dragStartScreen = { x: sx, y: sy };
    dragStartWorld = worldPt;
    curDragWorld = { x: worldPt.x, y: worldPt.y };
    dragStartCam = { tx: cam.tx, ty: cam.ty };
    movedDuringDrag = false;

    if (e.button === 1) {
      dragMode = 'pan';
      canvas.setPointerCapture?.(e.pointerId);
      return;
    }

    const hit = pickAtScreen(sx, sy);
    const { snap } = getStaticScene(engine);
    if (!opts.readonly && (hit.kind === 'connect-handle' || hit.kind === 'port') && hit.id) {
      const handle = snap.handles.find(
        (h) =>
          h.kind === hit.kind &&
          h.id === hit.id &&
          (hit.kind === 'port' ? h.primitiveId === hit.primitiveId : h.index === (hit.index ?? 1))
      );
      dragMode = 'connect';
      connectingState = {
        sourceNodeId: hit.id,
        sourceHandleIndex: hit.kind === 'connect-handle' ? (hit.index ?? null) : null,
        sourcePortId: hit.kind === 'port' ? (hit.primitiveId ?? null) : null,
        sourceWorld: handle ? { x: handle.pos.x, y: handle.pos.y } : worldPt,
        previewWorld: worldPt,
        hoverNodeId: null,
        hoverPortId: null,
      };
      canvas.setPointerCapture?.(e.pointerId);
      scheduleRender();
      return;
    }
    if (hit.kind === 'node' && hit.id) {
      const sel = engine.selection.getIds();
      if (e.shiftKey || e.metaKey || e.ctrlKey) {
        const next = sel.includes(hit.id) ? sel.filter((id) => id !== hit.id) : [...sel, hit.id];
        engine.selection.set(next, 'local');
      } else if (!sel.includes(hit.id)) {
        engine.selection.set([hit.id], 'local');
      }
      if (!opts.readonly && opts.interactionMode === 'connect') {
        dragMode = 'connect';
        connectingState = {
          sourceNodeId: hit.id,
          sourceHandleIndex: null,
          sourcePortId: null,
          sourceWorld: worldPt,
          previewWorld: worldPt,
          hoverNodeId: null,
          hoverPortId: null,
        };
      } else if (!opts.readonly) {
        dragMode = 'node';
        draggingIds = [...engine.selection.getIds()];
      }
      opts.onNodeClick?.({ id: hit.id, event: e });
      canvas.setPointerCapture?.(e.pointerId);
    } else if (hit.kind === 'edge' && hit.id) {
      engine.selection.set([hit.id], 'local');
    } else {
      if (!e.shiftKey && !e.metaKey && !e.ctrlKey && engine.selection.getIds().length > 0) {
        engine.selection.clear();
      }
      dragMode = 'pan';
      canvas.setPointerCapture?.(e.pointerId);
    }
    scheduleRender();
  };

  const onPointerMove = (e: PointerEvent) => {
    const [sx, sy] = localPoint(e);
    if (dragMode === 'pan') {
      const dx = sx - dragStartScreen.x;
      const dy = sy - dragStartScreen.y;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) movedDuringDrag = true;
      cam.tx = dragStartCam.tx + dx;
      cam.ty = dragStartCam.ty + dy;
      emitViewport();
      scheduleRender();
      return;
    }
    if (dragMode === 'connect' && connectingState) {
      const worldPt = screenToWorld(sx, sy);
      const hit = pickAtScreen(sx, sy);
      const hoverNodeId =
        (hit.kind === 'node' || hit.kind === 'port' || hit.kind === 'connect-handle') &&
        hit.id &&
        hit.id !== connectingState.sourceNodeId
          ? hit.id
          : null;
      connectingState = {
        ...connectingState,
        previewWorld: worldPt,
        hoverNodeId,
        hoverPortId: hit.kind === 'port' && hoverNodeId ? (hit.primitiveId ?? null) : null,
      };
      canvas.style.cursor = hoverNodeId ? 'crosshair' : 'default';
      scheduleRender();
      return;
    }
    if (dragMode === 'node') {
      const worldPt = screenToWorld(sx, sy);
      const dx = worldPt.x - dragStartWorld.x;
      const dy = worldPt.y - dragStartWorld.y;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) movedDuringDrag = true;
      curDragWorld = { x: worldPt.x, y: worldPt.y };
      scheduleRender();
      return;
    }
    const nextHover = pickAtScreen(sx, sy);
    const prevKey = hoverTarget ? `${hoverTarget.kind}:${hoverTarget.id ?? ''}` : '';
    const nextKey = nextHover.kind !== 'canvas' ? `${nextHover.kind}:${nextHover.id ?? ''}` : '';
    if (prevKey !== nextKey) {
      hoverTarget = nextHover.kind === 'canvas' ? null : nextHover;
      canvas.style.cursor =
        nextHover.kind === 'connect-handle' || nextHover.kind === 'port'
          ? 'crosshair'
          : nextHover.kind === 'node'
            ? opts.interactionMode === 'connect'
              ? 'crosshair'
              : 'pointer'
            : 'grab';
      invalidateStatic();
      opts.onHoverChange?.(hoverTarget);
      scheduleRender();
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    if (dragMode === 'connect' && connectingState) {
      const targetNodeId = connectingState.hoverNodeId;
      const sourceNodeId = connectingState.sourceNodeId;
      if (targetNodeId && targetNodeId !== sourceNodeId) {
        const edge = {
          id: `e-conn-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
          type: opts.defaultEdgeType ?? 'default-edge',
          source: sourceNodeId,
          target: targetNodeId,
          ...(connectingState.sourcePortId ? { sourcePort: connectingState.sourcePortId } : {}),
          ...(connectingState.hoverPortId ? { targetPort: connectingState.hoverPortId } : {}),
          directed: opts.defaultEdgeDirected ?? true,
          attrs: {},
        };
        engine.transaction('edge:connect', (apply) => {
          apply({ op: 'edge.add', edge });
        });
        opts.onEdgeCreate?.({ edge, sourceNodeId, targetNodeId });
      }
      connectingState = null;
      dragMode = 'none';
      canvas.releasePointerCapture?.(e.pointerId);
      invalidateStatic();
      scheduleRender();
      return;
    }
    if (dragMode === 'node' && movedDuringDrag && draggingIds.length > 0) {
      const dx = curDragWorld.x - dragStartWorld.x;
      const dy = curDragWorld.y - dragStartWorld.y;
      if (dx !== 0 || dy !== 0) {
        engine.execute('node.move', { ids: draggingIds, delta: { x: dx, y: dy } });
      }
    }
    dragMode = 'none';
    draggingIds = [];
    canvas.releasePointerCapture?.(e.pointerId);
    scheduleRender();
  };

  const onWheel = (e: WheelEvent) => {
    e.preventDefault();
    const [sx, sy] = localPoint(e);
    const factor = e.deltaY < 0 ? 1.1 : 1 / 1.1;
    zoomAt(factor, sx, sy);
  };

  const onDblClick = (e: MouseEvent) => {
    const [sx, sy] = localPoint(e);
    const hit = pickAtScreen(sx, sy);
    if (hit.kind === 'node' && hit.id) {
      opts.onNodeDblClick?.({ id: hit.id, event: e });
    } else if (hit.kind === 'canvas') {
      fitView();
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (isEditableEventTarget(e.target)) return;
    const action = resolveShortcutAction(e, opts.keyboardBindKey, opts.keyboardExcludes);
    if (!action) return;
    if (action === 'undo') {
      e.preventDefault();
      engine.history.undo();
    } else if (action === 'redo') {
      e.preventDefault();
      engine.history.redo();
    } else if (action === 'delete' && !opts.readonly) {
      const ids = engine.selection.getIds();
      if (ids.length > 0) {
        e.preventDefault();
        const removeNodes = ids.filter((id) => Boolean(engine.state.getNode(id)));
        const removeEdges = ids.filter((id) => Boolean(engine.state.getEdge(id)));
        if (removeNodes.length > 0 || removeEdges.length > 0) {
          engine.execute('graph.applyPatch', {
            removeNodes,
            removeEdges,
            cascade: 'remove-edges',
            attrsMerge: 'shallow-merge',
          });
        }
      }
    } else if (action === 'zoomIn') {
      e.preventDefault();
      zoomAt(ZOOM_STEP_FACTOR);
    } else if (action === 'zoomOut') {
      e.preventDefault();
      zoomAt(1 / ZOOM_STEP_FACTOR);
    } else if (action === 'zoomReset') {
      e.preventDefault();
      cam.zoom = 1;
      emitViewport();
      scheduleRender();
    } else if (action === 'fitView') {
      e.preventDefault();
      fitView();
    } else if (action === 'escape') {
      engine.selection.clear();
    }
  };

  subs.push(
    engine.events.on('change', (cs) => {
      invalidateStatic();
      opts.onChange?.(cs);
      scheduleRender();
    }),
    engine.events.on('selection:change', ({ ids }) => {
      invalidateStatic();
      opts.onSelectionChange?.(ids);
      scheduleRender();
    }),
    engine.events.on('history:change', (hState) => {
      opts.onHistoryChange?.(hState);
    }),
    engine.events.on('theme:change', () => {
      invalidateStatic();
      scheduleRender();
    })
  );

  const applyOptions = (next: Partial<TopoCanvasOptions>, isInitial = false) => {
    const prevDoc = opts.document;
    const prevTheme = opts.theme;
    const prevZone = opts.zoneDimension;
    const prevRenderer = opts.renderer;
    opts = { ...opts, ...next };

    const docChanged = Boolean(next.document && (isInitial || next.document !== prevDoc));
    if (docChanged && next.document) {
      engine.load(next.document);
      invalidateStatic();
    }
    if (next.readonly === false) engine.setReadonly(false);
    if (next.theme !== undefined && (isInitial || docChanged || next.theme !== prevTheme)) {
      engine.theme.apply(next.theme);
    }
    if (next.zoneDimension !== undefined && (isInitial || next.zoneDimension !== prevZone)) {
      const prevRo = engine.isReadonly();
      if (prevRo) engine.setReadonly(false);
      engine.execute('zone.switchDimension', { dimensionId: next.zoneDimension }, { recordHistory: false });
      if (prevRo) engine.setReadonly(true);
    }
    if (next.selection !== undefined) {
      engine.selection.set(next.selection, 'external');
    }
    if (next.readonly === true) engine.setReadonly(true);
    if (isInitial || (next.renderer !== undefined && next.renderer !== prevRenderer)) {
      initBackend();
    }
    if ((isInitial || docChanged) && opts.autoFit !== false) {
      fitView();
    }
    scheduleRender();
  };

  syncCanvasSizes();
  applyOptions(options, true);

  let resizeObserver: ResizeObserver | null = null;
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => {
      syncCanvasSizes();
      scheduleRender();
    });
    resizeObserver.observe(container);
  }

  canvas.addEventListener('pointerdown', onPointerDown);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  canvas.addEventListener('dblclick', onDblClick);
  canvas.addEventListener('keydown', onKeyDown);

  return {
    engine,
    container,
    canvas,
    update(next) {
      applyOptions(next, false);
    },
    getActiveBackend: () => activeBackend,
    getViewport,
    setViewport,
    fitView,
    zoomIn: () => zoomAt(ZOOM_STEP_FACTOR),
    zoomOut: () => zoomAt(1 / ZOOM_STEP_FACTOR),
    resetZoom: () => {
      cam.zoom = 1;
      emitViewport();
      scheduleRender();
    },
    invalidate: () => {
      invalidateStatic();
      scheduleRender();
    },
    renderNow,
    dispose() {
      if (disposed) return;
      disposed = true;
      if (rafId && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      resizeObserver?.disconnect();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('pointercancel', onPointerUp);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('dblclick', onDblClick);
      canvas.removeEventListener('keydown', onKeyDown);
      glRenderer?.dispose();
      glRenderer = null;
      for (const s of subs) s.dispose();
      subs.length = 0;
      glCanvas.remove();
      canvas.remove();
      container.style.position = prevPosition;
      if (ownsEngine) {
        engine.dispose();
      }
    },
  };
}
