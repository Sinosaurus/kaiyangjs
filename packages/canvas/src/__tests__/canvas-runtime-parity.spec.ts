import { describe, expect, it, vi } from 'vitest';
import * as canvasPkg from '../index';
import {
  createBox,
  createTopoViewProjectionController,
  getActiveTopoViewInstanceCount,
  releaseTopoViewCaches,
  retainTopoViewCaches,
} from '../index';
import * as vueShortcuts from '../../../vue/src/keyboard-shortcuts';
import * as vueLifecycle from '../../../vue/src/topo-view-lifecycle';
import * as vueProjection from '../../../vue/src/topo-view-projection';
import * as vueHitDispatch from '../../../vue/src/pointer-hit-dispatch';
import * as vueScene from '../../../vue/src/topo-view-scene';
import * as vueInputHandlers from '../../../vue/src/input-handlers';
import * as vuePointer from '../../../vue/src/pointer-controller';
import * as vueViewport from '../../../vue/src/viewport-controller';

describe('thin @kaiyangjs/vue re-export parity', () => {
  it('re-exports the exact same function references from @kaiyangjs/canvas', () => {
    expect(vueShortcuts.resolveShortcutAction).toBe(canvasPkg.resolveShortcutAction);
    expect(vueShortcuts.matchesKeyCombo).toBe(canvasPkg.matchesKeyCombo);
    expect(vueLifecycle.retainTopoViewCaches).toBe(canvasPkg.retainTopoViewCaches);
    expect(vueLifecycle.releaseTopoViewCaches).toBe(canvasPkg.releaseTopoViewCaches);
    expect(vueProjection.createTopoViewProjectionController).toBe(canvasPkg.createTopoViewProjectionController);
    expect(vueHitDispatch.resolvePointerHoverHit).toBe(canvasPkg.resolvePointerHoverHit);
    expect(vueHitDispatch.tryHandleMacroPointerDown).toBe(canvasPkg.tryHandleMacroPointerDown);
    expect(vueHitDispatch.tryStartHandleInteraction).toBe(canvasPkg.tryStartHandleInteraction);
    expect(vueScene.createTopoViewSceneAdapters).toBe(canvasPkg.createTopoViewSceneAdapters);
    expect(vueInputHandlers.createInputHandlers).toBe(canvasPkg.createInputHandlers);
    expect(vuePointer.createPointerController).toBe(canvasPkg.createPointerController);
    expect(vueViewport.createViewportController).toBe(canvasPkg.createViewportController);
  });
});

describe('topo-view-lifecycle cache ref-counting', () => {
  it('tracks retain/release symmetrically and clamps at zero', () => {
    const baseline = getActiveTopoViewInstanceCount();
    retainTopoViewCaches();
    retainTopoViewCaches();
    expect(getActiveTopoViewInstanceCount()).toBe(baseline + 2);

    releaseTopoViewCaches();
    expect(getActiveTopoViewInstanceCount()).toBe(baseline + 1);

    releaseTopoViewCaches();
    expect(getActiveTopoViewInstanceCount()).toBe(baseline);

    if (baseline === 0) {
      releaseTopoViewCaches();
      expect(getActiveTopoViewInstanceCount()).toBe(0);
    }
  });
});

describe('createTopoViewProjectionController (headless MutableBox)', () => {
  it('round-trips worldToScreen and screenToWorld in 2d and 2.5d modes', () => {
    const onViewModeChanged = vi.fn();
    const viewModeMirror = createBox<'2d' | '2.5d'>('2d');
    const containerRef = createBox<HTMLDivElement | null>({
      clientWidth: 1000,
      clientHeight: 600,
    } as HTMLDivElement);
    const invalidateC2dCache = vi.fn();
    const requestRender = vi.fn();

    const ctrl = createTopoViewProjectionController({
      cam: { tx: 100, ty: 50, zoom: 1.5 },
      containerRef,
      viewModeMirror,
      getPropView3dConfig: () => ({ mode: '2d', pitch: 40, yaw: -20 }),
      invalidateC2dCache,
      requestRender,
      onViewModeChanged,
    });

    const sample = { x: 240, y: 180 };
    const screen2d = ctrl.worldToScreen(sample);
    const back2d = ctrl.screenToWorld(screen2d);
    expect(back2d.x).toBeCloseTo(sample.x, 4);
    expect(back2d.y).toBeCloseTo(sample.y, 4);

    // Repeating same mode should not emit change
    ctrl.setViewMode('2d', { animate: false });
    expect(onViewModeChanged).not.toHaveBeenCalled();

    // Switching to 2.5d without animation updates angles immediately and emits once
    ctrl.setViewMode('2.5d', { animate: false, config: { pitch: 35, yaw: -15 } });
    expect(onViewModeChanged).toHaveBeenCalledTimes(1);
    expect(onViewModeChanged).toHaveBeenCalledWith('2.5d');
    expect(ctrl.getViewProjection().active).toBe(true);

    const screen3d = ctrl.worldToScreen(sample);
    const back3d = ctrl.screenToWorld(screen3d);
    expect(back3d.x).toBeCloseTo(sample.x, 3);
    expect(back3d.y).toBeCloseTo(sample.y, 3);

    ctrl.clearOverride();
    expect(ctrl.getResolvedView3D().pitch).toBe(40);
    ctrl.dispose();
  });
});
