# Quick Start

Pick the minimal package combination for your use case and get your first interactive Vue 3 topology running in 5 minutes.

## Install by Scenario

Kaiyang follows a strict modular packaging strategy. Choose packages based on whether you are building a **read-only dashboard** or a **full editing & analysis workbench**:

### Scenario A: Read-Only Viewer / Monitoring Dashboard (Single-Package Install)

Install just **`@kaiyangjs/vue`**. It automatically includes all 7 core runtime packages (`core`, `scene`, `canvas`, `layout`, `export-png`, `export-svg`, `adapter-kit`) with subpath re-exports, and any unused sub-package is completely tree-shaken:

```bash
pnpm add @kaiyangjs/vue
```

Import from the top-level entry or subpaths (works cleanly under strict `pnpm`):

```ts
import { TopoView, createTopoEngine, useTopoEngine } from '@kaiyangjs/vue';
import { exportDocumentToSvg } from '@kaiyangjs/vue/export-svg';
import { runLayeredLayout } from '@kaiyangjs/vue/layout';
```

To use the official IT network device cards and security-zone preset, add the domain pack:

```bash
pnpm add @kaiyangjs/preset-itnet
```

::: tip Bundle Size Reference (Measured ESM + Gzip)
- Core rendering pipeline (unused layout and export sub-packages are tree-shaken): ~**87.5 kB gzip**
- `@kaiyangjs/preset-itnet`: ~**3.8 kB gzip**
- `@kaiyangjs/vue/layout`: ~**9.0 kB gzip** (only bundled when imported for client-side automatic layout)
- `@kaiyangjs/vue/export-svg` / `@kaiyangjs/vue/export-png`: ~**2.8 kB** / **3.3 kB gzip** (recommended to lazy-load via dynamic `import()` on export click)
:::

### Scenario B: Full Topology Editing & Analysis Workbench

Layer the domain preset and optional plugins on top of `@kaiyangjs/vue`:

```bash
pnpm add @kaiyangjs/vue @kaiyangjs/preset-itnet \
  @kaiyangjs/plugin-pathfinder @kaiyangjs/plugin-legend-filter
```

_(For framework-agnostic Canvas / WebGL2 apps, install just `pnpm add @kaiyangjs/canvas`, which includes `core`, `scene`, and `export-png` subpath re-exports.)_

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
