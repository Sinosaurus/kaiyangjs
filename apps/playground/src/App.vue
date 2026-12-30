<script setup lang="ts">
import { computed, defineAsyncComponent, ref, shallowRef } from 'vue';
import {
  createTopologyDiffPlugin,
  type BuiltinLocaleId,
  type ElementId,
  type TelemetrySnapshot,
  type TopoEngineInstance,
} from '@kaiyangjs/core';
import { createPathfinderPlugin } from '@kaiyangjs/plugin-pathfinder';
import { createLegendFilterPlugin } from '@kaiyangjs/plugin-legend-filter';
import { itNetPack } from '@kaiyangjs/preset-itnet';
import { DEMO_SCENARIOS, createDemoDocumentById, type DemoScenarioId } from './demo-scenarios';
import { iconLabelBelowPack } from './macro-constellation-scenario';
import {
  DEFAULT_LOD_THRESHOLDS,
  DEFAULT_VIEW_3D_CONFIG,
  TopoView,
  type ActiveRenderBackend,
  type DrillDownOptions,
  type EdgeAnimationConfig,
  type InteractionMode,
  type LodThresholdConfig,
  type MacroConstellationVisualStyle,
  type RendererPreference,
  type View3DConfig,
  type ViewMode,
  type WheelMode,
} from '@kaiyangjs/vue';
import ContextMenu from './ContextMenu.vue';
import UiIcon from './UiIcon.vue';
import UiSelect from './components/UiSelect.vue';
import kaiyangLogo from './assets/kaiyang-logo.svg';
import HelpAndBenchModals from './components/HelpAndBenchModals.vue';
import TacticalPlotDock from './components/TacticalPlotDock.vue';
import VisibilityPanel from './components/VisibilityPanel.vue';
import View3DControls from './components/View3DControls.vue';
import StageOverlays from './components/StageOverlays.vue';
import CanvasToolDock from './components/CanvasToolDock.vue';
import AdminLeftRail from './components/AdminLeftRail.vue';
import AdminInspectorRail from './components/AdminInspectorRail.vue';
import DisplayShell from './components/DisplayShell.vue';
import DisplayConsoleDrawer from './components/DisplayConsoleDrawer.vue';
import ToolbarEditAnalyzeMenus from './components/ToolbarEditAnalyzeMenus.vue';
import ToolbarExportSettings from './components/ToolbarExportSettings.vue';
import ToolbarLayoutMenu from './components/ToolbarLayoutMenu.vue';
import { type ToolbarMenuId, type TopoViewExposed } from './types';
import { useFlowAndAnalysis } from './composables/useFlowAndAnalysis';
import { useGraphOperations } from './composables/useGraphOperations';
import { useContextMenuActions } from './composables/useContextMenuActions';
import { useTacticalPlotting } from './composables/useTacticalPlotting';
import { MINIMAP_H, MINIMAP_W, useWorkbenchPanels } from './composables/useWorkbenchPanels';
import { useWorkbenchCoreHelpers, useWorkbenchRuntime } from './composables/useWorkbenchRuntime';
import { resolveInitialPlaygroundLocale } from './i18n';
import { useAppStageHelpers } from './composables/useAppStageHelpers';
import { useAppActions } from './composables/useAppActions';
import { useShellMode } from './composables/useShellMode';
import { useShellBindings } from './composables/useShellBindings';

const CollabSplitDemo = defineAsyncComponent(() => import('./CollabSplitDemo.vue'));
const CommandPalette = defineAsyncComponent(() => import('./CommandPalette.vue'));
const DiffInspectorPanel = defineAsyncComponent(() => import('./components/DiffInspectorPanel.vue'));

const engineInstance = shallowRef<TopoEngineInstance | null>(null);
const topoViewRef = ref<TopoViewExposed | null>(null);
const modalsRef = ref<InstanceType<typeof HelpAndBenchModals> | null>(null);

const selectedIds = shallowRef<readonly ElementId[]>([]);
const themeId = ref<'dark' | 'light'>('light');
const zoneDim = ref<string | null>(null);
const edgeAnchorMode = ref<'edge' | 'center'>('edge');
const edgeWidthScale = ref<number>(1);
const parallelGap = ref<number>(28);
const parallelReflowActive = ref<boolean>(false);
const parallelReflowAnims = shallowRef<Record<string, EdgeAnimationConfig>>({});
const focusMode = ref<boolean>(false);
const macroConstellation = ref<boolean>(false);
const macroVisualStyle = ref<MacroConstellationVisualStyle>('orbital');
const macroConstellationConfig = computed(() =>
  macroConstellation.value ? { enabled: true, visualStyle: macroVisualStyle.value } : false
);
const drillDownGroupId = ref<ElementId | null>(null);
const drillDownOptions = ref<DrillDownOptions>({
  externalMode: 'aggregate',
  maxStubsPerSide: 4,
  denseEdgeThreshold: 80,
  denseEdgeMinAlpha: 0.22,
  intraEdgeBundleStrength: 0,
  fitExcludeExternalStubs: true,
});
const viewMode = ref<ViewMode>('2d');
const view3dConfig = ref<View3DConfig>({ ...DEFAULT_VIEW_3D_CONFIG, mode: '2.5d' });
const showView3dControls = ref(false);
const interactionMode = ref<InteractionMode>('select');
const wheelMode = ref<WheelMode>('auto');
const rendererPref = ref<RendererPreference>('auto');
const activeBackend = ref<ActiveRenderBackend>('canvas2d');
const locale = ref<BuiltinLocaleId>(resolveInitialPlaygroundLocale());
const exportScale = ref<number>(2);
const isReadonly = ref(false);
const resizable = ref(true);
const canUndo = ref(false);
const canRedo = ref(false);
const revisionTick = ref(0);
const viewportTick = ref(0);
const currentZoom = ref(1);
const lodConfig = ref<LodThresholdConfig>({ ...DEFAULT_LOD_THRESHOLDS });
const autoGroupCollapseOnZoom = ref(false);

const showHelpModal = ref(false);
const showBenchModal = ref(false);
const showCollabMode = ref(false);
const showCommandPalette = ref(false);
const showInspector = ref(false);
const showVisibilityPanel = ref(false);
const showMinimap = ref(true);
const showLodJumpers = ref(false);
const toastMessage = ref('');
const telemetrySnap = shallowRef<TelemetrySnapshot | null>(null);
const openMenu = ref<ToolbarMenuId | null>(null);

let dynamicCounter = 1;
const nextDynamicIndex = () => dynamicCounter++;

const { t, flashToast, selectedEdgeIds, selectedNodeIds, canDetachSelection, handleUndo, handleRedo } =
  useWorkbenchCoreHelpers({ engineInstance, selectedIds, isReadonly, revisionTick, locale, toastMessage });

const {
  tacticalPlotPlugin,
  showTacticalDock,
  tacticalPlots,
  tacticalTool,
  tacticalFaction,
  selectedPlot,
  persistTacticalPlots,
  defaultDashed,
  defaultAnimated,
  defaultMarkerIcon,
  labelInputFocusTick,
  toggleTacticalDock,
  togglePersistTacticalPlots,
  selectPlotTool,
  setFaction,
  updateSelectedPlot,
  deleteSelectedPlot,
  clearAllPlots,
  undoPlot,
  redoPlot,
  loadRedBlueDemoPreset,
} = useTacticalPlotting({ engineInstance, locale, flashToast });

const {
  searchQuery,
  disabledLegendKeys,
  analysisHighlight,
  analysisSummary,
  flowAnim,
  flowPlaying,
  liveTelemetryActive,
  liveTelemetryVersion,
  diffBaseline,
  diffActive,
  diffSummaryText,
  diffResult,
  showDiffPanel,
  focusDiffTarget,
  getLegendSwatchColor,
  legendItems,
  toggleLegendKey,
  activeLenses,
  searchResults,
  handleSelectSearchHit,
  handleRunNHop,
  handleRunShortestPath,
  clearAnalysisHighlight,
  startFlowAnimation,
  stepFlow,
  toggleFlowPlay,
  stopFlowAnimation,
  toggleLiveTelemetry,
  captureDiffBaseline,
  toggleDiffCompare,
  clearDiffOverlay,
  inspectHover,
  disposeFlowAndTelemetry,
} = useFlowAndAnalysis({
  engineInstance,
  topoViewRef,
  selectedIds,
  selectedNodeIds,
  revisionTick,
  locale,
  t,
  flashToast,
});

const {
  selectedLayout,
  layoutNodeGap,
  layoutRankGap,
  spacingScale,
  handleScaleSpacing,
  handleApplySpacingPreset,
  toggleEdgeAnchorMode,
  handleRunLayout,
  handleRunSelectionLayout,
  handleRunIncrementalLayout,
  handleDemoIncrementalAdd,
  handleSimulatePrivateAiLayout,
  handleCreateGroup,
  handleDetachFromGroup,
  handleApplyEdgeStyle,
  handleToggleAllGroups,
  handleInjectAlarmDevice,
  handleExportSvg,
  handleExportPng,
} = useGraphOperations({
  engineInstance,
  topoViewRef,
  selectedIds,
  selectedNodeIds,
  selectedEdgeIds,
  drillDownGroupId,
  isReadonly,
  zoneDim,
  edgeAnchorMode,
  exportScale,
  revisionTick,
  telemetrySnap,
  nextDynamicIndex,
  flashToast,
});

const { ctxMenu, onCanvasContextMenu, handleContextMenuAction, handleContextMenuReopen } = useContextMenuActions({
  engineInstance,
  topoViewRef,
  selectedIds,
  selectedNodeIds,
  edgeAnchorMode,
  canUndo,
  canRedo,
  isReadonly,
  revisionTick,
  nextDynamicIndex,
  t,
  flashToast,
  handleUndo,
  handleRedo,
  handleRunNHop,
  startFlowAnimation,
  handleRunSelectionLayout,
  handleRunIncrementalLayout,
  handleDetachFromGroup,
  handleCreateGroup,
  handleApplyEdgeStyle,
});

const {
  playgroundOpsPlugin,
  selectedPrimaryDetail,
  commandPaletteItems,
  executeCommandPaletteItem,
  minimapProj,
  onMinimapDown,
  onMinimapMove,
  onMinimapUp,
} = useWorkbenchPanels({
  engineInstance,
  topoViewRef,
  selectedIds,
  selectedNodeIds,
  themeId,
  locale,
  revisionTick,
  viewportTick,
  liveTelemetryActive,
  liveTelemetryVersion,
  diffBaseline,
  diffActive,
  diffSummaryText,
  analysisHighlight,
  flashToast,
  toggleLiveTelemetry,
  captureDiffBaseline,
  toggleDiffCompare,
  clearDiffOverlay,
  handleRunNHop,
  handleRunShortestPath,
});

const engineOptions = {
  domainPacks: [itNetPack, iconLabelBelowPack],
  plugins: [
    createPathfinderPlugin(),
    createLegendFilterPlugin(),
    createTopologyDiffPlugin({
      t: (key, params) => t(key, params),
    }),
    tacticalPlotPlugin,
    playgroundOpsPlugin,
  ],
};
const activeScenario = ref<DemoScenarioId>('itnet-default');
const currentDoc = shallowRef(createDemoDocumentById(activeScenario.value));

const {
  normalizedLod,
  activeLodTier,
  statsSummary,
  onViewportChange,
  stepZoom,
  jumpToLodTier,
  resetLodThresholds,
  switchDemoScenario,
  restoreDemoTopology,
  toggleMenu,
  closeMenus,
  onReady,
  onHistoryChange,
  onBackendChange,
  onNodeClick,
  onBadgeClick,
  onEdgeCreate,
} = useWorkbenchRuntime({
  engineInstance,
  topoViewRef,
  modalsRef,
  selectedIds,
  themeId,
  locale,
  zoneDim,
  rendererPref,
  activeBackend,
  interactionMode,
  canUndo,
  canRedo,
  revisionTick,
  viewportTick,
  currentZoom,
  lodConfig,
  focusMode,
  macroConstellation,
  activeScenario,
  currentDoc,
  openMenu,
  showCommandPalette,
  showBenchModal,
  showCollabMode,
  telemetrySnap,
  flashToast,
  stopFlowAnimation,
  disposeFlowAndTelemetry,
});

const {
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
} = useAppActions({
  engineInstance,
  topoViewRef,
  selectedNodeIds,
  parallelReflowActive,
  parallelReflowAnims,
  drillDownOptions,
  macroConstellation,
  macroVisualStyle,
  themeId,
  viewMode,
  showView3dControls,
  locale,
  focusMode,
  flowAnim,
  startFlowAnimation,
  stopFlowAnimation,
  flashToast,
});

const { hiddenElementsCount, handleShowAllHidden, macroAlertIds, focusNextMacroAlert, toggleViewMode25D } =
  useAppStageHelpers({
    engineInstance,
    topoViewRef,
    selectedIds,
    revisionTick,
    isReadonly,
    macroConstellation,
    viewMode,
    showView3dControls,
    flashToast,
  });

const {
  shellMode,
  showLeftRail,
  displayConsoleOpen,
  displayDockIdle,
  touring,
  railGroups,
  displayAlertNodes,
  st,
  enterDisplayMode,
  exitDisplayMode,
  scheduleIdleFade,
  focusDisplayNode,
  focusNextDisplayAlert,
  focusRailGroup,
  toggleTour,
} = useShellMode({
  engineInstance,
  topoViewRef,
  selectedIds,
  revisionTick,
  liveTelemetryVersion,
  themeId,
  locale,
  openMenu,
  flashToast,
});

const { adminLeftRailBind, displayShellBind, displayConsoleBind, stageOverlaysBind } = useShellBindings({
  t,
  st,
  scenarioLabel: computed(() => t(`scenario.${activeScenario.value}.label`)),
  isReadonly,
  resizable,
  autoGroupCollapseOnZoom,
  legendItems,
  disabledLegendKeys,
  getLegendSwatchColor,
  railGroups,
  hiddenElementsCount,
  selectedIds,
  selectedNodeIds,
  selectedEdgeIds,
  canDetachSelection,
  selectedLayout,
  spacingScale,
  layoutNodeGap,
  layoutRankGap,
  zoneDim,
  edgeAnchorMode,
  edgeWidthScale,
  parallelGap,
  activeLodTier,
  activeBackend,
  macroConstellation,
  macroVisualStyle,
  drillDownOptions,
  viewMode,
  statsSummary,
  telemetrySnap,
  displayAlertNodes,
  displayConsoleOpen,
  touring,
  flowActive: computed(() => Boolean(flowAnim.value)),
  displayDockIdle,
  parallelReflowActive,
  analysisHighlightSize: computed(() => analysisHighlight.value.size),
  liveTelemetryActive,
  liveTelemetryVersion,
  hasDiffBaseline: computed(() => Boolean(diffBaseline.value)),
  diffActive,
  diffSummaryText,
  showTacticalDock,
  showVisibilityPanel,
  exportScale,
  wheelMode,
  rendererPref,
  themeId,
  locale,
  lodConfig,
  showLeftRail,
  showCollabMode,
  showBenchModal,
  showHelpModal,
  showCommandPalette,
  toggleLegendKey,
  focusRailGroup,
  handleRunLayout,
  handleRunSelectionLayout,
  handleApplySpacingPreset,
  handleScaleSpacing,
  handleRunIncrementalLayout,
  handleDemoIncrementalAdd,
  handleSimulatePrivateAiLayout,
  handleInjectAlarmDevice,
  handleCreateGroup,
  handleDetachFromGroup,
  handleToggleAllGroups,
  handleCopySelection,
  handleCutSelection,
  handlePasteClipboard,
  handleAlignNodes,
  handleDistributeNodes,
  handleRotateNodes,
  handleToggleNodePorts,
  handleApplyEdgeStyle,
  toggleEdgeAnchorMode,
  exitDisplayMode,
  toggleTour,
  focusNextDisplayAlert,
  focusDisplayNode,
  toggleViewMode25D,
  handleToggleDisplayFlow,
  handleToggleMacroMode,
  handleSelectMacroStyle,
  handleQuickDrillMacro,
  handleUpdateDrillOptions,
  handleToggleDenseDenoise,
  toggleTacticalDock,
  startFlowAnimation,
  stopFlowAnimation,
  handleToggleParallelReflow,
  handleRunNHop,
  handleRunShortestPath,
  clearAnalysisHighlight,
  toggleLiveTelemetry,
  captureDiffBaseline,
  toggleDiffCompare,
  handleExportSvg,
  handleExportPng,
  resetLodThresholds,
  drillDownGroupId,
  macroAlertCount: computed(() => macroAlertIds.value.length),
  currentZoom,
  showLodJumpers,
  showMinimap,
  minimapProj,
  minimapW: MINIMAP_W,
  minimapH: MINIMAP_H,
  showInspector,
  selectedPrimaryDetail,
  focusNextMacroAlert,
  resetMacroView: () => {
    topoViewRef.value?.exitDrillDown?.();
    topoViewRef.value?.fitView?.({ animate: true, durationMs: 320 });
  },
  clearDiffOverlay,
  showDiffPanel,
  handleShowAllHidden,
  stepZoom,
  resetZoomCenter: () => topoViewRef.value?.zoomToCenter?.(1),
  jumpToLodTier,
  onMinimapDown,
  onMinimapMove,
  onMinimapUp,
  shellMode,
  restoreDemoTopology,
});
</script>

<template>
  <CollabSplitDemo
    v-if="showCollabMode"
    :theme="themeId"
    :renderer="rendererPref"
    :locale="locale"
    @exit="showCollabMode = false"
  />
  <div
    v-else
    class="workbench"
    :class="[
      themeId === 'light' ? 'is-light' : 'is-dark',
      shellMode === 'display' ? 'is-shell-display' : 'is-shell-admin',
    ]"
    @pointermove="shellMode === 'display' && scheduleIdleFade()"
  >
    <header v-if="shellMode === 'admin'" class="toolbar">
      <div class="topbar-left">
        <div class="brand-mark">
          <img :src="kaiyangLogo" alt="Kaiyang" class="brand-logo" width="24" height="24" />
          <span>Kaiyang</span>
        </div>
        <span class="topbar-sep"></span>
        <UiSelect
          class="scenario-select"
          :model-value="activeScenario"
          :options="
            DEMO_SCENARIOS.map((sc) => ({
              value: sc.id,
              label: t(`scenario.${sc.id}.label`),
              description: t(`scenario.${sc.id}.desc`),
            }))
          "
          :title="t('scenario.switchTitle')"
          :min-menu-width="290"
          @change="switchDemoScenario($event as DemoScenarioId)"
        />
        <div class="search-box">
          <UiIcon name="search" :size="13" class="search-icon" />
          <input v-model="searchQuery" type="text" :placeholder="t('search.placeholder')" />
          <ul v-if="searchResults.length > 0" class="search-dropdown">
            <li v-for="hit in searchResults" :key="`${hit.kind}:${hit.id}`" @click="handleSelectSearchHit(hit)">
              <span class="hit-kind">{{ t(`search.kind.${hit.kind}`) }}</span>
              <strong>{{ hit.label }}</strong>
              <code>{{ hit.id }}</code>
            </li>
          </ul>
        </div>
      </div>

      <nav class="topbar-center" aria-label="Workbench menus">
        <ToolbarLayoutMenu
          :open-menu="openMenu"
          :is-readonly="isReadonly"
          :selected-layout="selectedLayout"
          :selected-node-ids="selectedNodeIds"
          :drill-down-group-id="drillDownGroupId"
          :spacing-scale="spacingScale"
          :layout-node-gap="layoutNodeGap"
          :layout-rank-gap="layoutRankGap"
          :zone-dim="zoneDim"
          :t="t"
          @toggle-menu="toggleMenu"
          @close-menus="closeMenus"
          @update:selected-layout="selectedLayout = $event"
          @update:layout-node-gap="layoutNodeGap = $event"
          @update:layout-rank-gap="layoutRankGap = $event"
          @scale-spacing="handleScaleSpacing"
          @apply-spacing-preset="handleApplySpacingPreset"
          @run-layout="handleRunLayout"
          @run-selection-layout="handleRunSelectionLayout"
          @run-incremental-layout="handleRunIncrementalLayout"
          @demo-incremental-add="handleDemoIncrementalAdd"
          @simulate-ai-layout="handleSimulatePrivateAiLayout"
          @update:zone-dim="zoneDim = $event"
        />

        <ToolbarEditAnalyzeMenus
          :open-menu="openMenu"
          :is-readonly="isReadonly"
          :selected-ids="selectedIds"
          :selected-node-ids="selectedNodeIds"
          :selected-edge-ids="selectedEdgeIds"
          :can-detach-selection="canDetachSelection"
          :hidden-elements-count="hiddenElementsCount"
          :edge-anchor-mode="edgeAnchorMode"
          :edge-width-scale="edgeWidthScale"
          :parallel-gap="parallelGap"
          :parallel-reflow-active="parallelReflowActive"
          :has-flow-anim="Boolean(flowAnim)"
          :analysis-highlight-size="analysisHighlight.size"
          :live-telemetry-active="liveTelemetryActive"
          :live-telemetry-version="liveTelemetryVersion"
          :has-diff-baseline="Boolean(diffBaseline)"
          :diff-active="diffActive"
          :diff-summary-text="diffSummaryText"
          :t="t"
          @toggle-menu="toggleMenu"
          @close-menus="closeMenus"
          @inject-alarm="handleInjectAlarmDevice"
          @create-group="handleCreateGroup"
          @detach-group="handleDetachFromGroup"
          @toggle-all-groups="handleToggleAllGroups"
          @toggle-visibility="showVisibilityPanel = !showVisibilityPanel"
          @apply-edge-style="handleApplyEdgeStyle"
          @toggle-edge-anchor="toggleEdgeAnchorMode"
          @update:edge-width-scale="edgeWidthScale = $event"
          @update:parallel-gap="parallelGap = $event"
          @copy-selection="handleCopySelection"
          @cut-selection="handleCutSelection"
          @paste-clipboard="handlePasteClipboard"
          @align-nodes="handleAlignNodes"
          @distribute-nodes="handleDistributeNodes"
          @rotate-nodes="handleRotateNodes"
          @toggle-node-ports="handleToggleNodePorts"
          @toggle-parallel-reflow="handleToggleParallelReflow"
          @start-flow="startFlowAnimation"
          @stop-flow="stopFlowAnimation"
          @run-nhop="handleRunNHop"
          @run-shortest-path="handleRunShortestPath"
          @clear-highlight="clearAnalysisHighlight"
          @open-command-palette="showCommandPalette = true"
          @toggle-live-telemetry="toggleLiveTelemetry"
          @capture-diff-baseline="captureDiffBaseline"
          @toggle-diff-compare="toggleDiffCompare"
          @open-collab="showCollabMode = true"
          @open-bench="showBenchModal = true"
        />

        <ToolbarExportSettings
          :open-menu="openMenu"
          :export-scale="exportScale"
          :wheel-mode="wheelMode"
          :renderer-pref="rendererPref"
          :active-backend="activeBackend"
          :theme-id="themeId"
          :locale="locale"
          :is-readonly="isReadonly"
          :resizable="resizable"
          :auto-group-collapse-on-zoom="autoGroupCollapseOnZoom"
          :lod-config="lodConfig"
          :t="t"
          @toggle-menu="toggleMenu"
          @close-menus="closeMenus"
          @export-svg="handleExportSvg"
          @export-png="handleExportPng"
          @update:export-scale="exportScale = $event"
          @update:wheel-mode="wheelMode = $event"
          @update:renderer-pref="rendererPref = $event"
          @toggle-theme="themeId = themeId === 'dark' ? 'light' : 'dark'"
          @toggle-locale="locale = locale === 'zh-CN' ? 'en-US' : 'zh-CN'"
          @update:is-readonly="isReadonly = $event"
          @update:resizable="resizable = $event"
          @update:auto-group-collapse-on-zoom="autoGroupCollapseOnZoom = $event"
          @reset-lod="resetLodThresholds"
          @restore-demo="restoreDemoTopology"
          @open-help="showHelpModal = true"
        />
      </nav>

      <div class="topbar-right">
        <button
          type="button"
          class="cmd-trigger-btn is-kbd"
          :title="t('toolbar.cmdPaletteTitle')"
          @click="
            showCommandPalette = true;
            closeMenus();
          "
        >
          ⌘K
        </button>
        <button
          type="button"
          class="cmd-trigger-btn"
          :class="{ active: showInspector }"
          :title="showInspector ? t('toolbar.inspectorCloseTitle') : t('toolbar.inspectorOpenTitle')"
          @click="showInspector = !showInspector"
        >
          <UiIcon name="panel-right" :size="14" />
          <span>{{ selectedPrimaryDetail ? t('toolbar.properties') : t('toolbar.inspector') }}</span>
        </button>
        <button type="button" class="shell-primary-btn" :title="st('enterDisplayTitle')" @click="enterDisplayMode">
          <UiIcon name="monitor" :size="14" />
          <span>{{ st('enterDisplay') }}</span>
        </button>
      </div>
    </header>

    <div class="workbench-body">
      <AdminLeftRail v-if="shellMode === 'admin' && showLeftRail" v-bind="adminLeftRailBind" />

      <main class="stage">
        <button
          v-if="shellMode === 'admin' && !showLeftRail"
          type="button"
          class="rail-float-toggle"
          :title="st('openLeftRail')"
          @click="showLeftRail = true"
        >
          <UiIcon name="panel-left" :size="13" />
          <span>{{ st('openLeftRail') }}</span>
        </button>
        <TopoView
          ref="topoViewRef"
          :document="currentDoc"
          :engine-options="engineOptions"
          :theme="themeId"
          :zone-dimension="zoneDim"
          :edge-anchor-mode="edgeAnchorMode"
          :edge-width-scale="edgeWidthScale"
          :parallel-gap="parallelGap"
          :edge-animations="parallelReflowAnims"
          :focus-mode="focusMode"
          :macro-constellation="macroConstellationConfig"
          v-model:drill-down-group-id="drillDownGroupId"
          :drill-down-options="drillDownOptions"
          :view-mode="viewMode"
          :view3d-config="view3dConfig"
          :flow-animation="flowAnim"
          :interaction-mode="interactionMode"
          :connectable="true"
          :resizable="resizable"
          :wheel-mode="wheelMode"
          :renderer="rendererPref"
          :locale="locale"
          :readonly="isReadonly"
          :lod-config="lodConfig"
          :min-zoom="0.05"
          :auto-group-collapse-on-zoom="autoGroupCollapseOnZoom"
          :lenses="activeLenses"
          v-model:selection="selectedIds"
          @ready="onReady"
          @history-change="onHistoryChange"
          @viewport-change="onViewportChange"
          @change="revisionTick++"
          @backend-change="onBackendChange"
          @node-click="onNodeClick"
          @badge-click="onBadgeClick"
          @edge-create="onEdgeCreate"
          @contextmenu="onCanvasContextMenu"
        >
          <template #tooltip="{ target }">
            <div v-if="inspectHover(target)" class="tooltip-card">
              <div class="tt-head">
                <span class="tt-badge">{{ inspectHover(target)!.badge }}</span>
                <strong>{{ inspectHover(target)!.title }}</strong>
              </div>
              <div v-for="[k, v] in inspectHover(target)!.rows" :key="k" class="tt-row">
                <span>{{ k }}</span><code>{{ v }}</code>
              </div>
            </div>
          </template>
        </TopoView>

        <TacticalPlotDock
          v-if="showTacticalDock"
          :light="themeId === 'light'"
          :active-tool="tacticalTool"
          :faction="tacticalFaction"
          :dashed="defaultDashed"
          :animated="defaultAnimated"
          :marker-icon="defaultMarkerIcon"
          :persist-to-doc="persistTacticalPlots"
          :selected-plot="selectedPlot"
          :plot-count="tacticalPlots.length"
          :focus-label-tick="labelInputFocusTick"
          :t="t"
          @select-tool="selectPlotTool"
          @set-faction="setFaction"
          @update:dashed="defaultDashed = $event"
          @update:animated="defaultAnimated = $event"
          @update:marker-icon="defaultMarkerIcon = $event"
          @toggle-persist="togglePersistTacticalPlots"
          @undo-plot="undoPlot"
          @redo-plot="redoPlot"
          @update-selected="updateSelectedPlot"
          @delete-selected="deleteSelectedPlot"
          @load-preset="loadRedBlueDemoPreset"
          @clear-all="clearAllPlots"
          @close="toggleTacticalDock"
        />

        <VisibilityPanel
          v-if="showVisibilityPanel"
          :engine="engineInstance"
          :revision-tick="revisionTick"
          :light="themeId === 'light'"
          :readonly="isReadonly"
          :t="t"
          @changed="revisionTick++"
          @close="showVisibilityPanel = false"
        />

        <View3DControls
          v-if="viewMode === '2.5d' && showView3dControls"
          :config="view3dConfig"
          :light="themeId === 'light'"
          :offset-left="showVisibilityPanel ? 292 : 12"
          :t="t"
          @update:config="view3dConfig = $event"
          @exit-25d="toggleViewMode25D"
          @close="showView3dControls = false"
        />

        <div v-if="toastMessage || analysisSummary" class="toast-banner">
          <span>{{ toastMessage || analysisSummary }}</span>
        </div>

        <CanvasToolDock
          v-if="shellMode === 'admin'"
          :light="themeId === 'light'"
          :interaction-mode="interactionMode"
          :is-readonly="isReadonly"
          :can-undo="canUndo"
          :can-redo="canRedo"
          :focus-mode="focusMode"
          :macro-constellation="macroConstellation"
          :show-tactical-dock="showTacticalDock"
          :tactical-count="tacticalPlots.length"
          :view-mode="viewMode"
          :flow-active="Boolean(flowAnim)"
          :flow-current-step="flowAnim?.currentStep ?? 0"
          :flow-total-steps="flowAnim?.steps.length ?? 0"
          :flow-playing="flowPlaying"
          :t="t"
          @update:interaction-mode="interactionMode = $event"
          @undo="handleUndo"
          @redo="handleRedo"
          @fit-view="topoViewRef?.fitView?.()"
          @toggle-focus="handleToggleFocusMode"
          @toggle-macro="handleToggleMacroMode"
          @toggle-tactical="toggleTacticalDock"
          @toggle-view-25d="toggleViewMode25D"
          @flow-step="stepFlow"
          @flow-toggle-play="toggleFlowPlay"
          @flow-stop="stopFlowAnimation"
        />

        <DisplayShell v-if="shellMode === 'display'" v-bind="displayShellBind" />

        <DisplayConsoleDrawer v-if="shellMode === 'display' && displayConsoleOpen" v-bind="displayConsoleBind" />

        <StageOverlays v-bind="stageOverlaysBind" />

        <DiffInspectorPanel
          v-if="diffActive && showDiffPanel"
          :result="diffResult"
          :light="themeId === 'light'"
          :t="t"
          @focus="focusDiffTarget"
          @recapture="captureDiffBaseline"
          @clear="clearDiffOverlay"
          @close="showDiffPanel = false"
        />

        <ContextMenu
          :state="ctxMenu"
          :light="themeId === 'light'"
          :locale="locale"
          @action="handleContextMenuAction"
          @close="ctxMenu.visible = false"
          @reopen="handleContextMenuReopen"
        />

        <CommandPalette
          v-if="showCommandPalette"
          :visible="showCommandPalette"
          :light="themeId === 'light'"
          :items="commandPaletteItems"
          :placeholder="t('cmd.placeholder')"
          :empty-text="t('cmd.empty')"
          @execute="executeCommandPaletteItem"
          @close="showCommandPalette = false"
        />

        <HelpAndBenchModals
          ref="modalsRef"
          :show-help="showHelpModal"
          :show-bench="showBenchModal"
          :light="themeId === 'light'"
          :renderer-pref="rendererPref"
          :theme-id="themeId"
          :locale="locale"
          :get-telemetry-snapshot="() => topoViewRef?.getTelemetrySnapshot?.() ?? null"
          @close-help="showHelpModal = false"
          @close-bench="showBenchModal = false"
          @restore-demo="restoreDemoTopology"
          @toast="flashToast"
        />
      </main>

      <AdminInspectorRail
        v-if="shellMode === 'admin' && showInspector"
        :selected-primary-detail="selectedPrimaryDetail"
        :active-backend="activeBackend"
        :stats-summary="statsSummary"
        :telemetry-snap="telemetrySnap"
        :inspector-runtime-label="t('inspector.runtime')"
        :inspector-backend-label="t('inspector.backend')"
        :inspector-counts-label="t('inspector.counts')"
        :inspector-frame-ms-label="t('inspector.frameMs')"
        :inspector-hit-ms-label="t('inspector.hitMs')"
        :inspector-help-link-label="t('inspector.helpLink')"
        :shortcuts-label="t('inspector.shortcuts')"
        @close="showInspector = false"
        @open-help="showHelpModal = true"
      />
    </div>
  </div>
</template>

<style scoped src="./styles/app.css"></style>
