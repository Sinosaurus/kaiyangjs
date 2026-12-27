# Custom Device Cards & Multi-Router Edges

**Use Case**: Custom card layouts (vector icon + title + IP subtitle + CPU bar + alarm badge) paired with live switching across **auto-curve**, **straight**, **90° orthogonal**, and **manual-bends** edge routers.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="CustomNodeEdgeCanvasDemo.vue" title="custom-node-edge (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="CustomNodeEdgeDemo.vue"
  title="Custom Device Cards and 4 Edge Routers"
  description="Switch routing modes and edge/center anchors; double-click any edge to add waypoints or drag orthogonal diamond sliders."
/>

## Key Highlights

- **Custom Domain Pack**: Composes `rect`, `icon`, `text`, `bar`, and `badge` primitives declaratively.
- **Vector Icons**: Registered via `ctx.icons.register()` with automatic theme tinting.
- **4 Routing Modes**: Switch via `engine.execute('edge.setRoute', ...)` with full `Ctrl/Cmd+Z` undo.
