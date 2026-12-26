# @kaiyangjs/vue

English | [简体中文](./README.zh-CN.md)

> Enterprise Vue 3 topology component (<TopoView>) and 7 useTopo* composables with automatic WebGL2 / Canvas2D backend switching and full interactive gestures.

## Installation

```bash
pnpm add @kaiyangjs/vue
```

## Basic Usage

```ts
import { TopoView, createTopoEngine, useTopoEngine } from '@kaiyangjs/vue';
```

## Bundled Subpath Re-exports

Installing `@kaiyangjs/vue` automatically installs its core runtime dependencies, so you do not need to install them separately (even under strict `pnpm`):

| Subpath                     | Source Package          |
| --------------------------- | ----------------------- |
| `@kaiyangjs/vue/core`       | `@kaiyangjs/core`       |
| `@kaiyangjs/vue/scene`      | `@kaiyangjs/scene`      |
| `@kaiyangjs/vue/canvas`     | `@kaiyangjs/canvas`     |
| `@kaiyangjs/vue/layout`     | `@kaiyangjs/layout`     |
| `@kaiyangjs/vue/export-png` | `@kaiyangjs/export-png` |
| `@kaiyangjs/vue/export-svg` | `@kaiyangjs/export-svg` |

```ts
import { createTopoEngine } from '@kaiyangjs/vue/core';
import { exportDocumentToSvg } from '@kaiyangjs/vue/export-svg';
import { runLayeredLayout } from '@kaiyangjs/vue/layout';
```

## Requirements

- Node.js `>= 20.0.0`
- Modern browsers (Chrome `>= 90`)

## License

[MIT](./LICENSE) © 2026 Kaiyang Contributors
