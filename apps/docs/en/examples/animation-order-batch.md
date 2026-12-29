# Order Badges & Batch Animation Removal

Demonstrates attaching `circle`, `pill`, and `rounded` order badges to animated edges, enabling automatic 1-based numbering via `showEdgeOrder: true`, and batch-removing animations with `removeAnimatedEdges()` / `clearAnimatedEdges()`.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="AnimationOrderBatchCanvasDemo.vue" title="animation-order-batch (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="AnimationOrderAndBatchDemo.vue"
  title="Edge Order Labels and Batch Animation Removal"
  description="Toggle per-edge order labels vs. flow auto-numbering, adjust badge shape/position, and test batch removal."
/>
:::

## Key Highlights

- **Per-Edge Order**: Pass `order: 1` or `orderLabel: { text: 'Step 1', shape: 'pill', position: 'center', background: '#0284c7' }`.
- **Flow Auto-Numbering**: Enable `showEdgeOrder: true` on `:flow-animation` and override specific edges via `step.orderLabel` or `step.edgeOrderLabels`.
- **Undoable Batch Removal**: Call `topoRef.value?.removeAnimatedEdges(ids)` or `clearAnimatedEdges()`, or headless `removeEdgeAnimationsFromEngine(engine, ids?)`.
