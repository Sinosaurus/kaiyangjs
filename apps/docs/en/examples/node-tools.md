# Node Tools (Floating Toolbar & Resize Handles)

Demonstrates selection-anchored floating node tools: inline rename, clone, bring to front (`element.setZOrder`), delete, and 8-direction resize handles.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="NodeToolsCanvasDemo.vue" title="node-tools (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="NodeToolsDemo.vue"
  title="Node Floating Toolbar and 8-Direction Resize Handles"
  description="Select any node to use its floating action bar or drag corner/edge handles to resize."
/>
:::
