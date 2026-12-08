# Agile Editor 二次开发指南

本文面向已经能运行 Vue 项目的开发者，介绍两条扩展路线：**修改编辑器源码，增加内置能力**；**不改编辑器源码，在引用 npm 包的业务项目中扩展能力**。安装先看 [README](../README.md)，完整配置见 [配置文档](./configuration.md)。

本文以本仓库当前代码为准，使用 TypeScript、Vue 3 和 Tiptap 3。Umo 文档可以帮助理解设计思路，但示例中的组件名、导入路径和配置项不能原样照搬到 Agile Editor；本项目并没有提供 `toolbar.extensions` 配置。

## 目录

- [1. 选择扩展方式](#1-选择扩展方式)
- [2. 先理解组件和插件的区别](#2-先理解组件和插件的区别)
  - [完整开发顺序与调用关系](#21-完整开发顺序与调用关系)
  - [工具栏到底在哪里定义](#22-工具栏到底在哪里定义)
  - [注册的三个层次](#23-注册的三个层次)
- [3. 编写一个可复用的说明块插件](#3-编写一个可复用的说明块插件)
  - [插件接口和完整代码](#31-定义文档节点和命令)
  - [编辑态与保存态的渲染关系](#34-插件如何渲染保存和重新显示)
- [4. 在业务项目中接入组件和插件](#4-在业务项目中接入组件和插件)
- [5. 在编辑器源码中添加组件和插件](#5-在编辑器源码中添加组件和插件)
- [6. 其他扩展方式](#6-其他扩展方式)
- [7. 验证和排查问题](#7-验证和排查问题)
- [8. 参考资料](#8-参考资料)

## 1. 选择扩展方式

| 想做什么                                     | 推荐入口                          | 是否修改编辑器源码 |
| -------------------------------------------- | --------------------------------- | ------------------ |
| 添加“审批”“插入业务内容”等业务按钮           | 工具栏插槽 + 自己的 Vue 组件      | 否                 |
| 添加能保存、重新打开的文档节点或文字格式     | `extensions` + Tiptap Node / Mark | 否                 |
| 添加快捷键或编辑行为                         | `extensions` + Tiptap Extension   | 否                 |
| 改字体列表、颜色列表、上传和保存逻辑         | `dicts` 和回调配置                | 否                 |
| 修改内置菜单、默认节点交互或增加一级菜单     | 本仓库的组件、扩展和配置文件      | 是                 |
| 将某个业务插件变成所有使用者都能用的内置功能 | 源码注册 + 构建并发布自己的包     | 是                 |

优先选择不改源码的方式，后续升级编辑器时冲突更少。第 3 节的插件代码两条路线都能用，第 4 节介绍业务接入，第 5 节介绍源码接入；**同一个插件只能选择一个位置注册，不能重复注册**。

## 2. 先理解组件和插件的区别

一次“插入说明块”的操作可以拆成：

```text
Vue 菜单按钮 → 调用 Tiptap 命令 → 更新文档节点 → NodeView 显示交互界面
                                          ↓
                                getHTML / getJSON 保存内容
```

| 名称               | 负责什么                           | 常用接口                           |
| ------------------ | ---------------------------------- | ---------------------------------- |
| Vue 组件           | 按钮、弹窗、业务表单等界面         | props、事件、插槽                  |
| Node               | 文档结构，例如图片、说明块、表格   | `Node.create()`                    |
| Mark               | 文字上的格式，例如重点标记         | `Mark.create()`                    |
| Extension          | 不新增文档结构的命令、快捷键、行为 | `Extension.create()`               |
| NodeView           | 一个节点在编辑器里的交互视图       | `VueNodeViewRenderer()`            |
| ProseMirror Plugin | 更底层的状态、事务和编辑器行为     | 扩展内的 `addProseMirrorPlugins()` |

注意三种不同的“插件”：

- `app.use(useAgileEditor, options)` 是 **Vue 安装插件**，用于注册主组件、提供默认配置。
- `extensions: [MyExtension]` 是 **Tiptap 扩展注册**，用于增加编辑能力。
- `addProseMirrorPlugins()` 是 Tiptap 扩展里的底层能力；不要把原始 ProseMirror Plugin 直接塞进 `extensions`。

注册文档插件不会自动生成按钮；只添加按钮也不会自动让编辑器识别新的文档节点。只调用已有的加粗、插入图片等命令时，不需要再写插件。

内置表格的 JSON 结构为 `tableFigure → tableCaption + table → tableRow → tableCell/tableHeader`。`tableCaption` 是包含行内文字和格式标记的文本节点，使用正文的选区、工具栏和撤销记录；HTML 保存为真实的 `<table><caption>…</caption><tbody>…</tbody></table>`。标题显隐通过 `toggleTableCaption()` 切换，隐藏时保留文字。加载或插入旧版 JSON 表格时，会将原来的 `caption` / `captionHtml` 属性转换为标题节点。

表格选区进入编辑状态时，`table-quick-toolbar` 会定位到表格上方，提供整表选择、表格属性、行属性和单元格属性。宽度、高度、边框和标题使用表格节点属性保存；纯色、渐变和图片背景写入对应节点的 `inlineStyle`。行级边框和背景通过 `setTableRowCellAttributes()`、`setTableRowBackgroundStyle()` 同步到当前行所有单元格，避免表头单元格背景覆盖行背景。

由于表格标题会让 `<table>` 的第一个子节点变为 `<caption>`，列宽拖拽使用 `table-column-resize.ts` 显式查找 `<colgroup>`，不能依赖 ProseMirror 默认的 `table.firstChild` 假设。

### 2.1 完整开发顺序与调用关系

先确定要做的功能：**在“插入”工具栏放一个“插入说明块”按钮；点击后正文出现可编辑的说明块；保存再打开仍保留内容。** 下文始终使用这一例子，不需要把不同示例拼在一起猜测。

建议按下面顺序开发，最后统一启动验证。在插件未注册前，先写好按钮文件即可，不要点击调用还不存在的命令。

| 步骤              | 你需要完成的事情                                                   | 完成后的结果                         | 详细代码        |
| ----------------- | ------------------------------------------------------------------ | ------------------------------------ | --------------- |
| 1. 定义工具栏入口 | 确定属于 `insert` 菜单，编写按钮文本、图标、禁用条件和点击处理函数 | 按钮知道应该调用 `insertNoticeBox()` | 第 4.2 / 5.3 节 |
| 2. 编写插件       | 定义 `name: 'noticeBox'`、标题属性、正文结构、插入命令             | Tiptap 知道“说明块是什么、怎么插入”  | 第 3.1 节       |
| 3. 编写渲染组件   | 编写 NodeView，并在 `addNodeView()` 中关联它                       | 说明块有编辑界面，可修改和删除       | 第 3.2～3.4 节  |
| 4. 注册插件       | 在业务 `extensions` 或源码注册中心二选一加入插件                   | Editor 初始化时安装节点、命令和视图  | 第 4.3 / 5.2 节 |
| 5. 挂载按钮       | 业务项目使用 `toolbar_insert`；源码项目修改两种工具栏布局          | 用户能在“插入”工具栏找到入口         | 第 4.3 / 5.3 节 |
| 6. 验证保存与回显 | 实现并检查 HTML 解析、输出及保存回调                               | 编辑态、保存态和重新打开一致         | 第 3.4 / 7 节   |

下面是**初始化时的关系**。左右两条分支都完成，功能才完整：

```mermaid
flowchart TD
    App["业务页面或 dev/app.vue"] --> Root["AgileEditor：接收配置和插槽"]
    Root --> Toolbar["components/toolbar/index.vue"]
    Toolbar --> Layout["classic.vue 或 ribbon.vue"]
    Layout --> Button["源码菜单组件 或 toolbar_insert 插槽按钮"]
    Root --> Host["components/editor/index.vue"]
    Builtin["extensions/index.ts：getDefaultExtensions()"] --> Host
    Custom["业务配置：options.extensions"] --> Host
    Host --> Editor["new Editor：合并扩展，创建文档模型"]
    Editor --> Commands["安装 insertNoticeBox 命令"]
    Editor --> View["注册 noticeBox 的 Vue NodeView"]
    Button -. "点击后调用同一个 Editor 的命令" .-> Commands
```

下面是**点击按钮后的调用顺序**，不是“按钮直接把 Vue 组件插到正文里”：

```mermaid
sequenceDiagram
    actor User as 用户
    participant Button as 菜单按钮
    participant Editor as Tiptap Editor
    participant Plugin as NoticeBox 扩展
    participant Doc as 文档状态
    participant View as Vue NodeView
    User->>Button: 点击插入说明块
    Button->>Editor: chain().focus().insertNoticeBox().run()
    Editor->>Plugin: 执行 addCommands 定义的命令
    Plugin->>Doc: insertContent 写入 noticeBox 节点
    Doc-->>Editor: 事务更新文档状态
    Editor->>View: 用对应 NodeView 显示节点
    User->>View: 修改标题
    View->>Editor: updateAttributes({ title })
    Editor->>Doc: 写入新的节点属性
    Doc-->>View: 新属性回传，界面更新
```

如果 Markdown 阅读器不支持 Mermaid，按以下文字理解即可：**工具栏 → 按钮 → 命令 → 文档事务 → 节点视图**。保存则从文档模型输出，而不是截取 NodeView 的 DOM。

### 2.2 工具栏到底在哪里定义

工具栏分为三层，不要混为一个“插件配置”：

| 层次           | 本例的值            | 谁负责                                    | 不负责什么             |
| -------------- | ------------------- | ----------------------------------------- | ---------------------- |
| 一级菜单       | `insert`，即“插入”  | `toolbar.menus`、工具栏名称映射和布局分支 | 不注册文档插件         |
| 菜单中的按钮   | “插入说明块”        | 菜单 Vue 组件或业务插槽组件               | 不自动创建新节点类型   |
| 按钮调用的能力 | `insertNoticeBox()` | 扩展的 `addCommands()`                    | 不决定按钮放在哪个菜单 |

**源码内的按钮放置位置：**`src/components/toolbar/classic.vue` 已有 `currentMenu === 'insert'` 分支。将新组件放进这个分支的现有按钮组，例如放在 `menus-toolbar-insert-callout` 后面。`ribbon.vue` 的插入分组也加入同一组件。不是把整个工具栏文件替换成下面这段。

```vue
<!-- 布局片段：追加到已有的插入工具栏按钮组内 -->
<menus-toolbar-insert-callout v-if="!disableMenu('callout')" />
<menus-toolbar-insert-notice-box v-if="!disableMenu('noticeBox')" />
```

**业务项目的按钮放置位置：**在 `<AgileEditor>` 中声明 `#toolbar_insert`。主组件将这个插槽转交给 `toolbar/index.vue`，再转交给当前布局里的 `<slot name="toolbar_insert" />`。不需要、也不应该从 npm 包中导入 `classic.vue`。

按钮定义中各字段的职责如下，源码的 `<menus-button>` 与对外的 `<AgileMenuButton>` 使用的是同一个按钮组件：

| 字段或事件    | 本例如何使用                                   | 注意事项                                               |
| ------------- | ---------------------------------------------- | ------------------------------------------------------ |
| `text`        | `插入说明块`，源码使用 `t('insert.noticeBox')` | 只是显示文案，与扩展名称无关                           |
| `ico`         | 可选的 `notice-box` 图标                       | 源码需有对应 SVG；文字按钮可省略，不要引用不存在的图标 |
| `disabled`    | Editor 未就绪或只读时禁用                      | 插入到当前选区是否合法，还可用 `editor.can()` 查询     |
| `menu-active` | 切换型按钮可按 `isActive()` 设置               | 普通“插入”按钮不必有选中态；它不会自动监听所有状态变化 |
| `@menu-click` | 调用 `insertNotice()`                          | 在处理函数里执行编辑器命令；不要直接操作正文 DOM       |

实际事件链为 `TDesign button click → menus/button.vue 的 menuClick() → attrs.onMenuClick → 你的 insertNotice()`。一般使用 `@menu-click` 即可，不需要再绑一次 `@click`，否则可能造成重复操作。

### 2.3 注册的三个层次

“已经注册，为什么看不到”通常是因为只做了其中一层：

| 注册层次         | 源码开发                                            | 业务项目                             | 验证方法                                               |
| ---------------- | --------------------------------------------------- | ------------------------------------ | ------------------------------------------------------ |
| Vue 组件可被识别 | 目录自动注册，或显式 import                         | 显式 import `NoticeButton.vue`       | 无组件无法解析警告                                     |
| 按钮进入布局     | 在 classic 和 ribbon 中写组件标签                   | 在 `toolbar_insert` 插槽中写组件标签 | “插入”工具栏能看到按钮                                 |
| Tiptap 安装插件  | `getDefaultExtensions()` 的扩展对象追加 `NoticeBox` | `options.extensions: [NoticeBox]`    | `editor.schema.nodes.noticeBox` 存在，自定义命令可调用 |

Vue 自动注册只是让模板识别组件标签，不会自动把它放进工具栏；创建 `src/extensions/notice-box/` 文件夹也不会自动注册插件。`app.use(useAgileEditor)` 更不等于注册自定义文档节点。

本例涉及的名字应一一对应：

```text
工具栏分类 insert
  └─ notice-box.vue / NoticeButton.vue（按钮组件，文件名可按约定命名）
       └─ insertNoticeBox()（命令名，与 addCommands 中的键完全相同）
            └─ noticeBox（节点 name，与插入数据中的 type 完全相同）
                 └─ NoticeBoxView（由 addNodeView 明确关联的 Vue 组件）
```

HTML 中的 `data-type="notice-box"` 是保存和识别 HTML 的标识，需在 `parseHTML()` 与 `renderHTML()` 中保持一致；它不需要和 camelCase 的节点名相同。

## 3. 编写一个可复用的说明块插件

下面实现一个“标题可修改、正文可输入、支持删除”的说明块。源码和业务项目使用相同的三个文件，仅放置目录和注册位置不同。

```text
notice-box/
├─ index.ts          定义节点、属性、命令和 HTML 保存规则
├─ node-view.vue     编辑标题、输入正文、删除节点的界面
└─ style.css         编辑态和 HTML 展示共用的样式
```

这里用普通 CSS，避免业务项目额外安装 Less。仓库源码开发也可改成 `style.less`，并同步修改导入后缀。

### 3.1 定义文档节点和命令

先明确插件的数据约定，再写界面：标题存在 `attrs.title`，可编辑正文存在 `content`。不要把整段正文也塞进标题属性，或仅存到 Vue 组件的局部变量中。

本例插入后的节点数据形状如下，外围仍属于整篇文档的 `doc.content`：

```json
{
  "type": "noticeBox",
  "attrs": { "title": "业务说明" },
  "content": [
    { "type": "paragraph", "content": [{ "type": "text", "text": "说明正文" }] }
  ]
}
```

| 插件接口                     | 在本例中的作用                           | 什么时候用到                                         |
| ---------------------------- | ---------------------------------------- | ---------------------------------------------------- |
| `name` / `group` / `content` | 定义节点身份、所属块级分组、允许的子内容 | Editor 初始化文档结构时                              |
| `addOptions()`               | 定义 `defaultTitle` 等开发者配置         | 注册前通过 `.configure()` 配置                       |
| `addAttributes()`            | 定义每一个说明块保存的标题               | 节点创建、修改和 HTML 转换时                         |
| `addCommands()`              | 暴露 `insertNoticeBox()`                 | 用户点击菜单或业务调用命令时                         |
| `addNodeView()`              | 指定编辑器里用哪个 Vue 组件显示节点      | 编辑器为此类节点创建视图时                           |
| `renderHTML()`               | 定义保存的 HTML 标签与属性               | HTML 序列化；无自定义 NodeView 时也用于默认 DOM 渲染 |
| `parseHTML()`                | 识别导入 HTML 并还原节点                 | 加载 HTML 或粘贴相应 HTML 时                         |

`options` 是插件级配置，`attrs` 是单个节点的数据；修改某个说明块的标题应该更新 `attrs`，而不是重新 `.configure()` 整个插件。

创建 `notice-box/index.ts`：

```typescript
/**
 * 作用：提供可编辑标题和正文的说明块。
 * 用法：注册 NoticeBox 后，调用 editor.commands.insertNoticeBox('提示')。
 * 注意：需要同时保留 paragraph 扩展；不能重复注册同名节点。
 */
import { Node, mergeAttributes } from '@tiptap/core'
import { VueNodeViewRenderer } from '@tiptap/vue-3'
import NoticeBoxView from './node-view.vue'
import './style.css'

interface NoticeBoxOptions {
  /** 插入时未传入标题所使用的默认文字。 */
  defaultTitle: string
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    noticeBox: {
      /** 在选区插入说明块；title 为可选标题，返回命令执行结果。 */
      insertNoticeBox: (title?: string) => ReturnType
    }
  }
}

export const NoticeBox = Node.create<NoticeBoxOptions>({
  name: 'noticeBox',
  group: 'block',
  content: 'paragraph+',
  defining: true,

  addOptions() {
    return { defaultTitle: '说明' }
  },

  addAttributes() {
    return {
      title: {
        default: this.options.defaultTitle,
        parseHTML: (element) => element.getAttribute('data-title'),
        renderHTML: (attributes) => ({ 'data-title': attributes.title }),
      },
    }
  },

  parseHTML() {
    return [
      {
        tag: 'aside[data-type="notice-box"]',
        contentElement: '[data-notice-content]',
      },
    ]
  },

  renderHTML({ node, HTMLAttributes }) {
    return [
      'aside',
      mergeAttributes(HTMLAttributes, {
        'data-type': 'notice-box',
        class: 'agile-notice-box',
      }),
      ['div', { class: 'agile-notice-title' }, node.attrs.title],
      ['div', { 'data-notice-content': '' }, 0],
    ]
  },

  addNodeView() {
    return VueNodeViewRenderer(NoticeBoxView)
  },

  addCommands() {
    return {
      insertNoticeBox:
        (title = this.options.defaultTitle) =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            attrs: { title },
            content: [{ type: 'paragraph' }],
          }),
    }
  },
})
```

关键点：

- `name` 是文档中的节点类型，不是 Vue 组件名；保存的 JSON 也会使用它，发布后不要随意更名。
- `content: 'paragraph+'` 表示至少包含一个段落，因此插入命令也创建一个空段落。这里不使用 `atom: true`，因为正文需要继续编辑。
- `attrs.title` 保存业务数据；只存在 Vue 局部 `ref` 中的数据不会自动进入文档。
- `renderHTML()` 中的 `0` 是正文插入位置，不是文本“0”。`contentElement` 则让重新加载 HTML 时只读取正文，不把标题再当成正文。
- `insertNoticeBox(title)` 返回布尔执行结果；通过 `chain()` 链式调用时，最后必须执行 `.run()`。
- 这个命令在选区插入新节点，**不是把当前段落转换成说明块**。转换已有内容需要另写包裹或替换命令，不能用空节点插入代替。

### 3.2 编写节点交互组件

创建 `notice-box/node-view.vue`：

```vue
<template>
  <NodeViewWrapper as="aside" class="agile-notice-box">
    <div class="agile-notice-toolbar" contenteditable="false">
      <input
        aria-label="说明块标题"
        :value="node.attrs.title"
        :disabled="!editor.isEditable"
        @change="updateTitle"
      />
      <button v-if="editor.isEditable" type="button" @click="deleteNode">
        删除
      </button>
    </div>
    <NodeViewContent as="div" data-notice-content="" />
  </NodeViewWrapper>
</template>

<script setup lang="ts">
import { NodeViewContent, NodeViewWrapper, nodeViewProps } from '@tiptap/vue-3'

const props = defineProps(nodeViewProps)

/** 将输入框的新标题写入节点属性；event 为输入事件，无返回值。 */
function updateTitle(event: Event): void {
  if (!props.editor.isEditable) return
  props.updateAttributes({
    title: (event.target as HTMLInputElement).value,
  })
}
</script>
```

`NodeViewContent` 才是 Tiptap 管理的可编辑正文。标题输入框、删除按钮等控制区域要设置 `contenteditable="false"`，避免它们被当作文档文字。修改数据使用 `updateAttributes()`，删除使用 `deleteNode()`，不要直接改 DOM 或 `node.attrs`，否则保存、撤销和重做可能不同步。

### 3.3 添加显示样式

创建 `notice-box/style.css`：

```css
.agile-notice-box {
  margin: 12px 0;
  padding: 12px;
  border: 1px solid #94bfff;
  border-radius: 6px;
  background: #f0f6ff;
}

.agile-notice-toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
}

.agile-notice-toolbar input {
  flex: 1;
  min-width: 0;
}

.agile-notice-title {
  margin-bottom: 8px;
  font-weight: 600;
}
```

**NodeView 不等于保存的 HTML。** 编辑器显示的是 Vue 组件；`getHTML()` 使用 `renderHTML()`，不会保存输入框和删除按钮。独立展示保存的 HTML 时，需要另行加载这些 CSS；只有 HTML 字符串不会附带样式文件。服务端清洗 HTML 时也要允许需要的 `data-*` 属性，否则重新加载会丢失节点信息。

### 3.4 插件如何渲染、保存和重新显示

同一节点有两种渲染路径，必须分别实现和验证：

```mermaid
flowchart TD
    Data["文档模型：noticeBox + attrs + content"] --> Edit["编辑器中的显示"]
    Edit --> Register["addNodeView → VueNodeViewRenderer"]
    Register --> Vue["node-view.vue"]
    Vue --> Controls["标题输入框和删除按钮：不可编辑的控制区"]
    Vue --> Body["NodeViewContent：Tiptap 管理正文"]
    Vue -. "updateAttributes / deleteNode" .-> Data
    Data --> Save["getHTML → renderHTML"]
    Save --> HTML["aside + data-title + 正文 HTML；不包含编辑按钮"]
    HTML --> Load["加载 HTML → parseHTML + 属性解析"]
    Load --> Data
    Data --> JSON["getJSON：直接序列化文档数据"]
```

**编辑时逐步发生什么：**

1. `src/components/editor/index.vue` 将创建好的 Editor 传给 `<editor-content :editor="editor" />`，这才是正文挂载位置，不是工具栏插槽。
2. 插入命令把 `type: 'noticeBox'` 写入文档。Tiptap 根据这个类型找到 NoticeBox 扩展。
3. 扩展的 `addNodeView()` 返回 Vue 节点视图渲染器，渲染 `node-view.vue`。Vue 组件不需要再手工放进 `EditorContent` 模板。
4. `nodeViewProps` 提供 `node`、`editor`、`updateAttributes`、`deleteNode` 等参数。`node.attrs.title` 用于标题回显；`NodeViewContent` 接管正文显示和输入。
5. 用户改标题时，`updateAttributes()` 发起文档更新，新的属性再传回视图；用户输入正文由 Tiptap 正常编辑流程更新子节点。删除按钮调用 `deleteNode()` 删除整个说明块。

**保存与重开时逐步发生什么：**

1. 业务保存调用 `getHTML()` 时，Tiptap 根据 `renderHTML()` 输出节点。此过程不读取输入框的 DOM 值，因此先前必须用 `updateAttributes()` 把标题写回文档。
2. 保存的结构大致如下。实际输出可能带有项目其他扩展增加的 ID 或样式属性。

```html
<aside data-type="notice-box" data-title="业务说明" class="agile-notice-box">
  <div class="agile-notice-title">业务说明</div>
  <div data-notice-content=""><p>说明正文</p></div>
</aside>
```

3. 重新加载时必须仍然注册 NoticeBox。`parseHTML()` 匹配 `aside[data-type="notice-box"]`，属性解析读取 `data-title`，`contentElement` 指定只把正文容器里的内容变成子节点。
4. 得到文档节点后，再走前面的 NodeView 渲染流程。标题从 `attrs.title` 回显，正文由 `NodeViewContent` 回显。

NodeView 中没有表单也可以：简单节点可以不实现 `addNodeView()`，用 `renderHTML()` 定义默认显示；只有需要按钮、输入框、弹窗、第三方组件等交互时，才有必要使用自定义 NodeView。

如果要“点击节点打开弹框修改”，编辑弹框应先读取当前 `node.attrs`，确认后调用该节点的 `updateAttributes()`。如果编辑的是子正文，需要使用编辑器命令或事务更新正文，不能把修改后的文字只留在弹框里。取消时不提交修改。**编辑旧节点不要再调用 `insertNoticeBox()`，否则会新增第二个节点。**

## 4. 在业务项目中接入组件和插件

本路线不修改编辑器包。假设已经按照 README 安装并运行 `@agilehub/agile-editor`。

### 4.1 准备文件和依赖

将第 3 节的文件放在业务项目的 `src/editor/notice-box/`。直接使用到 Tiptap API 的项目，应声明相应依赖；本仓库当前使用 `3.32.0`：

```bash
npm install @tiptap/core@3.32.0 @tiptap/vue-3@3.32.0
```

升级编辑器时重新检查版本，不要将 Tiptap 2 或不匹配的 Tiptap 包混进来。业务项目中的 `@/` 指向业务自己的源码，不是编辑器包里的源码。

### 4.2 添加业务菜单组件

创建业务项目的 `src/components/NoticeButton.vue`：

```vue
<template>
  <AgileMenuButton
    text="插入说明块"
    :disabled="!editor?.isEditable"
    @menu-click="insertNotice"
  />
</template>

<script setup lang="ts">
import type { Editor } from '@tiptap/core'
import { AgileMenuButton } from '@agilehub/agile-editor'

const props = defineProps<{ editor: Editor | null }>()

/** 在当前选区插入说明块；无参数、无返回值。 */
function insertNotice(): void {
  if (!props.editor?.isEditable) return
  props.editor.chain().focus().insertNoticeBox().run()
}
</script>
```

这里复用编辑器按钮的外观和事件。`AgileMenuButton` 依赖编辑器提供的上下文，应放在编辑器插槽中，不要作为编辑器外部的兄弟组件使用。外部按钮可以用原生 `<button>` 或业务 UI 库按钮，并通过拿到的 Editor 实例调用命令。

### 4.3 注册插件并把按钮放进工具栏

业务项目的 `src/App.vue`：

```vue
<template>
  <AgileEditor v-bind="options" @created="onCreated">
    <template #toolbar_insert>
      <NoticeButton :editor="currentEditor" />
    </template>
  </AgileEditor>
</template>

<script setup lang="ts">
import { shallowRef } from 'vue'
import type { Editor } from '@tiptap/core'
import AgileEditor from '@agilehub/agile-editor'
import '@agilehub/agile-editor/style'
import NoticeButton from './components/NoticeButton.vue'
import { NoticeBox } from './editor/notice-box'

const currentEditor = shallowRef<Editor | null>(null)
const storageKey = 'agile-notice-demo:html'
const options = {
  editorKey: 'notice-demo',
  height: '80vh',
  extensions: [NoticeBox.configure({ defaultTitle: '业务说明' })],
  document: {
    content: localStorage.getItem(storageKey) || '<p>请在此处插入说明块。</p>',
  },
  async onSave(content: { html: string }) {
    localStorage.setItem(storageKey, content.html)
    return { status: 'success', message: '已保存到本地' }
  },
}

/** created 的载荷包含底层 Editor 实例；存储实例，无返回值。 */
function onCreated({ editor }: { editor: Editor }): void {
  currentEditor.value = editor
}
</script>
```

运行后：打开“插入”工具栏 → 点击“插入说明块” → 修改标题和正文 → 点击保存 → 刷新检查回显。`onSave` 必须是异步函数并返回保存结果，不能只执行存储而没有返回值。示例的 `localStorage` 仅供单机演示，生产环境将 `onSave` 改为后端接口，失败时应抛出错误，不要假装保存成功。

这里使用 `shallowRef`，避免对 Editor 类实例做深层响应式代理。父页面不能通过 `inject('editor')` 获取子编辑器提供的实例，所以通过 `created` 事件获取，再传给业务组件。编辑器内部组件则可直接使用它的 `provide/inject`。

`extensions` 在 Editor 创建时注册。需要切换插件列表时，应先保存内容，再通过 Vue `key` 等方式重新创建编辑器；仅修改数组不会动态重建 schema。

### 4.4 可用插槽和公开组件

| 入口                                                               | 用途与注意事项                                                       |
| ------------------------------------------------------------------ | -------------------------------------------------------------------- |
| `toolbar_base`                                                     | 开始工具栏追加业务组件                                               |
| `toolbar_insert`                                                   | 插入工具栏追加业务组件，本例使用此插槽                               |
| `toolbar_table`、`toolbar_tools`、`toolbar_view`、`toolbar_review` | 对应工具栏追加组件；所属菜单需要启用                                 |
| `toolbar_actions`                                                  | 工具栏操作区域                                                       |
| `bubble_menu`                                                      | 编辑器浮动菜单中的自定义内容；受浮动菜单显示条件约束，不是常驻工具栏 |
| `AgileMenuButton`                                                  | 菜单按钮，使用 `@menu-click` 执行操作                                |
| `AgileDialog`、`AgileTooltip`                                      | 可显式导入复用的弹窗和提示组件                                       |

工具栏插槽会提供 `toolbar-mode`（`classic` 或 `ribbon`），但不会自动提供 `editor` 参数。可通过 `#toolbar_insert="{ toolbarMode }"` 获取布局模式，按需调整按钮尺寸。

`useAgileEditor` 只全局注册主组件，不会自动注册上面的辅助组件。业务项目也没有本仓库的自动导入配置，请明确写出 Vue API、组件和插件的 import。

若按钮需要打开弹窗：在业务组件中维护显隐和表单数据，确认后调用命令或 `updateAttributes()`。弹窗打开期间焦点可能离开正文，执行命令前调用 `focus()`；异步操作还需考虑选区变化，不能无条件复用已经失效的位置。只读模式下禁用修改、删除和确认按钮。

## 5. 在编辑器源码中添加组件和插件

本路线适用于维护编辑器本身。开发服务器运行的是源码示例，构建后的 npm 包才是业务方使用的产物。

### 5.1 先找到修改位置

| 文件或目录                                             | 二次开发时的作用                             |
| ------------------------------------------------------ | -------------------------------------------- |
| `dev/app.vue`                                          | 本地调试和演示入口，不是 npm 包的入口        |
| `src/components/index.ts`                              | 对外导出组件、安装插件和类型                 |
| `src/components/index.vue`                             | 顶层状态、事件、公开方法、插槽和依赖注入     |
| `src/components/editor/index.vue`                      | 创建 Editor，合并默认扩展与业务 `extensions` |
| `src/extensions/index.ts`                              | 内置扩展注册中心                             |
| `src/extensions/`                                      | Node、Mark、Extension、NodeView 和样式       |
| `src/components/menus/toolbar/`                        | 菜单按钮及对应弹窗                           |
| `src/components/toolbar/classic.vue`、`ribbon.vue`     | 两种工具栏布局的组件放置位置                 |
| `src/options/config/index.ts`、`src/options/schema.ts` | 默认配置与配置校验                           |
| `src/locales/zh-CN.json`、`src/locales/en-US.json`     | 中英文文案                                   |

### 5.2 注册内置插件

1. 将第 3 节三个文件放进本仓库 `src/extensions/notice-box/`。
2. 在 `src/extensions/index.ts` 导入插件：

```typescript
import { NoticeBox } from './notice-box'
```

3. 找到同文件的 **`getDefaultExtensions()` 函数内部**已有的 `const extensions = { ... }`，在其中追加一项。不是在文件最外层新建另一个同名对象，也不是只修改业务的配置类型。以下 diff 展示具体插入位置：

```diff
 const extensions = {
   // 保留已有扩展
   callout: Callout,
+  noticeBox: NoticeBox,
   // 保留后续扩展
 }
```

这里有意让配置键、扩展 `name` 和后面的菜单禁用标识都使用 `noticeBox`，便于联动。若该节点需要全局自动 ID，还要将名称加入同文件的 `nodeTypes` 列表，并验证 `document.enableNodeId` 开关下的行为。

**这一步为什么能完成注册？** 该函数末尾遍历 `Object.values(extensions)`，把未被禁用的普通扩展加入 `buildInExtensions` 并返回。`src/components/editor/index.vue` 接收返回值，再与 `options.value.extensions` 合并后传给 `new Editor({ extensions: ... })`。所以注册的最终落点是 Editor 的 `extensions`，不是菜单组件。

```text
src/extensions/notice-box/index.ts 导出 NoticeBox
  → src/extensions/index.ts 导入并加入函数内 extensions 对象
  → getDefaultExtensions() 返回包含 NoticeBox 的数组
  → components/editor/index.vue 合并业务 options.extensions
  → new Editor({ extensions: 合并后的数组 })
  → 安装 noticeBox 节点、insertNoticeBox 命令和 Vue NodeView
```

注册为默认扩展后，不要再在 `dev/app.vue` 的 `extensions` 中注册一次。本项目已初始化 StarterKit 和其他基础节点，也不要为了自定义节点再次引入完整 StarterKit。

### 5.3 添加内置菜单组件

创建 `src/components/menus/toolbar/insert/notice-box.vue`：

```vue
<template>
  <menus-button
    :text="t('insert.noticeBox')"
    :disabled="!editor?.isEditable"
    @menu-click="insertNotice"
  />
</template>

<script setup lang="ts">
import { inject, type Ref } from 'vue'
import type { Editor } from '@tiptap/core'

const editor = inject<Ref<Editor | null>>('editor')

/** 使用父编辑器的实例插入说明块；无参数、无返回值。 */
function insertNotice(): void {
  if (!editor?.value?.isEditable) return
  editor.value.chain().focus().insertNoticeBox().run()
}
</script>
```

本仓库的 `.vue` 文件自动导入 `t()` 等 composables，组件按目录命名空间自动注册。模板会解包 ref，脚本则用 `editor.value`。已有共享状态优先通过 `inject` 取得，不另建一份状态。独立 `.ts` 文件必须显式导入依赖。

接着完成这三处关联：

1. 在 `zh-CN.json` 已有 `insert` 对象中添加 `"noticeBox": "插入说明块"`，在 `en-US.json` 对应位置添加 `"noticeBox": "Insert notice box"`。不要创建重复的 `insert` 键。
2. 在 `classic.vue` 的插入工具栏现有按钮旁加入下面的组件。
3. 在 `ribbon.vue` 的插入工具栏对应分组也加入同样组件。

```vue
<menus-toolbar-insert-notice-box v-if="!disableMenu('noticeBox')" />
```

需要图标时，把 SVG 放入 `src/assets/icons/`，例如 `notice-box.svg`，然后给按钮加 `ico="notice-box"`。构建会注册 `agile-icon-notice-box` symbol。不要依赖业务项目能访问本仓库的图标文件路径；传入原始 SVG 时只使用可信内容。

### 5.4 添加其他源码组件或一级菜单

**普通组件：**在 `src/components/` 创建 Vue SFC，再放到需要的父组件中。表单数据通过 props/事件管理；编辑器已有的共享状态通过注入获取。仓库 SFC 可沿用 `$ref`、`$computed` 语法糖，但业务项目没有配置 Vue Macros 时不能照搬。

**增加一级工具栏菜单：**例如新增“业务”选项卡，不只是写一个组件，还要：

1. 在 `src/options/config/index.ts` 的 `toolbar.menus` 中加入新值。
2. 在 `src/components/toolbar/index.vue` 的 `defaultToolbarMenus` 中增加名称映射。
3. 在两份语言文件中补充 `toolbar.<新菜单值>`。
4. 在 `classic.vue` 和 `ribbon.vue` 中增加对应渲染分支及 `toolbar_<新菜单值>` 插槽。
5. 核对 `src/options/schema.ts` 校验规则，并测试菜单隐藏、切换和两种布局。

目前 `toolbar.menus` 按默认列表校验，且必须保留 `base`。消费 npm 包时，仅配置一个任意的新菜单名不会创建新选项卡；应使用已有插槽或修改源码。

**增加公开配置：**同时维护默认值、`schema.ts` 的校验/合并规则、实际读取逻辑、类型和使用说明。仅在组件内读取一个未声明的新 prop，不等于它已成为编辑器的公开配置。

**导出新组件或插件：**自动注册只对仓库内部有效。若希望使用者能 `import { MyComponent } from '@agilehub/agile-editor'`，还需在 `src/components/index.ts` 显式导出，并检查生成的类型声明。不要让使用者从 `@agilehub/agile-editor/src/...` 导入，包的公开入口没有开放这些路径。

### 5.5 构建并交付

```bash
npm run dev
npm run typecheck
npm run build
npm pack --dry-run
```

开发服务器默认端口为 9000。`build` 会执行类型检查、Vite 库构建和声明文件生成。检查产物中的 JS、CSS、类型和 npm 打包列表，再在独立业务项目验证。业务项目不会因为仓库源码已修改就自动获得新功能，需要安装新的构建产物或更新后的包版本。

当前库构建会外部化依赖。新增第三方运行时库时需正确声明依赖并处理 CSS、资源地址、实例销毁；不要仅安装到本地就认为消费者也能使用。不要未经确认直接发布到公共 npm。

## 6. 其他扩展方式

### 6.1 只新增文字格式

例如给选中文字添加业务标记，无需 NodeView，创建一个 Mark 即可：

```typescript
import { Mark, mergeAttributes } from '@tiptap/core'

export const ReviewTag = Mark.create({
  name: 'reviewTag',
  parseHTML() {
    return [{ tag: 'mark[data-review-tag]' }]
  },
  renderHTML({ HTMLAttributes }) {
    return [
      'mark',
      mergeAttributes(HTMLAttributes, { 'data-review-tag': 'true' }),
      0,
    ]
  },
})
```

将它加入 `extensions`，按钮执行 `editor.chain().focus().toggleMark('reviewTag').run()`。按钮高亮可用 `editor.isActive('reviewTag')`，可执行性用 `editor.can()` 查询。业务页面若需随选区变化刷新按钮状态，应监听编辑器事件，而不是只依赖普通 Editor 属性自动触发 Vue 更新。

### 6.2 只新增快捷键或行为

在已经注册 NoticeBox 的前提下，可添加一个不产生新节点的行为扩展：

```typescript
import { Extension } from '@tiptap/core'

export const NoticeShortcut = Extension.create({
  name: 'noticeShortcut',
  addKeyboardShortcuts() {
    return {
      'Mod-Shift-y': () => this.editor.commands.insertNoticeBox(),
    }
  },
})
```

注册为 `extensions: [NoticeBox, NoticeShortcut]`。`Mod` 对应 Windows 的 Ctrl 或 macOS 的 Command；选择快捷键前检查浏览器和内置功能是否已占用。更复杂的状态和事务处理可在扩展中使用 `addProseMirrorPlugins()`，优先从 `@tiptap/pm/*` 引入相应 API，并避免直接修改 DOM。

### 6.3 不写插件的配置扩展

- **字典：**使用 `dicts` 调整字体、颜色、行高、纸张等。数组替换而不是追加；`lineHeights`、`pageSizes` 至少保留一项 `default: true`，页面尺寸单位为 px。
- **文案：**使用 `translations`；源码内新增文案同时维护中英文文件。多语言对象使用 `zh_CN` / `en_US` 键，通过 `l()` 取值。
- **上传与删除：**实现 `onFileUpload`、`onFileDelete`。本地 Blob URL 只是临时地址，正式文档应保存可长期访问的资源地址。
- **保存与加载：**实现 `onSave`，按接口约定加载初始内容；不要把 `document.content` 当作内容的 `v-model`。
- **样式：**使用 `.agile-*` 和 `--agile-*`，局部覆盖可使用 Vue 的 `:deep()`。自定义节点的静态展示样式应单独维护，不要只写编辑组件的 scoped 样式。

完整配置示例见 [配置文档](./configuration.md)。

### 6.4 修订和选区相关能力

仓库的 `src/extensions/tiptap-track-change-extension.ts` 未默认启用，也未作为 npm 公开 API 导出。源码开发可以导入并注册，业务项目不能直接使用下面的内部路径：

```typescript
import TrackChangeExtension from '@/extensions/tiptap-track-change-extension'

const options = {
  extensions: [
    TrackChangeExtension.configure({
      enabled: false,
      dataTrackDraftUserId: 'u-1001',
      dataTrackDraftUserNickname: 'Alice',
    }),
  ],
}
```

注册后通过底层 Editor 的 `commands.toggleTrackChangeStatus()` 切换，或 `commands.setTrackChangeStatus(true)` 开启；实际交付前应单独验证自己的节点与修订逻辑是否兼容。

读取选中文字优先使用组件公开的 `getSelectionText()`。`getText()` / `getHTML()` 返回全文，不是选区。选区富文本可从底层 `editor.state.selection` 获取 `from`、`to`，通过 `editor.state.doc.slice(from, to)` 获取片段后序列化。

## 7. 验证和排查问题

### 7.1 交付前检查清单

- 插件只注册一次，名称不与内置节点/标记重复。
- 按钮在 classic 和 ribbon 两种布局都可用，禁用功能时按钮也隐藏。
- 插入、修改、删除、撤销、重做都符合预期，修改没有绕过事务。
- `getHTML()` / `getJSON()` 保存后重新加载，标题、正文和样式仍正确。
- 复制粘贴、只读模式、多编辑器实例分别验证；实例之间不共享不该共享的业务状态。
- 弹窗取消不会修改原文；异步保存前确认节点仍存在，不能仅依赖旧的文档位置。
- 自定义事件监听、定时器和第三方实例在卸载/销毁时清理。
- 旧文档遇到新节点、缺少插件或 HTML 清洗时有明确兼容策略。

仓库目前没有自动化测试脚本。源码修改应至少执行类型检查、构建和上述手工验证；业务扩展还需要在业务项目自己的构建流程中验证。

### 7.2 常见问题

出现问题时沿调用链逐层定位，不要同时乱改工具栏和文档模型：

1. **看不到按钮：**先检查所属菜单是否启用、当前是否选中“插入”、布局或插槽中有没有放置组件。此时不用先查 `renderHTML()`。
2. **按钮点击没反应：**检查 `disabled`、Editor 是否已经就绪，以及 `@menu-click` 是否进入处理函数。
3. **命令不存在：**检查插件是否进入最终扩展数组；在点击处理函数中用拿到的实例检查 `editor.schema.nodes.noticeBox` 和 `typeof editor.commands.insertNoticeBox`。
4. **命令返回 false：**检查当前选区是否允许插入块节点、正文结构约束是否匹配；不要只用普通 DOM 插入绕过约束。
5. **数据存在但界面异常：**检查 `getJSON()` 中是否已有该节点，再检查 `addNodeView()`、组件导入、`NodeViewWrapper` 和 `NodeViewContent`。
6. **保存再打开丢内容：**检查保存 HTML、属性和 `data-type` 是否被保留，以及重新加载时插件是否仍然注册。

| 现象                         | 优先检查                                                                  |
| ---------------------------- | ------------------------------------------------------------------------- |
| 插件注册了，但没有按钮       | `extensions` 不负责生成工具栏，需添加菜单或插槽组件                       |
| 按钮有了，但命令不存在       | 注册是否完成、扩展名是否重复、Editor 是否已触发 `created`                 |
| TypeScript 不认识自定义命令  | 命令的模块扩充文件是否被项目包含，Tiptap 依赖版本是否一致                 |
| Vue 视图正常，保存后丢内容   | `addAttributes`、`parseHTML`、`renderHTML` 是否配套，服务端是否剥离了属性 |
| 新增的正文不能编辑           | 是否用了 `NodeViewContent`，是否误设 `atom` 或整个节点不可编辑            |
| 业务按钮无法取得 editor      | 父组件不能注入子组件提供的状态；用 `created` 或组件公开方法获取实例       |
| 新增菜单在某种模式下消失     | 是否同时修改 classic、ribbon，相关菜单是否启用                            |
| 样式不生效                   | 样式是否导入、选择器是否匹配、是否被 scoped 隔离                          |
| 修改扩展数组后无变化         | schema 在初始化时创建，需要保存内容后重建实例                             |
| 禁用插件后仍有菜单或部分行为 | 注册过滤和菜单隐藏是两条逻辑，需要一起检查                                |

`disableExtensions` 不是按文件夹名删除所有功能：当前普通扩展按实例 `name` 过滤，固定内置扩展和数组注册分支并不走同一过滤流程，部分菜单标识也不同。新增插件应明确禁用范围；业务自行传入的 `extensions` 还需自行控制是否加入数组。

另一个容易忽略的规则：节点的 `addAttributes()` 与全局扩展的 `addGlobalAttributes()` 定义同名属性时，节点自身定义优先，与注册顺序无关。要让全局扩展接管，先移除节点自身冲突的属性定义。

## 8. 参考资料

- [Umo 自定义扩展](https://dev.umodoc.com/cn/docs/editor/extensions/custom)：参考扩展思路；本项目以本文和当前源码 API 为准。
- [Umo 扩展配置](https://dev.umodoc.com/cn/docs/editor/options/extensions)：理解扩展列表与禁用配置，不直接照搬上游名称。
- [Tiptap Vue NodeView](https://tiptap.dev/docs/editor/extensions/custom-extensions/node-views/vue)：深入了解 Vue 节点视图。
- [外部组件接入](./custom-components.md)：业务按钮、弹窗、业务面板、NodeView 和样式约定。
- [项目 README](../README.md)：安装、配置、公开方法和现有功能。
