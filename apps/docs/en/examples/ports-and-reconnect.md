# Custom Ports & Dynamic Edge Reconnect

Demonstrates `NodeRecord.ports`, custom `sourceAnchor` / `targetAnchor`, port rendering layers, and live failover reconnection via `edge.reconnect`.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="PortsAndReconnectCanvasDemo.vue" title="ports-and-reconnect (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="PortsReconnectDemo.vue"
  title="Node Ports and Dynamic Edge Reconnection"
  description="Trigger primary/standby edge failover via edge.reconnect or drag endpoint handles onto other ports."
/>
