# Macro Constellation (Star Map Clustering & Light Arcs)

Demonstrates Kaiyang's macro star map mode for large topologies: L0 frosted glass cluster bubbles with health rings, bundled cross-cluster light arcs, critical fault escape beacons, click spotlighting, and double-click drill-down.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="MacroConstellationCanvasDemo.vue" title="macro-constellation (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="MacroConstellationDemo.vue"
  title="Macro Constellation: 5 Visual Styles, Light Arcs and Drill-Down"
  description="Switch between 5 built-in macro styles (default orbital, plus observatory, micro-constellation, isometric-25d, and nebula-glass), spotlight trunks on click, or double-click to drill down."
/>
:::

## Built-in Visual Styles (`visualStyle`)

- **`orbital` (Default — Swiss Orbital Ring)**: Light frosted-glass orbs, segmented orbital health rings, subtle internal constellation mesh, and perimeter-docked Bezier trunks.
- **`observatory` (Dark Radar Observatory)**: Dark polar coordinate grid with 30° spokes, glowing dark-glass orbs, radar fault pulse rings, and corner target brackets on focus.
- **`micro-constellation` (Cluster Dot Preview)**: Translucent nebula bubbles displaying sampled member node dots and delicate intra-cluster mini-edges directly inside each cluster.
- **`isometric-25d` (2.5D Isometric Architecture)**: Pairs with `viewMode: '2.5d'` to render isometric regional pads, 3D extruded glass discs, vertical glowing fault beacons, and elevated arching trunks.
- **`nebula-glass` (Deep-Space Nebula Glass)**: Cosmic nebula mist and starfield backdrop, frosted glass spheres with upper-left specular crescents, and luminous optical-bloom streams.
