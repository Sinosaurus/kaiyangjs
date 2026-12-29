# Group Badges & Semantic Status Icons

Demonstrates node-aligned `attrs.badges` on groups (outside/border/inside placement, 4 shapes, custom styling) plus `childrenCount`, `markCount`, and `statusIcons` visible in both expanded and collapsed states.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="GroupBadgesCanvasDemo.vue" title="group-badges (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="GroupBadgesDemo.vue"
  title="Group Badges, Custom Styling and Semantic Status Icons"
  description="Inspect and toggle group badges and status icons across expanded frames and collapsed summary cards."
/>
:::
