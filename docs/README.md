# Agile Editor 文档

README 只保留基础接入信息，本目录按使用场景组织详细文档。

## 推荐阅读顺序

1. [完整配置](./configuration.md)：查阅编辑器和阅读器 options 的字段、默认值、约束及业务回调。
2. [组件方法与事件](./api.md)：通过组件 `ref` 操作文档和监听状态。
3. [功能说明](./features.md)：了解 DOCX 导入、公式、播放器、图表和时间轴。`text-select` 场景可配合 [选区弹框菜单](./text-selection-menu.md) 使用。
4. [菜单扩展](./menu-extension.md)：在工具栏中添加自己的按钮。
5. [外部组件接入](./custom-components.md)：把业务弹窗、面板和 Vue 组件接入编辑器。

准备开发新的文档节点或发布插件时，再阅读 [二次开发指南](./SECONDARY_DEVELOPMENT.md)。

## 文档索引

| 文档 | 适用场景 |
| --- | --- |
| [完整配置](./configuration.md) | 编辑器和阅读器 options 字段、默认值、约束、保存和上传 |
| [组件方法与事件](./api.md) | 方法签名、参数、事件和 Tiptap 实例 |
| [划线选择与笔记事件](./text-note-selection.md) | 划线配置、事件参数、`blocks`/`fragments` 和接入示例 |
| [选区弹框菜单](./text-selection-menu.md) | 选中文字后的操作菜单、默认项和图标扩展 |
| [功能说明](./features.md) | DOCX、公式、播放器、图表、时间轴和排版 |
| [菜单扩展](./menu-extension.md) | 业务项目插槽按钮、源码菜单和一级菜单 |
| [外部组件接入](./custom-components.md) | 业务按钮、弹窗、面板、NodeView 和样式 |
| [二次开发指南](./SECONDARY_DEVELOPMENT.md) | 自定义 Tiptap 扩展和完整开发流程 |
| [本地开发](./development.md) | 环境、命令、构建和发布 |
| [架构与数据流](./architecture.md) | 目录结构、依赖注入、状态和缓存 |
| [一键排版模板](./FORMATTING_TEMPLATES.md) | 模板 JSON、样式规则和节点适配 |
| [一键排版业务沟通指南](./FORMATTING_TEMPLATE_BUSINESS_GUIDE.md) | 与业务编辑确认版式、参数、填写模板和验收清单 |
| [常见问题](./faq.md) | 配置、保存、上传、菜单和样式排查 |

## 选择扩展方式

| 目标 | 推荐方式 | 是否需要修改本仓库 |
| --- | --- | --- |
| 添加业务按钮 | `toolbar_*` 插槽 + 自己的 Vue 组件 | 否 |
| 打开业务弹窗或表单 | Vue 组件 + `created` 获取 Editor | 否 |
| 新增文档节点 | Tiptap Extension + NodeView | 业务扩展不需要；内置功能需要 |
| 修改内置菜单 | 修改 `classic.vue` 和 `ribbon.vue` | 是 |
| 新增一级工具栏菜单 | 修改配置、布局、语言和插槽 | 是 |

工具栏按钮负责界面和触发操作，Tiptap 扩展负责文档结构、命令和保存格式。注册扩展不会自动生成按钮，添加按钮也不会自动注册节点。
