# High-Res PNG/SVG Export & Dual-Screen Collab

Demonstrates zero-DOM vector SVG export (`@kaiyangjs/export-svg`), tiled streaming high-res PNG export (`@kaiyangjs/export-png`), and dual-screen Yjs CRDT live collaboration (`@kaiyangjs/collab-yjs`).

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="ExportAndCollabCanvasDemo.vue" title="export-and-collab (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="ExportCollabDemo.vue"
  title="Vector SVG / Tiled PNG Export and Dual-Screen Yjs Collaboration"
  description="Edit either canvas to watch real-time CRDT sync and presence updates, or export vector SVG and 2x high-res PNG."
/>
