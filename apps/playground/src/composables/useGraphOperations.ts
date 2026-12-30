import { ref, watch, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import type {
  EdgeRouteOverride,
  ElementId,
  LayoutAlgorithmName,
  TelemetrySnapshot,
  TopoEngineInstance,
} from '@kaiyangjs/core';
import { runDocumentIncrementalLayout, runDocumentLayout, runSubgraphLayout } from '@kaiyangjs/layout';
import { createTopologyAnonymizer, executeAiLayoutPlan, validatePrivateLlmEndpoint } from '@kaiyangjs/plugin-ai-layout';
import { LAYOUT_OPTIONS, type TopoViewExposed, type UiEdgeStyle } from '../types';
import { resolveBusinessCircleStyle } from '../node-visual-style';

export interface GraphOperationsDeps {
  engineInstance: ShallowRef<TopoEngineInstance | null>;
  topoViewRef: Ref<TopoViewExposed | null>;
  selectedIds: ShallowRef<readonly ElementId[]>;
  selectedNodeIds: ComputedRef<ElementId[]>;
  selectedEdgeIds: ComputedRef<ElementId[]>;
  drillDownGroupId?: Ref<ElementId | null>;
  isReadonly: Ref<boolean>;
  zoneDim: Ref<string | null>;
  edgeAnchorMode: Ref<'edge' | 'center'>;
  exportScale: Ref<number>;
  revisionTick: Ref<number>;
  telemetrySnap: ShallowRef<TelemetrySnapshot | null>;
  nextDynamicIndex: () => number;
  flashToast: (msg: string) => void;
}

export type SpacingPresetId = 'compact' | 'standard' | 'spacious';

export const SPACING_PRESETS: Record<SpacingPresetId, { scale: number; nodeGap: number; rankGap: number }> = {
  compact: { scale: 0.72, nodeGap: 130, rankGap: 95 },
  standard: { scale: 1.0, nodeGap: 200, rankGap: 140 },
  spacious: { scale: 1.35, nodeGap: 270, rankGap: 190 },
};

export function useGraphOperations(deps: GraphOperationsDeps) {
  const {
    engineInstance,
    topoViewRef,
    selectedIds,
    selectedNodeIds,
    selectedEdgeIds,
    drillDownGroupId = ref<ElementId | null>(null),
    isReadonly,
    zoneDim,
    edgeAnchorMode,
    exportScale,
    revisionTick,
    telemetrySnap,
    nextDynamicIndex,
    flashToast,
  } = deps;

  const selectedLayout = ref<LayoutAlgorithmName>('dagre');
  const layoutNodeGap = ref<number>(SPACING_PRESETS.standard.nodeGap);
  const layoutRankGap = ref<number>(SPACING_PRESETS.standard.rankGap);
  const spacingScale = ref<number>(1);

  interface SpacingBaseline {
    engine: TopoEngineInstance;
    scopeKey: string;
    clusters: Array<{ cx: number; cy: number; nodes: Array<{ id: ElementId; x: number; y: number }> }>;
  }
  let spacingBaseline: SpacingBaseline | null = null;

  function resetSpacingBaseline() {
    spacingBaseline = null;
    spacingScale.value = 1;
  }

  watch([engineInstance, drillDownGroupId], () => {
    resetSpacingBaseline();
  });

  function collectDescendantNodeIds(eng: TopoEngineInstance, groupId: ElementId): ElementId[] {
    const out: ElementId[] = [];
    const queue: ElementId[] = [groupId];
    const visited = new Set<ElementId>([groupId]);
    while (queue.length > 0) {
      const gid = queue.shift()!;
      const ch = eng.state.childrenOf(gid);
      for (const nid of ch.nodes) out.push(nid);
      for (const childGid of ch.groups) {
        if (!visited.has(childGid)) {
          visited.add(childGid);
          queue.push(childGid);
        }
      }
    }
    return out;
  }

  function computeSpacingScopeKey(): string {
    if (selectedNodeIds.value.length >= 2) {
      return `sel:${[...selectedNodeIds.value].sort().join(',')}`;
    }
    if (drillDownGroupId.value) {
      return `drill:${drillDownGroupId.value}`;
    }
    return 'graph';
  }

  function buildSpacingBaseline(eng: TopoEngineInstance, scopeKey: string): SpacingBaseline {
    const doc = eng.getDocument();
    const positions = doc.views[doc.activeView]?.positions ?? {};
    const clusters: SpacingBaseline['clusters'] = [];

    const pushCluster = (ids: readonly ElementId[]) => {
      const pts: Array<{ id: ElementId; x: number; y: number }> = [];
      let sx = 0;
      let sy = 0;
      for (const id of ids) {
        const p = positions[id];
        if (!p) continue;
        pts.push({ id, x: p[0], y: p[1] });
        sx += p[0];
        sy += p[1];
      }
      if (pts.length >= 2) {
        clusters.push({ cx: sx / pts.length, cy: sy / pts.length, nodes: pts });
      }
    };

    if (selectedNodeIds.value.length >= 2) {
      pushCluster(selectedNodeIds.value);
    } else if (drillDownGroupId.value && eng.state.getGroup(drillDownGroupId.value)) {
      pushCluster(collectDescendantNodeIds(eng, drillDownGroupId.value));
    } else if (doc.groups.length > 0) {
      const byGroup = new Map<ElementId, ElementId[]>();
      const ungrouped: ElementId[] = [];
      for (const n of doc.graph.nodes) {
        if (n.groupId) {
          const list = byGroup.get(n.groupId) ?? [];
          list.push(n.id);
          byGroup.set(n.groupId, list);
        } else {
          ungrouped.push(n.id);
        }
      }
      for (const ids of byGroup.values()) pushCluster(ids);
      if (clusters.length === 0) pushCluster(ungrouped);
    } else {
      pushCluster(doc.graph.nodes.map((n) => n.id));
    }

    return { engine: eng, scopeKey, clusters };
  }

  function handleScaleSpacing(nextScale: number) {
    const eng = engineInstance.value;
    if (!eng || isReadonly.value) return;
    const clamped = Math.max(0.5, Math.min(1.8, Math.round(nextScale * 100) / 100));
    const scopeKey = computeSpacingScopeKey();
    if (!spacingBaseline || spacingBaseline.engine !== eng || spacingBaseline.scopeKey !== scopeKey) {
      spacingBaseline = buildSpacingBaseline(eng, scopeKey);
    }
    spacingScale.value = clamped;
    const positions: Array<{ id: ElementId; value: [number, number] }> = [];
    for (const cluster of spacingBaseline.clusters) {
      for (const pt of cluster.nodes) {
        const nx = Math.round((cluster.cx + (pt.x - cluster.cx) * clamped) * 10) / 10;
        const ny = Math.round((cluster.cy + (pt.y - cluster.cy) * clamped) * 10) / 10;
        positions.push({ id: pt.id, value: [nx, ny] });
      }
    }
    if (positions.length === 0) return;
    eng.execute('node.setPosition', { positions }, { txLabel: 'layout:spacing-scale', allowMerge: true });
    revisionTick.value += 1;
  }

  function handleApplySpacingPreset(preset: SpacingPresetId) {
    const cfg = SPACING_PRESETS[preset];
    layoutNodeGap.value = cfg.nodeGap;
    layoutRankGap.value = cfg.rankGap;
    handleScaleSpacing(cfg.scale);
  }

  function toggleEdgeAnchorMode() {
    edgeAnchorMode.value = edgeAnchorMode.value === 'edge' ? 'center' : 'edge';
    flashToast(
      edgeAnchorMode.value === 'edge' ? '连线端点已切换为：边缘出发（清晰显示箭头）' : '连线端点已切换为：中心点出发'
    );
  }

  function handleRunLayout(algorithm: LayoutAlgorithmName = selectedLayout.value) {
    const eng = engineInstance.value;
    if (!eng || isReadonly.value) return;
    selectedLayout.value = algorithm;
    const doc = eng.getDocument();
    const nextPos = runDocumentLayout(doc, {
      algorithm,
      nodeGap: layoutNodeGap.value,
      rankGap: layoutRankGap.value,
      respectHardPins: false,
      nodeZones: eng.zones.getProjection().nodeZone,
    });
    const positions = Object.entries(nextPos).map(([id, value]) => ({ id, value }));
    eng.execute('node.setPosition', { positions }, { txLabel: `layout:${algorithm}` });
    resetSpacingBaseline();
    revisionTick.value += 1;
    window.setTimeout(() => topoViewRef.value?.fitView?.(), 16);
    const label = LAYOUT_OPTIONS.find((o) => o.value === algorithm)?.label ?? algorithm;
    flashToast(`已应用全图「${label}」（水平 ${layoutNodeGap.value}px / 垂直 ${layoutRankGap.value}px）`);
  }

  function handleRunSelectionLayout(algorithm: LayoutAlgorithmName = selectedLayout.value) {
    const eng = engineInstance.value;
    if (!eng || isReadonly.value) return;
    const targets = selectedNodeIds.value;
    if (targets.length < 2) {
      flashToast('请先 Shift+框选 或 Shift+单击 至少 2 个节点再执行框选局部布局');
      return;
    }
    selectedLayout.value = algorithm;
    const doc = eng.getDocument();
    const nextPos = runSubgraphLayout(doc, targets, {
      algorithm,
      nodeGap: layoutNodeGap.value,
      rankGap: layoutRankGap.value,
      avoidOverlap: true,
      respectHardPins: true,
    });
    const positions = Object.entries(nextPos).map(([id, value]) => ({ id, value }));
    if (positions.length === 0) return;
    eng.execute('node.setPosition', { positions }, { txLabel: `layout:selection:${algorithm}` });
    resetSpacingBaseline();
    revisionTick.value += 1;
    const label = LAYOUT_OPTIONS.find((o) => o.value === algorithm)?.label ?? algorithm;
    flashToast(`已对选中的 ${positions.length} 个节点执行「${label}」（其余节点保持不动）`);
  }

  function handleRunIncrementalLayout(explicitTargets?: ElementId[], treatTargetsAsNew = false) {
    const eng = engineInstance.value;
    if (!eng || isReadonly.value) return;
    const doc = eng.getDocument();
    const targets = explicitTargets ?? (selectedNodeIds.value.length > 0 ? [...selectedNodeIds.value] : undefined);
    const nextPos = runDocumentIncrementalLayout(doc, {
      targetIds: targets,
      treatTargetsAsNew: treatTargetsAsNew || Boolean(targets && targets.length > 0),
    });
    const positions = Object.entries(nextPos).map(([id, value]) => ({ id, value }));
    if (positions.length === 0) {
      flashToast('未检测到重叠或待排布节点；可先框选节点或点击「新增 3 节点并增量布局」演示');
      return;
    }
    eng.execute('node.setPosition', { positions }, { txLabel: 'layout:incremental' });
    revisionTick.value += 1;
    flashToast(`增量布局完成：局部排布 ${positions.length} 个节点，其余节点 0 位移`);
  }

  function handleDemoIncrementalAdd() {
    const eng = engineInstance.value;
    if (!eng || isReadonly.value) return;
    const doc = eng.getDocument();
    const anchorId =
      selectedNodeIds.value[0] ?? (eng.state.getNode('sw-core-01') ? 'sw-core-01' : doc.graph.nodes[0]?.id);
    if (!anchorId) return;
    const anchorPos = doc.views[doc.activeView]?.positions[anchorId] ?? [400, 260];
    // 计算现有节点右侧安全空白区，避免增量新分组包裹/遮挡原有分组（原有节点 0 位移）
    let maxExistingX = anchorPos[0];
    for (const p of Object.values(doc.views[doc.activeView]?.positions ?? {})) {
      if (p && Number.isFinite(p[0]) && p[0] > maxExistingX) maxExistingX = p[0];
    }
    const baseSpawnX = maxExistingX + 260;
    const baseSpawnY = anchorPos[1] - 110;
    const batchIdx = nextDynamicIndex();
    const newGroupId = `grp-inc-${batchIdx}`;
    const addedIds: ElementId[] = [];
    const upsertNodes = [];
    const upsertEdges = [];
    const positionsMap: Record<string, [number, number]> = {};
    for (let i = 0; i < 3; i++) {
      const idx = nextDynamicIndex();
      const nid = `node-inc-${idx}`;
      addedIds.push(nid);
      const palette = resolveBusinessCircleStyle({ devType: 'server', status: 'up' });
      upsertNodes.push({
        id: nid,
        type: 'icon-label-below',
        label: `增量节点-${idx}`,
        groupId: newGroupId,
        attrs: {
          deviceType: 'server',
          mgmtIp: `10.10.50.${10 + idx}`,
          subnet: '10.10.50.0/24',
          secZone: 'app',
          status: 'up',
          metrics: { cpu: 32 + i * 11 },
          ...palette,
          shapeRadius: 9999,
        },
      });
      upsertEdges.push({
        id: `e-inc-${idx}`,
        type: 'physical-link',
        source: anchorId,
        target: nid,
        directed: true,
        label: '10GE',
        attrs: { bandwidth: '10G' },
      });
      positionsMap[nid] = [baseSpawnX, baseSpawnY + i * 110];
    }
    // 单事务原子增量新增：同时追加分组、节点、连线与安全空闲区坐标（原有节点 0 位移）
    eng.execute(
      'graph.applyPatch',
      {
        upsertGroups: [
          {
            id: newGroupId,
            parentId: null,
            label: `增量分组-${batchIdx}`,
            type: 'default-group',
            attrs: {
              headerFill: 'rgba(14, 165, 233, 0.16)',
              bodyFill: 'rgba(14, 165, 233, 0.04)',
              borderColor: '#0ea5e9',
              borderStyle: 'solid',
              borderRadius: 10,
            },
            expandPolicy: {
              mode: 'manual',
              expandPx: 480,
              collapsePx: 320,
              manualStickiness: 'ancestor-collapse',
            },
            aggregateEdges: 'merge-by-type',
            emptyPolicy: 'keep',
          },
        ],
        upsertNodes,
        upsertEdges,
        positions: positionsMap,
        attrsMerge: 'deep-merge',
        cascade: 'remove-edges',
      },
      { txLabel: 'graph:incremental-add-batch' }
    );
    const nextPos = runDocumentIncrementalLayout(eng.getDocument(), {
      targetIds: addedIds,
      treatTargetsAsNew: true,
    });
    const positions = Object.entries(nextPos).map(([id, value]) => ({ id, value }));
    if (positions.length > 0) {
      // 仅当增量布局未将节点拉回原分组包围盒时采纳，否则保持安全列坐标
      const minNextX = Math.min(...positions.map((p) => p.value[0]));
      if (minNextX >= maxExistingX + 120) {
        eng.execute('node.setPosition', { positions }, { txLabel: 'layout:incremental-add' });
      }
    }
    selectedIds.value = addedIds;
    revisionTick.value += 1;
    topoViewRef.value?.fitView?.({ animate: true, durationMs: 280 });
    flashToast(`已在「${eng.state.getNode(anchorId)?.label ?? anchorId}」旁原子新增分组与 3 个节点（原有节点 0 位移）`);
  }

  function handleSimulatePrivateAiLayout() {
    const eng = engineInstance.value;
    if (!eng || isReadonly.value) return;
    validatePrivateLlmEndpoint('https://vllm.noc.corp.internal:8443/v1/chat/completions');
    const doc = eng.getDocument();
    const anonymizer = createTopologyAnonymizer(doc, { anonymizeIds: true });
    const sanitized = anonymizer.buildSanitizedContext();
    const firstPseudoNode = sanitized.nodes[0]?.id ?? 'N_0001';

    const rawAiDsl = {
      dslVersion: '1.0' as const,
      intent: {
        utterance: '按安全域分区并执行自顶向下分层重排',
        summary: 'Intranet Private LLM Layered Plan',
      },
      scope: { kind: 'all' as const },
      actions: [
        { op: 'switchDimension' as const, dimensionId: 'securityDomain' },
        { op: 'unpin' as const, selector: { kind: 'ids' as const, ids: [firstPseudoNode] } },
        { op: 'setLayout' as const, target: { kind: 'root' as const }, layout: { algorithm: 'dagre' as const } },
      ],
    };

    const restoredPlan = anonymizer.deanonymizePlan(rawAiDsl);
    const { validation, audit } = executeAiLayoutPlan(eng, restoredPlan);
    if (validation.ok && audit) {
      zoneDim.value = 'securityDomain';
      revisionTick.value += 1;
      window.setTimeout(() => topoViewRef.value?.fitView?.(), 16);
      flashToast(
        `私有模型 DSL 校验通过并执行（已脱敏 ${sanitized.nodes.length} 节点，影响 ${audit.affectedNodeCount} 节点，可单步撤销）`
      );
    }
  }

  function handleCreateGroup() {
    const eng = engineInstance.value;
    if (!eng || selectedIds.value.length === 0) return;
    const gid = eng.execute('group.create', {
      label: `业务集群-${nextDynamicIndex()}`,
      members: [...selectedIds.value],
    });
    selectedIds.value = [gid];
    revisionTick.value += 1;
  }

  function handleDetachFromGroup() {
    const eng = engineInstance.value;
    if (!eng || selectedIds.value.length === 0) return;
    const doc = eng.getDocument();
    const viewKey = eng.state.activeView;
    const positions = doc.views[viewKey]?.positions ?? {};
    const detachedNodeIds = new Set(selectedIds.value.filter((id) => Boolean(eng.state.getNode(id)?.groupId)));
    const affectedGroups = new Set<ElementId>();
    for (const nid of detachedNodeIds) {
      const gid = eng.state.getNode(nid)?.groupId;
      if (gid) affectedGroups.add(gid);
    }
    eng.transaction('toolbar-detach-group', (apply) => {
      for (const gid of affectedGroups) {
        const ch = eng.state.childrenOf(gid);
        const remNodes = ch.nodes.filter((nid) => !detachedNodeIds.has(nid));
        if (remNodes.length === 0 && ch.groups.length === 0) {
          const existingFrame = doc.views[viewKey]?.groupFrames?.[gid];
          if (!existingFrame) {
            let minX = Infinity;
            let minY = Infinity;
            let maxX = -Infinity;
            let maxY = -Infinity;
            for (const nid of ch.nodes) {
              const p = positions[nid];
              if (!p) continue;
              if (p[0] - 80 < minX) minX = p[0] - 80;
              if (p[1] - 50 < minY) minY = p[1] - 50;
              if (p[0] + 80 > maxX) maxX = p[0] + 80;
              if (p[1] + 50 > maxY) maxY = p[1] + 50;
            }
            if (Number.isFinite(minX)) {
              apply({
                op: 'groupFrame.set',
                view: viewKey,
                id: gid,
                value: {
                  offset: { x: Math.round(minX - 24), y: Math.round(minY - 40) },
                  manualSize: {
                    width: Math.max(220, Math.round(maxX - minX + 48)),
                    height: Math.max(120, Math.round(maxY - minY + 64)),
                  },
                },
              });
            }
          }
        }
      }
      for (const id of selectedIds.value) {
        const n = eng.state.getNode(id);
        if (n?.groupId) {
          const fallbackParent = eng.state.getGroup(n.groupId)?.parentId ?? null;
          apply({ op: 'node.update', id, patch: { groupId: fallbackParent } });
        }
        const g = eng.state.getGroup(id);
        if (g?.parentId) {
          const grandParent = eng.state.getGroup(g.parentId)?.parentId ?? null;
          apply({ op: 'group.update', id, patch: { parentId: grandParent } });
        }
      }
    });
    revisionTick.value += 1;
  }

  function handleApplyEdgeStyle(style: UiEdgeStyle) {
    const eng = engineInstance.value;
    if (!eng || isReadonly.value) return;
    const doc = eng.getDocument();
    const targetEdges = selectedEdgeIds.value.length > 0 ? selectedEdgeIds.value : doc.graph.edges.map((e) => e.id);
    if (targetEdges.length === 0) return;

    const viewKey = eng.state.activeView;
    const curRoutes = doc.views[viewKey]?.edgeRoutes ?? {};

    eng.transaction(`edge.style:${style}`, (apply) => {
      for (const eid of targetEdges) {
        const prev = curRoutes[eid];
        const anchorExtras: Partial<EdgeRouteOverride> = {};
        if (prev?.anchorMode) anchorExtras.anchorMode = prev.anchorMode;
        if (prev?.sourceAnchor) anchorExtras.sourceAnchor = prev.sourceAnchor;
        if (prev?.targetAnchor) anchorExtras.targetAnchor = prev.targetAnchor;
        if (prev?.labelPosition) anchorExtras.labelPosition = prev.labelPosition;

        let route: EdgeRouteOverride | null = null;
        if (style === 'auto-curve') {
          route = Object.keys(anchorExtras).length > 0 ? { mode: 'auto-curve', ...anchorExtras } : null;
        } else if (style === 'straight') {
          route = { mode: 'straight', ...anchorExtras };
        } else if (style === 'orthogonal') {
          route = {
            mode: 'orthogonal',
            orthoOffset: prev?.mode === 'orthogonal' ? (prev.orthoOffset ?? 0) : 0,
            cornerRadius: prev?.cornerRadius ?? 6,
            ...(prev?.mode === 'orthogonal' && prev.bends ? { bends: prev.bends } : {}),
            ...anchorExtras,
          };
        } else if (style === 'sharp-polyline') {
          const prevBends =
            prev?.mode === 'manual-bends' && prev.bends && prev.bends.length > 0
              ? prev.bends.map((b) => ({ ...b, smooth: false }))
              : [{ t: 0.5, n: 0, smooth: false }];
          route = { mode: 'manual-bends', bends: prevBends, ...anchorExtras };
        }
        apply({ op: 'route.set', view: viewKey, id: eid, value: route });
      }
    });
    revisionTick.value += 1;
  }

  function handleToggleAllGroups(collapse: boolean) {
    const eng = engineInstance.value;
    if (!eng) return;
    const doc = eng.getDocument();
    for (const g of doc.groups) {
      eng.execute('group.toggle', { groupId: g.id, state: collapse ? 'collapsed' : 'expanded' });
    }
    revisionTick.value += 1;
  }

  function handleInjectAlarmDevice() {
    const eng = engineInstance.value;
    if (!eng) return;
    const idx = nextDynamicIndex();
    const nodeId = `srv-burst-${idx}`;
    const alarmPalette = resolveBusinessCircleStyle({ devType: 'server', status: 'degraded' });
    eng.execute('graph.applyPatch', {
      upsertNodes: [
        {
          id: nodeId,
          type: 'icon-label-below',
          label: `扩容计算节点-0${idx}`,
          groupId: null,
          attrs: {
            deviceType: 'server',
            mgmtIp: `10.10.30.${100 + idx}`,
            subnet: '10.10.30.0/24',
            secZone: 'app',
            status: 'degraded',
            alarmCount: 3,
            metrics: { cpu: 86 },
            ...alarmPalette,
            shapeRadius: 9999,
            badges: [
              {
                id: 'b-alarm',
                text: '3',
                anchor: 'top-right',
                placement: 'border',
                shape: 'circle',
                size: 'md',
                fill: '#DC2626',
                stroke: '#FFFFFF',
                strokeWidth: 1.8,
              },
            ],
          },
        },
      ],
      upsertEdges: [
        {
          id: `e-burst-a-${idx}`,
          type: 'physical-link',
          source: 'sw-core-01',
          target: nodeId,
          directed: true,
          label: '10GE-主',
          attrs: { bandwidth: '10G' },
        },
        {
          id: `e-burst-b-${idx}`,
          type: 'logical-link',
          source: 'sw-core-01',
          target: nodeId,
          directed: true,
          label: 'VXLAN-备',
          attrs: { bandwidth: '10G' },
        },
      ],
      attrsMerge: 'deep-merge',
      cascade: 'remove-edges',
    });
    eng.execute('node.setPosition', {
      positions: [{ id: nodeId, value: [740 + (idx % 3) * 60, 210 + (idx % 4) * 85] }],
    });
    selectedIds.value = [nodeId];
    revisionTick.value += 1;
  }

  async function handleExportSvg() {
    const eng = engineInstance.value;
    if (!eng) return;
    const { exportDocumentToSvg } = await import('@kaiyangjs/export-svg');
    const svg = exportDocumentToSvg(eng.getDocument(), eng.theme.getCurrent(), {
      engine: eng,
      collapsedGroups: eng.groups.getCollapsedIds(),
      watermark: 'Kaiyang Safe Vector Export',
    });
    const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `topokit-${zoneDim.value ?? 'free'}.svg`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleExportPng() {
    const res = await topoViewRef.value?.exportFullGraphPng?.({
      scale: exportScale.value,
      bandHeight: 512,
      maxTileWidth: 4096,
    });
    if (!res) return;
    const blob = new Blob([res.png.slice()], { type: 'image/png' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `topokit-${zoneDim.value ?? 'free'}-${res.plan.effectiveScale}x.png`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    telemetrySnap.value = topoViewRef.value?.getTelemetrySnapshot?.() ?? null;
    const clampTag = res.plan.clamped ? ' [已自动钳位]' : '';
    flashToast(
      `全图分块高清 PNG 导出完成：${res.plan.width}×${res.plan.height} @ ${res.plan.dpi} DPI（${res.bandCount} 条带 / ${res.tileCount} 瓦片）${clampTag}`
    );
  }

  return {
    selectedLayout,
    layoutNodeGap,
    layoutRankGap,
    spacingScale,
    handleScaleSpacing,
    handleApplySpacingPreset,
    resetSpacingBaseline,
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
  };
}
