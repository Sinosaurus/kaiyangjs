# Node Tools (Floating Toolbar & Resize Handles)

Demonstrates selection-anchored floating node tools: inline rename, clone, bring to front (`element.setZOrder`), delete, and 8-direction resize handles.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="NodeToolsCanvasDemo.vue" title="node-tools (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="NodeToolsDemo.vue"
  title="Node Floating Toolbar and 8-Direction Resize Handles"
  description="Select any node to use its floating action bar or drag corner/edge handles to resize."
/>
