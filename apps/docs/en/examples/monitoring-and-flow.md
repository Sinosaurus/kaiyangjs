# Live Telemetry, Flow Animation & Diff

Combines 2Hz zero-history telemetry streaming (`engine.liveMetrics.patch`), hop-by-hop link flow animation (`flowAnimation`), and structural topology diffing (`diffDocuments`).

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="MonitoringAndFlowCanvasDemo.vue" title="monitoring-and-flow (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="MonitoringFlowDemo.vue"
  title="2Hz Live Telemetry, Hop Flow Animation and Structural Diff"
  description="Stream live CPU/alarm metrics without polluting undo history, play hop-by-hop flows, and compare topology versions."
/>
:::
