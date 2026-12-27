# N-Hop Neighborhood, K-Shortest Paths & Legend Filter

Demonstrates `computeNHopNeighborhood`, Yen's `findKShortestPaths`, and `buildDynamicLegend` + `evaluateTopologyFilter` working together via `highlightedIds` and `dimmedIds`.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="PathfinderAndLegendCanvasDemo.vue" title="pathfinder-and-legend (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="PathfinderLegendDemo.vue"
  title="N-Hop Neighborhood, K-Shortest Paths and Dynamic Legend Filter"
  description="Toggle legend categories, filter by keyword, or compute N-hop and K-shortest paths between devices."
/>
