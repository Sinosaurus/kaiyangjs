# Edge Tools (Waypoints, Sliders & Floating Bar)

Demonstrates manual waypoint handles, 90° orthogonal diamond channel sliders, endpoint reconnection handles, and a floating edge toolbar (reverse direction, reset bends, delete).

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="EdgeToolsCanvasDemo.vue" title="edge-tools (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="EdgeToolsDemo.vue"
  title="Edge Editing Tools: Waypoints, Orthogonal Sliders and Toolbar"
  description="Double-click an edge to add bends, drag the orthogonal diamond slider, or reconnect endpoints to other nodes."
/>
