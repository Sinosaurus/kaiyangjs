# Macro Constellation (Star Map Clustering & Light Arcs)

Demonstrates Kaiyang's macro star map mode for large topologies: L0 frosted glass cluster bubbles with health rings, bundled cross-cluster light arcs, critical fault escape beacons, click spotlighting, and double-click drill-down.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

```ts
import { createTopoCanvas } from '@kaiyangjs/canvas';
import { createTopoEngine, VIEW_KEY_NONE } from '@kaiyangjs/canvas/core';

// Zero-Vue standalone mount — works in Vanilla JS, React useEffect, Svelte, etc.
const base = createTopoEngine().getDocument();
const container = document.getElementById('topo')!;

const canvas = createTopoCanvas(container, {
  document: {
    ...base,
    id: 'demo-macro-constellation',
    graph: {
      ...base.graph,
      nodes: [
        { id: 'gw', type: 'default-node', label: 'Core Gateway', groupId: null, attrs: {} },
        { id: 'sw', type: 'default-node', label: 'Dist Switch', groupId: null, attrs: {} },
      ],
      edges: [
        { id: 'e1', type: 'default-edge', source: 'gw', target: 'sw', label: '10Gbps', directed: true, attrs: {} },
      ],
    },
    views: {
      [VIEW_KEY_NONE]: {
        ...base.views[VIEW_KEY_NONE]!,
        positions: { gw: [160, 180], sw: [440, 180] },
      },
    },
  },
  macroConstellation: { enabled: true, visualStyle: 'orbital' },
  autoFit: true,
});

// Zoom out to L0 to reveal frosted cluster bubbles & cross-cluster arcs
canvas.setViewport({ zoom: 0.2 });
// Call canvas.dispose() when unmounting
```

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="MacroConstellationDemo.vue"
  title="Macro Constellation: 5 Visual Styles, Light Arcs and Drill-Down"
  description="Switch between 5 built-in macro styles (default orbital, plus observatory, micro-constellation, isometric-25d, and nebula-glass), spotlight trunks on click, or double-click to drill down."
/>

## Built-in Visual Styles (`visualStyle`)

- **`orbital` (Default — Swiss Orbital Ring)**: Light frosted-glass orbs, segmented orbital health rings, subtle internal constellation mesh, and perimeter-docked Bezier trunks.
- **`observatory` (Dark Radar Observatory)**: Dark polar coordinate grid with 30° spokes, glowing dark-glass orbs, radar fault pulse rings, and corner target brackets on focus.
- **`micro-constellation` (Cluster Dot Preview)**: Translucent nebula bubbles displaying sampled member node dots and delicate intra-cluster mini-edges directly inside each cluster.
- **`isometric-25d` (2.5D Isometric Architecture)**: Pairs with `viewMode: '2.5d'` to render isometric regional pads, 3D extruded glass discs, vertical glowing fault beacons, and elevated arching trunks.
- **`nebula-glass` (Deep-Space Nebula Glass)**: Cosmic nebula mist and starfield backdrop, frosted glass spheres with upper-left specular crescents, and luminous optical-bloom streams.
