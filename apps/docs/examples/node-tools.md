# 节点工具（悬浮工具条与缩放手柄）

对标 AntV X6 **节点 · 节点工具（Node Tools）**，演示如何在选中节点时动态展示贴合节点包围框的悬浮工具条，提供行内重命名、快速克隆、层级置顶（`setZOrder`）、删除以及 8 方向包围框拖拽缩放能力。

## 在线演示

切换下方标签页可对比 **原生无框架（`@kaiyangjs/canvas`）** 与 **Vue 3（`@kaiyangjs/vue`）** 两种实现。原生版本不依赖 Vue，可直接复用进 React `useEffect`、Svelte 等框架。

::: demo-tabs sync="framework"
@tab 原生无框架（@kaiyangjs/canvas）
<demo vue="NodeToolsCanvasDemo.vue" title="node-tools（@kaiyangjs/canvas）" description="不依赖 @kaiyangjs/vue：通过 createTopoCanvas 命令式挂载。" />

@tab Vue 3（@kaiyangjs/vue）
<demo
  vue="NodeToolsDemo.vue"
  title="节点悬浮工具条与交互控制"
  description="点击任意节点激活上方悬浮工具条，体验行内改名、克隆节点、置顶层级与删除操作；拖动节点四周手柄可直接调整尺寸。"
/>
:::

## 关键能力说明

- **视口坐标联动**：监听 `selection:change` 与 `viewport:change`，将 Vue 悬浮工具条精准定位在选中节点正上方，随画布平移缩放实时跟随。
- **常用快捷动作**：内置行内编辑名称、克隆节点并偏移落点、调用 `element.setZOrder` 调整叠放顺序以及一键删除。
- **包围框缩放**：选中节点后直接拖拽 8 方向控制柄实时调整节点宽高，自动记录到撤销/重做历史栈。
