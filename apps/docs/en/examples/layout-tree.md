# Tree Layouts (Org Chart / Mind Map / Radial)

One-click switching across classic tree arrangements: top-bottom Org Chart, left-right Mind Map, and center-out Radial Tree.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="LayoutTreeCanvasDemo.vue" title="layout-tree (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="LayoutTreeDemo.vue"
  title="Tree Layouts: Org Chart, Mind Map and Radial"
  description="Switch between TB org chart, LR mind map, and radial tree layouts with smooth fit-view."
/>
