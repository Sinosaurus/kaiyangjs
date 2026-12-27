# Live Telemetry, Flow Animation & Diff

Combines 2Hz zero-history telemetry streaming (`engine.liveMetrics.patch`), hop-by-hop link flow animation (`flowAnimation`), and structural topology diffing (`diffDocuments`).

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="MonitoringAndFlowCanvasDemo.vue" title="monitoring-and-flow (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="MonitoringFlowDemo.vue"
  title="2Hz Live Telemetry, Hop Flow Animation and Structural Diff"
  description="Stream live CPU/alarm metrics without polluting undo history, play hop-by-hop flows, and compare topology versions."
/>
