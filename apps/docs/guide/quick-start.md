# 快速上手

这一页将带你按实际业务场景选择最小依赖组合，并在 5 分钟内跑通第一张可交互的 Vue 3 拓扑图。

## 按场景安装依赖

Kaiyang 采用严格按需拆包策略。你可以根据自己的页面是 **纯只读展示** 还是 **完整编辑工作台** 来决定安装哪些包：

### 场景 A：纯展示 / 监控大屏（单包开箱即用）

只需安装 **`@kaiyangjs/vue`** 一个包，即可自动包含 `core`、`scene`、`canvas`、`layout`、`export-png`、`export-svg`、`adapter-kit` 全部 7 个核心运行时子包（支持子路径按需导入，未消费的子包会在打包时完整 tree-shaking）：

```bash
pnpm add @kaiyangjs/vue
```

可直接从顶层或子路径导入（兼容 `pnpm` 严格模式）：

```ts
import { TopoView, createTopoEngine, useTopoEngine } from '@kaiyangjs/vue';
import { exportDocumentToSvg } from '@kaiyangjs/vue/export-svg';
import { runLayeredLayout } from '@kaiyangjs/vue/layout';
```

如果你直接使用官方 IT 网络设备卡片与安全域分区，再加一个领域包即可：

```bash
pnpm add @kaiyangjs/preset-itnet
```

::: tip 包体参考（实测 ESM + Gzip）
- 核心展示链路（未消费的布局与导出子包会自动 tree-shaking）：约 **87.5 kB gzip**
- `@kaiyangjs/preset-itnet`：约 **3.8 kB gzip**
- `@kaiyangjs/vue/layout`：约 **9.0 kB gzip**（仅在前端自动排布且被 `import` 时进入产物）
- `@kaiyangjs/vue/export-svg` / `@kaiyangjs/vue/export-png`：分别约 **2.8 kB** / **3.3 kB gzip**（建议点击导出时动态 `import()` 懒加载）
:::

### 场景 B：完整拓扑编辑与分析工作台

只需在 `@kaiyangjs/vue` 基础上按需叠加领域预设与可选插件：

```bash
pnpm add @kaiyangjs/vue @kaiyangjs/preset-itnet \
  @kaiyangjs/plugin-pathfinder @kaiyangjs/plugin-legend-filter
```

_(无框架 Canvas / WebGL2 项目同理，只需安装 `pnpm add @kaiyangjs/canvas`，内置 `core`、`scene`、`export-png` 子路径重导出。)_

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
