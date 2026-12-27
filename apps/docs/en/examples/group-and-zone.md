# Nested Groups & Zone Swimlanes

Demonstrates collapsible nested UI Groups (`group.toggle`, zoom auto-collapse) working orthogonally alongside attribute-projected Security Zone swimlanes (`zoneDimension`) and cross-zone group fragments.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="GroupAndZoneCanvasDemo.vue" title="Nested Groups and Zone Swimlanes (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: switch between freeform, security-domain, subnet, and device-type zone swimlanes and collapse or expand all groups." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="GroupZoneDemo.vue"
  title="Nested Group Collapse and Security Zone Swimlanes"
  description="Toggle groups, switch between Freeform and Security Zone views, and observe cross-zone group fragments."
/>
