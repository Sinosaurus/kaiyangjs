# Animation Basics (Edge Flow, Node Effects & Smooth Camera)

Demonstrates Kaiyang's three built-in animation systems:

1. **7 Edge Effects**: `grow`, `arrow-flow`, `dash-dot`, `dash`, `dot`, `comet`, and `pulse`, with `forward` / `reverse` / `bidirectional` / `ping-pong` (`round-trip`) directions, speed multiplier, and packet count.
2. **5 Node Effects**: `pulse`, `ripple`, `breathe`, `shake`, and `rotate-ring`, configurable via `:node-animations` or `node.attrs.animation`.
3. **Smooth Camera Transitions**: `focusNode`, `fitView`, `zoomToCenter`, and `setCamera` support `{ animate: true, durationMs, easing }` and yield immediately on manual drag or wheel zoom.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="AnimationBasicsCanvasDemo.vue" title="animation-basics (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="AnimationBasicsDemo.vue"
  title="Edge Flow, Node Effects and Smooth Camera Transitions"
  description="Switch edge effects, flow directions, speed, packet counts, node animations, and smooth camera focus."
/>
:::

## Key Highlights

- **Auto-Expanded Flow Nodes at Low LOD**: With `keepNodesFixedSize` and `expandAllStepNodes` enabled (default `true`), participating nodes stay readable even when zoomed far out.
- **Precedence**: `:edge-animations` prop > `edge.attrs.animation` > Visual Lens `edgeFlows` > global `:flow-animation`.
- **Order Badges & Batch Removal**: Attach `order` / `orderLabel` badges or enable `showEdgeOrder: true`, and remove animations via `removeAnimatedEdges()` / `clearAnimatedEdges()`.
