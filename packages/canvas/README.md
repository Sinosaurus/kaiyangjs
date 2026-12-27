# @kaiyangjs/canvas

English | [简体中文](./README.zh-CN.md)

> Framework-agnostic standalone Canvas2D / WebGL2 topology engine & interactive runtime (`createTopoCanvas`), with icon/sprite caches, 2.5D projection, macro constellation, drag geometry, keyboard shortcuts, and raster export.

## Install

```bash
pnpm add @kaiyangjs/canvas
```

## Quick Start (Zero Vue / Vanilla JS)

```ts
import { createTopoCanvas } from '@kaiyangjs/canvas';
import { createTopoEngine, VIEW_KEY_NONE } from '@kaiyangjs/canvas/core';

const base = createTopoEngine().getDocument();
const container = document.getElementById('topo')!;

const canvas = createTopoCanvas(container, {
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

// Imperative camera & lifecycle control
canvas.fitView();
// canvas.dispose();
```

### Low-level Rendering Primitives

For custom render loops (e.g., integrating into another UI framework or offscreen canvas), use the low-level exports directly:

```ts
import { TopoWebGL2Renderer, renderSceneOnContext } from '@kaiyangjs/canvas';
```

## Built-in Subpath Re-exports

Installing `@kaiyangjs/canvas` automatically includes its core dependencies (compatible with strict `pnpm`):

| Subpath                        | Target Package          |
| ------------------------------ | ----------------------- |
| `@kaiyangjs/canvas/core`       | `@kaiyangjs/core`       |
| `@kaiyangjs/canvas/scene`      | `@kaiyangjs/scene`      |
| `@kaiyangjs/canvas/export-png` | `@kaiyangjs/export-png` |

```ts
import { createTopoEngine } from '@kaiyangjs/canvas/core';
import { buildSceneFrameIR } from '@kaiyangjs/canvas/scene';
```

## Requirements

- Node.js `>= 20.0.0`
- Modern browser (Chrome `>= 90`)

## License

[MIT](./LICENSE) © 2026 Kaiyang Contributors
