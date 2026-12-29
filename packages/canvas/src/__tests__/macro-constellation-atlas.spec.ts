import { describe, expect, it, vi } from 'vitest';
import { createI18nProvider, type ElementId, type TopoDocument, type TopoEngineInstance } from '@kaiyangjs/core';
import { DEFAULT_LOD_THRESHOLDS, resolveViewProjection } from '@kaiyangjs/scene';
import { buildAtlasMeshLayout, renderAtlasMeshOverlay } from '../macro-constellation-atlas';
import {
  clearMacroRenderedHits,
  getActiveMacroAnchorSpotlight,
  getMacroRenderedHits,
  hitTestMacroEscapeNode,
  hitTestRenderedMacroAnchor,
  setActiveMacroAnchorSpotlight,
} from '../macro-constellation-hits';
import {
  computeMacroLodState,
  hitTestMacroClusterBubble,
  isMacroConstellationL0Active,
  normalizeMacroConstellationConfig,
  type MacroClusterEntry,
} from '../macro-constellation-model';
import type { PickSnapshotResult } from '../scene-builder';

function createSyntheticMultiClusterSnapshot(options?: { clusterPrefix?: string; clusterCount?: number }): {
  snapshot: PickSnapshotResult;
  clusters: MacroClusterEntry[];
  clusterById: Map<string, MacroClusterEntry>;
  nodeClusterMap: Map<ElementId, MacroClusterEntry>;
  graphCenter: { x: number; y: number };
} {
  const baseSpecs = [
    { id: 'g0', label: 'Core Switch', count: 60, cx: 0, cy: 0, color: '#38BDF8' },
    { id: 'g1', label: 'Payment Cluster', count: 48, cx: 1800, cy: 0, color: '#34D399' },
    { id: 'g2', label: 'Aurora DB', count: 42, cx: 3600, cy: 0, color: '#A78BFA' },
    { id: 'g3', label: 'Edge Proxy', count: 36, cx: 900, cy: 1400, color: '#2DD4BF' },
    { id: 'g4', label: 'API Gateway', count: 8, cx: 2700, cy: 1400, color: '#F59E0B' },
  ];
  const specs =
    options?.clusterCount && options.clusterCount > 5
      ? Array.from({ length: options.clusterCount }, (_, idx) => {
          const fam = ['Net', 'App', 'Data', 'Edge'][idx % 4]!;
          return {
            id: `g${idx}`,
            label: `${options.clusterPrefix ?? ''}${fam} Cluster ${idx}`,
            count: idx < 4 ? 22 : 12,
            cx: (idx % 4) * 1400,
            cy: Math.floor(idx / 4) * 1200,
            color: '#38BDF8',
          };
        })
      : baseSpecs.map((s) => ({ ...s, label: `${options?.clusterPrefix ?? ''}${s.label}` }));

  const nodes: PickSnapshotResult['nodes'] = [];
  const edges: PickSnapshotResult['edges'] = [];
  const edgeEndpoints = new Map<ElementId, { source: ElementId; target: ElementId }>();
  const nodeDegreeMap = new Map<ElementId, number>();
  const clusters: MacroClusterEntry[] = [];
  const clusterById = new Map<string, MacroClusterEntry>();
  const nodeClusterMap = new Map<ElementId, MacroClusterEntry>();
  const clusterNodes: string[][] = [];

  for (const spec of specs) {
    const cEntry: MacroClusterEntry = {
      id: `grp:${spec.id}`,
      groupId: spec.id,
      label: spec.label,
      cx: spec.cx,
      cy: spec.cy,
      worldRadius: 220,
      memberCount: spec.count,
      alertCount: spec.id === 'g0' ? 2 : 0,
      warnCount: spec.id === 'g1' ? 1 : 0,
      accentColor: spec.color,
    };
    clusters.push(cEntry);
    clusterById.set(cEntry.id, cEntry);

    const ids: string[] = [];
    for (let i = 0; i < spec.count; i++) {
      const id = `${spec.id}-n${i}`;
      ids.push(id);
      nodes.push({
        id,
        bounds: { x: spec.cx + (i % 8) * 120, y: spec.cy + Math.floor(i / 8) * 100, width: 80, height: 60 },
        zIndex: 1,
        isCollapsedGroup: false,
        isExternalStub: false,
      } as unknown as PickSnapshotResult['nodes'][number]);
      nodeClusterMap.set(id, cEntry);
      nodeDegreeMap.set(id, 0);
    }
    clusterNodes.push(ids);
  }

  let eSeq = 1;
  const addEdge = (s: string, t: string) => {
    const eid = `e-${eSeq++}`;
    edges.push({ id: eid } as unknown as PickSnapshotResult['edges'][number]);
    edgeEndpoints.set(eid, { source: s, target: t });
    nodeDegreeMap.set(s, (nodeDegreeMap.get(s) ?? 0) + 1);
    nodeDegreeMap.set(t, (nodeDegreeMap.get(t) ?? 0) + 1);
  };

  for (const ids of clusterNodes) {
    for (let i = 1; i < ids.length; i++) {
      addEdge(ids[0]!, ids[i]!);
      if (i > 1 && i % 3 === 0) addEdge(ids[1]!, ids[i]!);
    }
  }
  const gwIds = clusterNodes[Math.min(4, clusterNodes.length - 1)]!;
  for (let c = 0; c < Math.min(4, clusterNodes.length); c++) {
    const tgtIds = clusterNodes[c]!;
    for (let k = 0; k < Math.min(5, tgtIds.length); k++) {
      addEdge(gwIds[k % gwIds.length]!, tgtIds[k % tgtIds.length]!);
    }
  }

  const snapshot = {
    nodes,
    edges,
    edgeEndpoints,
    nodeDegreeMap,
  } as unknown as PickSnapshotResult;

  return { snapshot, clusters, clusterById, nodeClusterMap, graphCenter: { x: 1800, y: 700 } };
}

function createMockCtx(drawnTexts: string[]) {
  return {
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
    beginPath: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    bezierCurveTo: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    setLineDash: vi.fn(),
    createRadialGradient: () => ({ addColorStop: vi.fn() }),
    createLinearGradient: () => ({ addColorStop: vi.fn() }),
    measureText: (t: string) => ({ width: t.length * 6.5 }),
    fillText: (t: string) => {
      drawnTexts.push(t);
    },
    globalAlpha: 1,
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowColor: '',
    shadowBlur: 0,
    shadowOffsetY: 0,
  } as unknown as CanvasRenderingContext2D;
}

describe('atlas-mesh macro constellation style', () => {
  it('computes deterministic organic layout decoupled from live alert changes and precomputes drawOrder/edge buckets', () => {
    const { snapshot, clusters, clusterById, nodeClusterMap, graphCenter } = createSyntheticMultiClusterSnapshot();
    const cfg = normalizeMacroConstellationConfig({ enabled: true, visualStyle: 'atlas-mesh' })!;
    const nodeLabelMap = new Map<ElementId, string>();
    for (const pn of snapshot.nodes) nodeLabelMap.set(pn.id, `Label-${pn.id}`);
    nodeLabelMap.set('g0-n0', 'Core Switch·Hub');

    const baseFrame = {
      config: cfg,
      lodState: computeMacroLodState(0.18, DEFAULT_LOD_THRESHOLDS, cfg),
      clusters,
      clusterById,
      clusterLinks: [
        {
          id: 'agg:mc:grp:g4|grp:g0',
          sourceClusterId: 'grp:g4',
          targetClusterId: 'grp:g0',
          sourceGroupId: 'g4',
          targetGroupId: 'g0',
          edgeCount: 10,
          alertEdgeCount: 0,
          warnEdgeCount: 0,
          trunkEdgeCount: 2,
        },
        {
          id: 'agg:mc:grp:g4|grp:g1',
          sourceClusterId: 'grp:g4',
          targetClusterId: 'grp:g1',
          sourceGroupId: 'g4',
          targetGroupId: 'g1',
          edgeCount: 10,
          alertEdgeCount: 0,
          warnEdgeCount: 0,
          trunkEdgeCount: 2,
        },
      ],
      clusterAdjacency: new Map(),
      nodeClusterMap,
      nodeLabelMap,
      escapedNodes: [
        {
          id: 'g0-n0',
          clusterId: 'grp:g0',
          label: 'Core Switch·Hub',
          cx: 0,
          cy: 0,
          level: 'critical' as const,
          score: 1020,
          degree: 60,
        },
      ],
      escapedNodeSet: new Set(['g0-n0']),
      graphCenter,
      densityAlphaMul: 1,
      totalAlertCount: 2,
      totalWarnCount: 1,
      hasCriticalAlerts: true,
    };

    const layout1 = buildAtlasMeshLayout(baseFrame, snapshot);
    // 模拟 2Hz 实时告警新增：几何布局与坐标必须 100% 复用缓存，零抖动瞬移
    const updatedFrame = {
      ...baseFrame,
      escapedNodes: [
        ...baseFrame.escapedNodes,
        {
          id: 'g1-n0',
          clusterId: 'grp:g1',
          label: 'Payment Cluster·Hub',
          cx: 1800,
          cy: 0,
          level: 'critical' as const,
          score: 990,
          degree: 48,
        },
      ],
      escapedNodeSet: new Set(['g0-n0', 'g1-n0']),
    };
    const layout2 = buildAtlasMeshLayout(updatedFrame, snapshot);

    expect(layout1).toBe(layout2);
    expect(layout1.isSyntheticFallback).toBe(false);
    expect(layout1.nodes.length).toBe(194);
    expect(layout1.drawOrder.length).toBe(194);
    expect(layout1.normalEdgeIndices.length + layout1.trunkEdgeIndices.length).toBe(layout1.edges.length);
    expect(layout1.topAnchors.length).toBe(4);
    expect(layout1.secondaryAnchor?.sourceClusterId).toBe('grp:g4');

    for (let i = 1; i < layout1.topAnchors.length; i++) {
      expect(layout1.topAnchors[i]!.meanNx).toBeGreaterThanOrEqual(layout1.topAnchors[i - 1]!.meanNx);
    }

    const i18nZh = createI18nProvider('zh-CN');
    const drawnTexts: string[] = [];
    const ctx = createMockCtx(drawnTexts);
    renderAtlasMeshOverlay({
      ctx,
      opts: {
        pixelWidth: 1280,
        pixelHeight: 800,
        dpr: 1,
        tx: 260,
        ty: 220,
        zoom: 0.22,
        includeOverlays: true,
        webglOverlayOnly: false,
      },
      frame: updatedFrame,
      snapshot,
      isLightTheme: true,
      flowPhase: 0.4,
      selectedSet: new Set(['g0-n0']),
      dimSet: new Set(['g2-n5']),
      hoverTarget: { kind: 'node', id: 'g0-n0', world: { x: 0, y: 0 } },
      i18n: i18nZh,
    });

    expect((ctx.bezierCurveTo as ReturnType<typeof vi.fn>).mock.calls.length).toBeGreaterThan(50);
    expect(drawnTexts.some((t) => t.includes('内部网格'))).toBe(true);

    const hits = getMacroRenderedHits(snapshot);
    expect(hits?.active).toBe(true);
    expect(hits?.visualStyle).toBe('atlas-mesh');
    expect(hits?.orbs.length).toBe(5);
    expect(hits?.escapes.length).toBe(194);

    // 导出模式（includeOverlays: false）禁止印出底部 HUD 图例
    const exportTexts: string[] = [];
    renderAtlasMeshOverlay({
      ctx: createMockCtx(exportTexts),
      opts: {
        pixelWidth: 1280,
        pixelHeight: 800,
        dpr: 1,
        tx: 260,
        ty: 220,
        zoom: 0.22,
        includeOverlays: false,
        webglOverlayOnly: false,
      },
      frame: updatedFrame,
      snapshot,
      isLightTheme: true,
      flowPhase: 0,
      selectedSet: new Set(),
      dimSet: new Set(),
      i18n: i18nZh,
    });
    expect(exportTexts.some((t) => t.includes('内部网格'))).toBe(false);
  });

  it('supports prefix-merged anchor bars without groupId, blocks ghost background hits, and works on ungrouped topologies', () => {
    const { snapshot, clusters, clusterById, nodeClusterMap, graphCenter } = createSyntheticMultiClusterSnapshot({
      clusterCount: 8,
      clusterPrefix: 'Region ',
    });
    const cfg = normalizeMacroConstellationConfig({
      enabled: true,
      visualStyle: 'atlas-mesh',
      enableVisualEscape: false,
      maxEscapeLabels: 0,
    })!;
    const frame = {
      config: cfg,
      lodState: computeMacroLodState(0.18, DEFAULT_LOD_THRESHOLDS, cfg),
      clusters,
      clusterById,
      clusterLinks: [],
      clusterAdjacency: new Map(),
      nodeClusterMap,
      escapedNodes: [],
      escapedNodeSet: new Set<ElementId>(),
      graphCenter,
      densityAlphaMul: 1,
      totalAlertCount: 0,
      totalWarnCount: 0,
      hasCriticalAlerts: false,
    };

    const layout = buildAtlasMeshLayout(frame, snapshot);
    // 严格共享前缀 "Region " 被领域无关地剥离，且合并成 4 个无单一 groupId 的顶部锚点条
    expect(layout.topAnchors.length).toBe(4);
    expect(layout.topAnchors.every((a) => !a.label.startsWith('Region '))).toBe(true);
    expect(layout.topAnchors.every((a) => a.groupId === undefined)).toBe(true);

    const drawnTexts: string[] = [];
    renderAtlasMeshOverlay({
      ctx: createMockCtx(drawnTexts),
      opts: {
        pixelWidth: 1280,
        pixelHeight: 800,
        dpr: 1,
        tx: 220,
        ty: 200,
        zoom: 0.2,
        includeOverlays: true,
        webglOverlayOnly: false,
      },
      frame,
      snapshot,
      isLightTheme: true,
      flowPhase: 0,
      selectedSet: new Set(),
      dimSet: new Set(),
    });

    const reg = getMacroRenderedHits(snapshot)!;
    const firstAnchor = reg.orbs[0]!;
    expect(firstAnchor.groupId).toBeUndefined();
    expect(hitTestRenderedMacroAnchor(snapshot, firstAnchor.sx, firstAnchor.sy, 4)?.clusterId).toBe(
      firstAnchor.clusterId
    );
    setActiveMacroAnchorSpotlight(snapshot, firstAnchor.clusterId);
    expect(getActiveMacroAnchorSpotlight(snapshot)).toBe(firstAnchor.clusterId);

    // 即使 doc.groups 为空（无分组大图），只要 rendered.active 为真，L0 指针拦截依然生效
    const emptyGroupDoc = { groups: [], graph: { nodes: snapshot.nodes, edges: [] } } as unknown as TopoDocument;
    const mockEngine = { state: { getNode: () => null } } as unknown as TopoEngineInstance;
    expect(
      isMacroConstellationL0Active({
        zoom: 0.18,
        rawConfig: { enabled: true, visualStyle: 'atlas-mesh' },
        lodCfg: DEFAULT_LOD_THRESHOLDS,
        doc: emptyGroupDoc,
        engine: mockEngine,
        snapshot,
      })
    ).toBe(true);

    // atlas-mesh 空白处严禁回退至底层不可见的真实分组质心
    expect(
      hitTestMacroClusterBubble({
        screenX: 10,
        screenY: 10,
        zoom: 0.18,
        tx: 0,
        ty: 0,
        rawConfig: { enabled: true, visualStyle: 'atlas-mesh' },
        lodCfg: DEFAULT_LOD_THRESHOLDS,
        doc: {
          groups: [{ id: 'g0', label: 'Hidden', parentId: null }],
          graph: { nodes: snapshot.nodes, edges: [] },
        } as unknown as TopoDocument,
        engine: mockEngine,
        snapshot,
      })
    ).toBeNull();

    // 节点命中列表按顶层优先排序
    const topNode = reg.escapes[0]!;
    expect(hitTestMacroEscapeNode(snapshot, topNode.sx, topNode.sy, 2)).toBe(topNode.nodeId);

    clearMacroRenderedHits(snapshot);
    expect(getActiveMacroAnchorSpotlight(snapshot)).toBeNull();
  });

  it('does not strip ambiguous prefix when only a subset of clusters shares it', () => {
    const { snapshot, clusters, clusterById, nodeClusterMap, graphCenter } = createSyntheticMultiClusterSnapshot();
    clusters[0]!.label = 'AWS Core';
    clusters[1]!.label = 'Core';
    const cfg = normalizeMacroConstellationConfig({ enabled: true, visualStyle: 'atlas-mesh' })!;
    const layout = buildAtlasMeshLayout(
      {
        config: cfg,
        lodState: computeMacroLodState(0.18, DEFAULT_LOD_THRESHOLDS, cfg),
        clusters,
        clusterById,
        clusterLinks: [],
        clusterAdjacency: new Map(),
        nodeClusterMap,
        escapedNodes: [],
        escapedNodeSet: new Set(),
        graphCenter,
        densityAlphaMul: 1,
        totalAlertCount: 0,
        totalWarnCount: 0,
        hasCriticalAlerts: false,
      },
      snapshot
    );
    const labels = layout.topAnchors.map((a) => a.label);
    expect(labels).toContain('AWS Core');
    expect(labels).toContain('Core');
  });

  it('handles rotated 2.5D viewProjection without collapsing cloud bounds', () => {
    const { snapshot, clusters, clusterById, nodeClusterMap, graphCenter } = createSyntheticMultiClusterSnapshot();
    const cfg = normalizeMacroConstellationConfig({ enabled: true, visualStyle: 'atlas-mesh' })!;
    const frame = {
      config: cfg,
      lodState: computeMacroLodState(0.18, DEFAULT_LOD_THRESHOLDS, cfg),
      clusters,
      clusterById,
      clusterLinks: [],
      clusterAdjacency: new Map(),
      nodeClusterMap,
      escapedNodes: [],
      escapedNodeSet: new Set<ElementId>(),
      graphCenter,
      densityAlphaMul: 1,
      totalAlertCount: 0,
      totalWarnCount: 0,
      hasCriticalAlerts: false,
    };
    const ctx = createMockCtx([]);
    renderAtlasMeshOverlay({
      ctx,
      opts: {
        pixelWidth: 1280,
        pixelHeight: 800,
        dpr: 1,
        tx: 0,
        ty: 0,
        zoom: 0.2,
        includeOverlays: true,
        webglOverlayOnly: false,
        viewProjection: resolveViewProjection(
          { tx: 640 - graphCenter.x * 0.2, ty: 400 - graphCenter.y * 0.2, zoom: 0.2 },
          1280,
          800,
          { pitchDeg: 45, yawDeg: 60, nodeElevation: 24, arcLift: 40 }
        ),
      },
      frame,
      snapshot,
      isLightTheme: true,
      flowPhase: 0,
      selectedSet: new Set(),
      dimSet: new Set(),
    });
    const hits = getMacroRenderedHits(snapshot)!;
    const xs = hits.escapes.map((e) => e.sx);
    const spanX = Math.max(...xs) - Math.min(...xs);
    // 若水平分量坍缩到 80px 下限，跨度将远小于 200px
    expect(spanX).toBeGreaterThan(220);
  });
});
