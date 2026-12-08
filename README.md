# Agile Editor

Agile Editor（npm 包名 `@agilehub/agile-editor`）是基于 Vue 3 和 Tiptap 3 的富文本编辑器，提供类似于 Microsoft Word 的在线编辑功能和浏览体验。它提供了强大的文档编辑能力和创作功能，支持富文本编辑、多种格式的节点插入、页面样式设置、文档导出与打印等功能。

本文只介绍安装、基础用法、配置参数、组件方法和事件。开发构建、功能细节、二次开发和问题排查请阅读 [文档导航](./docs/README.md)。

## 文档导航

| 文档                                                                 | 内容                                               |
| -------------------------------------------------------------------- | -------------------------------------------------- |
| [完整配置](./docs/configuration.md)                                  | 配置合并规则、页面布局、保存、上传和详细参数       |
| [组件方法与事件](./docs/api.md)                                      | 全部公开方法、参数、返回值和事件                   |
| [划线选择与笔记事件](./docs/text-note-selection.md)                  | 划线配置、事件参数、`blocks`/`fragments` 和接入示例 |
| [选区弹框菜单](./docs/text-selection-menu.md)                        | 选中文字后的操作菜单、默认项和图标扩展             |
| [功能说明](./docs/features.md)                                       | DOCX 导入、公式、播放器、图表、时间轴等功能        |
| [菜单扩展](./docs/menu-extension.md)                                 | 在业务项目中添加工具栏按钮，或在源码中增加内置菜单 |
| [外部组件接入](./docs/custom-components.md)                          | 插槽组件、业务按钮、弹窗、NodeView 和组件导出      |
| [二次开发](./docs/SECONDARY_DEVELOPMENT.md)                          | 完整插件开发、Tiptap 扩展、快捷键和验证流程        |
| [本地开发](./docs/development.md)                                    | 启动、构建、发布边界和常用命令                     |
| [架构与数据流](./docs/architecture.md)                               | 项目结构、依赖注入、状态和持久化                   |
| [一键排版模板](./docs/FORMATTING_TEMPLATES.md)                       | 模板 JSON、样式规则和自定义节点适配                |
| [一键排版业务沟通指南](./docs/FORMATTING_TEMPLATE_BUSINESS_GUIDE.md) | 与业务编辑确认版式、参数、需求填写和验收           |
| [常见问题](./docs/faq.md)                                            | 接入、保存、上传、菜单和样式问题排查               |

## 快速开始

### 安装

在已有的 Vue 3 项目中执行：

```bash
npm install @agilehub/agile-editor
```

### 最小示例

```vue
<template>
  <AgileEditor ref="editorRef" v-bind="options" />
</template>

<script setup>
import { ref } from 'vue'
import AgileEditor from '@agilehub/agile-editor'
import '@agilehub/agile-editor/style'

const editorRef = ref(null)

const options = {
  editorKey: 'my-document',
  height: '100vh',
  locale: 'zh-CN',
  document: {
    title: '我的文档',
    content: '<p>开始编辑文档</p>',
  },
  async onSave(content) {
    localStorage.setItem('my-document', content.html)
    return { status: 'success', message: '保存成功' }
  },
}
</script>
```

`v-bind="options"` 会把对象字段展开成组件属性。不要写成 `:options="options"`。

`editorKey` 用于隔离本地缓存。同一浏览器中编辑不同文档时，应为每篇文档使用不同的 `editorKey`。

当前组件依赖 `window`、`document`、`location` 和 `localStorage`，SSR 应用需要在客户端挂载。

### 全局注册

```js
import { createApp } from 'vue'
import { useAgileEditor } from '@agilehub/agile-editor'
import '@agilehub/agile-editor/style'
import App from './App.vue'

createApp(App)
  .use(useAgileEditor, {
    locale: 'zh-CN',
    theme: 'light',
  })
  .mount('#app')
```

局部导入和全局注册二选一即可。组件上的同名属性优先于全局默认配置。

## 独立预览工具栏

`AgilePreviewToolbar` 用于只读预览页面和弹框预览，提供倒计时、激光笔、缩放、画图标注、标注保存与工具栏显隐。它是一个独立组件，不依赖 `AgileEditor` 内部注入，但需要业务侧提供文档内容的 CSS 选择器作为绘制目标。

### 基础接入

```vue
<template>
  <div id="preview-workspace" class="preview-workspace">
    <article class="preview-document">
      <!-- 文档内容 -->
    </article>

    <AgilePreviewToolbar
      ref="previewToolbarRef"
      drawing-target="#preview-workspace .preview-document"
      attach="#preview-workspace"
      :visible="toolbarVisible"
      :layout="page.layout"
      :zoom-level="page.zoomLevel"
      :auto-width="page.autoWidth"
      v-model:laser-pointer="page.laserPointer"
      :on-annotations-save="saveAnnotations"
      @zoom-in="zoomIn"
      @zoom-out="zoomOut"
      @auto-width="toggleAutoWidth"
      @drawing-ready="restoreAnnotations"
      @hide="toolbarVisible = false"
    />
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import {
  AgilePreviewToolbar,
  type PreviewAnnotationSnapshot,
} from '@agilehub/agile-editor'
import '@agilehub/agile-editor/style'

const previewToolbarRef = ref()
const toolbarVisible = ref(true)
const page = reactive({
  layout: 'page',
  zoomLevel: 100,
  autoWidth: false,
  laserPointer: false,
})

function zoomIn() {
  page.zoomLevel = Math.min(page.zoomLevel + 10, 500)
  page.autoWidth = false
}

function zoomOut() {
  page.zoomLevel = Math.max(page.zoomLevel - 10, 20)
  page.autoWidth = false
}

function toggleAutoWidth() {
  page.autoWidth = !page.autoWidth
}

async function saveAnnotations(snapshot: PreviewAnnotationSnapshot) {
  await businessApi.saveAnnotations(snapshot)
}

async function restoreAnnotations() {
  const snapshot = await businessApi.loadAnnotations()
  previewToolbarRef.value?.restoreAnnotations(snapshot)
}
</script>
```

`drawing-target` 指向实际承载文档正文的元素，该元素应设置为 `position: relative`。标注使用相对正文的归一化坐标，因此滚动、缩放和窗口尺寸变化时会跟随文档内容。

### 工具栏状态

- `visible` 只控制工具栏显隐，隐藏工具栏不会清空已有标注。
- `layout="web"` 时隐藏缩放按钮。
- `laserPointer` 支持 `v-model:laser-pointer`。
- `drawingTarget` 未找到时，画图按钮自动禁用。
- 编辑器内置演示模式工具栏与独立预览工具栏不是同一个组件，退出演示模式仍使用编辑器自身工具栏。

### 画图标注

- 支持矩形、直线和自由轨迹。
- 矩形、直线支持实线、虚线、波浪线和 1–4px 四档线宽。
- 支持 TDesign 调色面板和系统预设颜色。
- 轨迹回到起点或与起始线段重合时自动闭合。
- 支持选择单条标注、删除选中、撤销、临时隐藏和清空全部。
- 隐藏标注只释放正文交互，不改变当前工具、选中项或标注数据。

### 标注保存与恢复

保存按钮会触发 `save-annotations` 事件，并调用 `onAnnotationsSave`。业务侧可选择事件或回调其中一种方式接入：

```vue
<AgilePreviewToolbar
  ref="previewToolbarRef"
  drawing-target=".preview-document"
  @drawing-ready="restoreAnnotations"
  @save-annotations="saveAnnotations"
/>
```

组件实例提供：

| 方法                                 | 说明                                  |
| ------------------------------------ | ------------------------------------- |
| `getAnnotations()`                   | 获取当前标注深拷贝                    |
| `serializeAnnotations()`             | 序列化为版本化 JSON                   |
| `setAnnotations(annotations)`        | 恢复或替换标注数组                    |
| `restoreAnnotations(snapshotOrJson)` | 校验并恢复保存快照                    |
| `clearAnnotations()`                 | 清空当前标注                          |
| `saveAnnotations()`                  | 触发保存流程，返回 `Promise<boolean>` |

保存快照格式：

```ts
interface PreviewAnnotationSnapshot {
  version: 1
  page?: {
    width: number
    margin: {
      left: number
      right: number
      top: number
      bottom: number
    }
  }
  annotations: PreviewAnnotation[]
}
```

通过 `page-settings` 传入当前页面宽度和边距后，保存快照会一并记录这些信息，供业务侧按原始页面尺寸回显标注。

标注面板数量右侧提供“恢复保存时的页面设置”按钮；当前页面与快照记录不一致时会触发 `restore-annotation-page` 事件。

完整 props、事件和事件示例见 [外部组件接入](./docs/custom-components.md#独立预览工具栏)。

## 预览指针指引

预览模式提供 `pointToElement()`，用于把虚拟鼠标移动到指定 `id` 的元素并高亮。常见场景是 AI 讲解、课程演示或文档导览：业务侧拿到节点 `id` 后调用接口，指针会先滚动目标到可视区域，再滑向元素中心并触发高亮和点击涟漪。

```ts
// 预览模式下的编辑器实例
await editorRef.value.pointToElement('para-1a2b3c', {
  duration: 650,
  hold: 2600,
  scrollIntoView: true,
})

editorRef.value.clearPointer()
```

`id` 可来自 `getHTML()` 输出，段落、标题、表格、图片等节点会自动生成并维护唯一 `id`。`hold` 为到达后的停留时长，传 `0` 可保持到下一次调用或 `clearPointer()`；`highlight`、`padding`、`offsetX`、`offsetY` 可分别控制高亮与指针落点。独立预览页也可以直接使用 `AgilePreviewPointer` 组件，将其放在 `position: relative` 的容器内并通过 ref 调用 `pointTo()`。

## 独立阅读设置面板

`AgileReadingSettings` 提供阅读背景、字号、页面宽度、页边距以及段落、行、字间距设置。组件负责面板交互、持久化和恢复默认，业务页面通过 `v-model` 或事件接收完整设置。

```vue
<template>
  <div class="reading-page">
    <article :class="readingClasses">...</article>

    <AgileReadingSettings
      v-model="readingSettings"
      storage-key="business:reading-settings"
      :steps="{ fontSize: 0.05, blockSpacing: 1, lineHeight: 0.05, letterSpacing: 0.2 }"
      @change="applyReadingSettings"
    />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import {
  AgileReadingSettings,
  readReadingSettings,
  type ReadingSettings,
} from '@agilehub/agile-editor'

const readingSettings = ref<ReadingSettings>(
  readReadingSettings('business:reading-settings') ?? {
    background: 'clear',
    fontScale: 1,
    blockSpacing: 2.5,
    lineHeight: 1.5,
    letterSpacing: 1.5,
    pageWidth: 'default',
    pageMargin: 'default',
  },
)

function applyReadingSettings(payload: { settings: ReadingSettings }) {
  // 把 settings 同步到阅读页面的字体、间距和页面尺寸。
}
</script>
```

组件对外提供 `update:modelValue`、`change`、`option-click`、`background-change`、`font-size-change`、`spacing-change`、`page-width-change`、`page-margin-change` 和 `reset` 事件。`change` 包含 `settings`、`previous`、`field`、`value` 和 `source`，可直接用于同步阅读页面样式或做业务埋点。详细参数和持久化工具见[外部组件接入](./docs/custom-components.md#独立阅读设置面板)。

## 预览文字笔记

> 完整接入流程、事件字段（含 `blocks` / `fragments`）和示例见 [划线选择与笔记事件说明](./docs/text-note-selection.md)。

进入 `preview: true` 后，用户完成任意选区都会触发通用的 `text-select` 事件，参数包含选中文字、文档位置、屏幕矩形、鼠标位置，以及选区覆盖的语义块 `blocks`（每个段落向外查找最近的 `data-type` 语义容器，找到即停止，避免继续取得 `tableWrapper` 等外层包装；始终没有找到时回退到最外层带 `id` 的元素，仍没有则使用段落自身。结果按文档顺序去重，每项包含块级元素标签 `tag`、整个语义元素的完整文本 `text`（包含组件内未选中的内容）、元素 `id`、`className` 以及全部 `data-type` / `data-type-*` 属性 `dataTypeAttributes`）。业务端可以据此提供复制、翻译、搜索、笔记等操作。`textNote.enabled` 控制笔记能力，开启后单段选区会附带 `anchor`，并可打开独立导出的 `AgileTextNoteForm`。跨段落选区同样会触发 `text-select`，`crossBlock` 为 `true` 且不带 `anchor`，编辑器不再弹出提示，后续处理由业务端决定。

```vue
<template>
  <AgileEditor
    ref="editorRef"
    :preview="true"
    :document="{ content: documentHtml }"
    :text-note="{ enabled: true, maxSelectionLength: 120 }"
    @text-select="handleTextSelect"
    @text-note-click="openExistingTextNote"
  />

  <AgileTextNoteForm
    v-model:visible="textNoteFormVisible"
    :selection="textNoteSelection"
    :note="editingTextNote"
    :loading="textNoteSaving"
    boundary-selector=".agile-page-content"
    @save="saveTextNote"
    @delete="deleteTextNote"
  />
</template>
```

```ts
import {
  AgileTextNoteForm,
  type TextNote,
  type TextNoteClickPayload,
  type TextNoteSummary,
  type TextNoteSavePayload,
  type TextNoteSelection,
  type TextSelectionPayload,
} from '@agilehub/agile-editor'

const textNoteFormVisible = ref(false)
const textNoteSelection = ref<TextNoteSelection | null>(null)
const editingTextNote = ref<TextNote | null>(null)
const textNoteSaving = ref(false)

function handleTextSelect(selection: TextSelectionPayload) {
  // 业务端菜单：复制、翻译、搜索等由这里分发。
  if (!selection.anchor) return
  openTextNoteForm({
    anchor: selection.anchor,
    rect: selection.rect,
    pointer: selection.pointer,
  })
}

function openTextNoteForm(selection: TextNoteSelection) {
  editingTextNote.value = null
  textNoteSelection.value = selection
  textNoteFormVisible.value = true
}

async function openExistingTextNote({
  note,
  rect,
  pointer,
}: TextNoteClickPayload) {
  // 列表接口通常只返回摘要，点击划线后再查询完整笔记。
  const detail = await getTextNoteDetail(note.uniqCode)
  editingTextNote.value = detail
  textNoteSelection.value = {
    anchor: detail.anchor ?? note.anchor,
    rect,
    pointer,
  }
  textNoteFormVisible.value = true
}

async function saveTextNote({ mode, note }: TextNoteSavePayload) {
  textNoteSaving.value = true
  const saved = await saveTextNoteToBackend(note)
  const current = editorRef.value?.getTextNotes() || []
  const nextNotes: TextNoteSummary[] =
    mode === 'create'
      ? [...current, saved]
      : current.map((item) =>
          item.uniqCode === note.uniqCode ? saved : item,
        )
  editorRef.value?.setTextNotes(nextNotes)
  if (mode === 'update') {
    // 更新成功后保持弹框打开，表单回到阅读态展示最新内容。
    editingTextNote.value = saved
  } else {
    textNoteFormVisible.value = false
  }
  textNoteSaving.value = false
}
```

刷新页面后，从后端加载当前文档、当前用户的笔记，并调用 `setTextNotes(notes)` 回显。列表接口可以只返回不含 `content` 的 `TextNoteSummary`，点击笔记后再按 `uniqCode` 查询完整内容。`uniqCode` 是编辑器内部标识，后端自增 `id` 不需要被编辑器读取。编辑器优先用锚点里的 `blockId` 和块内字符偏移定位，偏移失效时在块内按原文和前后文查找，节点 id 失效时才回退到文档位置和全文匹配。

`AgileEditor` 不再包含笔记表单。业务端根据 `text-select` 决定显示哪些操作，需要笔记时再接入 `AgileTextNoteForm`；单段且未超长时事件中会提供 `anchor`。点击已有划线时先请求笔记详情，表单默认展示阅读态，header 为划线文字并提供编辑、删除入口；删除需二次确认。所有保存和删除都在接口成功后调用 `setTextNotes(notes)` 更新或移除划线。

单次划线默认最多选择 120 个 Unicode 字符。可通过 `textNote.maxSelectionLength` 调整；超限选区仍会触发 `text-select`，但不带 `anchor`。

| 事件或方法            | 参数                                                         | 说明                       |
| --------------------- | ------------------------------------------------------------ | -------------------------- |
| `text-select`         | 见下方参数列表 | 任意选区完成，业务端分发操作 |
| `text-note-click`     | `{ note, rect, pointer }`                                    | 点击已有划线               |
| `setTextNotes(notes)` | `TextNoteSummary[] 或 TextNote[]`                            | 替换并立即回显笔记；列表可省略 `content` |
| `getTextNotes()`      | 无                                                           | 读取当前笔记摘要列表（不含 `content`） |

选区事件参数包含：

- 基础信息：`text`、`anchorPos`、`headPos`
- 来源信息：`source`、`modifiers`
- 几何与鼠标：`rect`、`pointer`、`crossBlock`
- 语义块：`blocks`，每项包含 `tag`、`text`、`id`、`className`、`dataTypeAttributes` 和 `fragments`；`fragments` 按实际覆盖的段落分别包含 `selectedText`、`from`、`to`、`startOffset`、`endOffset`
- 标题上下文：`headingPath`
- 笔记状态：`overlappingNotes`、`overlapsExistingNote`
- 笔记锚点：`anchor`（满足单段和长度限制时）
以下字段不再单独返回：`from` / `to` 由 `anchorPos` / `headPos` 计算；`backward` 由 `anchorPos > headPos` 判断；`length` 由 `Array.from(text).length` 计算；`sectionTitle` 取 `headingPath` 最后一项；`existingNoteIds` 取 `overlappingNotes` 的 `uniqCode`。 `overlapsExistingNote` 在 `overlappingNotes` 非空时为 `true`，即任一笔记与选区发生重叠即可。

`AgileTextNoteForm` 的 `@save` 参数为 `{ mode, note }`，`@delete` 参数为 `{ id, note }`。组件不会自动关闭或修改划线，业务端通过 `visible` 和 `loading` 控制提交状态。`boundary-selector` 用于指定文档内容区域，表单会优先按鼠标方向展开，并限制在该区域和视口内。

笔记内容使用轻量富文本编辑器，支持字体、字号、粗体、斜体、下划线、删除线、上下标、颜色、高亮、公式、图片、视频、音频和附件。`note.content` 保存为 HTML，刷新后由同一组受限扩展解析回显。媒体文件上传可通过表单的 `onFileUpload` 接入业务接口。

表单内置 10 个标准划线颜色，最后一项通过彩色调色盘图标打开更多颜色。颜色保存在 `note.color`，提交和刷新回显时与 `lineType` 一起传给编辑器。

## 独立富文本编辑器

`AgileRichTextEditor` 是给笔记表单、注释正文和业务临时输入场景使用的精简富文本组件。它独立创建 Tiptap 实例，不依赖 `AgileEditor` 的页面、分页和文档缓存。默认 `v-model` 保存 HTML 片段，节点和文字标记与主编辑器使用同一套格式，因此保存后的内容可以交给 `AgileEditor.setContent()` 继续编辑。

```vue
<AgileRichTextEditor
  v-model="form.content"
  :on-file-upload="uploadFile"
  :on-file-delete="deleteFile"
  :limits="{ maxCharacters: 2000, maxImages: 5 }"
  allow-video
  allow-audio
  allow-file
/>
```

| Prop                                                     | 说明                                                      |
| -------------------------------------------------------- | --------------------------------------------------------- |
| `modelValue`                                             | HTML；`output-format="json"` 时为 Tiptap JSON             |
| `outputFormat`                                           | `html`（默认）或 `json`                                   |
| `limits`                                                 | 字符、图片、公式和总字节上限                              |
| `allowImage` / `allowVideo` / `allowAudio` / `allowFile` | 控制插入入口；已有同类内容仍可回显                        |
| `allowFormula`                                           | 控制公式入口                                              |
| `allowDataUrlFallback`                                   | 未提供上传回调时是否回退为 Data URL；仅建议旧笔记场景开启 |
| `cleanupOnUnmount`                                       | 卸载时是否清理本次会话尚未提交的上传                      |
| `onFileUpload`                                           | 复用的上传回调，返回 `{ id?, url, name?, type?, size? }`  |
| `onFileDelete`                                           | 清理未引用资源时的通知回调                                |
| `extraExtensions`                                        | 追加业务 Tiptap 扩展                                      |

组件暴露 `focus()`、`getContent()`、`getHTML()`、`getJSON()`、`getValidation()`、`hasContent()`、`hasPendingUploads()`、`setContent()`、`clear()`、`commit()`、`uploadFile()` 和 `getEditor()`。精简编辑器不提供气泡注释创建入口，主编辑器的气泡注释功能保持不变。

## 配置参数

配置优先级由高到低为：

1. 组件 `props`
2. `app.use(useAgileEditor, options)` 提供的全局配置
3. 组件内置默认配置

常用顶层配置：

| 参数                | 类型 / 默认值                 | 说明                                        |
| ------------------- | ----------------------------- | ------------------------------------------- |
| `editorKey`         | `string`，`'default'`         | 编辑器实例和本地缓存的隔离键                |
| `locale`            | `'zh-CN' \| 'en-US'`          | 界面语言                                    |
| `theme`             | `'light' \| 'dark' \| 'auto'` | 主题模式                                    |
| `skin`              | `'default' \| 'modern'`       | 界面皮肤                                    |
| `height`            | `string`，`'100%'`            | 编辑器高度，父容器需要有明确高度            |
| `previewNodeEvent` | `boolean`，`false`          | 是否在预览态绑定 `node-click`/`node-action` |
| `toolbar`           | `object`                      | 工具栏模式、菜单列表和保存入口显示          |
| `textNote`          | `object`                      | 预览文字笔记开关和回显数据                  |
| `page`              | `object`                      | 页面布局、宽度、边距和分页配置              |
| `document`          | `object`                      | 初始内容、标题、只读、自动保存、Markdown 等 |
| `file`              | `object`                      | 文件 MIME 类型限制和最大体积                |
| `extensions`        | `Extension[]`                 | 业务项目追加的 Tiptap 扩展                  |
| `disableExtensions` | `string[]`                    | 禁用的内置扩展或功能入口                    |
| `templates`         | `Template[]`                  | 文档模板                                    |
| `webPages`          | `WebPage[]`                   | 嵌入网页预设                                |
| `plantUml`          | `object`                      | PlantUML 服务地址                           |
| `diagrams`          | `object`                      | 绘图相关配置                                |
| `echarts`           | `object`                      | 图表相关配置                                |
| `user` / `users`    | `object` / `object[]`         | 当前用户和协作用户信息                      |
| `translations`      | `object`                      | 业务侧自定义翻译                            |

常用嵌套参数：

| 参数                      | 说明                                               |
| ------------------------- | -------------------------------------------------- |
| `toolbar.defaultMode`     | `'ribbon'` 或 `'classic'`                          |
| `toolbar.menus`           | 菜单顺序，必须包含 `base`                          |
| `toolbar.showSaveLabel`   | 是否显示保存入口                                   |
| `document.title`          | 文档标题                                           |
| `document.content`        | 初始 HTML、JSON 或纯文本                           |
| `document.readOnly`       | 是否只读                                           |
| `document.enableMarkdown` | 是否启用 Markdown 输入和粘贴规则                   |
| `document.characterLimit` | 字符上限，`0` 表示不限制                           |
| `document.autoSave`       | `{ enabled, interval }`，间隔单位为毫秒            |
| `page.layouts`            | 可用布局，例如 `['web', 'page']`                   |
| `page.maxWidth`           | Web 内容最大宽度，单位 px                          |
| `page.defaultMargin`      | 内容内边距 `{ top, right, bottom, left }`，单位 px |
| `page.scroll`             | `{ enabled, debounce }`，默认关闭；防抖默认 `500ms`，`0` 表示不防抖 |

完整配置、合并规则和页面布局示例见 [完整配置文档](./docs/configuration.md)。

### 业务回调

| 回调           | 参数                      | 返回值                                            |
| -------------- | ------------------------- | ------------------------------------------------- |
| `onSave`       | `content, page, document` | 非空字符串，或 `{ status, message, showMessage }` |
| `onFileUpload` | `file: File`              | 建议返回 `{ id, url, name, type, size }`          |
| `onFileDelete` | `id, url, type`           | 无                                                |

`onSave` 和 `onFileUpload` 必须声明为 `async` 函数。保存和上传的完整示例见 [完整配置文档](./docs/configuration.md#保存文档)。

## 组件方法

组件方法应在 `created` 事件触发、`editorRef.value` 不为空后调用。

| 方法                               | 参数                          | 说明                                |
| ---------------------------------- | ----------------------------- | ----------------------------------- |
| `getHTML()`                        | 无                            | 获取整篇 HTML                       |
| `getJSON()`                        | 无                            | 获取 Tiptap JSON                    |
| `getText()`                        | 无                            | 获取全文纯文本                      |
| `serializeHTML()`                  | 无                            | 主动序列化全文，不触发保存          |
| `getContent(format)`               | `'html' \| 'json' \| 'text'`  | 按格式获取全文                      |
| `setContent(content, options?)`    | HTML/JSON/纯文本，可选设置    | 替换整篇文档                        |
| `insertContent(content, options?)` | HTML/JSON/纯文本，可选设置    | 在当前位置插入内容                  |
| `getSelectionText()`               | 无                            | 获取选中文本                        |
| `getSelectionNode()`               | 无                            | 获取选区节点信息                    |
| `getTextNotes()`                   | 无                            | 获取预览文字笔记摘要（不含 `content`） |
| `setTextNotes(notes)`              | `TextNoteSummary[] 或 TextNote[]` | 替换并回显预览文字笔记；列表可省略 `content` |
| `saveContent(showMessage?)`        | `boolean`                     | 调用业务侧 `onSave`                 |
| `setReadOnly(readOnly?)`           | `boolean`                     | 切换只读状态                        |
| `pointToElement(id, options?)`     | `string`、`PreviewPointOptions` | 预览中将虚拟鼠标移到指定元素并高亮 |
| `clearPointer()`                   | 无                            | 隐藏虚拟鼠标和元素高亮              |
| `getOptions()`                     | 无                            | 获取当前配置                        |
| `setOptions(options)`              | 配置对象                      | 更新配置；扩展数组不会重建 schema   |
| `getPage()`                        | 无                            | 获取页面状态                        |
| `setPage(params)`                  | 页面参数                      | 更新布局、宽度、边距或纸张          |
| `setLayout(layout)`                | `'web' \| 'page'`             | 切换布局                            |
| `setLocale(locale)`                | `'zh-CN' \| 'en-US'`          | 切换语言                            |
| `setTheme(theme)`                  | `'light' \| 'dark' \| 'auto'` | 切换主题                            |
| `setSkin(skin)`                    | `'default' \| 'modern'`       | 切换皮肤                            |
| `useEditor()`                      | 无                            | 返回可直接调用 Tiptap 命令的 Editor |
| `getEditor()`                      | 无                            | 返回包含 Editor 的 Vue `ref`        |
| `getImage(format)`                 | 图片格式                      | 导出当前页面图片                    |
| `getVanillaHTML()`                 | 无                            | 获取移除编辑控件后的页面 HTML       |
| `print()`                          | 无                            | 打印                                |
| `toggleFullscreen()`               | 无                            | 切换全屏                            |
| `reset(silent?)`                   | `boolean`                     | 清理本地缓存并刷新                  |

完整签名、返回值和调用示例见 [组件方法与事件](./docs/api.md)。

## 组件事件

| 事件                             | 参数                      | 说明                 |
| -------------------------------- | ------------------------- | -------------------- |
| `created`                        | `{ editor }`              | 编辑器创建完成       |
| `changed`                        | `{ editor }`              | 文档内容变化         |
| `changed:selection`              | `{ editor }`              | 选区变化             |
| `changed:transaction`            | `{ editor, transaction }` | ProseMirror 事务变化 |
| `focus` / `blur`                 | `{ editor, event }`       | 编辑器焦点变化       |
| `saved`                          | 无                        | 保存成功             |
| `changed:menu`                   | `string`                  | 工具栏菜单切换       |
| `changed:theme` / `changed:skin` | `string`                  | 主题或皮肤变化       |
| `changed:pageScroll`             | `PageScrollPayload`       | 编辑/预览态页面滚动（需开启 `page.scroll.enabled`） |
| `text-note-click`                | `{ note, rect, pointer }` | 点击已有笔记划线     |
| `changed:textNotes`              | `TextNote[]`              | 当前笔记列表变化     |
| `node-click`                    | `PreviewNodeClickPayload` | 预览态点击组件，需开启 `previewNodeEvent` |
| `node-action`                   | `PreviewNodeActionPayload` | 预览态打开/播放动作，需开启 `previewNodeEvent` |

## 公开导出

| 导出                      | 类型            | 用途                       |
| ------------------------- | --------------- | -------------------------- |
| `default` / `AgileEditor` | Vue 组件        | 编辑器主组件               |
| `AgileMenuButton`         | Vue 组件        | 工具栏菜单按钮             |
| `AgileDialog`             | Vue 组件        | 通用弹窗                   |
| `AgilePreviewPointer`     | Vue 组件        | 可独立接入的预览指针指引   |
| `AgilePreviewToolbar`     | Vue 组件        | 可独立接入的预览模式工具栏 |
| `AgileReadingSettings`    | Vue 组件        | 可独立接入的阅读设置面板   |
| `AgileTextSelectionMenu`  | Vue 组件        | 可独立接入的选区弹框菜单   |
| `AgileTextNoteForm`       | Vue 组件        | 可独立接入的文字笔记表单   |
| `AgileRichTextEditor`     | Vue 组件        | 可独立接入的精简富文本组件 |
| `AgileTooltip`            | Vue 组件        | 通用提示                   |
| `useAgileEditor`          | Vue 插件        | 全局注册和默认配置         |
| `AgileEditorOptions`      | TypeScript 类型 | 编辑器配置类型             |
| `PreviewNodeType`         | TypeScript 类型 | 预览态组件类型联合         |
| `PreviewNodeClickPayload` | TypeScript 类型 | 预览态节点点击事件参数     |
| `PreviewNodeActionPayload` | TypeScript 类型 | 预览态节点动作事件参数     |

## 扩展入口

- 添加业务工具栏按钮：阅读 [菜单扩展](./docs/menu-extension.md)。
- 接入业务弹窗、面板或自定义 Vue 组件：阅读 [外部组件接入](./docs/custom-components.md)。
- 选中文字后展示复制、翻译、搜索等操作菜单：阅读 [选区弹框菜单](./docs/text-selection-menu.md)。
- 开发新的 Tiptap 节点、NodeView 或命令：阅读 [二次开发指南](./docs/SECONDARY_DEVELOPMENT.md)。
- 修改编辑器源码或新增一级菜单：阅读 [菜单扩展](./docs/menu-extension.md#源码项目增加菜单)和[本地开发](./docs/development.md)。

## 参与开发

```bash
pnpm install
npm run dev
npm run typecheck
npm run build
```

开发入口为 `http://localhost:9000/editor-demo`。完整开发环境和发布说明见 [本地开发文档](./docs/development.md)。

## 许可证

项目采用 [MIT License](./LICENSE)。
