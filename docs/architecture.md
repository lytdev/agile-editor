# 项目架构与数据流

## 目录结构

```text
.
├─ docs/                         使用与开发文档
├─ dev/                          本地示例
├─ src/
│  ├─ assets/                    SVG、图片、样式和主题变量
│  ├─ components/
│  │  ├─ index.ts                库公开导出与插件
│  │  ├─ index.vue               顶层状态、事件、方法和插槽
│  │  ├─ container/              页面、打印、搜索、目录、AI 面板
│  │  ├─ editor/                 Tiptap Editor 与 EditorContent
│  │  ├─ menus/
│  │  │  ├─ block/               段落旁快捷菜单
│  │  │  ├─ bubble/              选区与节点浮动菜单
│  │  │  └─ toolbar/             工具栏按钮
│  │  ├─ picker/                 公共选择器
│  │  ├─ statusbar/              底部状态栏
│  │  └─ toolbar/                classic / ribbon 布局
│  ├─ composables/               状态、国际化、弹窗、快捷键
│  ├─ extensions/                Tiptap 节点、标记和插件
│  ├─ locales/                   中英文语言文件
│  ├─ options/                   默认配置、props、校验规则
│  └─ utils/                     文件、选区、历史、序列化工具
├─ types/                        自动生成类型
├─ package.json
├─ tsconfig.json
└─ vite.config.ts
```

建议从以下顺序阅读源码：

1. `src/components/index.ts`
2. `src/components/index.vue`
3. `src/components/editor/index.vue`
4. `src/extensions/index.ts`
5. 具体菜单或扩展目录

## 核心职责

| 模块 | 职责 |
| --- | --- |
| `components/index.vue` | 配置、页面、全屏、保存、历史、公开方法和插槽 |
| `components/editor/index.vue` | 创建 Tiptap Editor、注册扩展、监听更新 |
| `extensions/index.ts` | 组装内置扩展和业务扩展 |
| `options/schema.ts` | 配置校验与合并 |
| `components/toolbar/` | 工具栏布局和菜单插槽 |
| `components/menus/` | 按钮、弹窗和命令触发 |
| `components/container/` | 页面和外围功能面板 |

## 状态与依赖注入

主组件建立并 `provide` 以下共享状态：

- `options`
- `editor`
- `page`
- `container`
- `historyRecords`
- `uploadFileMap`
- 其他编辑器和界面状态

菜单、编辑区域和容器通过 `inject()` 获取，不通过 props 逐层传递。

编辑器创建顺序：

```text
合并配置
  → 建立共享状态
  → getDefaultExtensions()
  → 合并 options.extensions
  → new Editor()
  → emit('created')
```

## 内容更新流程

```text
菜单/业务命令
  → Tiptap transaction
  → ProseMirror 更新文档和选区
  → 编辑区域同步内部状态
  → 组件发出 changed 事件
  → 手动保存或按配置自动保存
```

## 本地持久化

`useState()` 基于 VueUse `useStorage`，常用键：

```text
agile-editor:<editorKey>:document
agile-editor:<editorKey>:recent
agile-editor:<editorKey>:toolbar
agile-editor:<editorKey>:theme
agile-editor:<editorKey>:skin
agile-editor:<editorKey>:layout
```

主题、语言和皮肤还可能使用全局键。不同文档应使用不同的 `editorKey`。

本地缓存不等于业务保存。需要跨设备持久化时仍应实现 `onSave`。

## Composables

| 文件 | 主要能力 |
| --- | --- |
| `state.ts` | 持久化状态 |
| `i18n.ts` | 翻译和多语言字段 |
| `dialog.ts` | Alert、Confirm、Message |
| `hotkeys.ts` | 快捷键注册和清理 |
| `popup.ts` | 弹窗显隐 |
| `copy.ts` | 复制与反馈 |
| `select.ts` | 控制选择器挂载时机 |
| `isEmpty.ts` | 判断编辑器是否为空 |

## 样式约定

- DOM/CSS 类名前缀：`agile-`
- CSS 变量前缀：`--agile-`
- SVG symbol：`agile-icon-<name>`
- TDesign 模板标签仍为 `<t-button>`，运行时 CSS 前缀为 `agile`

业务项目覆盖组件内部样式时使用 Vue `:deep()`。

## 相关文档

- [本地开发](./development.md)
- [二次开发指南](./SECONDARY_DEVELOPMENT.md)
- [菜单扩展](./menu-extension.md)
