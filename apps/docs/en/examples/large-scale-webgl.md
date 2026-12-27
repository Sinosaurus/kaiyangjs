# Large-Scale WebGL2 & Semantic LOD

Stress-tests 500 to 5,000 nodes with live `webgl2` / `canvas2d` hot-switching, 4-level semantic LOD degradation, and real-time frame-time telemetry.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="LargeScaleWebglCanvasDemo.vue" title="large-scale-webgl (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="LargeScaleWebglDemo.vue"
  title="Large-Scale Topology with WebGL2 Instancing and Semantic LOD"
  description="Generate 500–5,000 nodes, hot-swap WebGL2 and Canvas2D backends, and zoom to observe 4-level LOD."
/>
