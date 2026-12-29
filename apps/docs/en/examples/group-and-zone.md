# Nested Groups & Zone Swimlanes

Demonstrates collapsible nested UI Groups (`group.toggle`, zoom auto-collapse) working orthogonally alongside attribute-projected Security Zone swimlanes (`zoneDimension`) and cross-zone group fragments.

## Live Demo

Switch tabs below to compare the **Native (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations. The Canvas runtime works without Vue and can be reused in React `useEffect`, Svelte, or plain DOM.

::: demo-tabs sync="framework"
@tab Native (@kaiyangjs/canvas)
<demo vue="GroupAndZoneCanvasDemo.vue" title="Nested Groups and Zone Swimlanes (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: switch between freeform, security-domain, subnet, and device-type zone swimlanes and collapse or expand all groups." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="GroupZoneDemo.vue"
  title="Nested Group Collapse and Security Zone Swimlanes"
  description="Toggle groups, switch between Freeform and Security Zone views, and observe cross-zone group fragments."
/>
:::
