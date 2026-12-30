# 更新日志

本文档记录 **Kaiyang（开阳）** 各版本的核心变更、性能优化与工程改进。

## v1.0.0-beta.3

**发布日期：** 2026-12-30

### 破坏性变更

- **视口坐标语义统一 (`feat!`)**：将 `ViewportState.x` / `ViewportState.y` 在协议、Core、Canvas、Vue、Adapter-X6、文档与测试中统一为**世界空间视口左上角** `(-tx / zoom, -ty / zoom)`，通过 `cameraToViewportXY` / `viewportToCameraXY` 保证跨包语义一致。

### 新特性

- **演练场双模态工作台（A 方案）**：拆分为**小屏中后端管理台**（可折叠左栏「资源 / 编排 / 编辑」+ 停靠式右检视栏 + 独立左下角图例）与**大屏可视化指挥中心**（`⌘⇧P` / `?shell=display`，含顶部 KPI、告警焦点卡、自动巡检、6 种星图预设与 4 Tab 全功能控制台抽屉）。
- **演练场视觉与交互升级**：新增自定义深浅色下拉组件 `UiSelect`，主色统一为商务风蓝，左上角接入正式 Kaiyang Logo，统一顶栏与侧栏图标尺寸，重做逐行 `<kbd>` 快捷键速查；默认节点统一为 `50×50` 圆形图标底标样式（无外框纯文字标签），并优化 `itnet-default`、`v3-capabilities`、`advanced-features` 场景间距与构图。
- **独立 Canvas 运行时解耦**：彻底拆分框架无关的 `@kaiyangjs/canvas` 运行时并补齐 1:1 Canvas 交互示例；新增 `atlas-mesh` 宏观星图预设与动态节点间距调节控件。
- **分组视觉包围盒增强**：将超出基础盒子的模板图元纳入分组视觉边界计算，避免展开框裁切节点或角标。

### 修复与质量

- 完成全仓代码审查 P0 / P1 问题三批修复并补齐回归测试（当前 **107 个测试文件 / 792 条用例**全绿）。
- 修复圆形图标底标节点主图元被 `templateDefaults.fill` 覆盖为灰底的问题，拆分为外状态环 + 内彩色圆盘 + 细高光内圈。
- 修复 `tsconfig` 零 DOM CI 路径映射与逆向 Vue 依赖检查，将 Vue 对齐测试移出 `@kaiyangjs/canvas`。

### 文档与工程化

- 文档站升级 `vitepress-theme-nova` 至 `0.1.9`，示例页整合为 Tab 对比视图；更新中英文单包 `@kaiyangjs/vue` 快速开始指南与 `topokit-skill` v1.2.0。
- 新增 `AGENTS.md` 协作规范，强制 LF 换行与提交前自动格式化；补充 `scripts/publish-packages.mjs`。
- `publish.yml` 补充默认非阻塞的 `github-release` job（预发布自动标 `--prerelease`），所有 `v*` tag 直发 `latest`。

---

## v1.0.0-beta.2

**发布日期：** 2026-12-27

### 变更与发布

- 优化单包安装体验：为 `@kaiyangjs/vue` 和 `@kaiyangjs/canvas` 补齐子路径导出与重导出，统一包作者与许可证元数据为 `Kaiyang Contributors` / `MIT`。
- 在 `.github/workflows/publish.yml` 新增基于 OIDC 的 `promote_latest_version` 手动工作流入口。

### 修复与文档

- 从 `.github/workflows/deploy-pages.yml` 移除 `v*` tag 触发条件，避免 GitHub Pages 环境保护规则拒签导致发版 CI 误报红灯。
- 修复文档站演练场链接与示例 TDZ 报错，移除 README 中的固定版本号硬编码。

---

## v1.0.0-beta.1

**发布日期：** 2026-12-26

### 变更与发布

- 将 npm 包 scope 统一重命名为 `@kaiyangjs/*`，仓库地址迁移至 `Sinosaurus/kaiyangjs`。
- 新增基于 Git tag 触发的 npm 自动发布工作流（`.github/workflows/publish.yml`），并同步 `pnpm-lock.yaml`。
- 更新中英文介绍视频并移除遗留 TopoKit 资源，清理用户可见文案中过时的 `v3` 标签。

### 修复

- 修复文档在子路径部署（如 GitHub Pages `/kaiyangjs/`）时，导航栏「演练场」链接重复拼接 `DOCS_BASE` 导致访问 `/kaiyangjs/kaiyangjs/playground/` 404 的问题。

### 文档

- 新增中英文更新日志页面（`/changelog`、`/en/changelog`）。

---

## v1.0.0-beta.0

**发布日期：** 2026-12-26

### 新特性

- **品牌升级**：正式启用 **Kaiyang（开阳）** 品牌，完成 16 个独立 ESM 包的预发布基线。
- **国际化文档与演练场**：完整支持简体中文与 English 切换，覆盖指南、API 参考、协议接入与 40+ 交互式示例，并新增战术标绘专题文档。
- **2.5D 视角与宏观星图**：新增 2.5D 等轴测投影视角切换、宏观星图（Macro Constellation）LOD 聚簇模式、节点/分组显隐语义与独立战术标绘插件（`@kaiyangjs/plugin-tactical-plot`）。
- **框架无关画布层**：从 Vue 适配层抽取框架无关的 `@kaiyangjs/canvas` 包，完善分层与复用能力。
- **API 增强**：新增 `view.remove` 接口与自动生成的 `topo-protocol.d.ts` 类型声明。

### 性能优化

- 优化 WebGL2 渲染链路（自适应边 LOD、收集器复用、跳过密集 L1 箭头），2000 节点 / 4000 边场景 p95 帧耗时降低约 51%。
- 优化 Canvas2D 渲染（跳过密集背景虚线），2000 节点 / 4000 边场景 p95 耗时降低约 77%。
- 消除小地图（Minimap）DOM 抖动并引入 LRU 缓存与引用计数清理机制。

### 质量与工程治理

- 新增 460+ 回归测试，拆分多个超长模块以保持代码库模块化与可维护性。
- 修复连线创建交互、子组件 scoped 样式丢失以及 DOM 包 tsconfig 检测与发布/树摇校验问题。
- 对齐 CI 门禁，启用 `import/no-cycle` 循环依赖检查、`oxfmt`、`lefthook`、`vitest` `isolate: false` 与真实浏览器 E2E 测试。
- 归档并清理 `poc-r1`，新增 GPU 基准测试脚本与演练场分包构建。

---

## 早期里程碑

- **2026-12-20**：上线 GitHub Pages 文档站与演练场联合部署工作流（`deploy-pages.yml`）；新增宏观星图 LOD 与气泡交互。
- **2026-12-18**：抽取独立的 `adapter-x6` 适配包；新增边动画、删除二次确认与节点 SVG 图标动态着色。
- **2026-12-16**：扩展流转动画体系，统一暗色主题命名为 `dark`；补齐对标 AntV X6 的示例与 API 文档，集成深浅主题同步、全屏示例与 `@vue/repl` 在线编辑。
- **2026-12-14**：升级至 Vite 8（Rolldown / Oxc）；支持分组下钻、嵌套拖拽、z-order、聚焦模式、边宽缩放与节点角标。
- **2026-12-13**：搭建基于 VitePress 2 与 `vitepress-theme-nova` 的文档站点，集成实时 `<demo>` 交互预览。
- **2026-12-12**：初始化 Monorepo 工作区与规范，落地零 DOM 微内核、场景拾取、多路由/异步布局、WebGL2/Canvas2D 渲染、SVG/PNG 导出、内置插件与万级节点压测套件。
