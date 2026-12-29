# 自定义端口锚点与连线动态重连

**适用场景**：在网络设备面板、交换机端口接线图或工作流多输入/多输出节点场景下，需要明确声明节点的物理端口（`PortRecord`）、让连线精准贴合指定端口位置，并支持故障倒换时的编程式重连（`edge.reconnect`）与画布拖拽重连。

## 在线演示

切换下方标签页可对比 **原生无框架（`@kaiyangjs/canvas`）** 与 **Vue 3（`@kaiyangjs/vue`）** 两种实现。原生版本不依赖 Vue，可直接复用进 React `useEffect`、Svelte 等框架。

::: demo-tabs sync="framework"
@tab 原生无框架（@kaiyangjs/canvas）
<demo vue="PortsAndReconnectCanvasDemo.vue" title="ports-and-reconnect（@kaiyangjs/canvas）" description="不依赖 @kaiyangjs/vue：通过 createTopoCanvas 命令式挂载。" />

@tab Vue 3（@kaiyangjs/vue）
<demo vue="PortsReconnectDemo.vue" title="端口定义、归一化锚点与主备故障倒换重连" description="点击按钮切换核心链路出口端口（Eth0/1 ↔ Eth0/2）、一键执行主备库重连或新增冗余端口链路；也可以直接选中任意连线后拖动端点圆柄在画布上手动重连。" />
:::

## 核心知识点

- **声明节点端口（`NodeRecord.ports`）**：通过 `{ id, side: 'left' | 'right' | 'top' | 'bottom', offset, label }` 定义端口位置，并借助微内核 `ctx.renderLayers.register({ stage: 'afterNodes', ... })` 在节点边框精确渲染端口圆点与标签。
- **精确端口锚点（`sourceAnchor` / `targetAnchor`）**：在 `route.set` 中指定相对节点中心的归一化坐标 `[-0.5, 0.5]`，让正交折线从端口中心精准进出。
- **编程式动态重连（`edge.reconnect`）**：调用 `engine.execute('edge.reconnect', { edgeId, end: 'target', nodeId, port })` 即可一键完成主备倒换，并自动进入历史撤销栈。
