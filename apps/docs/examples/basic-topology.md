# 最小拓扑与纯展示轻量模式

**适用场景**：监控大屏、工单详情页或 CMDB 资产卡片中只需要“只读展示一张拓扑图 + 鼠标悬浮查看详情 + 缩放聚焦”，不需要拖拽编辑、不需要前端重排布局，要求首屏包体尽可能小。

## 在线演示

切换下方标签页可对比 **原生无框架（`@kaiyangjs/canvas`）** 与 **Vue 3（`@kaiyangjs/vue`）** 两种实现。原生版本不依赖 Vue，可直接复用进 React `useEffect`、Svelte 等框架。

::: demo-tabs sync="framework"
@tab 原生无框架（@kaiyangjs/canvas）
<demo vue="BasicTopologyCanvasDemo.vue" title="最小拓扑与纯展示轻量模式（@kaiyangjs/canvas）" description="不依赖 @kaiyangjs/vue：通过 createTopoCanvas 命令式挂载，支持只读平移、全局居中与聚焦告警节点。" />

@tab Vue 3（@kaiyangjs/vue）
<demo vue="BasicTopologyDemo.vue" title="最小拓扑与纯展示轻量模式" description="只读模式开启：左键拖动直接平移画布，悬停节点查看 Tooltip，点击上方按钮居中或聚焦告警节点。" />
:::

## 核心知识点

- **最小依赖组合**：无框架场景仅需 `@kaiyangjs/canvas`（内置 `core`、`scene`、`export-png`）；Vue 3 场景使用 `@kaiyangjs/vue`。
- **只读模式**：`readonly: true` 自动屏蔽编辑手势，左键任意处拖动即可平滑平移画布。
- **数据驱动染色**：在 `styles.encodings` 中声明 `attrs.status` 到主题 Token 的映射，告警节点自动高亮边框。
- **零代理引用**：Vue 中使用 `shallowRef` 持有 `engineRef` 与 `selectedIds`，避免深度 Proxy 开销。
