# @kaiyangjs/canvas

English | [简体中文](./README.zh-CN.md)

> Framework-agnostic Canvas2D / WebGL2 topology rendering engine with icon and sprite caches, 2.5D isometric projection, Macro Constellation clustering, drag geometry, and raster export.

## Installation

```bash
pnpm add @kaiyangjs/canvas
```

## Basic Usage

```ts
import { TopoWebGL2Renderer, renderSceneToCanvas } from '@kaiyangjs/canvas';
```

## Bundled Subpath Re-exports

Installing `@kaiyangjs/canvas` automatically installs its core runtime dependencies, so you do not need to install them separately (even under strict `pnpm`):

| Subpath                        | Source Package          |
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
- Modern browsers (Chrome `>= 90`)

## License

[MIT](./LICENSE) © 2026 Kaiyang Contributors
