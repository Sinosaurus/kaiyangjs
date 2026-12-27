# 快速上手

Kaiyang 是框架无关的拓扑引擎，你可以根据技术栈自由选择接入方式，在 5 分钟内跑通第一张可交互拓扑图：

- **框架无关 / 原生 JS / React / Svelte**：使用 `@kaiyangjs/canvas` 提供的 `createTopoCanvas`（内置 `core`、`scene`、`export-png`）。
- **Vue 3 项目**：使用 `@kaiyangjs/vue` 提供的 `<TopoView>` 组件与 Composables（内置全部 7 个核心运行时子包）。
- **纯 Node.js / Web Worker**：仅安装 `@kaiyangjs/core`（零 DOM 无头内核）。

## 按场景安装依赖

### 场景 A：无框架 / 原生 JS / React / Svelte

```bash
pnpm add @kaiyangjs/canvas
```

通过 `createTopoCanvas` 直接挂载到任意 `HTMLElement`（无需 Vue），开箱获得 WebGL2/Canvas2D 双后端、缩放平移、节点拖拽、选中高亮、快捷键与 `ResizeObserver` 自适应：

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
```

### 场景 B：Vue 3 项目（单包开箱即用）

如果你在 Vue 3 项目中使用，只需安装 **`@kaiyangjs/vue`** 一个包，即可自动包含 `core`、`scene`、`canvas`、`layout`、`export-png`、`export-svg`、`adapter-kit` 全部 7 个核心运行时子包（支持子路径按需导入，未消费的子包会在打包时完整 tree-shaking）：

```bash
pnpm add @kaiyangjs/vue
```

可直接从顶层或子路径导入（兼容 `pnpm` 严格模式）：

```ts
import { TopoView, createTopoEngine, useTopoEngine } from '@kaiyangjs/vue';
import { exportDocumentToSvg } from '@kaiyangjs/vue/export-svg';
import { runLayeredLayout } from '@kaiyangjs/vue/layout';
```

### 场景 C：叠加领域预设与可选插件

无论选择 `@kaiyangjs/canvas` 还是 `@kaiyangjs/vue`，都可以按需加装领域包与插件：

```bash
pnpm add @kaiyangjs/preset-itnet \
  @kaiyangjs/plugin-pathfinder @kaiyangjs/plugin-legend-filter
```

## 第一个拓扑图

下面是一个可直接交互的 Vue 3 单文件组件示例：加载内置 IT 网络演示拓扑，开启深色运维主题、安全域分区视图，并监听选中与就绪事件（点击下方代码展开按钮可查看并复制完整 SFC 源码）。

<demo vue="QuickStartDemo.vue" title="第一个交互拓扑图" description="点击工具栏按钮切换深浅主题与安全域分区视图；支持滚轮缩放、拖拽节点与悬停查看 Tooltip。" />

::: warning 重要：不要用深度 `ref` / `reactive` 包裹引擎实例
`TopoEngineInstance` 内部维护高频空间索引与渲染缓存。保存引擎引用或选中集时，请始终使用 `shallowRef`（不要使用 `ref` 或 `reactive`），否则 Vue 的深度 Proxy 追踪会带来额外开销。
:::

## 只读大屏模式的 3 个建议

如果你的页面只需要做纯展示（例如监控大屏、详情页嵌入拓扑卡片）：

1. 传入 `:readonly="true"`，自动关闭拖拽改坐标、删除与连线编辑，画布左键直接平移。
2. 如果后端已经返回了每个节点的坐标 `views.__none__.positions`，前端无需引入 `@kaiyangjs/vue/layout`（会自动 tree-shaking 掉）。
3. 如需支持“导出 PNG / SVG”，在按钮点击回调中使用 `await import('@kaiyangjs/vue/export-svg')` 按需加载，避免进入首屏主包。

完整代码可参考 [示例：最小拓扑与纯展示轻量模式](/examples/basic-topology)。

## 下一步

- 了解拓扑 JSON 数据结构：[文档与数据模型](/guide/essentials/data-model)
- 查看 `<TopoView>` 所有属性与事件：[组件、事件与 Composables](/guide/essentials/component-and-events)
