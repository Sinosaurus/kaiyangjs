# SVG Icons & Dynamic Coloring

Demonstrates inline `<svg>`, `data:image/svg+xml`, and `.svg` node icons with real-time dynamic recoloring via `attrs.iconColor`.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="NodeSvgIconColorCanvasDemo.vue" title="node-svg-icon-color (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="NodeSvgIconColorDemo.vue"
  title="Node SVG Icons and Live Color Tinting"
  description="Pick any color preset to tint inline SVG and Data URI icons dynamically without losing vector sharpness."
/>
:::
