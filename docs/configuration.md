# 编辑器和阅读器配置参数

适用于通过 `<AgileEditor v-bind="options" />` 接入编辑器，以及通过 `preview: true` 接入阅读器。两种模式共用同一组组件参数。本文列出公开顶层字段、嵌套字段、默认值、单位及接入注意事项。

默认值以 [默认配置](../src/options/config/index.ts) 为准，合法值和合并规则见 [配置校验](../src/options/schema.ts)。阅读器示例见 [dev/preview.vue](../dev/preview.vue)。

## 编辑器与阅读器接入

`v-bind="options"` 会把对象中的顶层字段展开为组件 props。阅读器使用同一个 `AgileEditor` 组件，并设置 `preview: true`。

```vue
<script setup lang="ts">
import { AgileEditor } from '@agilehub/agile-editor'
import '@agilehub/agile-editor/style'

const editorOptions = {
  editorKey: 'article-edit-001',
  height: '100vh',
  document: { title: '产品说明', content: '<p>正文</p>' },
  async onSave(content, page, document) {
    // 在这里调用业务保存接口，持久化 content.json 或 content.html。
    return { status: 'success', message: '保存成功' }
  },
}

const readerOptions = {
  editorKey: 'article-read-001',
  height: '100vh',
  preview: true,
  document: { title: '产品说明', content: '<p>正文</p>' },
  toolbar: { showSaveLabel: false, menus: ['base'] },
  page: { layouts: ['web', 'page'] },
}
</script>

<template>
  <AgileEditor v-bind="editorOptions" />
  <AgileEditor v-bind="readerOptions" />
</template>
```

示例保存回调仅演示返回格式，业务接入时需要补上服务端请求。每个实例使用独立的 `editorKey`。正文由业务端通过 `document.content` 加载，通过 `onSave` 保存，当前实现不会把正文写入 localStorage。

阅读器的 `preview: true` 会开启只读及阅读布局。只设置 `document.readOnly: true` 会限制编辑操作，阅读器布局请通过 `preview` 开启。开发示例外层的宽度、设备、标注及工具栏控件由 `dev/preview.vue` 管理，其 URL 参数和局部变量属于示例页接口。

## 参数目录

- [基础参数](#基础参数)
- [内容预览](#内容预览)
- [文档参数](#文档参数)
- [工具栏参数](#工具栏参数)
- [页面布局](#页面布局)
- [页面和水印字段](#页面和水印字段)
- [字典字段](#字典字段)
- [气泡注释内容限制](#气泡注释内容限制)
- [高亮块素材与模板](#高亮块素材与模板)
- [图表及外部嵌入](#图表及外部嵌入)
- [模板及扩展](#模板及扩展)
- [文件与业务回调](#文件与业务回调)
- [配置更新注意事项](#配置更新注意事项)

## 配置来源与优先级

配置优先级由高到低：

1. `<AgileEditor>` 组件 props。
2. `app.use(useAgileEditor, options)` 提供的全局配置。
3. [默认配置](../src/options/config/index.ts)。

组件在初始化时校验配置，未知字段或不合法的值可能导致初始化失败。配置校验和合并规则位于 [schema.ts](../src/options/schema.ts)。数组通常采用整体替换，不会自动追加内置项。

```vue
<AgileEditor
  editor-key="article-001"
  height="100vh"
  :document="document"
  :toolbar="toolbar"
/>
```

也可以使用对象展开：

```vue
<AgileEditor v-bind="options" />
```

不要写成 `:options="options"`，组件接收的是展开后的顶层属性。

## 基础参数

| 参数                | 默认值 / 类型                                            | 说明                                             |
| ------------------- | -------------------------------------------------------- | ------------------------------------------------ |
| `editorKey`         | `'default'`                                              | 用户偏好和文档状态的存储隔离键，正文由业务端保存 |
| `locale`            | `'zh-CN'`                                                | `'zh-CN'` 或 `'en-US'`                           |
| `theme`             | `'light'`                                                | `'light'`、`'dark'`、`'auto'`                    |
| `skin`              | `'default'`                                              | `'default'` 或 `'modern'`                        |
| `height`            | `'100%'`                                                 | 父容器必须具有明确高度                           |
| `preview`           | `false`                                                  | 内容预览模式，自动只读并隐藏编辑工具栏           |
| `previewNodeEvent` | `false`                                                 | 预览态节点事件开关，默认关闭；开启后才绑定 `node-click`/`node-action` |
| `fullscreenZIndex`  | `10`                                                     | 全屏层级                                         |
| `dicts`             | 内置字典                                                 | 字体、颜色、字号、页面预设等                     |
| `toolbar`           | 对象                                                     | 工具栏模式、菜单和操作区                         |
| `page`              | 对象                                                     | 页面布局和内容区域尺寸                           |
| `document`          | 对象                                                     | 初始内容、只读、自动保存等                       |
| `file`              | 对象                                                     | MIME、大小限制和预览规则                         |
| `extensions`        | 数组                                                     | 业务项目追加的 Tiptap 扩展                       |
| `disableExtensions` | 数组                                                     | 禁用内置扩展或功能入口                           |
| `templates`         | 数组                                                     | 文档模板                                         |
| `webPages`          | 数组                                                     | 嵌入网页预设                                     |
| `user` / `users`    | 对象 / 数组                                              | 用户与协作用户                                   |
| `translations`      | 对象                                                     | 自定义翻译                                       |
| `plantUml`          | 对象                                                     | PlantUML 服务配置                                |
| `diagrams`          | 对象                                                     | 绘图配置                                         |
| `echarts`           | 对象                                                     | 图表配置                                         |
| `bubbleNote`        | 内置图标和内容限制                                       | 气泡注释图标、字数、图片和公式上限               |
| `textNote`          | `{ enabled: false, maxSelectionLength: 120, notes: [] }` | 预览文字笔记开关、选区上限和回显数据             |
| `callout`           | 内置素材和模板                                           | 高亮块背景、边框、色板及模板                     |
| `formatting`        | 对象                                                     | 一键排版开关、默认模板和模板列表                 |
| `shareUrl`          | `location.href`                                          | 分享入口链接                                     |
| `onSave`            | 默认拒绝保存                                             | 业务保存回调，需自行实现                         |
| `onFileUpload`      | 默认拒绝上传                                             | 业务文件上传回调，需自行实现                     |
| `onFileDelete`      | 默认输出提示                                             | 文件删除通知回调                                 |

## 内容预览

通过顶层 `preview` 属性可以直接进入预览状态：

```vue
<AgileEditor :preview="true" :document="{ content: html }" />
```

开启后会自动：

- 设置编辑器为只读。
- 添加预览模式布局。
- 隐藏开始、插入、表格、工具等编辑工具栏。
- 保留阅读态气泡注释等只读交互。

运行时可通过组件方法切换：

```ts
editorRef.value.setPreview(true)
editorRef.value.setPreview(false)
```

业务端不需要再手动修改 `getPage().preview.enabled`。

预览参数和编辑态工具配置是分开的。编辑态需要隐藏部分辅助功能时，仍通过
`document` 和 `page` 配置：

```ts
const editorOptions = {
  preview: false,
  document: {
    autofocus: false,
    enableBubbleMenu: false,
    enableBlockMenu: false,
  },
  page: {
    showBookmark: false,
    showBreakMarks: false,
    showLineNumber: false,
    showToc: false,
    showAI: false,
  },
}
```

这些配置只描述编辑态。`preview: true` 时编辑器会在内部派生预览状态并临时隐藏
相关工具，但不会修改上述业务配置；调用 `setPreview(false)` 后会按原配置恢复。
因此进入预览时只需要：

```vue
<AgileEditor :preview="true" :document="{ content: html }" />
```

## 预览文字笔记

`textNote` 让阅读态支持选中文字、填写笔记和回显划线。笔记是独立业务数据，不写入正文 HTML，也不进入撤销历史。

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

| 字段                 | 默认值  | 说明                                            |
| -------------------- | ------- | ----------------------------------------------- |
| `enabled`            | `false` | 是否启用预览文字笔记                            |
| `maxSelectionLength` | `120`   | 单次划线最多选择的 Unicode 字符数，必须为正整数 |
| `notes`              | `[]`    | 当前文档、当前用户的笔记数据，可在初始化时回显  |

单条笔记至少包含以下字段：

```ts
interface TextNote {
  /** 编辑器内部唯一标识：UUID 去掉连字符 */
  uniqCode: string
  /** 后端数据库 id；编辑器不读取 */
  id?: string | number
  anchor: {
    from: number
    to: number
    exact: string
    blockId?: string
    blockStart?: number
    blockEnd?: number
    prefix?: string
    suffix?: string
  }
  content: string // 富文本 HTML
  lineType: 'solid' | 'dashed' | 'dotted' | 'double' | 'wavy'
  color?: string
  [key: string]: unknown
}
```

`uniqCode` 由 UUID 去掉连字符生成，用于编辑器内部识别笔记；`id` 是后端数据库 id，可以保持数字类型，编辑器不读取。业务端可以在同一对象内加入 `documentVersion`、`userId`、`createdAt` 等扩展字段。`from`、`to` 是 ProseMirror 文档位置，`exact` 是选中文字，`blockId` 是选区所在文本块的节点 id，`blockStart`、`blockEnd` 是选区在文本块内的字符偏移，`prefix`、`suffix` 用于重复文字消歧。刷新后应等待正文加载完成，再通过 `setTextNotes()` 应用业务数据。

`color` 保存划线颜色。独立表单默认提供 10 个标准色，末尾的调色盘入口可以选择更多颜色。业务端保存时保留 `color`，并通过 `setTextNotes()` 回显。

`content` 是轻量富文本 HTML，支持文字格式、颜色、高亮、字号、公式、图片和视频。历史纯文本内容可以作为段落打开，再次保存后转为 HTML。图片和视频需要持久化地址，业务端通过 `AgileTextNoteForm` 的 `onFileUpload` 接入上传服务。

编辑器选中文字后触发 `text-select`；单段且未超长时参数中包含 `anchor`，以及 `rect`、`blocks` 等选区信息；`blocks` 按文档顺序列出选区覆盖的语义块。每个段落向外查找最近的 `data-type` 语义容器，找到即停止，避免继续取得 `tableWrapper` 等无关包装；始终没有找到时回退到最外层带 `id` 的元素，仍没有则使用段落自身。同一容器只保留一项，每项包含块级元素标签 `tag`、整个语义元素的完整文本 `text`（包含组件内未选中的内容）、元素 `id`、`className` 以及全部 `data-type` / `data-type-*` 属性 `dataTypeAttributes`。选区事件同时提供 `anchorPos`、`headPos`、`source`、`modifiers`、`headingPath`、`overlappingNotes`、`overlapsExistingNote`；`from` / `to` 可由 `anchorPos` / `headPos` 计算，`backward` 可由 `anchorPos > headPos` 判断，`length` 可由 `Array.from(text).length` 计算；`blocks` 每项提供 `fragments`，`fragments` 按实际覆盖的段落分别提供 `selectedText`、`from`、`to`、`startOffset`、`endOffset`。业务端显式接入独立导出的 `AgileTextNoteForm`，或使用自己的表单；需要现成的复制、笔记、搜索等选区菜单时可使用 `AgileTextSelectionMenu`，详见 [选区弹框菜单](./text-selection-menu.md)。`rect` 只用于当前屏幕定位，后端保存 `anchor`、笔记内容、线型和颜色。

表单的 `save` 事件参数为 `{ mode, note }`。业务端完成接口后再调用 `setTextNotes(notes)` 更新划线，这样保存失败时表单可以继续保留并显示错误。表单 props 和事件见 [组件 API](./api.md#独立笔记表单)。

默认恢复规则是先校验原位置和原文，再按前后文唯一匹配。多处匹配或原文已删除时不绘制划线，避免把笔记标到错误位置。位置解析和业务数据的完整说明见 [组件 API](./api.md#预览文字笔记)。

## 气泡注释图标

业务端可通过 `bubbleNote.referenceIcons` 扩展内置图标。每个图标必须提供
`label`、`value`，并至少从 `svg`、`base64`、`url` 中选择一种来源，且只能选择一种：

```ts
const options = {
  bubbleNote: {
    referenceIcons: [
      {
        label: {
          zh_CN: '业务图标',
          en_US: 'Business Icon',
        },
        value: 'business-icon',
        url: 'https://example.com/icon.png',
      },
    ],
  },
}
```

`url` 支持 http/https 网络图片地址。保存文档时，解析后的实际图标地址会写入
`data-reference-icon-src`，刷新后不依赖业务端重新匹配图标定义。

## 文档参数

```js
const options = {
  document: {
    title: '产品说明',
    content: '<p>初始内容</p>',
    readOnly: false,
    enableMarkdown: true,
    characterLimit: 0,
    autoSave: {
      enabled: false,
      interval: 300000,
    },
  },
}
```

| 字段                | 说明                                |
| ------------------- | ----------------------------------- |
| `title`             | 文档标题                            |
| `content`           | 初始 HTML、JSON 或纯文本            |
| `readOnly`          | 是否只读                            |
| `autofocus`         | 是否自动聚焦                        |
| `enableMarkdown`    | 是否启用 Markdown 输入和粘贴规则    |
| `characterLimit`    | 字符上限，`0` 为不限制              |
| `autoSave.enabled`  | 是否定时保存                        |
| `autoSave.interval` | 自动保存间隔，单位毫秒              |
| `editorProps`       | 传给 Tiptap Editor 的 `editorProps` |
| `parseOptions`      | Tiptap 内容解析选项                 |

## 工具栏参数

```js
const options = {
  toolbar: {
    defaultMode: 'ribbon',
    menus: ['base', 'insert', 'table', 'tools', 'view'],
    showSaveLabel: true,
  },
}
```

- `defaultMode` 支持 `ribbon` 和 `classic`。
- `menus` 决定一级菜单及顺序，必须包含 `base`。
- 业务项目添加按钮时应使用已有菜单插槽，而不是直接修改 npm 包。

菜单扩展完整示例见 [菜单扩展](./menu-extension.md)。

## 保存文档

`onSave` 必须是 `async` 函数。

```ts
async onSave(content, page, document) {
  await saveToServer({
    content,
    page,
    document,
  })
  return {
    status: 'success',
    message: '保存成功',
    showMessage: true,
  }
}
```

| 参数       | 内容                   |
| ---------- | ---------------------- |
| `content`  | `{ html, json, text }` |
| `page`     | 当前页面配置           |
| `document` | 当前文档状态           |

返回值规则：

- 成功时返回非空字符串。
- 或返回 `{ status: 'success', message, showMessage }`。
- 失败时抛出异常，或返回 `{ status: 'error', message }`。
- 不要省略返回值，否则会视为保存失败。

默认只手动保存。设置 `document.autoSave.enabled: true` 后才会按 `interval` 定时保存。

## 文件上传

`onFileUpload` 必须是 `async` 函数，并返回持久可访问的地址。

```ts
async onFileUpload(file) {
  const form = new FormData()
  form.append('file', file)
  const response = await fetch('/api/files', {
    method: 'POST',
    body: form,
  })
  if (!response.ok) throw new Error('上传失败')
  const data = await response.json()
  return {
    id: data.id,
    url: data.url,
    name: file.name,
    type: file.type,
    size: file.size,
  }
}
```

图片、音频、视频、时间轴图片和 DOCX 导入资源会复用此回调。不要返回临时 `blob:` URL 作为持久化地址。

## 文件删除

```ts
onFileDelete(id, url, type) {
  // 按业务规则处理服务端文件
}
```

节点被删除时也会触发该回调。业务侧应结合引用关系决定是否真正删除服务端文件。

## 页面布局

页面尺寸统一使用 px。默认页面宽度为 A4 对应的 `1140px`，包含左右内边距。

```js
const options = {
  page: {
    layouts: ['web', 'page'],
    maxWidth: 960,
    defaultMargin: {
      top: 96,
      right: 128,
      bottom: 96,
      left: 128,
    },
  },
}
```

编辑器就绪后可动态修改：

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

自定义页面宽度预设：

```js
const options = {
  dicts: {
    pageSizes: [
      { label: 'A4', width: 1140, default: true },
      { label: 'B5', width: 960 },
      { label: '宽屏文章', width: 1200 },
    ],
  },
  page: {
    layouts: ['web'],
  },
}
```

`pageSizes` 是整体替换。至少提供一项带 `default: true` 的预设。

展示导出的 HTML 时，需要同时加载 `@agilehub/agile-editor/style`，并在外层容器设置与编辑器一致的 `max-width`、`padding` 和 `box-sizing: border-box`。

## 文档字段补充

下表与前面的文档参数合起来覆盖 `document` 的所有默认字段。

| 字段                | 默认值                           | 含义和注意事项                                             |
| ------------------- | -------------------------------- | ---------------------------------------------------------- |
| `title`             | `''`                             | 文档标题，与正文内容独立                                   |
| `content`           | `''`                             | 初始纯文本、HTML 或 Tiptap JSON，传对象时使用完整 doc 结构 |
| `placeholder`       | 中英文占位文案                   | 支持字符串或 `{ zh_CN, en_US }`                            |
| `structure`         | `'block+'`                       | 顶层节点内容表达式，须与已注册的节点兼容                   |
| `enableMarkdown`    | `true`                           | Markdown 输入和粘贴规则                                    |
| `enableBubbleMenu`  | `true`                           | 文字选区浮动菜单                                           |
| `enableBlockMenu`   | `true`                           | 块级快捷菜单                                               |
| `enableNodeId`      | `false`                          | 为指定节点生成唯一 ID                                      |
| `readOnly`          | `false`                          | 限制正文编辑，只读状态下不调用保存接口                     |
| `autofocus`         | `false`                          | 支持布尔值、`null`、`'start'`、`'end'`、`'all'` 或位置数字 |
| `characterLimit`    | `0`                              | 字符上限，0 为不限制                                       |
| `typographyRules`   | `{}`                             | Typography 扩展规则，按所安装版本的规则名配置              |
| `editorProps`       | `{}`                             | ProseMirror 视图事件及属性，自定义事件返回值会影响默认处理 |
| `parseOptions`      | `{ preserveWhitespace: 'full' }` | HTML 解析选项，改变空白处理会影响导入结果                  |
| `autoSave.enabled`  | `false`                          | 启用定时保存，需要实现 onSave                              |
| `autoSave.interval` | `300000`                         | 毫秒，默认 5 分钟，业务端应设置正数并考虑全文序列化开销    |

## 页面和水印字段

| page 字段                      | 默认值            | 含义和注意事项                                                                 |
| ------------------------------ | ----------------- | ------------------------------------------------------------------------------ |
| `layouts`                      | `['web', 'page']` | 可用布局，首项作为初始候选，已有布局偏好可能优先使用。至少提供一项             |
| `maxWidth`                     | `1140`            | px，包含内边距，校验范围 360–2560。未显式提供时取 dicts.pageSizes 的默认项宽度 |
| `defaultMargin.left` / `right` | 各 `128`          | 左右内边距，px，使用非负数                                                     |
| `defaultMargin.top` / `bottom` | 各 `96`           | 上下内边距，px，分页布局应留出有效正文空间                                     |
| `defaultOrientation`           | `'portrait'`      | 纵向 portrait 或横向 landscape                                                 |
| `defaultBackground`            | `'#fff'`          | 页面背景 CSS 颜色                                                              |
| `showBreakMarks`               | `true`            | 段落和换行辅助标记                                                             |
| `showLineNumber`               | `false`           | 行号                                                                           |
| `showBookmark`                 | `false`           | 书签标记                                                                       |
| `showToc`                      | `false`           | 目录                                                                           |
| `showAI`                       | `false`           | AI 面板入口，需另行对接业务服务                                                |
| `scroll`                       | `{ enabled: false, debounce: 500 }` | 页面滚动监听默认关闭；开启后防抖默认 500ms，`debounce: 0` 表示不防抖 |

预览模式会派生阅读态显示设置。页面宽度和边距还会经过页面尺寸校验，左右边距应小于可用页面宽度。动态设置请使用组件 `setPage()`，字段名对应运行时页面状态，例如 `margin`、`orientation`、`background`。调用签名见 [组件 API](./api.md)。

开启 `page.scroll.enabled: true` 后触发 `changed:pageScroll`，事件参数包含滚动位置、滚动方向、最近一次鼠标滚轮参数以及当前视窗口中的顶层文档块。详见 [组件 API](./api.md#页面滚动事件参数)。

| page.watermark 字段 | 默认值      | 含义                                              |
| ------------------- | ----------- | ------------------------------------------------- |
| `type`              | `'compact'` | 水印布局类型，compact 密集排列，spacious 稀疏排列 |
| `alpha`             | `0.2`       | 透明度，使用 0–1                                  |
| `fontColor`         | `'#000'`    | 文字颜色                                          |
| `fontSize`          | `16`        | 字号                                              |
| `fontFamily`        | `'SimSun'`  | 字体，终端需具备该字体                            |
| `fontWeight`        | `'normal'`  | 字重                                              |
| `text`              | `''`        | 水印文字，空字符串时不显示                        |

## 字典字段

`dicts` 默认使用内置字典，每个数组按字段整体替换。字段结构和完整预设见 [dicts.ts](../src/options/config/dicts.ts)。

| 字段          | 含义和结构                                                                                           |
| ------------- | ---------------------------------------------------------------------------------------------------- |
| `fonts`       | 字体列表，`{ label, value }`，value 为 CSS 字体名或 null。配置字体名后还需终端具备字体或加载字体资源 |
| `colors`      | CSS 颜色字符串数组                                                                                   |
| `lineHeights` | 行高选项，{ label, value }，value 为行高倍数                                                         |
| `symbols`     | 特殊符号分组，包含 label 和 items 字符串                                                             |
| `emojis`      | 表情字典，沿用内置数据结构                                                                           |
| `pageSizes`   | 页面宽度预设，`{ label, width, default? }`，width 单位 px，至少保留一个 default 为 true 的条目       |

`label` 等多语言字段使用 `zh_CN` / `en_US`，而界面 `locale` 使用 `zh-CN` / `en-US`。

## 气泡注释内容限制

| bubbleNote.content 字段 | 默认值     | 含义和约束                                                |
| ----------------------- | ---------- | --------------------------------------------------------- |
| `maxCharacters`         | `2000`     | 注释字符数上限，正整数                                    |
| `maxImages`             | `5`        | 图片数量上限，非负整数，0 禁用图片                        |
| `maxFormulas`           | `20`       | 公式数量上限，非负整数，0 禁用公式                        |
| `maxBytes`              | `41943040` | 内容序列化后的字节上限，至少 1024。内联 Base64 会增加体积 |

`bubbleNote.referenceIcons` 默认包含注释和引用链接图标。按 value 合并，同 value 的业务配置覆盖已有条目。每项必须有双语 label、非空 value，以及 svg、base64、url 中的一种来源。完整示例见前面的气泡注释图标章节。

## 高亮块素材与模板

`callout` 默认加载内置素材。业务条目按 id 追加，同 id 保留已有项。

| 字段           | 条目结构和含义                                                                             |
| -------------- | ------------------------------------------------------------------------------------------ |
| `backgrounds`  | 背景图片，包含非空 id、label、url                                                          |
| `borderImages` | 边框图片，包含非空 id、label、url，其他边框参数按素材定义填写                              |
| `palettes`     | 色板，包含 id、label、swatch 和 tokens 颜色映射                                            |
| `templates`    | 高亮块模板，包含 id、label、style，可带 description、previewTitle、icon、徽标和 imageStyle |

详细结构以 [素材配置](../src/options/config/callout-assets.ts) 和 [模板类型](../src/options/config/callout-templates.ts) 为准。资源地址须在阅读器环境下可访问。

## 图表及外部嵌入

| 字段                       | 默认值                         | 含义和注意事项                                                                    |
| -------------------------- | ------------------------------ | --------------------------------------------------------------------------------- |
| `echarts.mode`             | `1`                            | 预留数字配置，当前源码未发现业务消费入口                                          |
| `echarts.renderImage`      | `false`                        | 预留图片渲染开关，当前源码未发现业务消费入口                                      |
| `echarts.onCustomSettings` | 返回 null 的函数               | 预留自定义设置函数，当前源码未发现调用入口                                        |
| `webPages`                 | 内置服务列表                   | 每项包含 label、icon SVG 字符串、validate(url) 和 transformURL(url)。数组整体替换 |
| `plantUml.serverURL`       | `''`                           | PlantUML 服务地址，使用前需配置可访问服务                                         |
| `shareUrl`                 | 当前页面地址                   | 分享入口使用的 URL                                                                |
| `diagrams.domain`          | `'https://embed.diagrams.net'` | diagrams.net 嵌入服务域名                                                         |
| `diagrams.params`          | `{}`                           | 传给绘图服务的 URL 参数                                                           |

外部网页的 validate 应判断是否支持输入地址，transformURL 返回可嵌入的目标地址。实际显示还受目标网站 iframe 策略影响。

## 模板及扩展

| 字段                           | 默认值                     | 含义和注意事项                                                           |
| ------------------------------ | -------------------------- | ------------------------------------------------------------------------ |
| `templates`                    | `[]`                       | 插入正文的内容模板，每项至少有非空 title 和 content                      |
| `formatting.enabled`           | `true`                     | 一键排版功能开关                                                         |
| `formatting.defaultTemplateId` | `''`                       | 一键排版默认模板 ID                                                      |
| `formatting.templates`         | `[]`                       | 排版模板数组，配置样式规则，格式见 [排版模板](./FORMATTING_TEMPLATES.md) |
| `extensions`                   | `[]`                       | 追加 Tiptap 扩展，保持扩展名唯一、依赖完整                               |
| `disableExtensions`            | `[]`                       | 禁用内置扩展，使用中央注册表里的扩展名                                   |
| `user`                         | `{}`                       | 当前用户信息，具体字段由修订、批注等使用方读取                           |
| `users`                        | `[]`                       | 用户列表，每项有唯一 id 和非空 label                                     |
| `translations`                 | `{ en_US: {}, zh_CN: {} }` | 覆盖语言文案，按语言文件中的键结构填写                                   |

编辑器与阅读器应注册一致的业务节点和 mark，避免阅读器丢失无法识别的内容。初始化后修改扩展数组或 document.structure 需要重新创建实例以重建 schema。禁用扩展前应核对已有文档是否使用对应节点。

`toolbar.menus` 默认顺序为 base、insert、table、tools、view、review，还支持 extension 和 enhancement。数组必须包含 base。`toolbar.showSaveLabel` 默认 true，`toolbar.defaultMode` 默认 ribbon。已有工具栏偏好可能影响初始模式。

## 文件与业务回调

| file 字段          | 默认值                             | 含义和注意事项                                                      |
| ------------------ | ---------------------------------- | ------------------------------------------------------------------- |
| `allowedMimeTypes` | `[]`                               | 文件类型限制列表，具体插入入口还可能做图片、音频等专项检查          |
| `maxSize`          | `104857600`                        | 字节，默认 100 MiB                                                  |
| `preview`          | PDF 直接预览及 Office 在线预览规则 | 数组整体替换，每项包含 extensions 扩展名数组和含 {url} 占位符的 url |

`onSave(content, page, document)`、`onFileUpload(file)` 必须提供 async 函数。`onFileUpload` 使用返回含 id、url、name、type、size 的对象，可以兼容各上传入口。返回的 URL 需在文档重新加载及阅读器中持续可访问。`onFileDelete(id, url, type)` 接收删除通知，资源可能仍被其他文档引用，业务端自行处理引用关系。完整回调示例见前面的保存、上传和删除章节。

## 配置更新注意事项

配置按组件 props、插件全局配置、内置默认值的顺序确定优先级。嵌套对象按 schema 的字段规则合并，普通数组整体替换。例外包括 bubbleNote.referenceIcons 按 value 合并，以及 callout 的四类素材按 id 追加。formatting 使用浅层对象合并。

options 对象中的函数通过 Vue 绑定传入，JSON 序列化会丢失函数。前后端传输时保存文档内容和可序列化设置，在前端组装上传、保存等回调。

初始配置和运行时状态存在区别。用户偏好保存在 `agile-editor:<editorKey>:<key>` 中，布局、主题、工具栏等设置可能从缓存恢复。切换业务文档时可使用对应 editorKey 并重新挂载实例。正文更新可使用组件 `setContent()`，页面设置使用 `setPage()`，预览切换使用 `setPreview()`，详细参数见 [组件 API](./api.md)。

`AgileEditorOptions` 当前为 `Partial<typeof defaultOptions>`，只对顶层字段做 Partial。TypeScript 对嵌套对象的推断可能比运行时的部分字段合并更严格，接入时按导出类型和编译反馈填写。

## 相关文档

- [组件方法与事件](./api.md)
- [功能说明](./features.md)
- [常见问题](./faq.md)
