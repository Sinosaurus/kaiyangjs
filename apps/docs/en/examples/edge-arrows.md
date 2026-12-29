# Edge Arrows & Bidirectional Markers

Demonstrates Kaiyang's 4 built-in endpoint markers (`none`, `triangle`, `vee`, `circle`) with independent `arrowSource` and `arrowTarget` controls.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="EdgeArrowsCanvasDemo.vue" title="edge-arrows (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="EdgeArrowsDemo.vue"
  title="Edge Arrows and Bidirectional Combinations"
  description="Use the dropdowns or presets to toggle arrowSource and arrowTarget live on canvas edges."
/>
:::
