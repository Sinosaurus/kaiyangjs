# 分组双色样式与原子增量追加

**适用场景**：面向分层网络域、业务微隔离和安全域看板，需要为分组的**标题区**与**主体剩余区**配置不同背景色、分隔线与边框样式，并希望在**已有画布上一次性原子追加新的分组、节点与连线**，且不对原有布局产生破坏。

## 在线演示

切换下方标签页可对比 **原生无框架（`@kaiyangjs/canvas`）** 与 **Vue 3（`@kaiyangjs/vue`）** 两种实现。

::: demo-tabs sync="framework"
@tab 原生无框架（@kaiyangjs/canvas）
<demo vue="GroupStyleAndIncrementalCanvasDemo.vue" title="group-style-and-incremental（@kaiyangjs/canvas）" description="不依赖 @kaiyangjs/vue：通过 createTopoCanvas 命令式挂载。" />

@tab Vue 3（@kaiyangjs/vue）
<demo
  vue="GroupStyleAndIncrementalDemo.vue"
  title="分组双色背景自定义与 graph.applyPatch 原子增量追加"
  description="点击上方双色预设或拾色器实时调整标题背景、主体背景与边框；点击“原子增量追加分组/节点/边”在右侧空闲区追加新分组与成员，原有节点 0 位移。"
/>
:::

## 1. 分组标题区与主体区双色自定义样式

在 `GroupRecord.attrs`（或嵌套于 `attrs.style` / `attrs.titleStyle`）中配置，Canvas2D、WebGL2 与零 DOM SVG 导出均通过 `@kaiyangjs/scene` 的 `parseGroupBoxStyle` 同构渲染：

```ts
attrs: {
  headerFill: '#0284c7',                 // 标题区域背景色
  bodyFill: 'rgba(14, 165, 233, 0.08)',  // 主体剩余区域背景色
  headerColor: '#ffffff',                // 标题文字颜色
  headerDivider: '#0284c7',              // 可选：标题与主体间分隔线颜色（传 false 关闭）
  borderColor: '#0284c7',                // 外框描边颜色
  borderWidth: 1.8,                      // 外框描边宽度
  borderStyle: 'solid',                  // 'solid' | 'dashed' | 'dotted'（配置 headerFill 时默认升级为 solid）
  borderRadius: 10,                      // 外框圆角
}
```

> 提示：同样适用于 `top` / `bottom` / `left` / `right` 四向停靠标题条，并自动按外框圆角裁剪填充。

## 2. 单事务原子增量追加（`graph.applyPatch`）

扩展后的 `GraphPatch` 支持在**同一个原子事务**里按 `removeGroups → upsertGroups → upsertNodes → upsertEdges → positions / groupFrames` 顺序执行：

```ts
engine.execute('graph.applyPatch', {
  upsertGroups: [
    {
      id: 'grp-inc-1',
      parentId: null,
      label: '增量分组-1',
      type: 'default-group',
      attrs: {
        headerFill: '#059669',
        bodyFill: 'rgba(16, 185, 129, 0.08)',
        borderColor: '#059669',
        borderStyle: 'solid',
        borderRadius: 10,
      },
      expandPolicy: { mode: 'manual', expandPx: 480, collapsePx: 320, manualStickiness: 'ancestor-collapse' },
      aggregateEdges: 'merge-by-type',
      emptyPolicy: 'keep',
    },
  ],
  upsertNodes: [{ id: 'gsi-inc-1-a', type: 'device-card', label: '新增节点-1A', groupId: 'grp-inc-1', attrs: {} }],
  upsertEdges: [
    { id: 'e-gsi-inc-1', type: 'physical-link', source: 'gsi-app', target: 'gsi-inc-1-a', directed: true, attrs: {} },
  ],
  // 仅写入指定节点坐标，画布上其余已有节点保持 0 位移
  positions: {
    'gsi-inc-1-a': [650, 130],
  },
  // 可选：同时设置空分组或自定义分组的手动框体
  groupFrames: {},
  attrsMerge: 'deep-merge',
  cascade: 'remove-edges',
});
```

移除分组时默认 `keepGroupChildren: true`，会自动将成员节点与子分组提升至父级且不改变其坐标：

```ts
engine.execute('graph.applyPatch', {
  removeGroups: ['grp-inc-1'],
  keepGroupChildren: true,
  attrsMerge: 'deep-merge',
  cascade: 'remove-edges',
});
```
