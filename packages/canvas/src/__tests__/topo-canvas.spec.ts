import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createTopoEngine, VIEW_KEY_NONE, type TopoDocument } from '@kaiyangjs/core';
import { createBox, createTopoCanvas, resolveShortcutAction } from '../index';

interface MockElement {
  tagName: string;
  style: { cssText: string; position: string; cursor: string };
  clientWidth: number;
  clientHeight: number;
  width: number;
  height: number;
  tabIndex: number;
  children: MockElement[];
  appendChild: (child: MockElement) => MockElement;
  remove: () => void;
  getContext: (type: string) => unknown;
  getBoundingClientRect: () => {
    left: number;
    top: number;
    right: number;
    bottom: number;
    width: number;
    height: number;
  };
  addEventListener: (type: string, fn: Function) => void;
  removeEventListener: (type: string, fn: Function) => void;
  dispatch: (type: string, ev: Record<string, unknown>) => void;
  focus: ReturnType<typeof vi.fn>;
  setPointerCapture: ReturnType<typeof vi.fn>;
  releasePointerCapture: ReturnType<typeof vi.fn>;
}

function createMockCanvas2dContext() {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    scale: vi.fn(),
    translate: vi.fn(),
    transform: vi.fn(),
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    arc: vi.fn(),
    arcTo: vi.fn(),
    ellipse: vi.fn(),
    rect: vi.fn(),
    roundRect: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    clip: vi.fn(),
    fillText: vi.fn(),
    strokeText: vi.fn(),
    measureText: vi.fn(() => ({ width: 48 })),
    setLineDash: vi.fn(),
    createLinearGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    createRadialGradient: vi.fn(() => ({ addColorStop: vi.fn() })),
    drawImage: vi.fn(),
    canvas: { width: 800, height: 480 },
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
  };
}

function createMockContainer() {
  const children: MockElement[] = [];
  const createEl = (tag: string): MockElement => {
    const listeners = new Map<string, Set<Function>>();
    const ctx2d = createMockCanvas2dContext();
    const el: MockElement = {
      tagName: tag.toUpperCase(),
      style: { cssText: '', position: '', cursor: '' },
      clientWidth: 800,
      clientHeight: 480,
      width: 800,
      height: 480,
      tabIndex: 0,
      children,
      appendChild(child: MockElement) {
        children.push(child);
        return child;
      },
      remove() {
        const idx = children.indexOf(el);
        if (idx >= 0) children.splice(idx, 1);
      },
      getContext(type: string) {
        return type === '2d' ? ctx2d : null;
      },
      getBoundingClientRect() {
        return { left: 0, top: 0, right: 800, bottom: 480, width: 800, height: 480 };
      },
      addEventListener(type: string, fn: Function) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)!.add(fn);
      },
      removeEventListener(type: string, fn: Function) {
        listeners.get(type)?.delete(fn);
      },
      dispatch(type: string, ev: Record<string, unknown>) {
        const event = {
          preventDefault: vi.fn(),
          stopPropagation: vi.fn(),
          button: 0,
          pointerId: 1,
          shiftKey: false,
          ctrlKey: false,
          metaKey: false,
          altKey: false,
          target: el,
          ...ev,
        };
        for (const fn of listeners.get(type) ?? []) fn(event);
      },
      focus: vi.fn(),
      setPointerCapture: vi.fn(),
      releasePointerCapture: vi.fn(),
    };
    return el;
  };
  return {
    container: createEl('div'),
    children,
    createEl,
  };
}

function makeSampleDoc(id = 'standalone-test'): TopoDocument {
  const base = createTopoEngine().getDocument();
  return {
    ...base,
    id,
    graph: {
      ...base.graph,
      nodes: [
        { id: 'n1', type: 'default-node', label: 'Gateway', groupId: null, attrs: {} },
        { id: 'n2', type: 'default-node', label: 'Switch', groupId: null, attrs: {} },
      ],
      edges: [{ id: 'e1', type: 'default-edge', source: 'n1', target: 'n2', label: '10G', directed: true, attrs: {} }],
    },
    views: {
      [VIEW_KEY_NONE]: {
        ...base.views[VIEW_KEY_NONE]!,
        positions: { n1: [100, 120], n2: [400, 120] },
      },
    },
  };
}

function worldToScreen(instance: ReturnType<typeof createTopoCanvas>, wx: number, wy: number) {
  const vp = instance.getViewport();
  return {
    x: (wx - vp.x) * vp.zoom,
    y: (wy - vp.y) * vp.zoom,
  };
}

describe('createBox & keyboard-shortcuts', () => {
  it('creates a mutable reactive-compatible box', () => {
    const box = createBox(1);
    expect(box.value).toBe(1);
    box.value = 42;
    expect(box.value).toBe(42);
  });

  it('resolves default shortcuts without Vue', () => {
    expect(resolveShortcutAction({ key: 'z', ctrlKey: true })).toBe('undo');
    expect(resolveShortcutAction({ key: 'z', metaKey: true, shiftKey: true })).toBe('redo');
    expect(resolveShortcutAction({ key: '1', ctrlKey: true })).toBe('fitView');
    expect(resolveShortcutAction({ key: 'Delete' })).toBe('delete');
    expect(resolveShortcutAction({ key: 'Escape' })).toBe('escape');
  });
});

describe('createTopoCanvas (standalone, zero-Vue)', () => {
  let prevDoc: Document;
  let mock: ReturnType<typeof createMockContainer>;

  beforeEach(() => {
    prevDoc = globalThis.document;
    mock = createMockContainer();
    globalThis.document = {
      createElement: (tag: string) => mock.createEl(tag),
    } as unknown as Document;
  });

  afterEach(() => {
    globalThis.document = prevDoc;
  });

  it('mounts, loads initial document, renders with Canvas2D, and disposes cleanly', () => {
    const onViewportChange = vi.fn();
    const instance = createTopoCanvas(mock.container as unknown as HTMLElement, {
      document: makeSampleDoc(),
      renderer: 'canvas2d',
      onViewportChange,
    });

    expect(mock.children.length).toBe(2);
    expect(instance.getActiveBackend()).toBe('canvas2d');
    expect(instance.engine.state.getNode('n1')?.label).toBe('Gateway');
    expect(onViewportChange).toHaveBeenCalled();

    instance.renderNow();

    const before = instance.getViewport();
    instance.zoomIn();
    expect(instance.getViewport().zoom).toBeGreaterThan(before.zoom);
    instance.zoomOut();
    instance.resetZoom();
    expect(instance.getViewport().zoom).toBe(1);

    instance.dispose();
    // Dispose must be idempotent
    instance.dispose();
    expect(mock.children.length).toBe(0);
  });

  it('falls back gracefully to canvas2d when WebGL2 context is unavailable', () => {
    const onBackendChange = vi.fn();
    const instance = createTopoCanvas(mock.container as unknown as HTMLElement, {
      document: makeSampleDoc(),
      renderer: 'auto',
      onBackendChange,
    });

    expect(instance.getActiveBackend()).toBe('canvas2d');
    expect(onBackendChange).toHaveBeenCalledWith({
      kind: 'canvas2d',
      reason: 'webgl2-unavailable',
    });
    instance.dispose();
  });

  it('respects autoFit: false and reloads document on update()', () => {
    const onViewportChange = vi.fn();
    const instance = createTopoCanvas(mock.container as unknown as HTMLElement, {
      document: makeSampleDoc('doc-a'),
      renderer: 'canvas2d',
      autoFit: false,
      onViewportChange,
    });

    expect(instance.getViewport().zoom).toBe(1);
    expect(onViewportChange).not.toHaveBeenCalled();

    const nextDoc = makeSampleDoc('doc-b');
    nextDoc.graph.nodes.push({ id: 'n3', type: 'default-node', label: 'Core', groupId: null, attrs: {} });
    nextDoc.views[VIEW_KEY_NONE]!.positions.n3 = [700, 120];
    instance.update({ document: nextDoc });

    expect(instance.engine.state.getNode('n3')?.label).toBe('Core');
    instance.dispose();
  });

  it('preserves an externally supplied engine on dispose()', () => {
    const externalEngine = createTopoEngine();
    const disposeSpy = vi.spyOn(externalEngine, 'dispose');

    const instance = createTopoCanvas(mock.container as unknown as HTMLElement, {
      engine: externalEngine,
      document: makeSampleDoc(),
      renderer: 'canvas2d',
    });

    instance.dispose();
    expect(disposeSpy).not.toHaveBeenCalled();
    externalEngine.dispose();
  });

  it('selects nodes on click, toggles with shift-click, and clears on blank click', () => {
    const onNodeClick = vi.fn();
    const onSelectionChange = vi.fn();
    const instance = createTopoCanvas(mock.container as unknown as HTMLElement, {
      document: makeSampleDoc(),
      renderer: 'canvas2d',
      onNodeClick,
      onSelectionChange,
    });
    instance.renderNow();

    const canvasEl = instance.canvas as unknown as MockElement;
    const p1 = worldToScreen(instance, 100, 120);
    const p2 = worldToScreen(instance, 400, 120);

    canvasEl.dispatch('pointerdown', { clientX: p1.x, clientY: p1.y });
    canvasEl.dispatch('pointerup', { clientX: p1.x, clientY: p1.y });
    expect(instance.engine.selection.getIds()).toEqual(['n1']);
    expect(onNodeClick).toHaveBeenCalledTimes(1);

    canvasEl.dispatch('pointerdown', { clientX: p2.x, clientY: p2.y, shiftKey: true });
    canvasEl.dispatch('pointerup', { clientX: p2.x, clientY: p2.y, shiftKey: true });
    expect(instance.engine.selection.getIds()).toEqual(['n1', 'n2']);

    // Blank canvas click clears selection
    canvasEl.dispatch('pointerdown', { clientX: 5, clientY: 5 });
    canvasEl.dispatch('pointerup', { clientX: 5, clientY: 5 });
    expect(instance.engine.selection.getIds()).toEqual([]);
    expect(onSelectionChange).toHaveBeenCalled();

    instance.dispose();
  });

  it('moves selected node on drag, supports undo/redo, and blocks mutation when readonly', () => {
    const instance = createTopoCanvas(mock.container as unknown as HTMLElement, {
      document: makeSampleDoc(),
      renderer: 'canvas2d',
    });
    instance.renderNow();

    const canvasEl = instance.canvas as unknown as MockElement;
    const p1 = worldToScreen(instance, 100, 120);
    const startPos = instance.engine.getDocument().views[VIEW_KEY_NONE]!.positions.n1!;

    canvasEl.dispatch('pointerdown', { clientX: p1.x, clientY: p1.y });
    canvasEl.dispatch('pointermove', { clientX: p1.x + 80, clientY: p1.y + 40 });
    canvasEl.dispatch('pointerup', { clientX: p1.x + 80, clientY: p1.y + 40 });

    const movedPos = instance.engine.getDocument().views[VIEW_KEY_NONE]!.positions.n1!;
    expect(movedPos[0]).toBeGreaterThan(startPos[0]);
    expect(movedPos[1]).toBeGreaterThan(startPos[1]);

    // Undo via keyboard shortcut
    canvasEl.dispatch('keydown', { key: 'z', ctrlKey: true });
    const undonePos = instance.engine.getDocument().views[VIEW_KEY_NONE]!.positions.n1!;
    expect(undonePos[0]).toBeCloseTo(startPos[0], 1);

    // Redo via keyboard shortcut
    canvasEl.dispatch('keydown', { key: 'z', ctrlKey: true, shiftKey: true });
    const redonePos = instance.engine.getDocument().views[VIEW_KEY_NONE]!.positions.n1!;
    expect(redonePos[0]).toBeCloseTo(movedPos[0], 1);

    // Readonly blocks delete & drag
    instance.update({ readonly: true });
    canvasEl.dispatch('keydown', { key: 'Delete' });
    expect(instance.engine.state.getNode('n1')).toBeDefined();

    // Writable delete cascades incident edges
    instance.update({ readonly: false });
    canvasEl.dispatch('keydown', { key: 'Delete' });
    expect(instance.engine.state.getNode('n1')).toBeUndefined();
    expect(instance.engine.state.getEdge('e1')).toBeUndefined();

    instance.dispose();
  });

  it('ignores keyboard shortcuts coming from editable targets', () => {
    const instance = createTopoCanvas(mock.container as unknown as HTMLElement, {
      document: makeSampleDoc(),
      renderer: 'canvas2d',
      selection: ['n1'],
    });
    const canvasEl = instance.canvas as unknown as MockElement;
    canvasEl.dispatch('keydown', { key: 'Delete', target: { tagName: 'INPUT' } });
    expect(instance.engine.state.getNode('n1')).toBeDefined();

    canvasEl.dispatch('keydown', { key: 'Escape' });
    expect(instance.engine.selection.getIds()).toEqual([]);

    instance.dispose();
  });

  it('clamps wheel zoom within minZoom/maxZoom bounds and pans on blank drag', () => {
    const instance = createTopoCanvas(mock.container as unknown as HTMLElement, {
      document: makeSampleDoc(),
      renderer: 'canvas2d',
      minZoom: 0.5,
      maxZoom: 1.8,
    });
    const canvasEl = instance.canvas as unknown as MockElement;

    for (let i = 0; i < 20; i += 1) {
      canvasEl.dispatch('wheel', { deltaY: -100, clientX: 400, clientY: 240 });
    }
    expect(instance.getViewport().zoom).toBe(1.8);

    for (let i = 0; i < 30; i += 1) {
      canvasEl.dispatch('wheel', { deltaY: 100, clientX: 400, clientY: 240 });
    }
    expect(instance.getViewport().zoom).toBe(0.5);

    const beforePan = instance.getViewport();
    canvasEl.dispatch('pointerdown', { clientX: 5, clientY: 5 });
    canvasEl.dispatch('pointermove', { clientX: 105, clientY: 55 });
    canvasEl.dispatch('pointerup', { clientX: 105, clientY: 55 });
    const afterPan = instance.getViewport();
    expect(afterPan.x).toBeLessThan(beforePan.x);
    expect(afterPan.y).toBeLessThan(beforePan.y);

    instance.dispose();
  });
});
