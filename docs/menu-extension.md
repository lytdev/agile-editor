# 菜单扩展

本文说明如何给 Agile Editor 添加工具栏按钮。先区分三件事：

- **菜单按钮**：用户看到的图标、文字和点击事件。
- **Tiptap 命令**：按钮点击后执行什么文档操作。
- **Tiptap 扩展**：文档中是否允许出现新的节点类型。

只执行已有命令时，只需要添加按钮。需要新的文档节点时，还要开发 Tiptap 扩展，参见 [二次开发指南](./SECONDARY_DEVELOPMENT.md)。

## 选择扩展路线

| 场景 | 推荐路线 |
| --- | --- |
| 业务项目添加“插入审批意见”等按钮 | 使用 `toolbar_*` 插槽 |
| 业务项目打开自己的表单、弹窗或接口 | 插槽组件 + `created` 获取 Editor |
| 修改编辑器自带按钮 | 修改本仓库源码 |
| 新增“业务”一级菜单 | 修改本仓库源码 |

## 业务项目添加菜单

业务项目不需要修改编辑器源码，也不需要从 npm 包导入 `classic.vue` 或 `ribbon.vue`。

### 1. 获取 Editor

父组件不能 `inject('editor')`，因为 Editor 由子组件 `<AgileEditor>` 提供。使用 `created` 事件获取：

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import type { Editor } from '@tiptap/core'

const editor = shallowRef<Editor>()
</script>

<template>
  <AgileEditor
    @created="({ editor: instance }) => (editor = instance)"
  />
</template>
```

Editor 是复杂类实例，使用 `shallowRef`，不要使用会深层代理对象的 `ref`。

### 2. 创建业务按钮

```vue
<!-- BusinessInsertButton.vue -->
<template>
  <AgileMenuButton
    ico="plus"
    text="插入提示"
    tooltip="插入业务提示内容"
    @menu-click="insertNotice"
  />
</template>

<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { AgileMenuButton } from '@agilehub/agile-editor'

const props = defineProps<{
  editor?: Editor
}>()

function insertNotice() {
  props.editor
    ?.chain()
    .focus()
    .insertContent('<p>这是一段业务提示内容。</p>')
    .run()
}
</script>
```

`AgileMenuButton` 应位于编辑器工具栏插槽中，因为它依赖编辑器的上下文。

### 3. 放入工具栏插槽

```vue
<script setup lang="ts">
import { shallowRef } from 'vue'
import { AgileEditor } from '@agilehub/agile-editor'
import type { Editor } from '@tiptap/core'
import BusinessInsertButton from './BusinessInsertButton.vue'

const editor = shallowRef<Editor>()
</script>

<template>
  <AgileEditor
    @created="({ editor: instance }) => (editor = instance)"
  >
    <template #toolbar_insert="{ toolbarMode }">
      <BusinessInsertButton
        :editor="editor"
        :data-toolbar-mode="toolbarMode"
      />
    </template>
  </AgileEditor>
</template>
```

插槽会提供 `toolbar-mode`，值为 `classic` 或 `ribbon`。按钮需要不同尺寸时可按该值调整。

### 可用工具栏插槽

| 插槽 | 显示位置 |
| --- | --- |
| `toolbar_base` | “开始”工具栏 |
| `toolbar_insert` | “插入”工具栏 |
| `toolbar_table` | “表格”工具栏 |
| `toolbar_tools` | “工具”工具栏 |
| `toolbar_view` | “视图”工具栏 |
| `toolbar_review` | “审阅”工具栏，对应 `review` 菜单 |
| `toolbar_extension` | “扩展”工具栏，可通过 `extension` 菜单启用 |
| `toolbar_enhancement` | “增强”工具栏，可通过 `enhancement` 菜单启用 |
| `toolbar_actions` | 工具栏右侧操作区 |
| `bubble_menu` | 选区或节点浮动菜单 |

插槽对应的菜单必须在 `toolbar.menus` 中启用。

```vue
<AgileEditor
  :toolbar="{
    menus: ['base', 'insert', 'extension', 'enhancement'],
  }"
>
  <template #toolbar_extension="{ toolbarMode }">
    <AgileMenuButton
      ico="block-add"
      text="扩展能力"
      :data-toolbar-mode="toolbarMode"
    />
  </template>
  <template #toolbar_enhancement="{ toolbarMode }">
    <AgileMenuButton
      ico="ai"
      text="增强能力"
      :data-toolbar-mode="toolbarMode"
    />
  </template>
</AgileEditor>
```

### 按钮打开业务弹窗

```vue
<template>
  <AgileMenuButton
    ico="edit"
    text="业务弹窗"
    @menu-click="visible = true"
  />
  <AgileDialog
    v-model:visible="visible"
    header="业务设置"
    @confirm="confirm"
  >
    <input v-model="value" />
  </AgileDialog>
</template>

<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import {
  AgileDialog,
  AgileMenuButton,
} from '@agilehub/agile-editor'

const props = defineProps<{ editor?: Editor }>()
const visible = ref(false)
const value = ref('')

function confirm() {
  props.editor
    ?.chain()
    .focus()
    .insertContent(`<p>${value.value}</p>`)
    .run()
  visible.value = false
}
</script>
```

异步确认前应重新检查 Editor 是否仍然可用。不要无条件复用已经失效的旧选区位置。

## 源码项目增加菜单

以下步骤只适用于修改本仓库源码。

### 1. 创建菜单组件

在 `src/components/menus/toolbar/insert/` 下创建：

```vue
<!-- notice.vue -->
<template>
  <menus-button
    ico="plus"
    text="插入提示"
    tooltip="插入业务提示内容"
    @menu-click="insertNotice"
  />
</template>

<script setup lang="ts">
const editor = inject('editor')

function insertNotice() {
  editor.value
    ?.chain()
    .focus()
    .insertContent('<p>这是一段业务提示内容。</p>')
    .run()
}
</script>
```

仓库内部 SFC 会自动导入 Vue API、composables 和按目录命名的组件。独立 `.ts` 文件仍需显式 import。

### 2. 同时修改两种工具栏

在 `src/components/toolbar/classic.vue` 和 `src/components/toolbar/ribbon.vue` 的“插入”分支中加入：

```vue
<menus-toolbar-insert-notice
  v-if="!disableMenu('notice')"
/>
```

如果只在一种布局添加，切换到另一种工具栏后按钮会消失。

### 3. 新增图标

把 SVG 文件放到：

```text
src/assets/icons/
```

文件名会注册为：

```text
agile-icon-<文件名>
```

组件中通过 `ico="文件名"` 使用。

### 4. 测试按钮

检查：

1. Classic 工具栏可见。
2. Ribbon 工具栏可见。
3. 菜单禁用配置有效。
4. 只读模式下按钮不可执行修改。
5. 点击后插入位置和撤销记录正确。

## 源码项目增加一级菜单

以新增“业务”菜单为例：

1. 在 `src/options/config/index.ts` 的 `toolbar.menus` 中加入 `business`。
2. 在 `src/components/toolbar/index.vue` 的菜单名称映射中加入 `business`。
3. 在 `src/locales/zh-CN.json` 和 `src/locales/en-US.json` 中加入菜单名称。
4. 在 `classic.vue` 和 `ribbon.vue` 增加 `currentMenu === 'business'` 分支。
5. 为两种布局增加 `toolbar_business` 插槽。
6. 检查 `src/options/schema.ts` 对 `toolbar.menus` 的校验。
7. 测试切换、隐藏、插槽和两种布局。

业务项目仅传入一个任意菜单名不会自动创建新选项卡，自定义一级菜单必须修改源码。

## 按钮和命令的关系

```text
菜单按钮
  → 执行已有 Tiptap 命令或业务函数
  → 修改文档
  → renderHTML / NodeView 负责显示
  → 保存时序列化
```

注册 Tiptap 扩展不会自动创建按钮；添加按钮也不会自动允许新的节点类型。

## 常见问题

| 问题 | 检查 |
| --- | --- |
| 按钮看不到 | 菜单是否启用、插槽是否正确、两种工具栏是否都已修改 |
| 点击没有反应 | Editor 是否已初始化、命令是否存在、是否只读 |
| 图标不显示 | SVG 文件名、`ico` 值和 sprite symbol |
| 业务按钮无法获取 Editor | 使用 `created` 事件，不要在父组件 inject |
| 按钮只在一种布局出现 | 同时检查 classic 和 ribbon |
| 扩展注册后仍无按钮 | `extensions` 只注册文档能力 |

## 继续阅读

- [外部组件接入](./custom-components.md)
- [二次开发指南](./SECONDARY_DEVELOPMENT.md)
- [组件方法与事件](./api.md)
