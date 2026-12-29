# Custom Node Size, Radius & Typography

Demonstrates overriding `attrs.size`, 8-direction canvas resizing, corner radius (`primitive.bg.radius`), and title font size, weight, alignment, and color without writing a custom template.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="NodeStyleCustomCanvasDemo.vue" title="node-style-custom (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="NodeStyleCustomDemo.vue"
  title="Custom Node Dimensions, Corner Radius and Typography"
  description="Select a node and adjust its size, corner radius, font size, weight, and alignment in real time."
/>
:::
