# Minimal Topology & Read-Only Mode

**Use Case**: Monitoring dashboards, ticket pages, or CMDB asset cards that only need read-only rendering, hover tooltips, and zoom/focus with the smallest possible bundle.

## Native Implementation (`@kaiyangjs/canvas`)

Mount directly onto any DOM container with `createTopoCanvas` from `@kaiyangjs/canvas` (zero `@kaiyangjs/vue` dependency — reusable inside React `useEffect`, Svelte, or plain DOM):

<demo
  vue="BasicTopologyCanvasDemo.vue"
  title="Minimal Topology and Read-Only Mode (Canvas Runtime)"
  description="Zero @kaiyangjs/vue dependency: mounted imperatively via createTopoCanvas with read-only panning, fit, and alert focus."
/>

## Vue 3 Implementation (`@kaiyangjs/vue`)

<demo
  vue="BasicTopologyDemo.vue"
  title="Minimal Topology and Read-Only Mode"
  description="Read-only mode enabled: left-drag pans directly, hover nodes for tooltips, and use the toolbar to fit or focus alert nodes."
/>

## Key Highlights

- **Minimal Bundle**: Framework-agnostic apps only need `@kaiyangjs/canvas`; Vue 3 apps use `@kaiyangjs/vue`.
- **Read-Only Mode**: `readonly: true` disables editing gestures and turns left-drag into direct canvas panning.
- **Data-Driven Styling**: Maps `attrs.status` to theme tokens via `styles.encodings`.
- **Zero-Proxy References**: In Vue, store `engineRef` and `selectedIds` in `shallowRef`.
