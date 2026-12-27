# @kaiyangjs/canvas

[English](./README.md) | 简体中文

> 框架无关的独立 Canvas2D / WebGL2 拓扑引擎与交互式运行时（`createTopoCanvas`），内置图标与精灵缓存、2.5D 立体投影、宏观星图、拖拽几何计算、快捷键解析与光栅导出能力。

## 安装

```bash
pnpm add @kaiyangjs/canvas
```

## 快速开始（纯原生 JS，无需 Vue）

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
        { id: 'gw', type: 'default-node', label: '核心网关', groupId: null, attrs: {} },
        { id: 'sw', type: 'default-node', label: '汇聚交换机', groupId: null, attrs: {} },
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

// 命令式相机与生命周期控制
canvas.fitView();
// canvas.dispose();
```

### 底层渲染原语

如果需要接入自定义渲染循环或其它前端框架，也可以直接调用底层渲染函数：

```ts
import { TopoWebGL2Renderer, renderSceneOnContext } from '@kaiyangjs/canvas';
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
