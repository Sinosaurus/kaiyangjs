# Manual Edge Creation (Port Drag & Connect Mode)

**Use Case**: Allow users to draw new edges interactively by dragging from node ports or node bodies, while listening to `@edge-create` for validation and metadata enrichment.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="EdgeConnectCanvasDemo.vue" title="edge-connect (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="EdgeConnectDemo.vue"
  title="Three Ways to Create Edges: Port Drag, Connect Mode and Transaction"
  description="Hover or select any node and drag from its 4 side handles to another node, or switch to full-node connect mode."
/>
:::

## Three Creation Modes

1. **4-Side Port Handles**: Set `:connectable="true"` while keeping `interaction-mode="select"`.
2. **Full-Node Connect Mode**: Set `interaction-mode="connect"` to drag edges from anywhere on a node.
3. **Programmatic Transaction**: Commit `{ op: 'edge.add', edge }` inside `engine.transaction()`.
