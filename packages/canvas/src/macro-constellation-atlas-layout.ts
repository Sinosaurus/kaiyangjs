import type { ElementId } from '@kaiyangjs/core';
import { compactEscapeLabel } from './macro-constellation-paint';
import type { MacroConstellationFrame } from './macro-constellation-model';
import type { PickSnapshotResult } from './scene-builder';

export interface AtlasCategory {
  id: string;
  label: string;
  colorIndex: number;
  count: number;
  /** 若该类别只对应单个文档分组，便于双击下钻 */
  groupId?: ElementId;
  /** 左下角辅助卡片框关联的源聚簇 ID（防止悬停时把自身成员压暗） */
  sourceClusterId?: string;
  /** 是否属于顶部锚点条（最多 4 个） */
  isTopAnchor: boolean;
  /** 是否属于左下外部汇聚框（最多 1 个） */
  isSecondaryBox: boolean;
  /** 该类别成员的归一化加权水平中心（用于顶部锚点条从左到右对齐，减少交叉） */
  meanNx: number;
  /** 扇出连接数（决定顶部锚点条宽度） */
  fanoutWeight: number;
}

export interface AtlasNode {
  id: ElementId;
  label: string;
  shortLabel: string;
  clusterId: string;
  groupId?: ElementId;
  categoryId: string;
  colorIndex: number;
  /** 归一化云图坐标（约 [-1, 1] x [-0.78, 0.78]） */
  nx: number;
  ny: number;
  /** 原始世界坐标（用于 L0→L1 缩放过渡期平滑插值归位，消除双世界重影） */
  realWX: number;
  realWY: number;
  /** 归一化半径（仅由拓扑度数与结构枢纽决定，彻底与 2Hz 实时告警解耦避免抖动） */
  nr: number;
  degree: number;
  crossCategoryDegree: number;
  isHub: boolean;
}

export interface AtlasEdge {
  srcIdx: number;
  tgtIdx: number;
  isTrunk: boolean;
  isCrossCategory: boolean;
}

export interface AtlasSplineTarget {
  anchorId: string;
  nodeIdx: number;
  priority: number;
}

export interface AtlasMeshLayout {
  nodes: AtlasNode[];
  nodeIndexById: Map<ElementId, number>;
  /** 预计算从小到大的绘制顺序（避免 60fps 动画每帧 O(N log N) 排序） */
  drawOrder: Uint32Array;
  edges: AtlasEdge[];
  /** 预分桶静态普通边与主干边索引（零每帧数组分配） */
  normalEdgeIndices: Uint32Array;
  trunkEdgeIndices: Uint32Array;
  categories: AtlasCategory[];
  topAnchors: AtlasCategory[];
  secondaryAnchor: AtlasCategory | null;
  splinesByAnchor: Map<string, number[]>;
  /** 映射归一化云图坐标到世界坐标的锚定包络 */
  worldCenterX: number;
  worldCenterY: number;
  worldHalfW: number;
  worldHalfH: number;
  maxNodeNr: number;
  isSyntheticFallback: boolean;
  cacheKey: string;
}

export interface BuildAtlasMeshLayoutOptions {
  /** 跨类/其他聚合分类的本地化展示名（通过 I18nProvider 传入） */
  sharedCategoryLabel?: string;
}

const atlasLayoutCache = new WeakMap<PickSnapshotResult, AtlasMeshLayout>();
const SHARED_CAT_ID = 'cat:__shared__';

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

/**
 * 领域无关地提取全部聚簇标签严格共享的前缀（如全部以 "Region " 开头），
 * 仅在 100% 聚簇一致共享且剥离后无重名冲突时返回，杜绝领域硬编码与撞名。
 */
function findUnambiguousSharedPrefix(labels: readonly string[]): string {
  if (labels.length < 3) return '';
  const firstTokens = labels.map((l) => {
    const trimmed = l.trim();
    const match = trimmed.match(/^([^\s·\-_/]+[\s·\-_/]+)/);
    return match ? match[1]! : '';
  });
  const candidate = firstTokens[0] ?? '';
  if (candidate.trim().length < 2) return '';
  for (let i = 1; i < firstTokens.length; i++) {
    if (firstTokens[i] !== candidate) return '';
  }
  // 校验剥离后各标签非空且互不退化撞名
  const seen = new Set<string>();
  for (let i = 0; i < labels.length; i++) {
    const stripped = labels[i]!.trim().slice(candidate.length).trim();
    if (!stripped || seen.has(stripped)) return '';
    seen.add(stripped);
  }
  return candidate;
}

function stripSharedPrefix(label: string, sharedPrefix: string): string {
  const trimmed = label.trim();
  if (sharedPrefix && trimmed.startsWith(sharedPrefix)) {
    return trimmed.slice(sharedPrefix.length).trim() || trimmed;
  }
  return trimmed;
}

function formatEditorialLabel(raw: string, clusterLabel: string | undefined, sharedPrefix: string): string {
  const compacted = compactEscapeLabel(raw, clusterLabel);
  return stripSharedPrefix(compacted, sharedPrefix);
}

/**
 * 为「星阵脉络（atlas-mesh）」计算确定性、领域无关的有机力填充圆云布局。
 * 结果按 PickSnapshotResult 弱引用缓存，且几何布局与 2Hz 实时告警状态彻底解耦（零位置跳变）。
 */
export function buildAtlasMeshLayout(
  frame: MacroConstellationFrame,
  snapshot: PickSnapshotResult | undefined,
  options?: BuildAtlasMeshLayoutOptions
): AtlasMeshLayout {
  const sharedLabel = options?.sharedCategoryLabel ?? 'Shared / Other';
  // cacheKey 仅依赖拓扑结构计数与共享文案，不依赖 liveMetrics/escapedNodes 长度（杜绝告警变动时瞬移）
  const cacheKey = `${frame.clusters.length}|${snapshot?.nodes.length ?? 0}|${snapshot?.edges.length ?? 0}|${sharedLabel}`;
  if (snapshot) {
    const cached = atlasLayoutCache.get(snapshot);
    if (cached && cached.cacheKey === cacheKey) return cached;
  }

  const rawNodes = snapshot?.nodes ?? [];
  const rawEdges = snapshot?.edges ?? [];
  const realNodes = rawNodes.filter((n) => !n.isCollapsedGroup && !n.isExternalStub);

  if (realNodes.length === 0) {
    const synthLayout = buildClusterFallbackAtlas(frame, cacheKey);
    if (snapshot) atlasLayoutCache.set(snapshot, synthLayout);
    return synthLayout;
  }

  const sharedPrefix = findUnambiguousSharedPrefix(frame.clusters.map((c) => c.label));

  // 按节点原始坐标计算包络，用于缩放/平移锚定
  let minWX = Infinity;
  let maxWX = -Infinity;
  let minWY = Infinity;
  let maxWY = -Infinity;
  for (let i = 0; i < realNodes.length; i++) {
    const pn = realNodes[i]!;
    const cx = pn.bounds.x + pn.bounds.width * 0.5;
    const cy = pn.bounds.y + pn.bounds.height * 0.5;
    if (cx < minWX) minWX = cx;
    if (cx > maxWX) maxWX = cx;
    if (cy < minWY) minWY = cy;
    if (cy > maxWY) maxWY = cy;
  }
  const worldCenterX = Number.isFinite(minWX) ? (minWX + maxWX) * 0.5 : frame.graphCenter.x;
  const worldCenterY = Number.isFinite(minWY) ? (minWY + maxWY) * 0.5 : frame.graphCenter.y;
  const spanW = Math.max(400, maxWX - minWX);
  const spanH = Math.max(300, maxWY - minWY);
  const baseHalf = Math.min(spanW * 0.44, spanH * 0.44 * 1.28);
  const worldHalfW = baseHalf * 1.06;
  const worldHalfH = baseHalf * 0.78;

  // 为每个聚簇提取通用一级类别键
  const clusterCategoryKey = new Map<string, { key: string; label: string; groupId?: ElementId }>();
  for (let i = 0; i < frame.clusters.length; i++) {
    const c = frame.clusters[i]!;
    clusterCategoryKey.set(c.id, {
      key: c.id,
      label: stripSharedPrefix(c.label, sharedPrefix),
      groupId: c.groupId,
    });
  }

  // 若聚簇较多（> 6），先按剥离共享前缀后的首词尝试自然归类；若区分度不足则按规模取 Top 4 + 溢出
  const rawBucketCounts = new Map<string, { count: number; label: string; groupIds: Set<ElementId> }>();
  if (frame.clusters.length > 6) {
    const strippedLabels = frame.clusters.map((c) => stripSharedPrefix(c.label, sharedPrefix));
    const prefixCounts = new Map<string, number>();
    for (let i = 0; i < strippedLabels.length; i++) {
      const lbl = strippedLabels[i]!;
      const parts = lbl.split(/[\s·\-_/]+/).filter(Boolean);
      const pref = parts.length >= 2 ? parts[0]! : lbl;
      prefixCounts.set(pref, (prefixCounts.get(pref) ?? 0) + 1);
    }
    const usePrefix = prefixCounts.size >= 2 && prefixCounts.size <= 6;
    if (usePrefix) {
      for (let i = 0; i < frame.clusters.length; i++) {
        const c = frame.clusters[i]!;
        const lbl = strippedLabels[i]!;
        const parts = lbl.split(/[\s·\-_/]+/).filter(Boolean);
        const pref = parts.length >= 2 ? parts[0]! : lbl;
        const entry = { key: `cat:${pref}`, label: pref, groupId: undefined };
        clusterCategoryKey.set(c.id, entry);
        let b = rawBucketCounts.get(entry.key);
        if (!b) {
          b = { count: 0, label: entry.label, groupIds: new Set() };
          rawBucketCounts.set(entry.key, b);
        }
        b.count += c.memberCount;
        if (c.groupId) b.groupIds.add(c.groupId);
      }
    }
  }

  if (rawBucketCounts.size === 0) {
    for (let i = 0; i < frame.clusters.length; i++) {
      const c = frame.clusters[i]!;
      const info = clusterCategoryKey.get(c.id)!;
      rawBucketCounts.set(info.key, {
        count: c.memberCount,
        label: info.label,
        groupIds: c.groupId ? new Set([c.groupId]) : new Set(),
      });
    }
  }

  const sortedBuckets = Array.from(rawBucketCounts.entries()).sort((a, b) => b[1].count - a[1].count);
  const topBucketIds = sortedBuckets.slice(0, 4).map(([k]) => k);
  const topBucketSet = new Set(topBucketIds);

  // 为剩余聚簇寻找跨簇连线最密集的小簇作为左下角辅助卡片框
  const clusterCrossDeg = new Map<string, number>();
  for (let i = 0; i < frame.clusterLinks.length; i++) {
    const l = frame.clusterLinks[i]!;
    clusterCrossDeg.set(l.sourceClusterId, (clusterCrossDeg.get(l.sourceClusterId) ?? 0) + l.edgeCount);
    clusterCrossDeg.set(l.targetClusterId, (clusterCrossDeg.get(l.targetClusterId) ?? 0) + l.edgeCount);
  }
  let secondaryClusterId: string | null = null;
  if (frame.clusters.length >= 5) {
    let bestScore = 0;
    for (let i = 0; i < frame.clusters.length; i++) {
      const c = frame.clusters[i]!;
      const bKey = clusterCategoryKey.get(c.id)?.key ?? c.id;
      if (topBucketSet.has(bKey)) continue;
      const cross = clusterCrossDeg.get(c.id) ?? 0;
      const score = cross / Math.max(4, Math.sqrt(c.memberCount));
      if (cross >= 8 && score > bestScore) {
        bestScore = score;
        secondaryClusterId = c.id;
      }
    }
  }

  const categoryMap = new Map<string, AtlasCategory>();
  topBucketIds.forEach((bKey, idx) => {
    const b = rawBucketCounts.get(bKey)!;
    const shortTitle = b.label.length > 16 ? `${b.label.slice(0, 15)}…` : b.label;
    categoryMap.set(bKey, {
      id: bKey,
      label: shortTitle,
      colorIndex: idx,
      count: 0,
      groupId: b.groupIds.size === 1 ? Array.from(b.groupIds)[0] : undefined,
      isTopAnchor: true,
      isSecondaryBox: false,
      meanNx: 0,
      fanoutWeight: 0,
    });
  });

  // 统计拓扑度数（仅使用稳定拓扑结构字段）
  const nodes: AtlasNode[] = [];
  const nodeIndexById = new Map<ElementId, number>();
  let maxDegree = 1;
  for (let i = 0; i < realNodes.length; i++) {
    const deg = snapshot?.nodeDegreeMap.get(realNodes[i]!.id) ?? 0;
    if (deg > maxDegree) maxDegree = deg;
  }
  const hubDegThreshold = Math.max(frame.config.hubMinDegree, Math.floor(maxDegree * 0.35));

  for (let i = 0; i < realNodes.length; i++) {
    const pn = realNodes[i]!;
    const cluster = frame.nodeClusterMap.get(pn.id);
    const cId = cluster?.id ?? 'default';
    const bKey = clusterCategoryKey.get(cId)?.key ?? cId;
    const isTop = topBucketSet.has(bKey);
    const deg = snapshot?.nodeDegreeMap.get(pn.id) ?? 0;
    const isHub = deg >= hubDegThreshold;

    const catId = isTop ? bKey : SHARED_CAT_ID;
    let cat = categoryMap.get(catId);
    if (!cat) {
      cat = {
        id: SHARED_CAT_ID,
        label: sharedLabel,
        colorIndex: 4,
        count: 0,
        isTopAnchor: false,
        isSecondaryBox: false,
        meanNx: 0,
        fanoutWeight: 0,
      };
      categoryMap.set(SHARED_CAT_ID, cat);
    }
    cat.count += 1;

    const rawLabel = frame.nodeLabelMap?.get(pn.id) || pn.id;
    const shortLabel = formatEditorialLabel(rawLabel, cluster?.label, sharedPrefix);

    nodes.push({
      id: pn.id,
      label: rawLabel,
      shortLabel,
      clusterId: cId,
      groupId: cluster?.groupId,
      categoryId: catId,
      colorIndex: cat.colorIndex,
      nx: 0,
      ny: 0,
      realWX: pn.bounds.x + pn.bounds.width * 0.5,
      realWY: pn.bounds.y + pn.bounds.height * 0.5,
      nr: 0.01,
      degree: deg,
      crossCategoryDegree: 0,
      isHub,
    });
    nodeIndexById.set(pn.id, nodes.length - 1);
  }

  // 构建边列表并统计初次跨类度数
  const edges: AtlasEdge[] = [];
  const edgeEndpoints = snapshot?.edgeEndpoints;
  for (let i = 0; i < rawEdges.length; i++) {
    const ep = edgeEndpoints?.get(rawEdges[i]!.id);
    if (!ep) continue;
    const sIdx = nodeIndexById.get(ep.source);
    const tIdx = nodeIndexById.get(ep.target);
    if (sIdx === undefined || tIdx === undefined || sIdx === tIdx) continue;
    const sn = nodes[sIdx]!;
    const tn = nodes[tIdx]!;
    const isCrossCategory = sn.categoryId !== tn.categoryId;
    if (isCrossCategory) {
      sn.crossCategoryDegree += 1;
      tn.crossCategoryDegree += 1;
    }
    edges.push({ srcIdx: sIdx, tgtIdx: tIdx, isTrunk: false, isCrossCategory });
  }

  // 若"共享/其他"比例很小，将高度跨类连接且非本类超级枢纽的节点重归类为共享珊瑚色
  const sharedCat = categoryMap.get(SHARED_CAT_ID);
  let reassigned = false;
  if (topBucketIds.length >= 3 && nodes.length >= 60 && (!sharedCat || sharedCat.count < nodes.length * 0.12)) {
    let targetShared = sharedCat;
    if (!targetShared) {
      targetShared = {
        id: SHARED_CAT_ID,
        label: sharedLabel,
        colorIndex: 4,
        count: 0,
        isTopAnchor: false,
        isSecondaryBox: false,
        meanNx: 0,
        fanoutWeight: 0,
      };
      categoryMap.set(SHARED_CAT_ID, targetShared);
    }
    const cap = Math.floor(nodes.length * 0.24);
    for (let i = 0; i < nodes.length && targetShared.count < cap; i++) {
      const n = nodes[i]!;
      if (n.categoryId === SHARED_CAT_ID) continue;
      if (n.crossCategoryDegree >= 2 && n.degree <= maxDegree * 0.55) {
        const oldCat = categoryMap.get(n.categoryId);
        if (oldCat && oldCat.count > 4) {
          oldCat.count -= 1;
          n.categoryId = SHARED_CAT_ID;
          n.colorIndex = targetShared.colorIndex;
          targetShared.count += 1;
          reassigned = true;
        }
      }
    }
  }

  // 重归类后刷新 crossCategoryDegree / isCrossCategory / isTrunk（保证导出数据严格一致）
  if (reassigned) {
    for (let i = 0; i < nodes.length; i++) nodes[i]!.crossCategoryDegree = 0;
  }
  const normalEdgeIdxList: number[] = [];
  const trunkEdgeIdxList: number[] = [];
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i]!;
    const sn = nodes[e.srcIdx]!;
    const tn = nodes[e.tgtIdx]!;
    e.isCrossCategory = sn.categoryId !== tn.categoryId;
    if (reassigned && e.isCrossCategory) {
      sn.crossCategoryDegree += 1;
      tn.crossCategoryDegree += 1;
    }
    e.isTrunk = (sn.isHub && tn.isHub) || (e.isCrossCategory && (sn.degree >= 6 || tn.degree >= 6));
    if (e.isTrunk) trunkEdgeIdxList.push(i);
    else normalEdgeIdxList.push(i);
  }

  // 计算归一化节点半径（纯拓扑度数驱动，彻底解耦实时告警状态）
  const densityScale = Math.sqrt(1000 / Math.max(120, nodes.length));
  const clampedScale = Math.max(0.45, Math.min(1.65, densityScale));
  let maxNodeNr = 0.01;
  let totalArea = 0;
  const radiiCopy = new Float64Array(nodes.length);
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!;
    const bonus = n.isHub ? 12 : 0;
    const norm = Math.pow(Math.max(0, n.degree + bonus) / Math.max(1, maxDegree + 12), 0.72);
    const nr = Math.min(0.088, Math.max(0.0055, (0.007 + norm * 0.072) * clampedScale));
    n.nr = nr;
    radiiCopy[i] = nr;
    totalArea += Math.PI * nr * nr;
    if (nr > maxNodeNr) maxNodeNr = nr;
  }
  radiiCopy.sort();
  const p90Radius = radiiCopy[Math.min(radiiCopy.length - 1, Math.floor(radiiCopy.length * 0.9))] ?? 0.015;

  // 有机力填充圆云初始化
  const rand = seededRand(20261228);
  const topAnchors = topBucketIds.map((id) => categoryMap.get(id)!).filter(Boolean);
  const targetRadius = Math.max(0.68, Math.sqrt((totalArea * 2.15) / Math.PI));

  const seedPosByCat = new Map<string, [number, number]>();
  topAnchors.forEach((cat, idx) => {
    const frac = topAnchors.length === 1 ? 0.5 : idx / (topAnchors.length - 1);
    const sx = (frac - 0.5) * targetRadius * 1.1;
    const sy = (idx % 2 === 0 ? -0.18 : 0.2) * targetRadius;
    seedPosByCat.set(cat.id, [sx, sy]);
  });
  seedPosByCat.set(SHARED_CAT_ID, [0.16 * targetRadius, 0.24 * targetRadius]);

  const orderBySize = nodes.map((_, i) => i).sort((a, b) => nodes[b]!.nr - nodes[a]!.nr);
  const GOLDEN_ANGLE = 2.399963229728653;
  const placedCountByCat = new Map<string, number>();

  for (let k = 0; k < orderBySize.length; k++) {
    const idx = orderBySize[k]!;
    const n = nodes[idx]!;
    const seed = seedPosByCat.get(n.categoryId) ?? [0, 0];
    const cRank = placedCountByCat.get(n.categoryId) ?? 0;
    placedCountByCat.set(n.categoryId, cRank + 1);

    const catTotal = Math.max(1, categoryMap.get(n.categoryId)?.count ?? 1);
    const t = Math.sqrt((cRank + 0.8) / catTotal);
    const spread = targetRadius * (0.58 + 0.34 * (1 - n.nr / maxNodeNr));
    const angle = cRank * GOLDEN_ANGLE + (hashString(n.id) % 360) * 0.017453;
    const jitterX = (rand() - 0.5) * 0.09 * targetRadius;
    const jitterY = (rand() - 0.5) * 0.09 * targetRadius;

    n.nx = seed[0] * 0.56 + Math.cos(angle) * t * spread + jitterX;
    n.ny = seed[1] * 0.48 + Math.sin(angle) * t * spread * 0.78 + jitterY;
  }

  // 自适应空间哈希碰撞松弛（按 p90 半径定格减小桶密度，对超大枢纽动态扩展邻域步长，兼顾精度与 10k 节点速度）
  const cellSize = Math.max(0.035, Math.min(maxNodeNr * 2.1, p90Radius * 3.4));
  const gridMap = new Map<number, number[]>();
  const pad = 0.0085 * clampedScale;
  const packCellKey = (gx: number, gy: number): number => ((gx + 2048) & 0xfff) * 4096 + ((gy + 2048) & 0xfff);
  const largeThreshold = cellSize * 0.48;
  const maxSpan = Math.min(3, Math.ceil((maxNodeNr * 2 + pad) / cellSize));

  const iterations = nodes.length > 4000 ? 18 : nodes.length > 1800 ? 24 : 28;
  const zeroPullStart = iterations - 8;
  for (let iter = 0; iter < iterations; iter++) {
    gridMap.clear();
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i]!;
      const key = packCellKey(Math.floor(n.nx / cellSize), Math.floor(n.ny / cellSize));
      let bucket = gridMap.get(key);
      if (!bucket) {
        bucket = [];
        gridMap.set(key, bucket);
      }
      bucket.push(i);
    }

    const pushStrength = iter >= zeroPullStart ? 0.85 : 0.62;
    for (let i = 0; i < nodes.length; i++) {
      const a = nodes[i]!;
      const gx = Math.floor(a.nx / cellSize);
      const gy = Math.floor(a.ny / cellSize);
      const rSpan = a.nr > largeThreshold ? maxSpan : 1;
      for (let dx = -rSpan; dx <= rSpan; dx++) {
        for (let dy = -rSpan; dy <= rSpan; dy++) {
          const bucket = gridMap.get(packCellKey(gx + dx, gy + dy));
          if (!bucket) continue;
          for (let bi = 0; bi < bucket.length; bi++) {
            const j = bucket[bi]!;
            if (j <= i) continue;
            const b = nodes[j]!;
            let vx = b.nx - a.nx;
            let vy = b.ny - a.ny;
            const extraGap = a.nr > 0.024 && b.nr > 0.024 ? pad * 1.6 : 0;
            const minDist = a.nr + b.nr + pad + extraGap;
            const d2 = vx * vx + vy * vy;
            if (d2 >= minDist * minDist) continue;
            const d = Math.sqrt(d2);
            if (d < 1e-5) {
              vx = Math.cos(i + j);
              vy = Math.sin(i + j);
            } else {
              vx /= d;
              vy /= d;
            }
            const overlap = (minDist - (d < 1e-5 ? 0 : d)) * pushStrength;
            const wSum = a.nr + b.nr;
            const wa = b.nr / wSum;
            const wb = a.nr / wSum;
            a.nx -= vx * overlap * wa;
            a.ny -= vy * overlap * wa;
            b.nx += vx * overlap * wb;
            b.ny += vy * overlap * wb;
          }
        }
      }
    }

    if (iter < zeroPullStart) {
      const pull = iter < zeroPullStart * 0.65 ? 0.024 : 0.01;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i]!;
        const seed = seedPosByCat.get(n.categoryId) ?? [0, 0];
        n.nx -= (n.nx - seed[0] * 0.28) * pull;
        n.ny -= (n.ny - seed[1] * 0.2) * pull * 1.22;
      }
    }
  }

  // 归一化最终边界到 [-1, 1] x [-0.78, 0.78] 并等比缩放节点半径
  let minNX = Infinity;
  let maxNX = -Infinity;
  let minNY = Infinity;
  let maxNY = -Infinity;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!;
    if (n.nx - n.nr < minNX) minNX = n.nx - n.nr;
    if (n.nx + n.nr > maxNX) maxNX = n.nx + n.nr;
    if (n.ny - n.nr < minNY) minNY = n.ny - n.nr;
    if (n.ny + n.nr > maxNY) maxNY = n.ny + n.nr;
  }
  const midX = (minNX + maxNX) * 0.5;
  const midY = (minNY + maxNY) * 0.5;
  const halfSpanX = Math.max(0.1, (maxNX - minNX) * 0.5);
  const halfSpanY = Math.max(0.1, (maxNY - minNY) * 0.5);
  const normScale = Math.min(1 / halfSpanX, 0.78 / halfSpanY);
  maxNodeNr = 0.01;
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!;
    n.nx = (n.nx - midX) * normScale;
    n.ny = (n.ny - midY) * normScale;
    n.nr = n.nr * normScale;
    if (n.nr > maxNodeNr) maxNodeNr = n.nr;
  }

  // 预计算从小到大的稳定绘制顺序（大圆与白边始终锐利置顶，渲染循环零排序开销）
  const drawOrder = new Uint32Array(orderBySize.length);
  for (let i = 0; i < orderBySize.length; i++) {
    drawOrder[i] = orderBySize[orderBySize.length - 1 - i]!;
  }

  // 计算顶部锚点水平重心并升序排序以减少样条束交叉
  for (let i = 0; i < topAnchors.length; i++) {
    const cat = topAnchors[i]!;
    let sumX = 0;
    let cnt = 0;
    for (let j = 0; j < nodes.length; j++) {
      if (nodes[j]!.categoryId === cat.id) {
        sumX += nodes[j]!.nx;
        cnt += 1;
      }
    }
    cat.meanNx = cnt > 0 ? sumX / cnt : 0;
  }
  topAnchors.sort((a, b) => a.meanNx - b.meanNx);

  // 为每个顶部锚点挑选绿色扇出样条目标节点（仅纳入本类成员与真实邻接跨类节点）
  const adjacentByCat = new Map<string, Set<number>>();
  for (let i = 0; i < topAnchors.length; i++) {
    adjacentByCat.set(topAnchors[i]!.id, new Set<number>());
  }
  for (let i = 0; i < edges.length; i++) {
    const e = edges[i]!;
    const sn = nodes[e.srcIdx]!;
    const tn = nodes[e.tgtIdx]!;
    if (sn.categoryId === tn.categoryId) continue;
    adjacentByCat.get(sn.categoryId)?.add(e.tgtIdx);
    adjacentByCat.get(tn.categoryId)?.add(e.srcIdx);
  }

  const splinesByAnchor = new Map<string, number[]>();
  const maxTotalSplines = nodes.length > 1500 ? 440 : 320;
  const totalTopCount = Math.max(
    1,
    topAnchors.reduce((acc, c) => acc + c.count, 0)
  );

  for (let i = 0; i < topAnchors.length; i++) {
    const cat = topAnchors[i]!;
    const quota = Math.max(24, Math.min(150, Math.round((cat.count / totalTopCount) * maxTotalSplines)));
    const directCandidates: number[] = [];
    const realAdjSet = adjacentByCat.get(cat.id);
    const crossCandidates: number[] = [];

    for (let nIdx = 0; nIdx < nodes.length; nIdx++) {
      const n = nodes[nIdx]!;
      if (n.categoryId === cat.id) directCandidates.push(nIdx);
      else if (realAdjSet?.has(nIdx)) crossCandidates.push(nIdx);
    }

    const scoreFn = (idx: number): number => {
      const n = nodes[idx]!;
      return n.degree * 2 + n.crossCategoryDegree * 4 + (n.isHub ? 45 : 0) + n.nr * 300;
    };
    directCandidates.sort((a, b) => scoreFn(b) - scoreFn(a));
    crossCandidates.sort((a, b) => scoreFn(b) - scoreFn(a));

    const chosenSet = new Set<number>();
    const heroLimit = Math.min(directCandidates.length, Math.floor(quota * 0.55));
    for (let k = 0; k < heroLimit; k++) chosenSet.add(directCandidates[k]!);

    const remainDirect = directCandidates.slice(heroLimit);
    const sampleCount = Math.min(remainDirect.length, Math.floor(quota * 0.35));
    if (sampleCount > 0) {
      const stride = remainDirect.length / sampleCount;
      for (let k = 0; k < sampleCount; k++) {
        chosenSet.add(remainDirect[Math.floor(k * stride)]!);
      }
    }

    const crossLimit = Math.min(crossCandidates.length, Math.max(0, quota - chosenSet.size));
    for (let k = 0; k < crossLimit && chosenSet.size < quota; k++) {
      chosenSet.add(crossCandidates[k]!);
    }

    const list = Array.from(chosenSet).sort((a, b) => nodes[a]!.nx - nodes[b]!.nx);
    splinesByAnchor.set(cat.id, list);
    cat.fanoutWeight = Math.max(12, list.length);
  }

  // 构建左下角辅助汇聚框（保存 sourceClusterId，悬停时高亮自身成员与外联点）
  let secondaryAnchor: AtlasCategory | null = null;
  if (secondaryClusterId) {
    const sc = frame.clusterById.get(secondaryClusterId);
    if (sc) {
      const secId = `sec:${secondaryClusterId}`;
      const secTargets = new Set<number>();
      for (let i = 0; i < edges.length; i++) {
        const e = edges[i]!;
        const sn = nodes[e.srcIdx]!;
        const tn = nodes[e.tgtIdx]!;
        if (sn.clusterId === secondaryClusterId && tn.clusterId !== secondaryClusterId) {
          secTargets.add(e.tgtIdx);
        } else if (tn.clusterId === secondaryClusterId && sn.clusterId !== secondaryClusterId) {
          secTargets.add(e.srcIdx);
        }
      }
      if (secTargets.size >= 4) {
        const secList = Array.from(secTargets)
          .slice(0, 88)
          .sort((a, b) => nodes[a]!.ny - nodes[b]!.ny);
        secondaryAnchor = {
          id: secId,
          label: stripSharedPrefix(sc.label, sharedPrefix),
          colorIndex: 5,
          count: sc.memberCount,
          groupId: sc.groupId,
          sourceClusterId: secondaryClusterId,
          isTopAnchor: false,
          isSecondaryBox: true,
          meanNx: -0.95,
          fanoutWeight: secList.length,
        };
        splinesByAnchor.set(secId, secList);
      }
    }
  }

  const categories = Array.from(categoryMap.values()).filter((c) => c.count > 0);
  categories.sort((a, b) => Number(b.isTopAnchor) - Number(a.isTopAnchor) || a.colorIndex - b.colorIndex);

  const layout: AtlasMeshLayout = {
    nodes,
    nodeIndexById,
    drawOrder,
    edges,
    normalEdgeIndices: Uint32Array.from(normalEdgeIdxList),
    trunkEdgeIndices: Uint32Array.from(trunkEdgeIdxList),
    categories,
    topAnchors,
    secondaryAnchor,
    splinesByAnchor,
    worldCenterX,
    worldCenterY,
    worldHalfW,
    worldHalfH,
    maxNodeNr,
    isSyntheticFallback: false,
    cacheKey,
  };

  if (snapshot) atlasLayoutCache.set(snapshot, layout);
  return layout;
}

/** 当 snapshot 节点为空（如纯聚簇测试数据）时的优雅回退构建 */
function buildClusterFallbackAtlas(frame: MacroConstellationFrame, cacheKey: string): AtlasMeshLayout {
  const nodes: AtlasNode[] = [];
  const nodeIndexById = new Map<ElementId, number>();
  const categories: AtlasCategory[] = [];
  const splinesByAnchor = new Map<string, number[]>();

  const count = Math.max(1, frame.clusters.length);
  const maxMembers = Math.max(1, ...frame.clusters.map((c) => c.memberCount));

  frame.clusters.forEach((c, idx) => {
    const angle = (idx / count) * Math.PI * 2 - Math.PI * 0.5;
    const rad = count === 1 ? 0 : 0.45;
    const nr = 0.08 + Math.sqrt(c.memberCount / maxMembers) * 0.14;
    const catId = `cat:${c.id}`;
    const nodeIdx = nodes.length;
    nodes.push({
      id: c.groupId ?? (c.id as ElementId),
      label: c.label,
      shortLabel: c.label,
      clusterId: c.id,
      groupId: c.groupId,
      categoryId: catId,
      colorIndex: idx % 5,
      nx: Math.cos(angle) * rad,
      ny: Math.sin(angle) * rad * 0.72,
      realWX: c.cx,
      realWY: c.cy,
      nr,
      degree: c.memberCount,
      crossCategoryDegree: 1,
      isHub: true,
    });
    nodeIndexById.set(c.groupId ?? (c.id as ElementId), nodeIdx);
    if (categories.length < 4) {
      categories.push({
        id: catId,
        label: c.label,
        colorIndex: idx % 5,
        count: c.memberCount,
        groupId: c.groupId,
        isTopAnchor: true,
        isSecondaryBox: false,
        meanNx: Math.cos(angle) * rad,
        fanoutWeight: c.memberCount,
      });
      splinesByAnchor.set(catId, [nodeIdx]);
    }
  });

  const edges: AtlasEdge[] = [];
  const trunkIdx: number[] = [];
  const idByCluster = new Map<string, number>();
  frame.clusters.forEach((c, idx) => idByCluster.set(c.id, idx));
  for (let i = 0; i < frame.clusterLinks.length; i++) {
    const l = frame.clusterLinks[i]!;
    const si = idByCluster.get(l.sourceClusterId);
    const ti = idByCluster.get(l.targetClusterId);
    if (si === undefined || ti === undefined) continue;
    trunkIdx.push(edges.length);
    edges.push({ srcIdx: si, tgtIdx: ti, isTrunk: true, isCrossCategory: true });
  }

  const drawOrder = new Uint32Array(nodes.length);
  for (let i = 0; i < nodes.length; i++) drawOrder[i] = i;

  return {
    nodes,
    nodeIndexById,
    drawOrder,
    edges,
    normalEdgeIndices: new Uint32Array(0),
    trunkEdgeIndices: Uint32Array.from(trunkIdx),
    categories,
    topAnchors: categories,
    secondaryAnchor: null,
    splinesByAnchor,
    worldCenterX: frame.graphCenter.x,
    worldCenterY: frame.graphCenter.y,
    worldHalfW: 1200,
    worldHalfH: 850,
    maxNodeNr: 0.22,
    isSyntheticFallback: true,
    cacheKey,
  };
}
