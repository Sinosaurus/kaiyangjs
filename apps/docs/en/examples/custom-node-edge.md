# Custom Device Cards & Multi-Router Edges

**Use Case**: Custom card layouts (vector icon + title + IP subtitle + CPU bar + alarm badge) paired with live switching across **auto-curve**, **straight**, **90° orthogonal**, and **manual-bends** edge routers.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="CustomNodeEdgeCanvasDemo.vue" title="custom-node-edge (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="CustomNodeEdgeDemo.vue"
  title="Custom Device Cards and 4 Edge Routers"
  description="Switch routing modes and edge/center anchors; double-click any edge to add waypoints or drag orthogonal diamond sliders."
/>
:::

## Key Highlights

- **Custom Domain Pack**: Composes `rect`, `icon`, `text`, `bar`, and `badge` primitives declaratively.
- **Vector Icons**: Registered via `ctx.icons.register()` with automatic theme tinting.
- **4 Routing Modes**: Switch via `engine.execute('edge.setRoute', ...)` with full `Ctrl/Cmd+Z` undo.
