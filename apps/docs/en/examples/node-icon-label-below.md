# Icon Shape + Label Below Custom Node

**Use Case**: Classic network/cloud icons where the node's bounding box wraps only the circle/square icon (`68 × 68`) while the background-free text sits cleanly below via `y: '100%+9'`, keeping selection frames, edge arrows, and badges tight to the icon.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="NodeIconLabelBelowCanvasDemo.vue" title="node-icon-label-below (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="NodeIconLabelBelowDemo.vue"
  title="Icon-Only Bounds with External Label Below"
  description="Click any icon node to verify selection frames, edge arrows, and badges snap tightly to the graphic body."
/>
:::
