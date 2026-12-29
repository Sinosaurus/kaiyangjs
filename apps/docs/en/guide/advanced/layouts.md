# Layouts & Incremental Placement

`@kaiyangjs/layout` is a zero-DOM deterministic layout engine: given the same graph and `layoutSeed`, it produces bit-for-bit identical coordinates whether running on the browser main thread, in a Web Worker, or in Node.js.

## Built-in Batch Layouts

`runDocumentLayout(doc, opts?)` supports 7 built-in layout algorithms:

| Algorithm (`opts.algorithm`) | Best For                                                   | Highlights                                                              |
| :--------------------------- | :--------------------------------------------------------- | :---------------------------------------------------------------------- |
| `'dagre'`                    | Directed hierarchies, security domains, microservice tiers | Sugiyama layered layout with direction (`TB/LR/BT/RL`) and rank spacing |
| `'elk-layered'`              | Complex multi-port / long cross-layer links                | ELK layered layout with rich cross-layer edge constraints               |
| `'grid'`                     | Rack/host matrices, uniform asset grids                    | Even row/column grid for undirected host pools                          |
| `'force'`                    | Freeform associations, asset discovery graphs              | Deterministic seeded force-directed layout (Mulberry32 PRNG)            |
| `'circular'`                 | Ring backbones, peer clusters                              | Uniform circular placement                                              |
| `'concentric'`               | Core–aggregation–access 3-tier networks                    | Degree-based concentric rings                                           |
| `'radial'`                   | Root-cause / blast-radius views around a focal node        | Hop-by-hop radial expansion around a center node                        |

### Applying a Layout as an Undoable Transaction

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

  // Single atomic command — pushes to undo stack for Ctrl/Cmd+Z
  engine.execute('node.setPosition', {
    positions: Object.entries(nextPositions).map(([id, value]) => ({ id, value })),
  });
}
```

## Controlling & Dynamically Adjusting Node Spacing

Kaiyang supports two complementary ways to control node spacing: **layout gap options** (`nodeGap` / `rankGap`) when running a layout algorithm, and **live centroid scaling** for real-time slider adjustments without disturbing existing relative positions or drilled-down cluster structure.

### 1. Layout Options: `nodeGap` and `rankGap`

| Option    | Supported Algorithms                                       | Defaults                                                          | Description                                                       |
| :-------- | :--------------------------------------------------------- | :---------------------------------------------------------------- | :---------------------------------------------------------------- |
| `nodeGap` | `dagre` / `elk-layered` / `grid`                           | `dagre` & `elk-layered`: `215`; `grid`: `220` (`215` in subgraph) | Horizontal / sibling node step (`cellWidth` in `grid`)            |
| `rankGap` | `dagre` / `elk-layered` / `grid` / `concentric` / `radial` | `dagre`: `145`; `elk-layered`: `165`; `grid`: `130`; rings: `200` | Vertical / inter-rank step (`ringGap` in `concentric` / `radial`) |

For compact icon templates (such as `icon-label-below`) or dense host grids, pass smaller `nodeGap` / `rankGap` values (e.g., `nodeGap: 130, rankGap: 95`):

```ts
import { runDocumentLayout, runSubgraphLayout } from '@kaiyangjs/layout';

// 1) Compact full-graph layout
const compactPos = runDocumentLayout(engine.getDocument(), {
  algorithm: 'grid',
  nodeGap: 130,
  rankGap: 95,
});
engine.execute('node.setPosition', {
  positions: Object.entries(compactPos).map(([id, value]) => ({ id, value })),
});

// 2) Compact subgraph relayout inside a specific group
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

### 2. Live Slider Spacing Adjustment (Preserving Structure + Single-Step Undo)

When viewing a **drilled-down group** or hand-tuned coordinates, re-running a batch layout can scramble relative positions. Snapshot baseline coordinates once, scale offsets around the centroid, and commit with `allowMerge: true` so continuous slider dragging updates live and collapses into a single `Ctrl/Cmd+Z` undo entry:

```ts
import type { ElementId, TopoEngineInstance } from '@kaiyangjs/core';

/**
 * Snapshots a node set's centroid baseline and returns a live scaler
 * suitable for binding directly to an <input type="range"> slider.
 * Use scale < 1 (e.g. 0.72) to tighten spacing, or > 1 (e.g. 1.35) to widen it.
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

> In the Playground toolbar, open **Layout & Zones → Node Spacing (Live)** to try presets (**Compact / Standard / Spacious**), the real-time centroid scale slider, and `nodeGap` / `rankGap` sliders. When drilled into a group or with ≥2 nodes selected, scaling automatically targets that scope.

## Subgraph Relayout (`runSubgraphLayout`)

Re-arrange only a marquee-selected subset of nodes in place within their existing bounding centroid while keeping every other node untouched:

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

## Incremental Anchored Placement (`runDocumentIncrementalLayout`)

When new devices are discovered live, running a full relayout destroys the user's mental map. `runDocumentIncrementalLayout` places new nodes into collision-free space near their connected neighbors while guaranteeing:

- **0 displacement** for `hard`-pinned nodes;
- **0 displacement** for distant unrelated regions;
- **0 overlap** between newly placed and existing nodes.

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

## Async Layout Rebase (`rebaseAndApplyLayout`)

For multi-thousand-node layouts running in a Web Worker, if the user drags or pins nodes while the Worker is still computing, `rebaseAndApplyLayout` preserves those concurrent user edits when applying results so nodes never snap back unexpectedly.

## Private Intranet AI Layout (`@kaiyangjs/plugin-ai-layout`)

Describe layout intent in natural language (e.g., _"Place firewalls on the far left, core switches centered, databases aligned right"_) with enterprise security guarantees:

- **Public-network circuit breaker**: blocks public LLM endpoints by default, allowing only private/intranet subnets or explicit allowlists.
- **Bidirectional pseudonymization**: strips `password / token / secret` fields and aliases node labels to `N_0001` before calling the model.
- **Structured intent, never raw pixels**: the LLM outputs a validated `AiLayoutPlan` executed deterministically by `@kaiyangjs/layout`.
