# Group Title Layout, Bounds Binding & Group Edges

Demonstrates 4-side group titles (`top/bottom/left/right`) with `vertical-lr` wrapping, direct group-to-group / group-to-node edges, one-click bounds binding (`group.bindByBounds`), and double-click drill-down.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="GroupAdvancedCanvasDemo.vue" title="group-advanced (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="GroupAdvancedDemo.vue"
  title="Vertical Group Titles, Bounds Binding and Group Edges"
  description="Switch group title orientation and wrapping, bind/unbind nodes by bounds, and double-click to drill down."
/>
