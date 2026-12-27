# Group Badges & Semantic Status Icons

Demonstrates node-aligned `attrs.badges` on groups (outside/border/inside placement, 4 shapes, custom styling) plus `childrenCount`, `markCount`, and `statusIcons` visible in both expanded and collapsed states.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="GroupBadgesCanvasDemo.vue" title="group-badges (Canvas Runtime)" description="Zero @kaiyangjs/vue: Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="GroupBadgesDemo.vue"
  title="Group Badges, Custom Styling and Semantic Status Icons"
  description="Inspect and toggle group badges and status icons across expanded frames and collapsed summary cards."
/>
