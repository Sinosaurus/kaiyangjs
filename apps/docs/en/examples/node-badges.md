# Node Badges & Aggregate Counters

Demonstrates `xs~xl` and numeric badge radii, SVG/image badges, stacked `×N` aggregate counters, and distinguishing `@node-click` from `@badge-click`.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="NodeBadgesCanvasDemo.vue" title="node-badges (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="NodeBadgesDemo.vue"
  title="Multi-Size Badges, SVG Image Badges and Click Discrimination"
  description="Click node bodies vs. badges (including overflowing large badges) and watch the live event monitor."
/>
