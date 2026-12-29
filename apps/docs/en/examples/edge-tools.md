# Edge Tools (Waypoints, Sliders & Floating Bar)

Demonstrates manual waypoint handles, 90° orthogonal diamond channel sliders, endpoint reconnection handles, and a floating edge toolbar (reverse direction, reset bends, delete).

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="EdgeToolsCanvasDemo.vue" title="edge-tools (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="EdgeToolsDemo.vue"
  title="Edge Editing Tools: Waypoints, Orthogonal Sliders and Toolbar"
  description="Double-click an edge to add bends, drag the orthogonal diamond slider, or reconnect endpoints to other nodes."
/>
:::
