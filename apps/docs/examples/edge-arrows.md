# 边箭头与双向标记

对标 AntV X6 **边 · 箭头**，展示 Kaiyang 内置的 4 种端点箭头样式（`none`、`triangle`、`vee`、`circle`），支持同时独立配置起点箭头 `arrowSource` 与终点箭头 `arrowTarget`，并可在运行时实时切换组合效果。

## 在线演示

切换下方标签页可对比 **原生无框架（`@kaiyangjs/canvas`）** 与 **Vue 3（`@kaiyangjs/vue`）** 两种实现。原生版本不依赖 Vue，可直接复用进 React `useEffect`、Svelte 等框架。

::: demo-tabs sync="framework"
@tab 原生无框架（@kaiyangjs/canvas）
<demo vue="EdgeArrowsCanvasDemo.vue" title="edge-arrows（@kaiyangjs/canvas）" description="不依赖 @kaiyangjs/vue：通过 createTopoCanvas 命令式挂载。" />

@tab Vue 3（@kaiyangjs/vue）
<demo
  vue="EdgeArrowsDemo.vue"
  title="边端点箭头与双向组合"
  description="点击上方下拉框或快捷预设，实时切换画布连线的起点（arrowSource）与终点（arrowTarget）箭头样式。"
/>
:::

## 关键能力说明

- **双向独立控制**：通过边的 `style.arrowSource` 与 `style.arrowTarget` 分别指定起止端标记，轻松表达单向依赖、双向同步或无向物理连接。
- **内置标准箭头**：内置无箭头（`none`）、实心三角（`triangle`）、燕尾箭头（`vee`）与圆形端点（`circle`），自动继承连线颜色与缩放比例。
- **实时响应式更新**：修改箭头配置后画布即时重绘，适用于协议类型切换或链路方向标注场景。
