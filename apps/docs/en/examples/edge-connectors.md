# Connectors, Parallel Fans & Anchors

Showcases **5 parallel edges** automatically fanning out as smooth quadratic Béziers, rounded 90° orthogonal routing, straight lines, and `edge` vs. `center` anchor switching.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="EdgeConnectorsCanvasDemo.vue" title="edge-connectors (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="EdgeConnectorsDemo.vue"
  title="Parallel Edge Fans, Connectors and Anchor Modes"
  description="Toggle curved, straight, and orthogonal connectors alongside edge vs. center anchor clipping."
/>
