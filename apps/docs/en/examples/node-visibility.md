# Node & Group Visibility Control

Demonstrates full-pipeline visibility management (`engine.visibility`) synchronized across rendering, hit-testing, zone projection, pathfinding, legend counts, and layouts, with cascading group hiding.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="NodeVisibilityCanvasDemo.vue" title="node-visibility (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="NodeVisibilityDemo.vue"
  title="Full-Pipeline Node and Group Visibility Control"
  description="Hide/show individual nodes or entire groups and verify selection, edges, and layouts stay consistent."
/>
:::
