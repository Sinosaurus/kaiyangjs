# Icon Shape + Label Below Custom Node

**Use Case**: Classic network/cloud icons where the node's bounding box wraps only the circle/square icon (`68 × 68`) while the background-free text sits cleanly below via `y: '100%+9'`, keeping selection frames, edge arrows, and badges tight to the icon.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="NodeIconLabelBelowCanvasDemo.vue" title="node-icon-label-below (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="NodeIconLabelBelowDemo.vue"
  title="Icon-Only Bounds with External Label Below"
  description="Click any icon node to verify selection frames, edge arrows, and badges snap tightly to the graphic body."
/>
