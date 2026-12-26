# @kaiyangjs/vue

[English](./README.md) | 简体中文

> Vue 3 企业级拓扑渲染组件（<TopoView>）与 7 个 useTopo* Composables，内置 WebGL2 / Canvas2D 双后端自动切换与完整交互手势。

## 安装

```bash
pnpm add @kaiyangjs/vue
```

## 基本用法

```ts
import { TopoView, createTopoEngine, useTopoEngine } from '@kaiyangjs/vue';
```

## 内置子路径重导出

安装 `@kaiyangjs/vue` 时会自动下载底层核心依赖，无需单独安装（兼容 `pnpm` 严格模式）：

| 子路径                      | 对应子包                |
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

## 环境要求

- Node.js `>= 20.0.0`
- 现代浏览器（Chrome `>= 90`）

## License

[MIT](./LICENSE) © 2026 Kaiyang Contributors
