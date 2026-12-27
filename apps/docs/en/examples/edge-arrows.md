# Edge Arrows & Bidirectional Markers

Demonstrates Kaiyang's 4 built-in endpoint markers (`none`, `triangle`, `vee`, `circle`) with independent `arrowSource` and `arrowTarget` controls.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="EdgeArrowsCanvasDemo.vue" title="edge-arrows (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="EdgeArrowsDemo.vue"
  title="Edge Arrows and Bidirectional Combinations"
  description="Use the dropdowns or presets to toggle arrowSource and arrowTarget live on canvas edges."
/>
