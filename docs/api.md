# 组件方法与事件

通过 `<AgileEditor ref="editorRef">` 获取组件实例。涉及文档或编辑命令的方法应在 `created` 事件后调用。

```vue
<AgileEditor ref="editorRef" v-bind="options" @created="ready = true" />
```

```ts
const html = editorRef.value.getHTML()
const editor = editorRef.value.useEditor()
editor.chain().focus().toggleBold().run()
```

## 内容方法

| 方法                               | 参数                         | 返回值             | 说明                             |
| ---------------------------------- | ---------------------------- | ------------------ | -------------------------------- |
| `getHTML()`                        | 无                           | `string`           | 获取整篇 HTML                    |
| `getJSON()`                        | 无                           | `JSONContent`      | 获取 Tiptap JSON                 |
| `getText()`                        | 无                           | `string`           | 获取全文纯文本                   |
| `serializeHTML()`                  | 无                           | `string`           | 同步序列化全文，不保存、不写缓存 |
| `getContent(format)`               | `'html' \| 'json' \| 'text'` | 对应格式内容       | 按格式获取全文                   |
| `setContent(content, options?)`    | HTML、JSON 或纯文本          | `boolean`          | 替换整篇文档                     |
| `insertContent(content, options?)` | HTML、JSON 或纯文本          | `boolean`          | 在当前位置插入内容               |
| `getVanillaHTML()`                 | 无                           | `string`           | 移除编辑控件后的页面 HTML        |
| `getImage(format)`                 | 图片格式                     | Promise / 图片结果 | 导出当前页面图片                 |

`getHTML()`、`getJSON()`、`getText()` 都针对整篇文档。读取选区请使用 `getSelectionText()` 或 `getSelectionNode()`。

`serializeHTML()` 不调用保存回调，也不会把文档标记为已保存。大文档频繁调用会有同步计算开销。

## 选区方法

| 方法                 | 参数 | 说明                 |
| -------------------- | ---- | -------------------- |
| `getSelectionText()` | 无   | 获取当前选区纯文本   |
| `getSelectionNode()` | 无   | 获取当前选区节点信息 |

需要更复杂的选区数据时，可从 Tiptap Editor 读取：

```ts
const editor = editorRef.value.useEditor()
const { from, to } = editor.state.selection
const slice = editor.state.doc.slice(from, to)
```

## 预览文字笔记

> 完整接入流程、事件字段和示例见 [划线选择与笔记事件说明](./text-note-selection.md)。

进入 `preview: true` 后，用户完成任意选区都会触发通用的 `text-select` 事件，跨段落选区同样会触发，业务端据此决定显示复制、翻译、搜索、笔记等操作，也可以直接使用导出的 `AgileTextSelectionMenu`，详见 [选区弹框菜单](./text-selection-menu.md)。事件参数同时提供选区覆盖的语义块 `blocks`。每个段落会向外查找最近的 `data-type` 语义容器，找到后立即停止，避免继续取得 `tableWrapper` 等无关包装；始终没有找到时回退到最外层带 `id` 的元素，仍没有则使用段落自身。结果按文档顺序去重，每项包含块级元素标签 `tag`、整个语义元素的完整文本 `text`（包含组件内未选中的内容）、元素 `id`、`className` 以及全部 `data-type` / `data-type-*` 属性 `dataTypeAttributes`。文字笔记默认关闭，设置 `textNote.enabled: true` 后，单段选区会在事件中附带 `anchor`，需要笔记表单时再接入独立导出的 `AgileTextNoteForm`。

```ts
const options = {
  preview: true,
  textNote: {
    enabled: true,
    maxSelectionLength: 120,
    notes: [],
  },
}
```

`textNote.maxSelectionLength` 默认是 `120`，必须是正整数。超过该值的选区仍会触发 `text-select`，但不带 `anchor`；编辑器不再自动弹出提示。

| 方法                  | 参数         | 说明                       |
| --------------------- | ------------ | -------------------------- |
| `getTextNotes()`      | 无           | 返回当前笔记摘要列表（不含 `content`） |
| `setTextNotes(notes)` | `TextNoteSummary[] 或 TextNote[]` | 替换笔记并立即重建预览划线；列表可省略 `content` |

笔记位置使用 ProseMirror 文档位置，不使用像素坐标。`anchor.exact` 保存选中文字，`anchor.blockId` 保存选区所在文本块的节点 id，`anchor.blockStart` 和 `anchor.blockEnd` 保存选区在该文本块内的字符偏移，`anchor.prefix` 和 `anchor.suffix` 用于重复文字消歧。恢复时先按 `blockId` 找到文本块，偏移位置的文字仍等于 `exact` 就直接还原，前面其他段落或组件增删不会影响定位；偏移失效时在块内按原文和前后文查找，并用原偏移就近选择重复文字；节点 id 失效时再校验 `from/to`，最后回退到全文唯一匹配。只有能够唯一确定位置时才回显。

列表接口可以只返回 `TextNoteSummary`（不含 `content`），点击笔记后再按 `uniqCode` 查询完整内容。

`setTextNotes()` 会重建全部装饰，重复调用不会修改正文，也不会写入撤销历史。业务端保存失败后可以传回上一版数组恢复页面状态。

### 独立笔记表单

`AgileTextNoteForm` 只负责表单交互，不持有笔记列表，也不调用业务接口。

```vue
<AgileTextNoteForm
  v-model:visible="textNoteFormVisible"
  :selection="textNoteSelection"
  :note="editingTextNote"
  :loading="textNoteSaving"
  @save="saveTextNote"
  @delete="deleteTextNote"
/>
```

| Prop             | 类型                             | 默认值       | 说明                                 |
| ---------------- | -------------------------------- | ------------ | ------------------------------------ |
| `visible`        | `boolean`                        | `false`      | 是否显示表单，支持 `v-model:visible` |
| `selection`      | `TextNoteSelection \| null`      | `null`       | 选区锚点和屏幕定位坐标               |
| `note`           | `TextNote \| null`               | `null`       | 已有笔记；建议传详情接口返回的完整内容 |
| `loading`        | `boolean`                        | `false`      | 保存或删除请求进行中                 |
| `maxLength`      | `number`                         | `2000`       | 笔记内容字符上限                     |
| `lineTypes`      | `TextNoteLineType[]`             | 五种内置线型 | 可显示的划线类型                     |
| `standardColors` | `string[]`                       | 10 个标准色  | 表单显示的标准划线颜色               |
| `onFileUpload`   | `TextNoteFileUploadHandler`      | 无           | 图片和视频上传处理器                 |
| `onFileDelete`   | `TextNoteFileDeleteHandler`      | 无           | 清理未被最终笔记引用的媒体资源       |
| `teleport`       | `string \| HTMLElement \| false` | `'body'`     | 表单挂载位置                         |
| `zIndex`         | `number`                         | `7000`       | 表单层级，删除确认框自动使用 `+20`   |
| `closeOnOutside` | `boolean`                        | `true`       | 点击外部是否关闭                     |
| `closeOnEscape`  | `boolean`                        | `true`       | Esc 是否关闭                         |
| `confirmDelete`  | `boolean`                        | `true`       | 删除前是否显示确认框                 |
| `autofocus`      | `boolean`                        | `true`       | 打开后是否聚焦内容输入框             |
| `defaultMode`    | `'read' \| 'edit'`               | `'read'`     | 已有笔记默认阅读态；新建笔记始终编辑 |
| `centered`       | `boolean`                        | `false`      | 在阅读区域内居中展示，移动端预览使用 |
| `theme`          | `'clear' \| 'warm' \| 'sky' \| 'bean' \| 'dark'` | `'clear'` | 阅读主题配色，随阅读背景同步切换 |
| `boundarySelector` | `string \| string[]`           | `''`         | 弹框限制区域选择器；数组时取交集     |

| 事件             | 参数             | 说明                       |
| ---------------- | ---------------- | -------------------------- |
| `update:visible` | `boolean`        | 请求显示或关闭表单         |
| `save`           | `{ mode, note }` | 提交新建或更新，不自动关闭 |
| `delete`         | `{ uniqCode, note }` | 请求删除已有笔记       |
| `cancel`         | 无               | 用户取消编辑               |

已有笔记默认展示阅读态：弹框 header 是划线文字，右侧提供编辑和删除图标。点击编辑切换为编辑表单；点击删除先弹确认框，确认后才触发 `delete`。业务端收到 `delete` 后调用删除接口，成功时用剩余笔记调用 `setTextNotes()`，页面划线会同时移除。

业务端收到 `save` 后调用接口。更新成功时用服务端返回值更新 `note` prop 并保持 `visible` 为 `true`，表单会自动回到阅读态并展示最新内容；新建成功时更新笔记数组后关闭表单。接口失败时保留编辑态和输入内容。编辑器划线只在调用 `setTextNotes()` 后变化。

标准色默认使用 `TEXT_NOTE_STANDARD_COLORS`，提交结果写入 `TextNote.color`。表单末尾的彩色调色盘按钮会打开完整颜色面板，支持选择标准色以外的颜色。

气泡注释等挂载到 `body` 的弹层可通过以下 CSS 变量跟随阅读主题：`--agile-reading-surface`、`--agile-reading-border`、`--agile-reading-text`、`--agile-reading-text-secondary`、`--agile-reading-hover`。

笔记正文使用受限富文本编辑器，支持常用文字格式、颜色、高亮、字号、公式、图片和视频。保存时 `TextNote.content` 是 HTML 字符串。重新打开或刷新回显时，同一套 Tiptap 扩展会解析该 HTML，并保留允许的节点和标记。

## 保存与只读

| 方法                              | 参数      | 说明                                       |
| --------------------------------- | --------- | ------------------------------------------ |
| `saveContent(showMessage = true)` | `boolean` | 调用业务侧 `onSave`；只读模式不保存        |
| `setReadOnly(readOnly = true)`    | `boolean` | 动态切换只读状态                           |
| `setPreview(preview = true)`      | `boolean` | 动态切换内容预览模式，自动只读并隐藏工具栏 |

保存回调参数和返回值见 [完整配置](./configuration.md#保存文档)。

## 预览指引

预览模式下可调用 `pointToElement()` 将虚拟鼠标移动到指定 `id` 的元素上，并高亮该元素。段落、标题、表格、图片等文档节点会自动生成并维护 `id`，可直接使用 `getHTML()` 输出中的 `id`。

建议在 `created` 事件之后或 `setContent()` 完成后再调用，确保目标节点已经渲染；目标不存在时返回 `false`。

| 方法 | 参数 | 返回值 | 说明 |
| --- | --- | --- | --- |
| `pointToElement(elementId, options?)` | `string`、`PreviewPointOptions` | `Promise<boolean>` | 滚动到目标并把虚拟鼠标移到元素中心，同时高亮；找不到元素返回 `false` |
| `clearPointer()` | 无 | 无 | 立即隐藏虚拟鼠标和高亮 |

```ts
await editorRef.value.pointToElement('para-1a2b3c', {
  duration: 650, // 移动时长（毫秒），0 表示直接定位
  hold: 2600, // 到达后停留时长（毫秒），0 表示保持到下一次调用
  scrollIntoView: true, // 目标不在视口时自动居中滚动
  highlight: true, // 是否高亮目标元素
  padding: 4, // 高亮框相对元素的外扩像素
  offsetX: 0, // 指针落点相对元素中心的水平偏移
  offsetY: 0, // 指针落点相对元素中心的垂直偏移
})

editorRef.value.clearPointer()
```

指针与高亮位于编辑器容器内，滚动时高亮框会跟随目标元素。`hold` 到期后自动淡出，也可以通过 `clearPointer()` 主动清除。独立预览页可直接使用导出的 `AgilePreviewPointer` 组件，将其放在 `position: relative` 的预览容器内，通过 ref 调用 `pointTo()`。

## 配置与主题

| 方法                | 参数                          | 说明                   |
| ------------------- | ----------------------------- | ---------------------- |
| `getOptions()`      | 无                            | 获取当前配置           |
| `setOptions(value)` | 配置对象                      | 更新配置               |
| `setLocale(lang)`   | `'zh-CN' \| 'en-US'`          | 切换语言，可能刷新页面 |
| `setTheme(theme)`   | `'light' \| 'dark' \| 'auto'` | 切换主题               |
| `setSkin(skin)`     | `'default' \| 'modern'`       | 切换皮肤               |

`setOptions()` 适合修改文本、页面和普通业务配置。更新 `extensions` 数组不会动态重建 Tiptap schema，新增扩展需要重新创建编辑器或刷新页面。

## 页面与布局

| 方法                | 参数              | 说明                           |
| ------------------- | ----------------- | ------------------------------ |
| `getPage()`         | 无                | 获取当前页面状态               |
| `setPage(params)`   | 页面参数          | 更新布局、宽度、边距和页面尺寸 |
| `setLayout(layout)` | `'web' \| 'page'` | 切换布局                       |
| `print()`           | 无                | 打印                           |

```ts
editorRef.value.setPage({
  layout: 'web',
  maxWidth: 1200,
  margin: {
    left: 40,
    right: 40,
  },
})
```

## 书签

Word 导入的书签会保留为 `<a id="...">`，编辑器内部创建的书签会渲染为
`<bookmark bookmarkName="...">`。下面这些方法同时支持两种形式。

编辑器界面可在“插入 → 插入书签”中新增备注书签。点击编辑区中的书签会显示
备注、编辑和删除操作；备注型书签删除时会同时移除备注文字，导入书签或普通
定位书签删除时只移除标记，原正文保留。

书签正文不可直接在编辑区输入、删除、剪切或修改格式。所有变更必须通过书签
编辑弹窗、书签删除按钮或对应的组件 API 完成。

| 方法                   | 参数     | 返回值                                                  | 说明                     |
| ---------------------- | -------- | ------------------------------------------------------- | ------------------------ |
| `getAllBookmarks()`    | 无       | `{ bookmarkRowId, bookmarkRowName, bookmarkRowText }[]` | 获取文档中的去重书签列表 |
| `focusBookmark(name)`  | 书签名称 | `boolean`                                               | 滚动到书签并移动光标     |
| `setBookmark(name)`    | 书签名称 | `boolean`                                               | 为当前选区添加书签       |
| `deleteBookmark(name)` | 书签名称 | `boolean`                                               | 删除书签标记，保留原文字 |

```ts
const bookmarks = editorRef.value.getAllBookmarks()

// 例如 DOCX 中的书签名可能是 bookmark-_Toc16808
editorRef.value.focusBookmark(bookmarks[0].bookmarkRowName)
```

`bookmarkRowText` 是用于导航展示的可读文字。DOCX 导入书签会返回对应章节标题，
例如 `第一章　养老金融的兴起与发展`。

需要在编辑区显示书签标记时设置：

```ts
const options = {
  page: {
    showBookmark: true,
  },
}
```

`showBookmark` 只控制编辑器书签标记的显示。DOCX 导入的锚点包含章节正文，
其文字不会因关闭该选项而隐藏。

## Tiptap 实例

| 方法          | 返回值          | 说明                                           |
| ------------- | --------------- | ---------------------------------------------- |
| `useEditor()` | Tiptap `Editor` | 可直接调用 `commands`、`chain()`、`isActive()` |
| `getEditor()` | `Ref<Editor>`   | 返回装着 Editor 的 Vue ref                     |

```ts
const editor = editorRef.value.useEditor()
editor.chain().focus().setTextSelection(1).run()
```

业务页面不能通过 `inject('editor')` 获取子组件提供的实例，应使用 `created` 事件或组件方法。

## 全屏与重置

| 方法                 | 参数      | 说明                   |
| -------------------- | --------- | ---------------------- |
| `toggleFullscreen()` | 无        | 切换编辑器全屏         |
| `reset(silent?)`     | `boolean` | 清理本地缓存并刷新页面 |

`reset()` 会影响当前站点下同 `editorKey` 的缓存，应谨慎调用。

## 事件

| 事件                  | 参数                      | 说明               |
| --------------------- | ------------------------- | ------------------ |
| `created`             | `{ editor }`              | 编辑器创建完成     |
| `changed`             | `{ editor }`              | 文档内容变化       |
| `changed:selection`   | `{ editor }`              | 选区变化           |
| `changed:transaction` | `{ editor, transaction }` | 每次事务变化       |
| `focus`               | `{ editor, event }`       | 获得焦点           |
| `blur`                | `{ editor, event }`       | 失去焦点           |
| `saved`               | 无                        | 保存流程成功       |
| `changed:menu`        | `string`                  | 当前菜单变化       |
| `changed:theme`       | `string`                  | 主题变化           |
| `changed:skin`        | `string`                  | 皮肤变化           |
| `changed:pageScroll`  | `PageScrollPayload`       | 编辑/预览态页面滚动，默认不启用 |
| `text-select`         | `TextSelectionPayload` | 任意选区完成，业务端分发操作 |
| `text-note-click`     | `{ note, rect, pointer }` | 点击已有文字笔记   |
| `changed:textNotes`   | `TextNote[]`              | 笔记列表变化       |
| `node-click`          | `PreviewNodeClickPayload` | 预览态点击组件，需开启 `previewNodeEvent` |
| `node-action`         | `PreviewNodeActionPayload` | 预览态打开/播放动作，需开启 `previewNodeEvent` |

### 预览态节点事件参数

`node-click` 和 `node-action` 仅在 `preview: true` 且 `previewNodeEvent: true` 时触发，默认关闭。监听器绑定在编辑器根节点，
使用事件委托，文档中的节点数量不会增加监听器数量。

预览时点击气泡注释会触发 `node-click`，其中 `type` 为 `bubble-tip`，`nodeType` 为 `bubbleNote`，`pos` 为被点击注释片段的起点。

`PreviewNodeType` 当前包含：`image`、`image-text`、`video`、`audio`、`smart-sheet`、`attachment`、`courseware`、`gallery`、`timeline`、`iframe`、`text-box`、`details`、`columns`、`callout`、`highlight-code`、`table`、`inline-formula`、`block-formula`、`page-break`、`bookmark-anchor`、`footnote-reference`、`footnote`、`footnotes`。

列表项、表格行/单元格、折叠块标题/内容等结构型子节点不属于组件点击事件的范围，不会触发 `node-click`/`node-action`。分割线上的 `data-type` 表示线型（如 `single`/`double`），也不属于组件类型。书签标记本身是 Mark，不参与节点事件；书签锚点、脚注引用和脚注列表会作为节点触发 `node-click`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `type` | `PreviewNodeType` | 组件类型，取值见下方列表 |
| `nodeType` | `string` | Tiptap 节点名，如 `image`、`inlineImage`、`smartSheet`、`file` |
| `id` | `string \| null` | 节点业务 id；没有 id 时为 `null` |
| `name` | `string?` | 文件名或表格名 |
| `title` | `string?` | 标题 |
| `src` | `string?` | 图片、视频、音频地址 |
| `url` | `string?` | 附件、表格地址 |
| `pos` | `number \| null` | 节点在文档中的位置；无法解析时为 `null` |
| `attrs` | `Record<string, any>` | 节点完整属性浅拷贝；`gallery`/`timeline` 等列表型节点可能较大 |
| `dataAttributes` | `Record<string, string>` | 节点根元素到点击目标路径上的全部 `data-*` 属性 |
| `action` | `PreviewNodeAction` | `node-action` 独有：`open-viewer`、`open-preview`、`play`、`pause`、`ended` |
| `currentTime` | `number?` | 媒体当前播放位置，单位秒 |
| `duration` | `number?` | 媒体总时长，单位秒 |
| `playDuration` | `number?` | 本次播放实际经过的毫秒数，`pause`/`ended` 时提供 |

`attrs` 是 Tiptap 节点属性的浅拷贝；`dataAttributes` 会从节点根元素到实际点击目标逐层收集 `data-*`，
因此既包含节点级的 `data-type`、`data-track-*`，也包含点击到的子元素上的 `data-preview-src`、`data-courseware-id` 等属性。

智能表格和课件的 `attrs.data` 只保存文件元数据（`url`、`name`、`title`、`size` 等），不包含 xlsx/pdf 文件内容；除非 `onFileUpload` 返回的是 data URL，否则体积很小。真正需要关注的是 `gallery.images`、`timeline.data.items` 等列表型属性。

```ts
{
  type: 'image',
  nodeType: 'image',
  id: 'img_123',
  pos: 12,
  attrs: {
    id: 'img_123',
    src: 'https://example.com/cover.png',
    width: 640,
    height: 360,
    previewType: 'image',
  },
  dataAttributes: {
    'data-type': 'image',
    'data-id': 'img_123',
    'data-preview': 'image',
    'data-preview-src': 'https://example.com/cover.png',
  },
}
```

行为对应：

- 图片/图文图片：点击图片区域触发 `node-click`，同时触发 `node-action` 的 `open-viewer`。
- 视频/音频：点击媒体触发 `node-click`；播放、暂停、结束触发 `node-action`。
- 电子表格：点击卡片主体或预览按钮触发 `node-click` 和 `open-viewer`；描述展开/收起不触发。
- 课件：点击课件卡片触发 `node-click`；点击全屏阅读按钮额外触发 `open-viewer`。
- 画廊：点击画廊图片触发 `node-click` 和 `open-viewer`；上一张/下一张按钮只触发 `node-click`。
- 时间轴：预览态点击时间轴触发 `node-click` 和 `open-viewer`。
- 附件：点击卡片主体触发 `node-click`；点击预览按钮额外触发 `open-preview`。
- 其余组件（网页嵌入、文本框、折叠块、分栏、提示按钮、高亮块、代码块、表格、公式、分页符、书签锚点、脚注引用/列表）：点击组件触发 `node-click`。

业务只需要埋点“点击”时可只监听 `node-click`；需要“打开查看器/预览/播放”语义时监听 `node-action`。
两个事件只在预览态触发，编辑态不会产生额外监听或事件。

```vue
<AgileEditor
  preview
  :preview-node-event="true"
  @node-click="handleNodeClick"
  @node-action="handleNodeAction"
/>
```

```ts
import type {
  PreviewNodeActionPayload,
  PreviewNodeClickPayload,
} from '@agilehub/agile-editor'

const handleNodeClick = (payload: PreviewNodeClickPayload) => {
  if (payload.type === 'image') {
    // 图片点击埋点
  }
}

const handleNodeAction = (payload: PreviewNodeActionPayload) => {
  if (payload.type === 'video' && payload.action === 'play') {
    // 视频开始播放埋点
  }
  if (payload.type === 'smart-sheet' && payload.action === 'open-viewer') {
    // 电子表格打开埋点
  }
}
```

### 选区事件参数

`text-select` 包含以下上下文字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `anchorPos` | `number` | 选区锚点位置；反向选择时可能大于 `headPos` |
| `headPos` | `number` | 选区焦点位置 |
| `source` | `'mouse' \| 'keyboard' \| 'touch' \| 'pen' \| 'programmatic'` | 选择来源 |
| `modifiers` | `{ shift, ctrl, alt, meta }` | 选择时按下的修饰键 |
| `headingPath` | `string[]` | 选区起点所在标题层级路径 |
| `overlappingNotes` | `TextNote[]` | 与选区重叠的已有笔记 |
| `overlapsExistingNote` | `boolean` | 选区是否与已有笔记存在重叠（包含选区包含笔记、笔记包含选区或部分重叠） |

以下字段不再单独返回：`from` / `to` 由 `anchorPos` / `headPos` 计算；`backward` 由 `anchorPos > headPos` 判断；`length` 由 `Array.from(text).length` 计算；`sectionTitle` 取 `headingPath` 最后一项；`existingNoteIds` 取 `overlappingNotes` 的 `uniqCode`。 `overlapsExistingNote` 在 `overlappingNotes` 非空时为 `true`，即任一笔记与选区发生重叠即可。

`blocks` 每项包含：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `tag` | `string` | 语义块元素标签 |
| `text` | `string` | 整个语义块的完整文本，包含未选中内容 |
| `id` | `string` | 元素 id |
| `className` | `string` | 元素 class 属性原文 |
| `dataTypeAttributes` | `Record<string, string>` | 全部 `data-type` / `data-type-*` 属性 |
| `fragments` | `TextSelectionFragment[]` | 按实际覆盖的段落分别返回选区片段 |

`fragments` 每项包含：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `selectedText` | `string` | 该段落内实际选中的文本 |
| `from` / `to` | `number` | 选区在该段落内的文档位置 |
| `startOffset` / `endOffset` | `number` | 选区在该段落文本中的字符偏移 |

完整事件声明以 [主组件](../src/components/index.vue) 的 `defineEmits` 为准。

### 页面滚动事件参数

`changed:pageScroll` 默认不启用。设置 `page.scroll.enabled: true` 后，
编辑态和预览态滚动时触发；`page.scroll.debounce` 默认 `500ms`，
设为 `0` 表示不防抖。事件参数包含：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `mode` | `'edit' \| 'preview'` | 触发滚动时的编辑器状态 |
| `event` | `Event` | 防抖后最近一次原生 scroll 事件 |
| `scrollTop` / `scrollLeft` | `number` | 当前滚动位置 |
| `scrollHeight` / `scrollWidth` | `number` | 滚动内容尺寸 |
| `clientHeight` / `clientWidth` | `number` | 滚动容器可视区域尺寸 |
| `scrollRangeY` | `number` | 纵向可滚动距离 |
| `progress` | `number` | 纵向滚动进度，范围 0–1 |
| `deltaX` / `deltaY` | `number` | 相对上一次事件的滚动位移 |
| `direction` | `'up' \| 'down' \| 'left' \| 'right' \| 'none'` | 本次滚动方向 |
| `wheel` | `PageScrollWheel \| null` | 最近一次鼠标滚轮参数；滚动条或键盘滚动时为 `null` |
| `visibleElements` | `PageScrollVisibleElement[]` | 当前视窗口中的顶层文档块 |
| `timestamp` | `number` | 事件生成时间戳 |

`visibleElements` 每项包含 `index`、`pos` / `from` / `to`、`nodeType`、`tag`、
`id`、`className`、`dataTypeAttributes`、`text`（最多 200 字）、`textLength`、
`rect`（相对滚动容器可视区域）、`visibleRatio` 和 `fullyVisible`。

```ts
const handlePageScroll = (payload: PageScrollPayload) => {
  const firstVisible = payload.visibleElements[0]
  console.log(payload.mode, payload.scrollTop, firstVisible?.id)
}
```

## 常见调用场景

### 读取全文

```ts
const html = editorRef.value.getHTML()
const json = editorRef.value.getJSON()
```

### 替换内容

```ts
editorRef.value.setContent('<h1>新文档</h1><p>正文</p>')
```

### 在光标处插入

```ts
editorRef.value.insertContent('<p>插入的业务内容</p>')
```

### 调用 Tiptap 命令

```ts
const editor = editorRef.value.useEditor()
editor.chain().focus().insertContent('<p>业务内容</p>').run()
```
