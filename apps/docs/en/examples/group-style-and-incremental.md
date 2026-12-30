# Dual-Tone Group Styling & Atomic Incremental Patch

**Use cases**: Style group **header** and **body** regions with distinct background colors, dividers, borders, and corner radii—and atomically append new groups, nodes, and edges onto a live canvas without disrupting existing layout positions.

## Live Demo

Switch tabs to compare the **standalone (`@kaiyangjs/canvas`)** and **Vue 3 (`@kaiyangjs/vue`)** implementations.

::: demo-tabs sync="framework"
@tab Standalone (@kaiyangjs/canvas)
<demo vue="GroupStyleAndIncrementalCanvasDemo.vue" title="group-style-and-incremental (@kaiyangjs/canvas)" description="Zero-Vue mount via createTopoCanvas." />

@tab Vue 3 (@kaiyangjs/vue)
<demo
  vue="GroupStyleAndIncrementalDemo.vue"
  title="Dual-Tone Group Backgrounds and Atomic graph.applyPatch"
  description="Apply dual-tone presets or color pickers to tune headerFill, bodyFill, and borderColor. Click the incremental append button to add a new group, nodes, and edges with 0 displacement on existing nodes."
/>
:::

## 1. Custom Dual-Tone Group Box Style

Configure in `GroupRecord.attrs` (or nested under `attrs.style` / `attrs.titleStyle`). Canvas2D, WebGL2, and headless SVG export share the same `parseGroupBoxStyle` resolver from `@kaiyangjs/scene`:

```ts
attrs: {
  headerFill: '#0284c7',                 // Header strip background
  bodyFill: 'rgba(14, 165, 233, 0.08)',  // Remaining body background
  headerColor: '#ffffff',                // Header title text color
  headerDivider: '#0284c7',              // Optional divider color (false to hide)
  borderColor: '#0284c7',                // Outer border color
  borderWidth: 1.8,                      // Outer border width
  borderStyle: 'solid',                  // 'solid' | 'dashed' | 'dotted' (auto-upgrades to solid when headerFill is set)
  borderRadius: 10,                      // Outer corner radius
}
```

## 2. Atomic Incremental Append (`graph.applyPatch`)

`GraphPatch` executes `removeGroups → upsertGroups → upsertNodes → upsertEdges → positions / groupFrames` inside a single undoable transaction. Existing nodes not listed in `positions` stay completely untouched:

```ts
engine.execute('graph.applyPatch', {
  upsertGroups: [
    {
      id: 'grp-inc-1',
      parentId: null,
      label: 'Incremental Group 1',
      type: 'default-group',
      attrs: {
        headerFill: '#059669',
        bodyFill: 'rgba(16, 185, 129, 0.08)',
        borderColor: '#059669',
        borderStyle: 'solid',
        borderRadius: 10,
      },
      expandPolicy: { mode: 'manual', expandPx: 480, collapsePx: 320, manualStickiness: 'ancestor-collapse' },
      aggregateEdges: 'merge-by-type',
      emptyPolicy: 'keep',
    },
  ],
  upsertNodes: [{ id: 'gsi-inc-1-a', type: 'device-card', label: 'New Node 1A', groupId: 'grp-inc-1', attrs: {} }],
  upsertEdges: [
    { id: 'e-gsi-inc-1', type: 'physical-link', source: 'gsi-app', target: 'gsi-inc-1-a', directed: true, attrs: {} },
  ],
  positions: {
    'gsi-inc-1-a': [650, 130],
  },
  groupFrames: {},
  attrsMerge: 'deep-merge',
  cascade: 'remove-edges',
});
```

When removing groups via `removeGroups`, `keepGroupChildren` defaults to `true`, safely promoting children to the parent group without moving them.
