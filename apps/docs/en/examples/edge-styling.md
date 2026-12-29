# Edge Styling & Global Width

Demonstrates solid, critical red, dashed, and dash-dot links alongside the global `edgeWidthScale` slider and `focusMode` decluttering.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="EdgeStylingCanvasDemo.vue" title="edge-styling (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="EdgeStylingDemo.vue"
  title="Edge Styles, Global Width Scale and Focus Mode"
  description="Drag the slider to adjust edgeWidthScale live and toggle focusMode to isolate 1-hop links on hover."
/>
:::
