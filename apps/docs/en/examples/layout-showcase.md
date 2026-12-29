# General Layouts, Subgraph Relayout & Incremental Add

Demonstrates all 7 built-in layouts (`runDocumentLayout`), marquee subgraph relayout (`runSubgraphLayout`), and collision-free incremental node insertion (`runDocumentIncrementalLayout`).

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="LayoutShowcaseCanvasDemo.vue" title="layout-showcase (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="LayoutShowcaseDemo.vue"
  title="7 Batch Layouts, Subgraph Relayout and Incremental Placement"
  description="Switch between all 7 deterministic layouts, relayout selected subsets, or insert new nodes without disturbing neighbors."
/>
:::
