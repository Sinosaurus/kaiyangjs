# Node Badges & Aggregate Counters

Demonstrates `xs~xl` and numeric badge radii, SVG/image badges, stacked `×N` aggregate counters, and distinguishing `@node-click` from `@badge-click`.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="NodeBadgesCanvasDemo.vue" title="node-badges (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="NodeBadgesDemo.vue"
  title="Multi-Size Badges, SVG Image Badges and Click Discrimination"
  description="Click node bodies vs. badges (including overflowing large badges) and watch the live event monitor."
/>
:::
