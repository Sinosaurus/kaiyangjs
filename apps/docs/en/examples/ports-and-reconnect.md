# Custom Ports & Dynamic Edge Reconnect

Demonstrates `NodeRecord.ports`, custom `sourceAnchor` / `targetAnchor`, port rendering layers, and live failover reconnection via `edge.reconnect`.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="PortsAndReconnectCanvasDemo.vue" title="ports-and-reconnect (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="PortsReconnectDemo.vue"
  title="Node Ports and Dynamic Edge Reconnection"
  description="Trigger primary/standby edge failover via edge.reconnect or drag endpoint handles onto other ports."
/>
:::
