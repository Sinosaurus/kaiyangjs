# 上下文右键菜单、悬浮工具栏与鹰眼缩略图

**适用场景**：构建完整企业级拓扑编辑器时，通常需要在画布之上叠加自定义悬浮工具栏（撤销/重做/缩放）、右下角实时鹰眼缩略图，以及**按右键命中目标精准过滤**的上下文菜单（点节点只显示节点操作，点连线只显示路由操作，点空白画布支持就地新建节点）。

## 在线演示

切换下方标签页可对比 **原生无框架（`@kaiyangjs/canvas`）** 与 **Vue 3（`@kaiyangjs/vue`）** 两种实现。原生版本不依赖 Vue，可直接复用进 React `useEffect`、Svelte 等框架。

::: demo-tabs sync="framework"
@tab 原生无框架（@kaiyangjs/canvas）
<demo vue="ContextMenuAndOverlayCanvasDemo.vue" title="context-menu-and-overlay（@kaiyangjs/canvas）" description="不依赖 @kaiyangjs/vue：通过 createTopoCanvas 命令式挂载。" />

@tab Vue 3（@kaiyangjs/vue）
<demo vue="ContextMenuOverlayDemo.vue" title="上下文敏感右键菜单 + #overlay 工具栏 + Minimap 鹰眼" description="右键点击节点、连线、分组或空白画布体验不同上下文菜单；点击右下角鹰眼缩略图任意位置可快速跳转主画布视口。" />
:::

## 核心知识点

- **上下文敏感右键菜单**：监听 `<TopoView @contextmenu="{ target, world, screen }" />`，根据 `target.kind`（`node` / `edge` / `group` / `canvas`）仅渲染当前对象支持的操作，避免出现大量置灰或不可点击的无效项。
- **批量选中节点右键**：在批量选中 ≥2 个节点时，右键**已选节点或画布空白处**均可保留多选并弹出批量处理菜单（批量着色、批量复制含内部连线、对齐/分布/子图重排、编组/移入分组、置顶置底、批量隐藏/删除）。
- **`#overlay` 自定义 HUD 插槽**：插槽默认 `pointer-events: none` 不阻挡画布拖拽，悬浮工具栏、鹰眼与右键菜单只需在自身容器加上 `pointer-events: auto` 即可无缝叠放。
- **零 DOM 鹰眼导航（`@kaiyangjs/plugin-minimap`）**：调用 `computeMinimapProjection(...)` 将全图节点与当前视口等比映射到小尺寸 SVG，点击缩略图时通过 `minimapPointToCamera(...)` 反向换算坐标并调用 `topoRef.setCamera(...)` 跳转。
