# Editing, Ports, Group Layout & Arrow Reflow

Comprehensive showcase of Kaiyang editing and rendering capabilities: cross-session clipboard, 6-way alignment & distribution, node rotation, `node.setPorts`, vertical group titles, group badges, `parallelGap`, dual edge labels, and multi-edge arrow reflow.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="V3EditingAndAnimationCanvasDemo.vue" title="v3-editing-and-animation (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="V3EditingAndAnimationDemo.vue"
  title="Kaiyang Editing, Ports, Group Layout and Arrow Reflow"
  description="Explore clipboard, align/distribute, rotation, dynamic ports, vertical group titles, and parallel arrow reflow in one workbench."
/>
