# 边辅助工具（拐点编辑、滑块与悬浮工具条）

对标 AntV X6 **边 · 辅助工具（Edge Tools）**，展示选中连线后的交互式辅助工具：手工拐点拖拽手柄、正交折线菱形中段滑块、起止端点拖拽重连，以及贴合连线中点的悬浮工具条（支持反转方向、重置拐点、删除连线）。

## 在线演示

切换下方标签页可对比 **原生无框架（`@kaiyangjs/canvas`）** 与 **Vue 3（`@kaiyangjs/vue`）** 两种实现。原生版本不依赖 Vue，可直接复用进 React `useEffect`、Svelte 等框架。

::: demo-tabs sync="framework"
@tab 原生无框架（@kaiyangjs/canvas）
<demo vue="EdgeToolsCanvasDemo.vue" title="edge-tools（@kaiyangjs/canvas）" description="不依赖 @kaiyangjs/vue：通过 createTopoCanvas 命令式挂载。" />

@tab Vue 3（@kaiyangjs/vue）
<demo
  vue="EdgeToolsDemo.vue"
  title="边拐点手柄、正交滑块与悬浮工具条"
  description="点击任意连线激活交互手柄与中点悬浮工具条；拖动手工拐点或正交菱形滑块自由塑形，也可一键反转方向或重置路径。"
/>
:::

## 关键能力说明

- **可视化路径塑形**：选中手工折线时展示可拖拽拐点手柄，选中正交折线时提供菱形滑块用于平移线段。双击正交 90° 连线会保持正交模式并就地生成 `viaPoint`，直线双击插入共线尖角拐点，切换样式与提交拖拽时均保留既有锚点、标签偏移与圆角，避免跳动。
- **端点重连**：拖动选中连线的起点或终点手柄，可将连线动态改接到其他目标节点或端口。
- **悬浮快捷操作**：在连线中点上方悬浮操作栏，提供方向反转（互换起止节点）、清除手工拐点与删除边等高频能力。
