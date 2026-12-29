# Tree Layouts (Org Chart / Mind Map / Radial)

One-click switching across classic tree arrangements: top-bottom Org Chart, left-right Mind Map, and center-out Radial Tree.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="LayoutTreeCanvasDemo.vue" title="layout-tree (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="LayoutTreeDemo.vue"
  title="Tree Layouts: Org Chart, Mind Map and Radial"
  description="Switch between TB org chart, LR mind map, and radial tree layouts with smooth fit-view."
/>
:::
