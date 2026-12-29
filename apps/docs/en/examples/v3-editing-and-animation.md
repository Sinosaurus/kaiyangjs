# Editing, Ports, Group Layout & Arrow Reflow

Comprehensive showcase of Kaiyang editing and rendering capabilities: cross-session clipboard, 6-way alignment & distribution, node rotation, `node.setPorts`, vertical group titles, group badges, `parallelGap`, dual edge labels, and multi-edge arrow reflow.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="V3EditingAndAnimationCanvasDemo.vue" title="v3-editing-and-animation (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="V3EditingAndAnimationDemo.vue"
  title="Kaiyang Editing, Ports, Group Layout and Arrow Reflow"
  description="Explore clipboard, align/distribute, rotation, dynamic ports, vertical group titles, and parallel arrow reflow in one workbench."
/>
:::
