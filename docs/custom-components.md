# 外部组件接入

本文说明如何在业务项目中接入自己的 Vue 组件、按钮、弹窗和 NodeView。

## 四种常见场景

| 场景                 | 实现方式                             |
| -------------------- | ------------------------------------ |
| 工具栏按钮           | `toolbar_*` 插槽 + `AgileMenuButton` |
| 编辑器外部的业务面板 | 页面组件 + `created` 获取 Editor     |
| 业务弹窗             | `AgileDialog` 或自己的 UI 组件       |
| 文档中的新节点       | Tiptap Extension + Vue NodeView      |

工具栏插槽的完整示例见 [菜单扩展](./menu-extension.md)。

## 公开组件

从 npm 包显式导入：

```ts
import {
  AgileDialog,
  AgileMenuButton,
  AgilePreviewToolbar,
  AgileReadingSettings,
  AgileTextSelectionMenu,
  AgileTextNoteForm,
  AgileTooltip,
} from '@agilehub/agile-editor'
```

| 组件                  | 用途               | 是否依赖编辑器上下文 |
| --------------------- | ------------------ | -------------------- |
| `AgileMenuButton`     | 工具栏按钮         | 是                   |
| `AgileDialog`         | 统一弹窗外壳       | 否                   |
| `AgilePreviewToolbar` | 预览模式底部工具栏 | 否                   |
| `AgileReadingSettings` | 阅读设置面板      | 否                   |
| `AgileTextSelectionMenu` | 选区操作弹框    | 否                   |
| `AgileTextNoteForm`   | 预览文字笔记表单   | 否                   |
| `AgileTooltip`        | 统一提示           | 否                   |

`useAgileEditor` 全局注册只负责主编辑器组件，不会自动全局注册上述辅助组件。业务项目需要显式 import。

## 独立预览工具栏

`AgilePreviewToolbar` 不读取编辑器内部状态。业务侧通过 props 传入当前预览状态，并在事件中更新自己的状态：

该组件面向只读预览页面和预览弹框，右侧按钮用于隐藏工具栏。编辑器不再内置旧“演示模式”工具栏；业务端使用 `preview` 或 `setPreview()` 进入内容预览后，可按需组合 `AgilePreviewToolbar`。

```vue
<template>
  <div id="business-preview" ref="workspace" class="preview-workspace">
    <DocumentContent />
    <AgilePreviewToolbar
      floating
      attach="#business-preview"
      drawing-target="#business-preview .business-document"
      :visible="page.toolbarVisible"
      :layout="page.layout"
      :zoom-level="page.zoomLevel"
      :auto-width="page.autoWidth"
      v-model:laser-pointer="page.laserPointer"
      @zoom-in="zoomIn"
      @zoom-out="zoomOut"
      @auto-width="toggleAutoWidth"
      @countdown-exit="exitPreview"
      @hide="page.toolbarVisible = false"
    />
  </div>
</template>

<script setup lang="ts">
import { reactive } from 'vue'
import { AgilePreviewToolbar } from '@agilehub/agile-editor'

const page = reactive({
  layout: 'page' as 'page' | 'web',
  zoomLevel: 100,
  autoWidth: false,
  laserPointer: false,
  toolbarVisible: true,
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

function exitPreview() {
  // 由业务系统关闭预览页面或预览容器
}
</script>
```

主要 props：

| Prop                  | 类型 / 默认值                         | 说明                                                      |
| --------------------- | ------------------------------------- | --------------------------------------------------------- |
| `layout`              | `'page' \| 'web'`，`'page'`           | `web` 布局下不显示缩放按钮                                |
| `zoomLevel`           | `number`，`100`                       | 控制缩放按钮何时禁用                                      |
| `minZoom` / `maxZoom` | `number`，`20` / `500`                | 缩放范围                                                  |
| `autoWidth`           | `boolean`，`false`                    | 控制最佳宽度按钮状态                                      |
| `laserPointer`        | `boolean`，`false`                    | 激光笔状态，支持 `v-model:laser-pointer`                  |
| `floating`            | `boolean`，`true`                     | 是否浮在父容器底部居中                                    |
| `visible`             | `boolean`，`true`                     | 是否显示工具栏；隐藏时绘制层和已有标注仍保留              |
| `attach`              | CSS 选择器或函数                      | 倒计时和提示弹层挂载节点；默认 `body`                     |
| `drawingTarget`       | CSS 选择器或 `HTMLElement`            | 标注层挂载的文档内容容器；容器应使用 `position: relative` |
| `drawingColor`        | `string`，`'#E34D59'`                 | 新标注默认颜色                                            |
| `drawingWidth`        | `number`，`2`                         | 新标注默认线宽，支持 1–4px                                |
| `pageSettings`        | `{ width, margin }`                   | 当前预览页面宽度和四边边距，会随标注快照保存              |
| `onAnnotationsSave`   | `(snapshot) => void \| Promise<void>` | 点击保存按钮时调用的业务保存回调                          |

主要事件：

| 事件                                            | 参数                        | 说明                                     |
| ----------------------------------------------- | --------------------------- | ---------------------------------------- |
| `zoom-in` / `zoom-out`                          | 无                          | 请求放大或缩小                           |
| `auto-width`                                    | 无                          | 请求切换最佳宽度                         |
| `update:laser-pointer` / `laser-pointer-change` | `boolean`                   | 激光笔状态变化                           |
| `countdown-change`                              | 倒计时文本                  | 倒计时显示内容变化                       |
| `countdown-exit`                                | 无                          | 倒计时结束并选择退出预览                 |
| `hide`                                          | 无                          | 隐藏预览工具栏，不结束预览状态           |
| `draw-tool-change`                              | `PreviewDrawTool \| null`   | 当前绘制或选择工具变化                   |
| `stroke-style-change`                           | `PreviewStrokeStyle`        | 当前线型变化                             |
| `drawing-color-change`                          | CSS 颜色字符串              | 新标注使用的颜色变化                     |
| `drawing-width-change`                          | `number`                    | 新标注使用的线宽变化，范围 1–4px         |
| `annotation-add`                                | `PreviewAnnotation`         | 新增一条标注                             |
| `annotation-delete`                             | `annotationId`              | 删除单条标注                             |
| `annotations-undo`                              | 无                          | 撤回上一条标注操作                       |
| `annotations-clear`                             | 无                          | 清空全部标注                             |
| `annotations-change`                            | `PreviewAnnotation[]`       | 标注集合因新增、删除、清空或撤销发生变化 |
| `annotations-visibility-change`                 | `boolean`                   | 临时隐藏或恢复显示全部标注               |
| `save-annotations`                              | `PreviewAnnotationSnapshot` | 请求保存当前标注快照                     |
| `restore-annotation-page`                       | `PreviewPageSettings`       | 请求恢复标注保存时的页面宽度和边距       |
| `drawing-ready`                                 | 无                          | 绘制层已挂载，可以调用实例方法恢复标注   |
| `selection-change`                              | `annotationId \| null`      | 当前选中的标注变化                       |

组件只负责交互和展示，不直接修改编辑器或业务页面状态。需要与 `AgileEditor.getPage()` 联动时，由业务层把页面状态作为 props 传入并处理对应事件。

绘制层使用相对文档内容的归一化坐标，因此滚动和页面缩放时会与正文同步移动。标注默认只存在于当前预览实例，不会写入编辑器 HTML；需要持久化时，业务侧可监听 `annotation-add`、`annotation-delete` 和 `annotations-clear` 事件。

组件实例提供以下标注保存方法：

| 方法                                 | 说明                                                             |
| ------------------------------------ | ---------------------------------------------------------------- |
| `getAnnotations()`                   | 获取当前标注数组的深拷贝                                         |
| `serializeAnnotations()`             | 序列化为带版本号的 JSON 字符串                                   |
| `setAnnotations(annotations)`        | 恢复或替换当前标注                                               |
| `restoreAnnotations(snapshotOrJson)` | 校验并恢复保存快照                                               |
| `clearAnnotations()`                 | 清空当前标注并保留可撤销历史                                     |
| `saveAnnotations()`                  | 触发保存事件和 `onAnnotationsSave` 回调，返回 `Promise<boolean>` |

保存快照结构：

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

业务侧可通过 `page-settings` 传入当前页面尺寸。保存时该信息会写入 `snapshot.page`，恢复标注时可据此还原原页面宽度和边距。

业务恢复示例：

```ts
const snapshot = toolbarRef.value.serializeAnnotations()
await businessApi.save(snapshot)

const saved = await businessApi.load()
toolbarRef.value.restoreAnnotations(saved)
```

## 独立阅读设置面板

`AgileReadingSettings` 把阅读设置面板、持久化和事件从预览页拆出。业务端传入当前设置和步进配置，组件负责面板交互并回传完整设置，阅读页面通过 `v-model` 或事件实时应用。

```vue
<template>
  <div class="reading-page">
    <article :class="readingClasses">...</article>

    <AgileReadingSettings
      v-model="settings"
      v-model:visible="settingsVisible"
      storage-key="business:reading-settings"
      :steps="{ fontSize: 0.05, blockSpacing: 1, lineHeight: 0.05, letterSpacing: 0.2 }"
      @change="applyReadingSettings"
      @reset="handleReadingReset"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  AgileReadingSettings,
  DEFAULT_READING_SETTINGS,
  readReadingSettings,
  type ReadingSettings,
  type ReadingSettingsChangePayload,
} from '@agilehub/agile-editor'

const settingsVisible = ref(false)
const settings = ref<ReadingSettings>(
  readReadingSettings('business:reading-settings') ?? {
    ...DEFAULT_READING_SETTINGS,
  },
)

const readingClasses = computed(() => ({
  'is-reading-dark': settings.value.background === 'dark',
  'is-reading-warm': settings.value.background === 'warm',
}))

function applyReadingSettings(payload: ReadingSettingsChangePayload) {
  // settings 已通过 v-model 更新，这里可同步字体、间距、页面宽度等业务样式。
  applyTypography(payload.settings)
}

function applyTypography(settings: ReadingSettings) {
  // 把字号、间距和页面尺寸写入业务阅读页面。
}

function handleReadingReset() {
  // 组件已经清除存储并回传默认设置，这里只需刷新业务页面。
}
</script>
```

组件默认在挂载时读取 `storageKey` 指向的数据，并通过 `update:modelValue` 和 `change` 事件回传，阅读页面刷新后可以直接恢复上次配置。业务如果已经自行读取了持久化数据，可以传入 `restore-on-mount="false"` 避免重复恢复；也可以调用导出的 `readReadingSettings(key)` 在首屏渲染前同步读取。

主要 props：

| Prop                    | 类型 / 默认值                | 说明                                                        |
| ----------------------- | ---------------------------- | ----------------------------------------------------------- |
| `modelValue`            | `ReadingSettings`            | 当前阅读设置，支持 `v-model`                                |
| `visible`               | `boolean`                    | 面板显隐，支持 `v-model:visible`                            |
| `defaultSettings`       | `Partial<ReadingSettings>`   | 默认设置；未命中持久化数据时使用                            |
| `steps`                 | `Partial<ReadingSettingsSteps>` | 单次步进；字号为比例（`0.08` 表示 8%），段间距和字间距为 px，行高为倍数 |
| `limits`                | `Partial<ReadingSettingsLimits>` | 各数值设置的上下限                                      |
| `backgroundOptions`     | 背景选项数组                 | 覆盖背景文案或值                                            |
| `widthOptions`          | `ReadingWidthOption[]`       | 页面宽度档位，包含 `value`、`label`、`width`                 |
| `marginOptions`         | `ReadingMarginOption[]`      | 页面边距档位，包含 `value`、`label`、`margin`                |
| `storageKey`            | `string`                     | 持久化键，默认 `agile-editor:reading-settings`              |
| `persist`               | `boolean`，`true`            | 是否自动写入 localStorage                                   |
| `restoreOnMount`        | `boolean`，`true`            | 挂载时是否读取持久化设置                                    |
| `theme`                 | `'light' \| 'dark'`          | 面板主题；不传时跟随阅读背景                                |
| `showTrigger`           | `boolean`，`true`            | 是否显示默认齿轮按钮，可用 `trigger` 插槽替换               |
| `showReset`             | `boolean`，`true`            | 是否显示恢复默认入口                                        |
| `showMore`              | `boolean`，`true`            | 是否显示段落、行、字间距的更多设置                          |
| `defaultMoreVisible`    | `boolean`，`false`           | 更多设置是否默认展开                                        |
| `pageWidthDisabled`     | `boolean`，`false`           | 禁用页面宽度选项                                            |
| `pageMarginDisabled`    | `boolean`，`false`           | 禁用页面边距选项                                            |
| `offsetTop` / `offsetRight` | `number`，`16` / `16`    | 齿轮按钮相对阅读容器的位置                                  |
| `panelWidth`            | `number \| string`，`320`    | 面板宽度                                                    |
| `panelMaxHeight`        | `string`                     | 面板最大高度，默认按顶部偏移计算并保留 24px 底部间隙          |

组件默认渲染齿轮按钮并绝对定位在阅读容器右上角，父容器需要设置 `position: relative`。业务可以传入 `show-trigger="false"` 后用 `trigger` 插槽或 `v-model:visible` 自行控制入口。

主要事件：

| 事件                | 参数                                | 说明                                                     |
| ------------------- | ----------------------------------- | -------------------------------------------------------- |
| `update:modelValue` | `settings`                          | 任一设置变化后的完整设置                                 |
| `update:visible`    | `visible`                           | 面板显隐变化                                             |
| `change`            | `{ settings, previous, field, value, source }` | 通用变化事件，`source` 可取字段名、`reset`、`restore`、`external` |
| `option-click`    | `{ section, value, direction?, settings, previous }` | 每次点击设置选项时触发，便于埋点或自定义联动 |
| `background-change` | `{ background, settings, previous }` | 阅读背景切换                                            |
| `font-size-change`  | `{ fontScale, direction, step, atLimit, settings, previous }` | 字号调整，`atLimit` 表示已到上下限 |
| `spacing-change`    | `{ field, value, direction, step, atLimit, settings, previous }` | 段间距、行高、字间距调整 |
| `page-width-change` | `{ pageWidth, option, settings, previous }` | 页面宽度档位切换                                    |
| `page-margin-change`| `{ pageMargin, option, settings, previous }` | 页面边距档位切换                                    |
| `reset`             | `{ settings, previous, clearedStorage }` | 恢复默认完成，已清除持久化数据                       |
| `open` / `close`    | 无                                  | 面板打开或关闭                                           |

组件实例方法：

- `open()`、`close()`、`toggle()`：控制面板显隐。
- `getSettings()`：获取当前设置快照。
- `applySettings(settings, { persist })`：由业务主动写入设置，会触发 `update:modelValue` 和 `change`（`source: 'external'`）。
- `reloadFromStorage()`：重新读取持久化设置并回传。
- `reset()`：直接恢复默认设置，不弹二次确认。

持久化工具：

```ts
import {
  clearReadingSettings,
  normalizeReadingSettings,
  readReadingSettings,
  writeReadingSettings,
} from '@agilehub/agile-editor'
```

`readReadingSettings` 在没有数据或数据损坏时返回 `null`，适合阅读页面在创建渲染状态前同步读取。组件写入的是完整 `ReadingSettings` 对象，旧版本中的 `fontSize: 'small' | 'large'` 会在读取时自动迁移为 `fontScale`。

## 接入业务面板

编辑器外部可以放置自己的 Vue 面板，通过 `created` 事件拿到 Editor：

```vue
<template>
  <div class="workspace">
    <AgileEditor ref="editorRef" v-bind="options" @created="handleCreated" />
    <BusinessPanel :editor="editor" />
  </div>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import { AgileEditor } from '@agilehub/agile-editor'
import type { Editor } from '@tiptap/core'
import BusinessPanel from './BusinessPanel.vue'

const editorRef = ref()
const editor = shallowRef<Editor>()

function handleCreated({ editor: instance }: { editor: Editor }) {
  editor.value = instance
}
</script>
```

业务面板接到 Editor 后可以执行命令：

```ts
props.editor?.chain().focus().insertContent('<p>来自业务面板的内容</p>').run()
```

使用 `shallowRef`，避免 Vue 深层代理 Tiptap Editor 实例。

## 工具栏业务组件

```vue
<template>
  <AgileEditor @created="handleCreated">
    <template #toolbar_tools>
      <WorkflowButton :editor="editor" />
    </template>
  </AgileEditor>
</template>
```

`WorkflowButton.vue`：

```vue
<template>
  <AgileMenuButton ico="setting" text="业务流程" @menu-click="open" />
</template>

<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { AgileMenuButton } from '@agilehub/agile-editor'

const props = defineProps<{ editor?: Editor }>()
const emit = defineEmits<{ open: [] }>()

function open() {
  emit('open')
}
</script>
```

`AgileMenuButton` 依赖编辑器上下文，应放在编辑器插槽内。编辑器外部的普通按钮可以使用任意业务 UI 组件。

## 业务弹窗

```vue
<template>
  <AgileDialog
    v-model:visible="visible"
    header="插入业务内容"
    @confirm="confirm"
  >
    <textarea v-model="text" />
  </AgileDialog>
</template>

<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { AgileDialog } from '@agilehub/agile-editor'

const props = defineProps<{ editor?: Editor }>()
const visible = ref(false)
const text = ref('')

function confirm() {
  if (!text.value.trim()) return
  props.editor?.chain().focus().insertContent(`<p>${text.value}</p>`).run()
  visible.value = false
  text.value = ''
}
</script>
```

业务内容插入 HTML 前应自行转义用户输入，避免把普通文本当作 HTML。

## 编辑器外部的 Vue 组件

不需要放进工具栏的组件可以像普通 Vue 组件一样使用。通过 Editor 实例完成联动：

```vue
<template>
  <div>
    <AgileEditor @created="handleCreated" />
    <DocumentInsights :editor="editor" />
  </div>
</template>
```

```ts
function readDocument() {
  const text = props.editor?.getText()
  const html = props.editor?.getHTML()
  return { text, html }
}
```

外部组件不应直接修改 DOM 来模拟编辑操作，应优先调用 Tiptap 命令或事务。

## 文档节点和 NodeView

如果组件需要作为文档内容的一部分随 HTML/JSON 保存，需要创建 Tiptap 节点，而不只是放一个 Vue 组件。

最小结构：

```text
src/extensions/my-node/
├─ index.ts          节点定义、属性、命令、renderHTML
└─ node-view.vue     编辑状态下的交互界面
```

节点定义示意：

```ts
import { Node } from '@tiptap/core'
import { VueNodeViewRenderer } from '@tiptap/vue-3'
import NodeView from './node-view.vue'

export default Node.create({
  name: 'myNode',
  group: 'block',
  atom: true,

  addAttributes() {
    return {
      value: { default: '' },
    }
  },

  parseHTML() {
    return [{ tag: 'div[data-type="my-node"]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'div',
      {
        ...HTMLAttributes,
        'data-type': 'my-node',
      },
    ]
  },

  addNodeView() {
    return VueNodeViewRenderer(NodeView)
  },
})
```

NodeView 使用：

- `NodeViewWrapper` 作为编辑态外层。
- `NodeViewContent` 只在节点包含可编辑子内容时使用。
- 属性通过 `updateAttributes()` 更新。
- 保存结构由 `renderHTML()`、`parseHTML()` 和 schema 决定。

完整节点、命令、NodeView、样式和验证流程见 [二次开发指南](./SECONDARY_DEVELOPMENT.md)。

## 注册业务扩展

```ts
import MyNode from './extensions/my-node'

const options = {
  extensions: [MyNode],
}
```

`extensions` 只注册文档能力，不会自动添加菜单。按钮需要另外放入 `toolbar_*` 插槽。

业务项目不要导入本仓库内部的 `@/extensions/...` 路径。

## 样式约定

- CSS 类名使用 `agile-` 前缀。
- CSS 变量使用 `--agile-` 前缀。
- 覆盖组件内部样式时使用 `:deep()`。
- 自定义 NodeView 只负责编辑态样式，导出的 HTML 静态样式需要单独维护。

```css
:deep(.agile-editor-container) {
  --agile-primary-color: #0052d9;
}
```

## 组件接入检查清单

1. Editor 是否通过 `created` 成功取得。
2. 插槽对应的菜单是否启用。
3. `AgileMenuButton` 是否位于编辑器插槽中。
4. 插入用户输入前是否完成转义或清洗。
5. 异步操作后 Editor 是否仍然有效。
6. 只读模式是否禁用修改操作。
7. 自定义节点是否同时实现 `parseHTML()` 和 `renderHTML()`。
8. 导出 HTML 是否加载编辑器样式。

## 相关文档

- [菜单扩展](./menu-extension.md)
- [二次开发指南](./SECONDARY_DEVELOPMENT.md)
- [组件方法与事件](./api.md)
