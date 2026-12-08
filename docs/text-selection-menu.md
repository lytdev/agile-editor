# 选区弹框菜单

`AgileTextSelectionMenu` 是可直接在业务项目中使用的选区操作菜单。它负责显示定位、翻转、箭头、点击外部关闭和键盘关闭，业务端只需要提供选区矩形或 `text-select` 事件参数，并处理菜单动作。

它适合阅读预览、只读正文以及任何需要“选中文字后弹出操作栏”的场景。编辑器内部富文本选区浮动菜单仍由 `document.enableBubbleMenu` 控制，两者互不影响。

## 基础接入

```vue
<template>
  <AgileEditor
    :preview="true"
    :text-note="{ enabled: true }"
    @text-select="handleTextSelect"
  />

  <AgileTextSelectionMenu
    v-model:visible="menuVisible"
    :selection="selection"
    theme="light"
    @action="handleMenuAction"
  />
</template>
```

```ts
import { ref } from 'vue'
import {
  AgileTextSelectionMenu,
  type TextSelectionMenuActionPayload,
  type TextSelectionPayload,
} from '@agilehub/agile-editor'
import '@agilehub/agile-editor/style'

const menuVisible = ref(false)
const selection = ref<TextSelectionPayload | null>(null)

function handleTextSelect(payload: TextSelectionPayload) {
  selection.value = payload
  menuVisible.value = true
}

function handleMenuAction({ key }: TextSelectionMenuActionPayload) {
  if (key === 'note') {
    // 打开 AgileTextNoteForm 或业务笔记表单
    return
  }
  // copy / dictionary / encyclopedia / search / ai 由业务端接入
}
```

如果不在编辑器内，也可以直接传入矩形定位：

```vue
<AgileTextSelectionMenu
  v-model:visible="visible"
  :rect="{ left: 320, top: 500, right: 620, bottom: 530, width: 300, height: 30 }"
  :items="items"
  :icons="icons"
/>
```

## 默认菜单项

不传 `items` 时使用以下菜单项：

| key | 默认文字 | 说明 |
| --- | --- | --- |
| `copy` | 复制 | 业务端读取 `selection.text` 执行复制 |
| `note` | 笔记 | 没有 `selection.anchor` 时自动禁用 |
| `dictionary` | 字典 | 业务端接入字典查询 |
| `encyclopedia` | 百科 | 业务端接入百科查询 |
| `search` | 搜索 | 业务端接入站内或外部搜索 |
| `ai` | AI | 业务端接入 AI 能力 |

动作通过 `action` 事件抛出，不会替业务端执行复制、搜索或请求接口。

## 自定义菜单项

`items` 会完整替换默认菜单。可以导入默认项后追加业务项：

```ts
import {
  DEFAULT_TEXT_SELECTION_MENU_ITEMS,
  type TextSelectionMenuItem,
} from '@agilehub/agile-editor'

const items: TextSelectionMenuItem[] = [
  ...DEFAULT_TEXT_SELECTION_MENU_ITEMS,
  {
    key: 'translate',
    label: '翻译',
    icon: 'translate',
    onClick: ({ selection }) => {
      void translate(selection?.text || '')
    },
  },
  {
    key: 'highlight',
    label: '高亮',
    icon: 'highlight',
    visible: ({ selection }) => Boolean(selection?.text),
    disabled: ({ selection }) => selection?.crossBlock === true,
  },
]
```

菜单项字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `key` | `string` | 唯一标识；不填 `icon` 时也作为图标名称 |
| `label` | `string` | 按钮文字，优先于 `labelKey` |
| `labelKey` | `string` | i18n key |
| `icon` | `TextSelectionMenuIcon` | 图标名称、原始 SVG、图片地址或 Vue 组件 |
| `title` | `string \| (context) => string` | 提示文字 |
| `disabledTitleKey` | `string` | 禁用时的提示文字 i18n key |
| `disabled` | `boolean \| (context) => boolean` | 是否禁用 |
| `visible` | `boolean \| (context) => boolean` | 是否显示 |
| `className` | `string` | 追加到按钮上的 class |
| `onClick` | `(context, event) => void` | 业务点击回调；`action` 事件仍会触发 |

`context` 包含 `selection`、`rect` 和 `pointer`。

## 扩展图标

组件内置 `copy`、`note`、`dictionary`、`encyclopedia`、`search`、`ai`、`translate`、`highlight`、`quote`、`link`、`share`、`volume`、`bookmark` 图标。`icons` 会与内置图标合并，因此既可以覆盖默认图标，也可以新增业务图标。

```vue
<script setup lang="ts">
import TranslateIcon from './TranslateIcon.vue'
import type { TextSelectionMenuIcons } from '@agilehub/agile-editor'

const icons: TextSelectionMenuIcons = {
  // 覆盖默认搜索图标
  search: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6"></circle><path d="m15 15 4.5 4.5"></path></svg>`,
  // 使用 Vue 组件
  translate: TranslateIcon,
  // 使用图片地址、data URL 或 SVG 地址
  brand: 'https://example.com/brand-icon.svg',
}

const items = [
  { key: 'search', label: '搜索', icon: 'search' },
  { key: 'translate', label: '翻译', icon: 'translate' },
  { key: 'brand', label: '业务', icon: 'brand' },
]
</script>

<template>
  <AgileTextSelectionMenu
    v-model:visible="visible"
    :selection="selection"
    :items="items"
    :icons="icons"
  />
</template>
```

图标支持以下形式：

- 图标名称：`icon: 'translate'`，从 `icons` 或内置图标中读取；
- 原始 SVG：`icon: '<svg ...>...</svg>'`；
- 图片地址：`icon: 'https://...'`、`data:image/...` 或 `blob:...`；
- Vue 组件：`icon: TranslateIcon`。

需要完全接管图标渲染时，使用 `icon` 插槽：

```vue
<AgileTextSelectionMenu ...>
  <template #icon="{ item }">
    <MyIcon :name="item.key" />
  </template>
</AgileTextSelectionMenu>
```

## Props

| Prop | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| `visible` | `boolean` | `false` | 是否显示，支持 `v-model:visible` |
| `selection` | `TextSelectionPayload \| TextNoteSelection \| null` | `null` | 选区数据，读取 `rect` 和 `pointer` |
| `rect` | `TextNoteRect \| null` | `null` | 直接指定矩形，优先于 `selection.rect` |
| `pointer` | `TextNotePointer \| null` | `null` | 覆盖箭头指向的鼠标位置 |
| `items` | `TextSelectionMenuItem[]` | 默认六项 | 菜单项 |
| `icons` | `Record<string, TextSelectionMenuIcon>` | `{}` | 扩展或覆盖图标 |
| `theme` | `'dark' \| 'light'` | `'dark'` | 深色或浅色主题 |
| `teleport` | `string \| HTMLElement \| false` | `'body'` | 挂载目标；`false` 表示不脱离父节点 |
| `zIndex` | `number` | `6000` | 菜单层级 |
| `gap` | `number` | `10` | 菜单与选区间距，单位 px |
| `padding` | `number` | `12` | 菜单与视口边缘最小距离，单位 px |
| `ariaLabel` | `string` | 国际化文案 | 工具栏无障碍名称 |
| `closeOnOutside` | `boolean` | `true` | 点击外部关闭 |
| `closeOnEscape` | `boolean` | `true` | 按 Escape 关闭 |
| `closeOnScroll` | `boolean` | `true` | 滚轮、触摸移动或页面滚动时关闭 |
| `closeOnAction` | `boolean` | `true` | 点击菜单项后自动关闭 |

## 事件

| 事件 | 参数 | 说明 |
| --- | --- | --- |
| `update:visible` | `boolean` | 用于 `v-model:visible` |
| `visible-change` | `boolean` | 显隐变化 |
| `action` | `TextSelectionMenuActionPayload` | 点击菜单项，包含 `key`、`item`、`context` 和原生事件 |
| `close` | 无 | 菜单请求关闭 |

## 实例方法

| 方法 | 说明 |
| --- | --- |
| `close()` | 请求关闭菜单 |
| `updatePosition()` | 重新测量尺寸并计算位置；一般无需手动调用 |

## 样式定制

组件使用以下 CSS 变量，可以在业务容器中覆盖：

```css
.agile-text-selection-menu {
  --agile-text-selection-menu-bg: #2b2b2b;
  --agile-text-selection-menu-color: #fff;
  --agile-text-selection-menu-hover: rgb(255 255 255 / 12%);
  --agile-text-selection-menu-disabled: rgb(255 255 255 / 35%);
  --agile-text-selection-menu-border: transparent;
  --agile-text-selection-menu-shadow: 0 8px 20px rgb(0 0 0 / 24%);
}
```

深色阅读背景使用 `theme="dark"`，浅色阅读背景使用 `theme="light"`。
