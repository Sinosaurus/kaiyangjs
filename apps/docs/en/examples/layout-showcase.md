# General Layouts, Subgraph Relayout & Incremental Add

Demonstrates all 7 built-in layouts (`runDocumentLayout`), marquee subgraph relayout (`runSubgraphLayout`), and collision-free incremental node insertion (`runDocumentIncrementalLayout`).

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="LayoutShowcaseCanvasDemo.vue" title="layout-showcase (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="LayoutShowcaseDemo.vue"
  title="7 Batch Layouts, Subgraph Relayout and Incremental Placement"
  description="Switch between all 7 deterministic layouts, relayout selected subsets, or insert new nodes without disturbing neighbors."
/>
