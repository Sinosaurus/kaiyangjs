# Node & Group Visibility Control

Demonstrates full-pipeline visibility management (`engine.visibility`) synchronized across rendering, hit-testing, zone projection, pathfinding, legend counts, and layouts, with cascading group hiding.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="NodeVisibilityCanvasDemo.vue" title="node-visibility (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="NodeVisibilityDemo.vue"
  title="Full-Pipeline Node and Group Visibility Control"
  description="Hide/show individual nodes or entire groups and verify selection, edges, and layouts stay consistent."
/>
