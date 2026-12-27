# External Property Inspector & Two-Way Form

Demonstrates binding `v-model:selection` to an external form panel, coalescing rapid keystrokes into a single undo entry via `allowMerge: true`, and inspecting live `engine.serialize()` JSON snapshots.

## Native Implementation (`@kaiyangjs/canvas`)

Use `createTopoCanvas` directly without Vue (easily reused in React `useEffect`, Svelte, or plain DOM):

<demo vue="InspectorFormCanvasDemo.vue" title="inspector-form (Canvas Runtime)" description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas." />

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="InspectorFormDemo.vue"
  title="External Inspector Panel and Coalesced Undo Editing"
  description="Select any node or edge to edit its label and attributes in the side form with live JSON sync."
/>
