# Advanced Node Badge Layout & Styling

**Use Case**: Attach any number of custom badges around a node with `outside` / `border` / `inside` placement, `row` / `column` stacking, `margin` / `gap` control, 4 shapes (`circle`, `rounded`, `pill`, `square`), and underlay layering.

> For preset sizes (`xs~xl`) and `×N` aggregate counters, see [Node Badges & Aggregate Counters](/en/examples/node-badges).

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="NodeBadgesLayoutCanvasDemo.vue" title="node-badges-layout (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="NodeBadgesLayoutDemo.vue"
  title="Multi-Badge Outer Layout, 4 Shapes and Custom Styling"
  description="Select any node to adjust badge count, stacking direction, edge margin, placement mode, and shape live."
/>
:::
