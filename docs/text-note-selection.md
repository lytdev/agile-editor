# 划线选择与笔记事件说明

本文说明预览态划线功能的使用方式，以及 `AgileEditor` 对外暴露的选区事件和参数结构。

划线功能默认关闭，需要通过 `preview` 和 `textNote` 配置启用。编辑器只负责选区识别、划线渲染和事件抛出，笔记表单、保存接口和业务菜单由业务端接入。

## 1. 启用划线功能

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

| 配置 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `preview` | `boolean` | `false` | 进入阅读预览态，允许选中正文并触发选区事件 |
| `textNote.enabled` | `boolean` | `false` | 是否启用文字笔记和划线能力 |
| `textNote.maxSelectionLength` | `number` | `120` | 单次划线最多选择的 Unicode 字符数，必须是正整数 |
| `textNote.notes` | `TextNote[]` | `[]` | 初始化时回显的笔记数据 |

超过 `maxSelectionLength` 的选区仍会触发 `text-select`，但不会附带 `anchor`。

## 2. 推荐接入流程

1. 用户选中正文，编辑器触发 `text-select`。
2. 业务端根据选区信息展示复制、翻译、搜索、划线等操作菜单；可直接使用导出的 `AgileTextSelectionMenu`，默认菜单包含复制、笔记、字典、百科、搜索和 AI，并支持通过 `items`、`icons` 扩展业务动作和图标，详见 [选区弹框菜单](./text-selection-menu.md)。
3. 如果需要创建笔记，使用事件中的 `anchor` 打开 `AgileTextNoteForm`。
4. 表单保存成功后，调用业务接口，再用服务端返回的笔记数组调用 `setTextNotes(notes)`。
5. 用户点击已有划线时触发 `text-note-click`，业务端可打开编辑表单。

创建笔记时只需判断 `text-select` 参数中的 `anchor` 是否存在；不存在通常表示跨段或超过长度上限。

## 3. 最小接入示例

```vue
<template>
  <AgileEditor
    ref="editorRef"
    :preview="true"
    :text-note="{ enabled: true, maxSelectionLength: 120, notes }"
    @text-select="handleTextSelect"
    @text-note-click="handleTextNoteClick"
  />

  <AgileTextNoteForm
    v-model:visible="formVisible"
    :selection="formSelection"
    :note="editingNote"
    :loading="saving"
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
  type TextNoteSavePayload,
  type TextNoteSelection,
  type TextSelectionPayload,
} from '@agilehub/agile-editor'

const notes = ref<TextNote[]>([])
const formVisible = ref(false)
const formSelection = ref<TextNoteSelection | null>(null)
const editingNote = ref<TextNote | null>(null)
const saving = ref(false)

const handleTextSelect = (payload: TextSelectionPayload) => {
  // 跨段或超长选区没有 anchor，不能直接创建划线笔记。
  if (!payload.anchor) return
  editingNote.value = null
  formSelection.value = {
    anchor: payload.anchor,
    rect: payload.rect,
    pointer: payload.pointer,
    blocks: payload.blocks,
  }
  formVisible.value = true
}

const handleTextNoteClick = (payload: TextNoteClickPayload) => {
  editingNote.value = payload.note
  formSelection.value = {
    anchor: payload.note.anchor,
    rect: payload.rect,
    blocks: payload.blocks,
  }
  formVisible.value = true
}

const saveTextNote = async ({ mode, note }: TextNoteSavePayload) => {
  saving.value = true
  try {
    const saved = await saveTextNoteToBackend(note)
    const current = editorRef.value?.getTextNotes() ?? []
    const next =
      mode === 'create'
        ? [...current, saved]
        : current.map((item) => (item.uniqCode === saved.uniqCode ? saved : item))
    editorRef.value?.setTextNotes(next)
    formVisible.value = false
  } finally {
    saving.value = false
  }
}
```

## 4. 对外事件

| 事件 | 参数 | 触发时机 |
| --- | --- | --- |
| `text-select` | `TextSelectionPayload` | 选区包含非空白文本完成时触发，包括跨段选区 |
| `text-note-click` | `{ note, rect, pointer }` | 点击已有划线时触发 |
| `changed:textNotes` | `TextNote[]` | 笔记列表被替换时触发 |

### 4.1 `text-select` 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `text` | `string` | 选中的纯文本；跨段时以换行连接 |
| `anchorPos` | `number` | 选区锚点位置；“从后往前”选择时可能大于 `headPos` |
| `headPos` | `number` | 选区焦点位置 |
| `source` | `'mouse' \| 'keyboard' \| 'touch' \| 'pen' \| 'programmatic'` | 本次选区的来源 |
| `modifiers` | `{ shift, ctrl, alt, meta }` | 选择时按下的修饰键 |
| `rect` | `TextNoteRect` | 选区整体屏幕矩形，用于定位业务菜单 |
| `pointer` | `TextNotePointer \| undefined` | 鼠标松开或触摸结束时的屏幕坐标 |
| `crossBlock` | `boolean` | 选区是否跨越多个文本块 |
| `headingPath` | `string[]` | 选区起点所在文档顶层标题层级路径 |
| `overlappingNotes` | `TextNote[]` | 与选区重叠的已有笔记 |
| `overlapsExistingNote` | `boolean` | 选区是否与已有笔记存在重叠（包含选区包含笔记、笔记包含选区或部分重叠） |
| `blocks` | `TextSelectionBlock[]` | 选区覆盖的语义块，按文档顺序排列 |
| `anchor` | `TextNoteAnchor \| undefined` | 可用于创建笔记的锚点；仅单段且未超长时提供 |

以下字段不再单独返回：`from` / `to` 由 `anchorPos` / `headPos` 计算；`backward` 由 `anchorPos > headPos` 判断；`length` 由 `Array.from(text).length` 计算；`sectionTitle` 取 `headingPath` 最后一项；`existingNoteIds` 取 `overlappingNotes` 的 `uniqCode`。 `overlapsExistingNote` 在 `overlappingNotes` 非空时为 `true`，即任一笔记与选区发生重叠即可。

### 4.2 `blocks` 结构

每个 `blocks` 项对应一个语义组件。同一组件在选区中只返回一次，组件内被选中的段落放入 `fragments`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `tag` | `string` | 语义元素标签名，例如 `p`、`h1`、`ul`、`table`、`div` |
| `text` | `string` | 整个语义元素的完整文本，包含未被选中的内容 |
| `fragments` | `TextSelectionFragment[]` | 按实际覆盖的每个段落分别返回选区片段 |
| `id` | `string` | 语义元素的 `id`；没有时为空字符串 |
| `className` | `string` | 语义元素的 `class` 属性原文；没有时为空字符串 |
| `dataTypeAttributes` | `Record<string, string>` | 语义元素上的全部 `data-type` 和 `data-type-*` 属性 |

`fragments` 每项结构：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `selectedText` | `string` | 该段落内实际选中的文本 |
| `from` / `to` | `number` | 选区在该段落内的文档位置 |
| `startOffset` / `endOffset` | `number` | 选区在该段落文本中的字符偏移 |

例如跨两个单元格选择：

```ts
blocks: [
  {
    tag: 'table',
    text: '整个表格的完整文本',
    id: 'table-1',
    className: 'cxg-node-table table-item',
    dataTypeAttributes: { 'data-type': 'table' },
    fragments: [
      {
        selectedText: '第一个单元格中选中的文字',
        from: 12,
        to: 20,
        startOffset: 3,
        endOffset: 11
      },
      {
        selectedText: '第二个单元格中选中的文字',
        from: 28,
        to: 35,
        startOffset: 0,
        endOffset: 7
      }
    ]
  }
]
```

### 4.3 语义元素查找规则

对选区覆盖的每个段落：

1. 从段落或组件 DOM 元素开始，逐层向外查找。
2. 遇到带 `data-type` 或 `data-type-*` 的语义容器后立即停止。
3. 始终没有找到时，回退到向外遇到的最外层带 `id` 的元素。
4. 仍然没有时，使用段落或组件元素自身。

该规则用于避免继续向外拿到 `tableWrapper`、节点视图布局包装等无关元素。

常用组件的结果：

- 普通段落：返回 `p`
- 标题：返回 `h1`–`h6`
- 列表：返回 `ul` / `ol`
- 表格：返回 `table`，并避免外层 `div.tableWrapper`
- 高亮块：返回带 `data-type` 的高亮块内容容器
- 图文混排：返回带 `data-type="image-text"` 的组件容器

标准表格的 `data-type` 位于 `table` 上，因此跨单元格选择时只返回一个 `table` block，`fragments` 按单元格段落拆分。

### 4.4 `anchor` 结构

`anchor` 仅在单段选区、启用笔记且未超过 `maxSelectionLength` 时提供，用于持久化划线位置。`anchor` 是业务直接保存的笔记对象，因此内部保留 `from` / `to` / `exact` 等完整字段；事件顶层不再重复提供 `from` / `to`。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `from` / `to` | `number` | 选区在文档中的起止位置 |
| `exact` | `string` | 选中的原始文字 |
| `blockId` | `string \| undefined` | 选区所在文本块的节点 id |
| `blockStart` / `blockEnd` | `number \| undefined` | 选区在文本块内的字符偏移 |
| `prefix` / `suffix` | `string \| undefined` | 前后文，用于重复文字消歧 |

刷新回显时先按 `blockId` 和块内偏移定位；偏移失效后在块内按原文及前后文匹配；节点 id 失效后再回退到文档位置和全文唯一匹配。

## 5. 笔记点击事件

`text-note-click` 参数：

```ts
{
  note: TextNote
  rect: TextNoteRect
  pointer?: TextNotePointer
}
```

`rect` 和 `pointer` 仅用于当前屏幕定位，不需要保存；`pointer` 是鼠标点击位置，传入 `AgileTextNoteForm` 的 `selection` 后弹框会贴近实际划线处展开。业务端应先按 `uniqCode` 请求笔记详情，再把详情传给 `AgileTextNoteForm`。已有笔记默认展示阅读态：弹框 header 是划线原文，右侧提供编辑和删除图标；点击编辑切换为编辑表单，点击删除会先弹出确认框。删除成功后用剩余笔记调用 `setTextNotes()`，页面划线同步移除。阅读弹框优先显示在划线下方，下方空间不足时翻到上方；弹框带有一个指向划线的小箭头，并按划线位于文档左/右半区对齐，始终限制在阅读文档区域内。编辑保存成功后保持弹框打开并更新 `note`，表单会回到阅读态展示最新内容；新建保存成功后再关闭弹框。

## 6. 后端数据结构与按需加载

刷新页面时，列表接口不需要返回 `content`，只返回用于绘制划线的摘要即可。

```ts
interface TextNoteSummary {
  /** 编辑器内部唯一标识：UUID 去掉连字符 */
  uniqCode: string
  /** 后端数据库自增 id；编辑器不读取 */
  id?: string | number
  anchor: TextNoteAnchor
  lineType: TextNoteLineType
  color?: string
  [key: string]: unknown
}
```

列表返回示例：

```json
[
  {
    "uniqCode": "6f1c8f0d7a2b4c3d9e5f6a7b8c9d0e1f",
    "id": 123,
    "anchor": {
      "from": 128,
      "to": 142,
      "exact": "被选中的文字",
      "blockId": "p-8f3a1c",
      "blockStart": 12,
      "blockEnd": 26,
      "prefix": "前文",
      "suffix": "后文"
    },
    "lineType": "solid",
    "color": "#2D70BA",
    "updatedAt": "2026-12-06T10:00:00+08:00"
  }
]
```

回显：

```ts
const summaries: TextNoteSummary[] = await listTextNotes(documentId)
editorRef.value?.setTextNotes(summaries)
```

`setTextNotes()` 接受摘要数组。渲染划线只需要 `uniqCode`、`anchor`、`lineType` 和 `color`；`id` 只是后端数据库 id，编辑器不读取；缺少 `content` 时会按空字符串处理。划线悬停标题在 `content` 为空时使用 `anchor.exact`。

点击已有划线时，用 `uniqCode` 查询详情：

```ts
const handleTextNoteClick = async ({
  note,
  rect,
  pointer,
}: TextNoteClickPayload) => {
  const detail = await getTextNoteDetail(note.uniqCode)

  editingNote.value = detail
  formSelection.value = {
    anchor: detail.anchor ?? note.anchor,
    rect,
    pointer,
  }
  formVisible.value = true
}
```

详情接口返回完整 `TextNote`，包含 `content`。表单保存时提交完整笔记；如果保存接口只返回摘要，本地列表使用摘要即可，正文在下次点击时再查询。

建议：

- 列表接口只返回摘要，不返回 `content`，减少数据量。
- 详情接口按 `uniqCode` 查询；如果业务更习惯数据库主键，也可以按 `id` 查询。
- 删除接口使用 `uniqCode`。
- 如需在悬停提示中展示业务摘要，可将摘要放在自定义字段中；编辑器默认使用 `content` 纯文本或 `anchor.exact` 作为悬停标题。

### 6.1 uniqCode 与后端自增 id

编辑器使用 `uniqCode` 作为笔记唯一标识，不依赖后端自增 `id`。

- `uniqCode`：创建笔记时由表单生成，使用 UUID 去掉连字符，例如 `6f1c8f0d7a2b4c3d9e5f6a7b8c9d0e1f`
- `id`：后端数据库自增 id，可选返回；编辑器不读取
- 划线装饰、点击、更新、删除都使用 `uniqCode`

推荐流程：

1. 表单 `@save` 收到创建笔记，`note.uniqCode` 已经生成。
2. 创建接口提交 `uniqCode`，后端写入数据库并分配自增 `id`。
3. 后端可以返回 `{ id, ... }`；编辑器继续使用原来 `uniqCode`，不需要替换。
4. 本地列表更新时按 `uniqCode` 匹配。
5. 后续详情、更新、删除都使用 `uniqCode`。

示例：

```ts
const handleSaveTextNote = async ({ mode, note }: TextNoteSavePayload) => {
  if (mode === 'create') {
    const created = await createTextNote(note)
    const saved: TextNoteSummary = {
      ...note,
      ...created,
      uniqCode: note.uniqCode,
    }

    const current = editorRef.value?.getTextNotes() ?? []
    editorRef.value?.setTextNotes([...current, saved])
    return
  }

  const updated = await updateTextNote(note.uniqCode, note)
  const saved: TextNoteSummary = {
    ...note,
    ...updated,
    uniqCode: note.uniqCode,
  }

  const current = editorRef.value?.getTextNotes() ?? []
  editorRef.value?.setTextNotes(
    current.map((item) =>
      item.uniqCode === saved.uniqCode ? saved : item,
    ),
  )
}
```

注意事项：

- `uniqCode` 是编辑器内部唯一标识，更新时不要重新生成。
- 建议后端给 `uniq_code` 加唯一约束，网络重试时可以基于它做幂等。
- `id` 可以是数字，不需要转成字符串，因为编辑器不使用它。
- 如果后端支持 UUID 主键，也可以直接把 `uniqCode` 作为数据库主键。

## 7. 笔记实例方法

| 方法 | 参数 | 说明 |
| --- | --- | --- |
| `getTextNotes()` | 无 | 返回当前笔记摘要列表（不含 `content`） |
| `setTextNotes(notes)` | `TextNoteSummary[]` 或 `TextNote[]` | 替换笔记并立即重建划线，不写入正文和撤销历史 |

业务端应在保存接口成功后再调用 `setTextNotes()`。保存失败时保留原笔记数组和表单内容。

`getTextNotes()` 返回的是 `TextNoteSummary[]`，不会自动补 `content` 空字符串。需要笔记正文时按 `uniqCode`（或后端 `id`）调用详情接口。

## 8. 类型导出

```ts
import type {
  TextNote,
  TextNoteAnchor,
  TextNoteClickPayload,
  TextNoteSavePayload,
  TextNoteSelection,
  TextSelectionBlock,
  TextSelectionFragment,
  TextSelectionPayload,
  TextNoteSummary,
  TextSelectionModifiers,
  TextSelectionSource,
} from '@agilehub/agile-editor'
```

笔记表单的 props、事件和颜色/线型配置见 [组件 API](./api.md#预览文字笔记)。
