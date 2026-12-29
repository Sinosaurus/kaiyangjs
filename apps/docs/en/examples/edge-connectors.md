# Connectors, Parallel Fans & Anchors

Showcases **5 parallel edges** automatically fanning out as smooth quadratic Béziers, rounded 90° orthogonal routing, straight lines, and `edge` vs. `center` anchor switching.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="EdgeConnectorsCanvasDemo.vue" title="edge-connectors (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="EdgeConnectorsDemo.vue"
  title="Parallel Edge Fans, Connectors and Anchor Modes"
  description="Toggle curved, straight, and orthogonal connectors alongside edge vs. center anchor clipping."
/>
:::
