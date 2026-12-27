# SVG Icons & Dynamic Coloring

Demonstrates inline `<svg>`, `data:image/svg+xml`, and `.svg` node icons with real-time dynamic recoloring via `attrs.iconColor`.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="NodeSvgIconColorCanvasDemo.vue" title="node-svg-icon-color (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="NodeSvgIconColorDemo.vue"
  title="Node SVG Icons and Live Color Tinting"
  description="Pick any color preset to tint inline SVG and Data URI icons dynamically without losing vector sharpness."
/>
