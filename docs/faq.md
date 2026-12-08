# 常见问题

## 编辑器高度异常

默认 `height` 为 `100%`。父容器必须有明确高度，或显式设置：

```vue
<AgileEditor height="100vh" />
```

## 配置修改后仍显示旧状态

检查对应 `editorKey` 的 localStorage：

```text
agile-editor:<editorKey>:document
agile-editor:<editorKey>:layout
agile-editor:<editorKey>:theme
```

主题、语言和皮肤还可能使用全局缓存。

## 保存没有成功提示

确认：

1. `onSave` 是 `async` 函数。
2. 成功时返回非空字符串或带 `status` 的对象。
3. 失败时没有吞掉异常。
4. 只读模式不会执行保存。

## 上传后刷新图片失效

`onFileUpload` 必须返回持久可访问 URL。不要保存 `blob:` 临时地址。

## 注册扩展后没有工具栏按钮

`extensions` 只负责文档能力，不负责工具栏。添加按钮有两种方式：

- 业务项目使用 `toolbar_*` 插槽。
- 本仓库源码修改 `classic.vue` 和 `ribbon.vue`。

参见 [菜单扩展](./menu-extension.md)。

## 自定义扩展导入时报找不到模块

业务项目不能使用仓库内部的 `@/extensions/...` 路径。应从 npm 包或业务自己的模块导入。

## 新增菜单只在一种工具栏出现

内置菜单需要同时检查：

- `src/components/toolbar/classic.vue`
- `src/components/toolbar/ribbon.vue`

业务项目使用 `toolbar_*` 插槽时，需要确认对应菜单已启用。

## 图标不显示

检查：

- SVG 文件是否位于 `src/assets/icons/`。
- `ico` / `name` 是否与文件名一致。
- sprite symbol 是否为 `agile-icon-<name>`。

## 配置修改后没有生效

检查：

1. 配置是否位于正确的顶层 key。
2. 数组是否采用整体替换。
3. 节点自身属性是否覆盖全局属性。
4. `setOptions()` 后是否涉及 schema 变化。

## 扩展数组更新后节点没有注册

Tiptap schema 在编辑器创建时生成。修改 `options.extensions` 后需要重新创建编辑器或刷新页面。

## 导出 HTML 独立打开时样式缺失

需要加载：

```js
import '@agilehub/agile-editor/style'
```

Web 布局还需要在外层容器设置与编辑器相同的最大宽度、内边距和 `box-sizing`。

## 公式或播放器资源缺失

- 确认加载编辑器样式。
- 允许公式 PNG/SVG Data URL。
- 离线播放器需要配置自托管图标和空白视频。
- PlantUML 需要配置可访问、允许跨域的服务。

## Markdown 内容没有完整解析

`enableMarkdown` 控制输入和粘贴规则，不等于完整 Markdown 文档解析器。`contentTransform()` 只会把普通文本按行转换为段落。
