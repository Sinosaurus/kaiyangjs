# Custom Node Size, Radius & Typography

Demonstrates overriding `attrs.size`, 8-direction canvas resizing, corner radius (`primitive.bg.radius`), and title font size, weight, alignment, and color without writing a custom template.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="NodeStyleCustomCanvasDemo.vue" title="node-style-custom (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="NodeStyleCustomDemo.vue"
  title="Custom Node Dimensions, Corner Radius and Typography"
  description="Select a node and adjust its size, corner radius, font size, weight, and alignment in real time."
/>
