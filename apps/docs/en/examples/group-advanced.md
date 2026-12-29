# Group Title Layout, Bounds Binding & Group Edges

Demonstrates 4-side group titles (`top/bottom/left/right`) with `vertical-lr` wrapping, direct group-to-group / group-to-node edges, one-click bounds binding (`group.bindByBounds`), and double-click drill-down.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="GroupAdvancedCanvasDemo.vue" title="group-advanced (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="GroupAdvancedDemo.vue"
  title="Vertical Group Titles, Bounds Binding and Group Edges"
  description="Switch group title orientation and wrapping, bind/unbind nodes by bounds, and double-click to drill down."
/>
:::
