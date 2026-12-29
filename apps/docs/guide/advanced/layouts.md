# 布局算法与增量排布

`@kaiyangjs/layout` 是一个零 DOM 的确定性布局引擎：在相同的图结构与 `layoutSeed` 下，无论在浏览器主线程、Web Worker 还是 Node.js 服务端运行，都会输出逐位一致的节点坐标。

## 内置批量布局算法

`runDocumentLayout(doc, opts?)` 支持以下 7 类内置拓扑布局：

| 算法名 (`opts.algorithm`) | 适用场景                           | 特点                                                     |
| :------------------------ | :--------------------------------- | :------------------------------------------------------- |
| `'dagre'`                 | 紧凑有向层次图、安全域与微服务分层 | Sugiyama 分层排布，支持方向（`TB/LR/BT/RL`）与层间距控制 |
| `'elk-layered'`           | 复杂多端口 / 跨层长链路拓扑        | ELK 分层布局，支持更丰富的跨层边布线约束                 |
| `'grid'`                  | 机柜/节点矩阵、大批量整齐平铺      | 均匀行列网格，适合无明显方向性的主机池                   |
| `'force'`                 | 自由关联关系、社交/资产发现拓扑    | 确定性伪随机力导向（Mulberry32 种子）                    |
| `'circular'`              | 环形骨干网、对等集群               | 按圆周均匀分布                                           |
| `'concentric'`            | 核心-汇聚-接入三层网络             | 按节点度数自动分层同心圆                                 |
| `'radial'`                | 以某台核心故障点为中心的辐射视图   | 围绕焦点节点逐跳向外辐射展开                             |

### 全图布局并封装为可撤销事务

```ts
import { runDocumentLayout, type BuiltinLayoutAlgorithm } from '@kaiyangjs/layout';
import type { TopoEngineInstance } from '@kaiyangjs/core';

export function applyLayout(engine: TopoEngineInstance, algorithm: BuiltinLayoutAlgorithm) {
  const doc = engine.getDocument();
  const nextPositions = runDocumentLayout(doc, {
    algorithm,
    nodeGap: 160,
    rankGap: 120,
    seed: doc.views[doc.activeView]?.layoutSeed ?? 42,
  });

  // 通过内置命令单步提交，自动进入历史栈，支持 Ctrl+Z 一键撤销
  engine.execute('node.setPosition', {
    positions: Object.entries(nextPositions).map(([id, value]) => ({ id, value })),
  });
}
```

## 控制节点间距与动态调节

Kaiyang 提供两种互补的节点间距控制方式：**布局参数配置**（`nodeGap` / `rankGap`，用于重排时控制目标密度）与**质心实时缩放**（用于不打乱既有相对拓扑结构或下钻分组时的滑块动态调节）。

### 1. 布局参数：`nodeGap` 与 `rankGap`

| 参数      | 适用算法                                                   | 默认值                                                                | 说明                                                    |
| :-------- | :--------------------------------------------------------- | :-------------------------------------------------------------------- | :------------------------------------------------------ |
| `nodeGap` | `dagre` / `elk-layered` / `grid`                           | `dagre`・`elk-layered`: `215`；`grid`: `220`（子图 `215`）            | 同层相邻节点水平步距（`grid` 对应单元格宽 `cellWidth`） |
| `rankGap` | `dagre` / `elk-layered` / `grid` / `concentric` / `radial` | `dagre`: `145`；`elk-layered`: `165`；`grid`: `130`；同心/辐射: `200` | 相邻层级垂直步距（同心圆/辐射布局对应环间距 `ringGap`） |

当节点为紧凑图标样式（如 `icon-label-below`）或高密度主机矩阵时，可直接调小 `nodeGap` / `rankGap`（例如 `nodeGap: 130, rankGap: 95`）：

```ts
import { runDocumentLayout, runSubgraphLayout } from '@kaiyangjs/layout';

// 1) 全图按紧凑间距重排
const compactPos = runDocumentLayout(engine.getDocument(), {
  algorithm: 'grid',
  nodeGap: 130,
  rankGap: 95,
});
engine.execute('node.setPosition', {
  positions: Object.entries(compactPos).map(([id, value]) => ({ id, value })),
});

// 2) 仅对选中节点 / 单个分组内节点按指定间距局部重排
const groupNodeIds = engine.state.childrenOf('grp-waf').nodes;
const subPos = runSubgraphLayout(engine.getDocument(), groupNodeIds, {
  algorithm: 'grid',
  nodeGap: 120,
  rankGap: 96,
  avoidOverlap: true,
});
engine.execute('node.setPosition', {
  positions: Object.entries(subPos).map(([id, value]) => ({ id, value })),
});
```

### 2. 滑块实时动态调节间距（不破坏相对结构 + 单步撤销）

当画布处于**分组下钻**或已有手工微调过的坐标时，直接跑全图重排会打乱节点相对位置。推荐缓存一次基准坐标，围绕质心按比例缩放并通过 `allowMerge: true` 提交——这样拖拽滑块时既能实时预览，又会在撤销栈中自动合并为单一步骤（按一次 `Ctrl/Cmd+Z` 即可还原）：

```ts
import type { ElementId, TopoEngineInstance } from '@kaiyangjs/core';

/**
 * 捕获一组节点的质心基准，返回一个可绑定到 <input type="range"> 的实时缩放函数。
 * scale < 1 收紧间距（如 0.72），scale > 1 拉宽间距（如 1.35）。
 */
export function createLiveSpacingController(engine: TopoEngineInstance, targetNodeIds: readonly ElementId[]) {
  const doc = engine.getDocument();
  const positions = doc.views[doc.activeView]?.positions ?? {};
  const pts = targetNodeIds
    .map((id) => (positions[id] ? { id, x: positions[id][0], y: positions[id][1] } : null))
    .filter((p): p is { id: ElementId; x: number; y: number } => p !== null);

  const cx = pts.reduce((s, p) => s + p.x, 0) / (pts.length || 1);
  const cy = pts.reduce((s, p) => s + p.y, 0) / (pts.length || 1);

  return (scale: number) => {
    const clamped = Math.max(0.5, Math.min(1.8, scale));
    engine.execute(
      'node.setPosition',
      {
        positions: pts.map((p) => ({
          id: p.id,
          value: [
            Math.round((cx + (p.x - cx) * clamped) * 10) / 10,
            Math.round((cy + (p.y - cy) * clamped) * 10) / 10,
          ] as [number, number],
        })),
      },
      { txLabel: 'layout:spacing-scale', allowMerge: true }
    );
  };
}
```

> 在 Playground 顶部工具栏打开 **「布局与分区」→「节点间距（动态调节）」** 即可直接体验预设档位（紧凑 / 标准 / 宽松）、质心实时缩放滑块以及 `nodeGap` / `rankGap` 滑块；若当前处于分组下钻或已框选 ≥2 个节点，滑块会自动仅作用于对应范围。

## 框选局部子图布局（`runSubgraphLayout`）

在大型拓扑中，用户往往只想重新排布框选中的一小块节点，而不想打乱整张图。使用 `runSubgraphLayout` 可以在选中节点原有的质心包围盒内就地重排，其余节点纹丝不动：

```ts
import { runSubgraphLayout } from '@kaiyangjs/layout';

const selectedIds = engine.selection.getIds();
const doc = engine.getDocument();
const patch = runSubgraphLayout(doc, selectedIds, {
  algorithm: 'circular',
  avoidOverlap: true,
});

engine.execute('node.setPosition', {
  positions: Object.entries(patch).map(([id, value]) => ({ id, value })),
});
```

## 增量锚定布局（`runDocumentIncrementalLayout`）

当实时发现新设备并追加到拓扑中时，如果每次都跑全图重排，用户会瞬间丢失视觉上下文。`runDocumentIncrementalLayout` 会把新增节点优先放置在与其相连邻居附近的无重叠空位，同时保证：

- 所有 `hard` 钉住节点 **0 位移**；
- 远离新增节点的无关区域 **0 位移**；
- 新节点与既有节点 **0 重叠**。

```ts
import { runDocumentIncrementalLayout } from '@kaiyangjs/layout';

const doc = engine.getDocument();
const deltaPositions = runDocumentIncrementalLayout(doc, {
  targetIds: ['srv-new-01', 'srv-new-02'],
  treatTargetsAsNew: true,
  stability: 0.85,
  maxDisplacement: 120,
});
engine.execute('node.setPosition', {
  positions: Object.entries(deltaPositions).map(([id, value]) => ({ id, value })),
});
```

## 异步布局安全重基（`rebaseAndApplyLayout`）

对于数千节点的耗时布局，建议放在 Web Worker 中执行。如果在 Worker 计算期间用户手动拖走了某些节点，`rebaseAndApplyLayout` 会在回写结果时自动保留用户在等待期间移动或钉住的节点，避免“布局完成后节点突然弹回旧位置”的糟糕体验。

## 内网私有大模型 AI 布局（`@kaiyangjs/plugin-ai-layout`）

如果你的业务希望用自然语言描述布局意图（例如“把防火墙放在最左侧，核心交换机居中，数据库靠右对齐”），可以引入 `@kaiyangjs/plugin-ai-layout`：

- **外网硬熔断**：默认阻断一切公网 LLM 域名，仅放行内网私网段或显式白名单。
- **双向伪名脱敏**：自动剥离 `password / token / secret`，并将节点名替换为 `N_0001` 发送给模型。
- **不信任像素坐标**：模型只输出结构化的 `AiLayoutPlan` 意图，经本地校验后交由 `@kaiyangjs/layout` 确定性执行。
