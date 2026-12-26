# @kaiyangjs/canvas

[English](./README.md) | 简体中文

> 框架无关的 Canvas2D / WebGL2 拓扑渲染引擎，内置图标与精灵缓存、2.5D 立体投影、宏观星图、拖拽几何计算与光栅导出能力。

## 安装

```bash
pnpm add @kaiyangjs/canvas
```

## 基本用法

```ts
import { TopoWebGL2Renderer, renderSceneToCanvas } from '@kaiyangjs/canvas';
```

## 内置子路径重导出

安装 `@kaiyangjs/canvas` 时会自动下载底层核心依赖，无需单独安装（兼容 `pnpm` 严格模式）：

| 子路径                         | 对应子包                |
| ------------------------------ | ----------------------- |
| `@kaiyangjs/canvas/core`       | `@kaiyangjs/core`       |
| `@kaiyangjs/canvas/scene`      | `@kaiyangjs/scene`      |
| `@kaiyangjs/canvas/export-png` | `@kaiyangjs/export-png` |

```ts
import { createTopoEngine } from '@kaiyangjs/canvas/core';
import { buildSceneFrameIR } from '@kaiyangjs/canvas/scene';
```

## 环境要求

- Node.js `>= 20.0.0`
- 现代浏览器（Chrome `>= 90`）

## License

[MIT](./LICENSE) © 2026 Kaiyang Contributors
