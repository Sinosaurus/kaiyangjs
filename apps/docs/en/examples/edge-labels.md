# Edge Labels & Live Metrics

Demonstrates edge text labels, label-first hit-testing, inline label editing, and batch throughput/latency label updates.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="EdgeLabelsCanvasDemo.vue" title="edge-labels (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="EdgeLabelsDemo.vue"
  title="Edge Label Editing and Live Metric Updates"
  description="Click an edge or label to edit its text inline, or simulate batch throughput and latency refreshes."
/>

> For multi-label positioning and custom pill styling, see [Multi-Label & Edge Label Styling](/en/examples/edge-label-styling).
