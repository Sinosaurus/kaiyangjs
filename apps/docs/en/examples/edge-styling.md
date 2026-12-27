# Edge Styling & Global Width

Demonstrates solid, critical red, dashed, and dash-dot links alongside the global `edgeWidthScale` slider and `focusMode` decluttering.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="EdgeStylingCanvasDemo.vue" title="edge-styling (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="EdgeStylingDemo.vue"
  title="Edge Styles, Global Width Scale and Focus Mode"
  description="Drag the slider to adjust edgeWidthScale live and toggle focusMode to isolate 1-hop links on hover."
/>
