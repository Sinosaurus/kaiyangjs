# N-Hop Neighborhood, K-Shortest Paths & Legend Filter

Demonstrates `computeNHopNeighborhood`, Yen's `findKShortestPaths`, and `buildDynamicLegend` + `evaluateTopologyFilter` working together via `highlightedIds` and `dimmedIds`.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="PathfinderAndLegendCanvasDemo.vue" title="pathfinder-and-legend (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="PathfinderLegendDemo.vue"
  title="N-Hop Neighborhood, K-Shortest Paths and Dynamic Legend Filter"
  description="Toggle legend categories, filter by keyword, or compute N-hop and K-shortest paths between devices."
/>
:::
