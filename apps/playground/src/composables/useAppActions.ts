import type { Ref, ShallowRef } from 'vue';
import type { BuiltinLocaleId, ElementId, TopoEngineInstance } from '@kaiyangjs/core';
import type { DrillDownOptions, EdgeAnimationConfig, MacroConstellationVisualStyle, ViewMode } from '@kaiyangjs/vue';
import type { TopoViewExposed } from '../types';

export interface UseAppActionsDeps {
  engineInstance: ShallowRef<TopoEngineInstance | null>;
  topoViewRef: Ref<TopoViewExposed | null>;
  selectedNodeIds: Ref<ElementId[]>;
  parallelReflowActive: Ref<boolean>;
  parallelReflowAnims: ShallowRef<Record<string, EdgeAnimationConfig>>;
  drillDownOptions: Ref<DrillDownOptions>;
  macroConstellation: Ref<boolean>;
  macroVisualStyle: Ref<MacroConstellationVisualStyle>;
  themeId: Ref<'dark' | 'light'>;
  viewMode: Ref<ViewMode>;
  showView3dControls: Ref<boolean>;
  locale: Ref<BuiltinLocaleId>;
  focusMode: Ref<boolean>;
  flowAnim: ShallowRef<unknown>;
  startFlowAnimation: () => void;
  stopFlowAnimation: () => void;
  flashToast: (msg: string) => void;
}

export function useAppActions(deps: UseAppActionsDeps) {
  function handleCopySelection() {
    const res = deps.topoViewRef.value?.copy?.();
    deps.flashToast(res ? '已复制选中节点到跨会话剪贴板' : '请先选中节点');
  }
  function handleCutSelection() {
    const res = deps.topoViewRef.value?.cut?.();
    deps.flashToast(res ? '已剪切选中节点到跨会话剪贴板' : '请先选中节点');
  }
  function handlePasteClipboard() {
    const res = deps.topoViewRef.value?.paste?.();
    deps.flashToast(res ? '已从剪贴板粘贴节点' : '剪贴板为空');
  }
  function handleAlignNodes(type: 'left' | 'right' | 'top' | 'bottom' | 'center-x' | 'center-y') {
    deps.topoViewRef.value?.alignNodes?.(type);
    deps.flashToast(`已执行对齐：${type}`);
  }
  function handleDistributeNodes(axis: 'horizontal' | 'vertical') {
    deps.topoViewRef.value?.distributeNodes?.(axis);
    deps.flashToast(axis === 'horizontal' ? '已执行水平等距分布' : '已执行垂直等距分布');
  }
  function handleRotateNodes(deg: number, relative: boolean) {
    deps.topoViewRef.value?.rotateNodes?.(deg, undefined, relative);
    deps.flashToast(relative ? `已旋转 ${deg > 0 ? '+' : ''}${deg}°` : `已重置角度为 ${deg}°`);
  }
  function handleToggleNodePorts() {
    const eng = deps.engineInstance.value;
    const nid = deps.selectedNodeIds.value[0];
    if (!eng || !nid) return;
    const curPorts = eng.state.getNode(nid)?.ports ?? [];
    const nextPorts =
      curPorts.length >= 4
        ? [
            { id: 'p-left', side: 'left' as const, offset: 0.5, label: 'IN' },
            { id: 'p-right', side: 'right' as const, offset: 0.5, label: 'OUT' },
          ]
        : [
            { id: 'p-top', side: 'top' as const, offset: 0.5, label: 'T' },
            { id: 'p-right', side: 'right' as const, offset: 0.5, label: 'R' },
            { id: 'p-bot', side: 'bottom' as const, offset: 0.5, label: 'B' },
            { id: 'p-left', side: 'left' as const, offset: 0.5, label: 'L' },
          ];
    deps.topoViewRef.value?.setNodePorts?.(nid, nextPorts);
    deps.flashToast(`已将节点端口切换为 ${nextPorts.length} 端口`);
  }
  function handleToggleParallelReflow() {
    if (deps.parallelReflowActive.value) {
      deps.parallelReflowActive.value = false;
      deps.parallelReflowAnims.value = {};
      deps.flashToast('已停止多线并行箭头回流动画');
      return;
    }
    const eng = deps.engineInstance.value;
    if (!eng) return;
    const edges = eng.getDocument().graph.edges.slice(0, 6);
    const next: Record<string, EdgeAnimationConfig> = {};
    edges.forEach((e, idx) => {
      next[e.id] = {
        enabled: true,
        effect: 'arrow-flow',
        direction: 'ping-pong',
        reflow: true,
        speed: 1.2,
        packetCount: 2,
        color: idx % 2 === 0 ? '#0ea5e9' : '#f59e0b',
        order: idx + 1,
      };
    });
    deps.parallelReflowAnims.value = next;
    deps.parallelReflowActive.value = true;
    deps.flashToast(`已开启 ${edges.length} 条连线并行箭头回流动画 (ping-pong)`);
  }
  function handleQuickDrillMacro(kind: 'tiny' | 'mega') {
    const gid = kind === 'tiny' ? 'mc-grp-0-3' : 'mc-grp-1-2';
    if (!deps.engineInstance.value?.state.getGroup(gid)) {
      deps.flashToast('请先切换到「宏观星图」演示场景');
      return;
    }
    deps.topoViewRef.value?.drillDownGroup?.(gid);
  }
  function handleUpdateDrillOptions(patch: Partial<DrillDownOptions>) {
    deps.drillDownOptions.value = { ...deps.drillDownOptions.value, ...patch };
  }
  function handleSelectMacroStyle(style: MacroConstellationVisualStyle) {
    deps.macroVisualStyle.value = style;
    deps.themeId.value = style === 'observatory' || style === 'nebula-glass' ? 'dark' : 'light';
    deps.viewMode.value = style === 'isometric-25d' ? '2.5d' : '2d';
    if (style === 'isometric-25d') deps.showView3dControls.value = false;
  }
  function handleToggleDenseDenoise() {
    handleUpdateDrillOptions({
      denseEdgeThreshold: (deps.drillDownOptions.value.denseEdgeThreshold ?? 80) > 0 ? 0 : 80,
    });
  }
  function handleToggleDisplayFlow() {
    if (deps.flowAnim.value) deps.stopFlowAnimation();
    else deps.startFlowAnimation();
  }
  function handleToggleMacroMode() {
    deps.macroConstellation.value = !deps.macroConstellation.value;
    deps.flashToast(
      deps.locale.value === 'en-US'
        ? deps.macroConstellation.value
          ? 'Macro Constellation enabled: L0 cluster bubbles + cross-cluster bundling + visual escape'
          : 'Switched back to standard full rendering mode'
        : deps.macroConstellation.value
          ? '已开启宏观星图模式：L0 聚簇星云 + 跨簇边捆绑 + 视觉逃逸'
          : '已切换为标准全量渲染模式'
    );
  }
  function handleToggleFocusMode() {
    deps.focusMode.value = !deps.focusMode.value;
    deps.flashToast(
      deps.locale.value === 'en-US'
        ? deps.focusMode.value
          ? 'Focus Isolation enabled: hover or select to spotlight 1-hop neighborhood'
          : 'Focus Isolation disabled'
        : deps.focusMode.value
          ? '已开启焦点隔离模式：悬停/选中元素可仅聚焦 1 跳链路'
          : '已关闭焦点隔离模式'
    );
  }

  return {
    handleCopySelection,
    handleCutSelection,
    handlePasteClipboard,
    handleAlignNodes,
    handleDistributeNodes,
    handleRotateNodes,
    handleToggleNodePorts,
    handleToggleParallelReflow,
    handleQuickDrillMacro,
    handleUpdateDrillOptions,
    handleSelectMacroStyle,
    handleToggleDenseDenoise,
    handleToggleDisplayFlow,
    handleToggleMacroMode,
    handleToggleFocusMode,
  };
}
