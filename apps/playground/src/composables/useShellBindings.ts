import { computed, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import type { BuiltinLocaleId, ElementId, LayoutAlgorithmName, TelemetrySnapshot } from '@kaiyangjs/core';
import type {
  ActiveRenderBackend,
  DrillDownOptions,
  LodThresholdConfig,
  MacroConstellationVisualStyle,
  RendererPreference,
  ViewMode,
  WheelMode,
} from '@kaiyangjs/vue';
import type { UiEdgeStyle } from '../types';
import type { SpacingPresetId } from './useGraphOperations';
import type { LegendDisplayItem } from '../components/StageOverlays.vue';
import type { RailGroupItem } from '../components/AdminLeftRail.vue';
import type { DisplayAlertNode } from '../components/DisplayShell.vue';

export interface ShellBindingsDeps {
  t: (key: string, params?: Record<string, string | number>) => string;
  st: ComputedRef<(key: string) => string>;
  scenarioLabel: ComputedRef<string>;
  isReadonly: Ref<boolean>;
  resizable: Ref<boolean>;
  autoGroupCollapseOnZoom: Ref<boolean>;
  legendItems: ComputedRef<LegendDisplayItem[]>;
  disabledLegendKeys: ShallowRef<Set<string>>;
  getLegendSwatchColor: (tokenOrColor: string) => string;
  railGroups: ComputedRef<RailGroupItem[]>;
  hiddenElementsCount: ComputedRef<number>;
  selectedIds: ShallowRef<readonly ElementId[]>;
  selectedNodeIds: ComputedRef<ElementId[]>;
  selectedEdgeIds: ComputedRef<ElementId[]>;
  canDetachSelection: ComputedRef<boolean>;
  selectedLayout: Ref<LayoutAlgorithmName>;
  spacingScale: Ref<number>;
  layoutNodeGap: Ref<number>;
  layoutRankGap: Ref<number>;
  zoneDim: Ref<string | null>;
  edgeAnchorMode: Ref<'edge' | 'center'>;
  edgeWidthScale: Ref<number>;
  parallelGap: Ref<number>;
  activeLodTier: ComputedRef<string>;
  activeBackend: Ref<ActiveRenderBackend>;
  macroConstellation: Ref<boolean>;
  macroVisualStyle: Ref<MacroConstellationVisualStyle>;
  drillDownOptions: Ref<DrillDownOptions>;
  viewMode: Ref<ViewMode>;
  statsSummary: ComputedRef<{ nodes: number; edges: number; groups: number }>;
  telemetrySnap: ShallowRef<TelemetrySnapshot | null>;
  displayAlertNodes: ComputedRef<DisplayAlertNode[]>;
  displayConsoleOpen: Ref<boolean>;
  touring: Ref<boolean>;
  flowActive: ComputedRef<boolean>;
  displayDockIdle: Ref<boolean>;
  parallelReflowActive: Ref<boolean>;
  analysisHighlightSize: ComputedRef<number>;
  liveTelemetryActive: Ref<boolean>;
  liveTelemetryVersion: Ref<number>;
  hasDiffBaseline: ComputedRef<boolean>;
  diffActive: Ref<boolean>;
  diffSummaryText: Ref<string>;
  showTacticalDock: Ref<boolean>;
  showVisibilityPanel: Ref<boolean>;
  exportScale: Ref<number>;
  wheelMode: Ref<WheelMode>;
  rendererPref: Ref<RendererPreference>;
  themeId: Ref<'dark' | 'light'>;
  locale: Ref<BuiltinLocaleId>;
  lodConfig: Ref<LodThresholdConfig>;
  showLeftRail: Ref<boolean>;
  showCollabMode: Ref<boolean>;
  showBenchModal: Ref<boolean>;
  showHelpModal: Ref<boolean>;
  showCommandPalette: Ref<boolean>;
  toggleLegendKey: (key: string) => void;
  focusRailGroup: (id: ElementId) => void;
  handleRunLayout: (algo: LayoutAlgorithmName) => void;
  handleRunSelectionLayout: (algo: LayoutAlgorithmName) => void;
  handleApplySpacingPreset: (preset: SpacingPresetId) => void;
  handleScaleSpacing: (scale: number) => void;
  handleRunIncrementalLayout: () => void;
  handleDemoIncrementalAdd: () => void;
  handleSimulatePrivateAiLayout: () => void;
  handleInjectAlarmDevice: () => void;
  handleCreateGroup: () => void;
  handleDetachFromGroup: () => void;
  handleToggleAllGroups: (collapse: boolean) => void;
  handleCopySelection: () => void;
  handleCutSelection: () => void;
  handlePasteClipboard: () => void;
  handleAlignNodes: (type: 'left' | 'right' | 'top' | 'bottom' | 'center-x' | 'center-y') => void;
  handleDistributeNodes: (axis: 'horizontal' | 'vertical') => void;
  handleRotateNodes: (deg: number, relative: boolean) => void;
  handleToggleNodePorts: () => void;
  handleApplyEdgeStyle: (style: UiEdgeStyle) => void;
  toggleEdgeAnchorMode: () => void;
  exitDisplayMode: () => void;
  toggleTour: () => void;
  focusNextDisplayAlert: () => void;
  focusDisplayNode: (id: ElementId) => void;
  toggleViewMode25D: () => void;
  handleToggleDisplayFlow: () => void;
  handleToggleMacroMode: () => void;
  handleSelectMacroStyle: (style: MacroConstellationVisualStyle) => void;
  handleQuickDrillMacro: (kind: 'tiny' | 'mega') => void;
  handleUpdateDrillOptions: (patch: Partial<DrillDownOptions>) => void;
  handleToggleDenseDenoise: () => void;
  toggleTacticalDock: () => void;
  startFlowAnimation: () => void;
  stopFlowAnimation: () => void;
  handleToggleParallelReflow: () => void;
  handleRunNHop: () => void;
  handleRunShortestPath: () => void;
  clearAnalysisHighlight: () => void;
  toggleLiveTelemetry: () => void;
  captureDiffBaseline: () => void;
  toggleDiffCompare: () => void;
  handleExportSvg: () => void;
  handleExportPng: () => void;
  resetLodThresholds: () => void;
  drillDownGroupId: Ref<ElementId | null>;
  macroAlertCount: ComputedRef<number>;
  currentZoom: Ref<number>;
  showLodJumpers: Ref<boolean>;
  showMinimap: Ref<boolean>;
  minimapProj: ComputedRef<unknown>;
  minimapW: number;
  minimapH: number;
  showInspector: Ref<boolean>;
  selectedPrimaryDetail: ComputedRef<unknown>;
  focusNextMacroAlert: () => void;
  resetMacroView: () => void;
  clearDiffOverlay: () => void;
  showDiffPanel?: Ref<boolean>;
  handleShowAllHidden: () => void;
  stepZoom: (factor: number) => void;
  resetZoomCenter: () => void;
  jumpToLodTier: (tier: 'L0' | 'L1' | 'L2' | 'L3' | 'L3+') => void;
  onMinimapDown: (e: PointerEvent) => void;
  onMinimapMove: (e: PointerEvent) => void;
  onMinimapUp: (e: PointerEvent) => void;
  shellMode: Ref<'admin' | 'display'>;
  restoreDemoTopology: () => void;
}

export function useShellBindings(d: ShellBindingsDeps) {
  const adminLeftRailBind = computed(() => ({
    isReadonly: d.isReadonly.value,
    legendTitle: d.t('legend.title'),
    legendItems: d.legendItems.value,
    disabledLegendKeys: d.disabledLegendKeys.value,
    getLegendSwatchColor: d.getLegendSwatchColor,
    groups: d.railGroups.value,
    hiddenElementsCount: d.hiddenElementsCount.value,
    selectedIds: d.selectedIds.value,
    selectedNodeIds: d.selectedNodeIds.value,
    selectedEdgeIds: d.selectedEdgeIds.value,
    canDetachSelection: d.canDetachSelection.value,
    selectedLayout: d.selectedLayout.value,
    spacingScale: d.spacingScale.value,
    layoutNodeGap: d.layoutNodeGap.value,
    layoutRankGap: d.layoutRankGap.value,
    zoneDim: d.zoneDim.value,
    edgeAnchorMode: d.edgeAnchorMode.value,
    edgeWidthScale: d.edgeWidthScale.value,
    parallelGap: d.parallelGap.value,
    st: d.st.value,
    t: d.t,
    onCollapse: () => {
      d.showLeftRail.value = false;
    },
    onToggleLegend: d.toggleLegendKey,
    onFocusGroup: d.focusRailGroup,
    onToggleVisibility: () => {
      d.showVisibilityPanel.value = !d.showVisibilityPanel.value;
    },
    onOpenCollab: () => {
      d.showCollabMode.value = true;
    },
    onOpenBench: () => {
      d.showBenchModal.value = true;
    },
    onOpenHelp: () => {
      d.showHelpModal.value = true;
    },
    'onUpdate:selectedLayout': (val: LayoutAlgorithmName) => {
      d.selectedLayout.value = val;
    },
    onRunLayout: d.handleRunLayout,
    onRunSelectionLayout: d.handleRunSelectionLayout,
    onApplySpacingPreset: d.handleApplySpacingPreset,
    onScaleSpacing: d.handleScaleSpacing,
    'onUpdate:layoutNodeGap': (val: number) => {
      d.layoutNodeGap.value = val;
    },
    'onUpdate:layoutRankGap': (val: number) => {
      d.layoutRankGap.value = val;
    },
    onRunIncrementalLayout: d.handleRunIncrementalLayout,
    onDemoIncrementalAdd: d.handleDemoIncrementalAdd,
    onSimulateAiLayout: d.handleSimulatePrivateAiLayout,
    'onUpdate:zoneDim': (val: string | null) => {
      d.zoneDim.value = val;
    },
    onInjectAlarm: d.handleInjectAlarmDevice,
    onCreateGroup: d.handleCreateGroup,
    onDetachGroup: d.handleDetachFromGroup,
    onToggleAllGroups: d.handleToggleAllGroups,
    onCopySelection: d.handleCopySelection,
    onCutSelection: d.handleCutSelection,
    onPasteClipboard: d.handlePasteClipboard,
    onAlignNodes: d.handleAlignNodes,
    onDistributeNodes: d.handleDistributeNodes,
    onRotateNodes: d.handleRotateNodes,
    onToggleNodePorts: d.handleToggleNodePorts,
    onApplyEdgeStyle: d.handleApplyEdgeStyle,
    onToggleEdgeAnchor: d.toggleEdgeAnchorMode,
    'onUpdate:edgeWidthScale': (val: number) => {
      d.edgeWidthScale.value = val;
    },
    'onUpdate:parallelGap': (val: number) => {
      d.parallelGap.value = val;
    },
  }));

  const displayShellBind = computed(() => ({
    scenarioLabel: d.scenarioLabel.value,
    activeLodTier: d.activeLodTier.value,
    activeBackend: d.activeBackend.value,
    macroConstellation: d.macroConstellation.value,
    macroVisualStyle: d.macroVisualStyle.value,
    viewMode: d.viewMode.value,
    statsSummary: d.statsSummary.value,
    telemetrySnap: d.telemetrySnap.value,
    alertNodes: d.displayAlertNodes.value,
    selectedIds: d.selectedIds.value,
    legendTitle: d.t('legend.title'),
    legendItems: d.legendItems.value,
    disabledLegendKeys: d.disabledLegendKeys.value,
    getLegendSwatchColor: d.getLegendSwatchColor,
    consoleOpen: d.displayConsoleOpen.value,
    touring: d.touring.value,
    flowActive: d.flowActive.value,
    dockIdle: d.displayDockIdle.value,
    st: d.st.value,
    t: d.t,
    onExitDisplay: d.exitDisplayMode,
    onToggleConsole: () => {
      d.displayConsoleOpen.value = !d.displayConsoleOpen.value;
    },
    onToggleTour: d.toggleTour,
    onFocusNextAlert: d.focusNextDisplayAlert,
    onFocusNode: d.focusDisplayNode,
    onToggleView25d: d.toggleViewMode25D,
    onToggleFlow: d.handleToggleDisplayFlow,
    onToggleMacro: d.handleToggleMacroMode,
    onSelectMacroStyle: d.handleSelectMacroStyle,
    onToggleLegend: d.toggleLegendKey,
  }));

  const displayConsoleBind = computed(() => ({
    macroConstellation: d.macroConstellation.value,
    macroVisualStyle: d.macroVisualStyle.value,
    denseEdgeThreshold: d.drillDownOptions.value.denseEdgeThreshold ?? 80,
    legendTitle: d.t('legend.title'),
    legendItems: d.legendItems.value,
    disabledLegendKeys: d.disabledLegendKeys.value,
    getLegendSwatchColor: d.getLegendSwatchColor,
    hasFlowAnim: d.flowActive.value,
    parallelReflowActive: d.parallelReflowActive.value,
    selectedNodeIds: d.selectedNodeIds.value,
    analysisHighlightSize: d.analysisHighlightSize.value,
    liveTelemetryActive: d.liveTelemetryActive.value,
    liveTelemetryVersion: d.liveTelemetryVersion.value,
    hasDiffBaseline: d.hasDiffBaseline.value,
    diffActive: d.diffActive.value,
    diffSummaryText: d.diffSummaryText.value,
    showTacticalDock: d.showTacticalDock.value,
    showVisibilityPanel: d.showVisibilityPanel.value,
    isReadonly: d.isReadonly.value,
    resizable: d.resizable.value,
    selectedLayout: d.selectedLayout.value,
    zoneDim: d.zoneDim.value,
    edgeAnchorMode: d.edgeAnchorMode.value,
    exportScale: d.exportScale.value,
    wheelMode: d.wheelMode.value,
    rendererPref: d.rendererPref.value,
    activeBackend: d.activeBackend.value,
    themeId: d.themeId.value,
    locale: d.locale.value,
    autoGroupCollapseOnZoom: d.autoGroupCollapseOnZoom.value,
    lodConfig: d.lodConfig.value,
    st: d.st.value,
    t: d.t,
    onClose: () => {
      d.displayConsoleOpen.value = false;
    },
    onToggleMacro: d.handleToggleMacroMode,
    onSelectMacroStyle: d.handleSelectMacroStyle,
    onDrillQuick: d.handleQuickDrillMacro,
    onToggleDenseDenoise: d.handleToggleDenseDenoise,
    onToggleLegend: d.toggleLegendKey,
    onToggleTactical: d.toggleTacticalDock,
    onToggleVisibility: () => {
      d.showVisibilityPanel.value = !d.showVisibilityPanel.value;
    },
    onStartFlow: d.startFlowAnimation,
    onStopFlow: d.stopFlowAnimation,
    onToggleParallelReflow: d.handleToggleParallelReflow,
    onRunNhop: d.handleRunNHop,
    onRunShortestPath: d.handleRunShortestPath,
    onClearHighlight: d.clearAnalysisHighlight,
    onOpenCommandPalette: () => {
      d.showCommandPalette.value = true;
    },
    onToggleLiveTelemetry: d.toggleLiveTelemetry,
    onCaptureDiffBaseline: d.captureDiffBaseline,
    onToggleDiffCompare: d.toggleDiffCompare,
    onOpenCollab: () => {
      d.showCollabMode.value = true;
    },
    onOpenBench: () => {
      d.showBenchModal.value = true;
    },
    'onUpdate:selectedLayout': (val: LayoutAlgorithmName) => {
      d.selectedLayout.value = val;
    },
    onRunLayout: d.handleRunLayout,
    onRunIncrementalLayout: d.handleRunIncrementalLayout,
    onDemoIncrementalAdd: d.handleDemoIncrementalAdd,
    onSimulateAiLayout: d.handleSimulatePrivateAiLayout,
    'onUpdate:zoneDim': (val: string | null) => {
      d.zoneDim.value = val;
    },
    onInjectAlarm: d.handleInjectAlarmDevice,
    onToggleAllGroups: d.handleToggleAllGroups,
    onApplyEdgeStyle: d.handleApplyEdgeStyle,
    onToggleEdgeAnchor: d.toggleEdgeAnchorMode,
    onExportSvg: d.handleExportSvg,
    onExportPng: d.handleExportPng,
    'onUpdate:exportScale': (val: number) => {
      d.exportScale.value = val;
    },
    'onUpdate:wheelMode': (val: WheelMode) => {
      d.wheelMode.value = val;
    },
    'onUpdate:rendererPref': (val: RendererPreference) => {
      d.rendererPref.value = val;
    },
    onToggleTheme: () => {
      d.themeId.value = d.themeId.value === 'dark' ? 'light' : 'dark';
    },
    onToggleLocale: () => {
      d.locale.value = d.locale.value === 'zh-CN' ? 'en-US' : 'zh-CN';
    },
    'onUpdate:isReadonly': (val: boolean) => {
      d.isReadonly.value = val;
    },
    'onUpdate:resizable': (val: boolean) => {
      d.resizable.value = val;
    },
    'onUpdate:autoGroupCollapseOnZoom': (val: boolean) => {
      d.autoGroupCollapseOnZoom.value = val;
    },
    onResetLod: d.resetLodThresholds,
    onRestoreDemo: d.restoreDemoTopology,
    onOpenHelp: () => {
      d.showHelpModal.value = true;
    },
  }));

  const stageOverlaysBind = computed(() => ({
    light: d.themeId.value === 'light',
    t: d.t,
    hideLegend: d.shellMode.value === 'display',
    hideInspector: true,
    macroConstellation: d.macroConstellation.value,
    macroVisualStyle: d.macroVisualStyle.value,
    drillDownGroupId: d.drillDownGroupId.value,
    drillDownOptions: d.drillDownOptions.value,
    activeLodTier: d.activeLodTier.value as 'L0' | 'L1' | 'L2' | 'L3' | 'L3+',
    groupCount: d.statsSummary.value.groups,
    macroAlertCount: d.macroAlertCount.value,
    liveTelemetryActive: d.liveTelemetryActive.value,
    liveTelemetryVersion: d.liveTelemetryVersion.value,
    diffActive: d.diffActive.value,
    diffSummaryText: d.diffSummaryText.value,
    hiddenElementsCount: d.hiddenElementsCount.value,
    isReadonly: d.isReadonly.value,
    legendTitle: d.t('legend.title'),
    legendItems: d.legendItems.value,
    disabledLegendKeys: d.disabledLegendKeys.value,
    getLegendSwatchColor: d.getLegendSwatchColor,
    currentZoom: d.currentZoom.value,
    showLodJumpers: d.showLodJumpers.value,
    showMinimap: d.showMinimap.value,
    minimapProj: d.minimapProj.value as never,
    minimapW: d.minimapW,
    minimapH: d.minimapH,
    selectedIds: d.selectedIds.value,
    showInspector: d.showInspector.value,
    selectedPrimaryDetail: d.selectedPrimaryDetail.value as never,
    activeBackend: d.activeBackend.value,
    statsSummary: d.statsSummary.value,
    telemetrySnap: d.telemetrySnap.value,
    hudAria: d.t('lod.hudAria'),
    zoomOutTitle: d.t('lod.zoomOut'),
    resetZoomTitle: d.t('lod.resetZoom'),
    zoomInTitle: d.t('lod.zoomIn'),
    inspectorRuntimeLabel: d.t('inspector.runtime'),
    inspectorBackendLabel: d.t('inspector.backend'),
    inspectorCountsLabel: d.t('inspector.counts'),
    inspectorFrameMsLabel: d.t('inspector.frameMs'),
    inspectorHitMsLabel: d.t('inspector.hitMs'),
    inspectorHelpLinkLabel: d.t('inspector.helpLink'),
    onFocusMacroAlert: d.focusNextMacroAlert,
    onResetMacro: d.resetMacroView,
    onExitMacro: () => {
      d.macroConstellation.value = false;
    },
    onSelectMacroStyle: d.handleSelectMacroStyle,
    onDrillQuick: d.handleQuickDrillMacro,
    onUpdateDrillOptions: d.handleUpdateDrillOptions,
    onStopLiveTelemetry: d.toggleLiveTelemetry,
    onToggleDiffPanel: () => {
      if (d.showDiffPanel) d.showDiffPanel.value = !d.showDiffPanel.value;
    },
    onClearDiff: d.clearDiffOverlay,
    onOpenVisibility: () => {
      d.showVisibilityPanel.value = true;
    },
    onShowAllHidden: d.handleShowAllHidden,
    onToggleLegend: d.toggleLegendKey,
    onStepZoom: d.stepZoom,
    onResetZoom: d.resetZoomCenter,
    onToggleLodJumpers: () => {
      d.showLodJumpers.value = !d.showLodJumpers.value;
    },
    onJumpLodTier: (tier: 'L0' | 'L1' | 'L2' | 'L3' | 'L3+') => {
      d.jumpToLodTier(tier);
      d.showLodJumpers.value = false;
    },
    onToggleMinimap: () => {
      d.showMinimap.value = !d.showMinimap.value;
    },
    onCloseInspector: () => {
      d.showInspector.value = false;
    },
    onOpenHelp: () => {
      d.showHelpModal.value = true;
    },
    onMinimapDown: d.onMinimapDown,
    onMinimapMove: d.onMinimapMove,
    onMinimapUp: d.onMinimapUp,
  }));

  return { adminLeftRailBind, displayShellBind, displayConsoleBind, stageOverlaysBind };
}
