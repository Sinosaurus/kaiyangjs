# Quick Start

Kaiyang is a framework-agnostic topology engine. Choose the integration entry that fits your stack and get your first interactive topology running in 5 minutes:

- **Framework-agnostic / Vanilla JS / React / Svelte**: Use `createTopoCanvas` from `@kaiyangjs/canvas` (includes `core`, `scene`, and `export-png`).
- **Vue 3**: Use the `<TopoView>` component and composables from `@kaiyangjs/vue` (includes all 7 core runtime packages).
- **Node.js / Web Worker (Headless)**: Install `@kaiyangjs/core` only (zero-DOM kernel).

## Install by Scenario

### Scenario A: Framework-Agnostic / Vanilla JS / React / Svelte

```bash
pnpm add @kaiyangjs/canvas
```

Mount directly onto any `HTMLElement` with `createTopoCanvas` (zero Vue required) to get dual WebGL2/Canvas2D rendering, pan/zoom, node dragging, selection, keyboard shortcuts, and `ResizeObserver` support:

```ts
import { createTopoCanvas } from '@kaiyangjs/canvas';
import { createTopoEngine, VIEW_KEY_NONE } from '@kaiyangjs/canvas/core';

const base = createTopoEngine().getDocument();
const canvas = createTopoCanvas(document.getElementById('topo')!, {
  document: {
    ...base,
    id: 'demo-standalone',
    graph: {
      ...base.graph,
      nodes: [
        { id: 'gw', type: 'default-node', label: 'Core Gateway', groupId: null, attrs: {} },
        { id: 'sw', type: 'default-node', label: 'Dist Switch', groupId: null, attrs: {} },
      ],
      edges: [
        { id: 'e1', type: 'default-edge', source: 'gw', target: 'sw', label: '10Gbps', directed: true, attrs: {} },
      ],
    },
    views: {
      [VIEW_KEY_NONE]: {
        ...base.views[VIEW_KEY_NONE]!,
        positions: { gw: [160, 180], sw: [440, 180] },
      },
    },
  },
  theme: 'dark',
  onSelectionChange: (ids) => console.log('selected:', ids),
});
```

### Scenario B: Vue 3 (Single-Package Install)

If you use Vue 3, install just **`@kaiyangjs/vue`**. It automatically includes all 7 core runtime packages (`core`, `scene`, `canvas`, `layout`, `export-png`, `export-svg`, `adapter-kit`) with subpath re-exports, and any unused sub-package is completely tree-shaken:

```bash
pnpm add @kaiyangjs/vue
```

Import from the top-level entry or subpaths (works cleanly under strict `pnpm`):

```ts
import { TopoView, createTopoEngine, useTopoEngine } from '@kaiyangjs/vue';
import { exportDocumentToSvg } from '@kaiyangjs/vue/export-svg';
import { runLayeredLayout } from '@kaiyangjs/vue/layout';
```

### Scenario C: Optional Domain Preset & Plugins

Layer domain presets and plugins on top of either `@kaiyangjs/canvas` or `@kaiyangjs/vue`:

```bash
pnpm add @kaiyangjs/preset-itnet \
  @kaiyangjs/plugin-pathfinder @kaiyangjs/plugin-legend-filter
```

## Your First Topology

Below is a live, interactive Vue 3 SFC example that loads the built-in IT network demo document, enables the dark ops theme and security-zone view, and listens to selection and ready events (expand the code block below to inspect or copy the full SFC):

<demo vue="QuickStartDemo.vue" title="Your First Interactive Topology" description="Use the toolbar buttons to toggle light/dark themes and security-zone views; supports wheel zoom, node dragging, and hover tooltips." />

::: warning Important: Never wrap engine instances in deep `ref` / `reactive`
`TopoEngineInstance` maintains high-frequency spatial indexes and render caches internally. Always store engine references or selection arrays using `shallowRef` (never `ref` or `reactive`) to avoid Vue's deep Proxy tracking overhead.
:::

## 3 Tips for Read-Only Dashboards

When embedding a read-only topology (e.g., NOC dashboards or CMDB detail cards):

1. Pass `:readonly="true"` to disable dragging, deletion, and edge editing automatically—left-drag pans the canvas directly.
2. If your backend already supplies node coordinates in `views.__none__.positions`, simply omit `@kaiyangjs/vue/layout` (it will be tree-shaken away).
3. Lazy-load `@kaiyangjs/vue/export-svg` or `@kaiyangjs/vue/export-png` inside button click handlers via `await import(...)` to keep your initial bundle lean.

See [Minimal Topology & Read-Only Mode](/en/examples/basic-topology) for the full code.

## Next Steps

- Learn the topology JSON schema: [Document & Data Model](/en/guide/essentials/data-model)
- Explore `<TopoView>` props, events, and composables: [Component, Events & Composables](/en/guide/essentials/component-and-events)
