# 一键排版模板 JSON 与扩展指南

一键排版从外部传入模板数组。用户选择模板后，编辑器只修改模板中**明确声明**的版式，不修改正文文字、链接、图片资源、音视频地址或表格内容。仓库的[示例模板](../dev/formatting-templates.json)用于开发调试，不会自动成为库使用方的模板。

面向业务编辑的版式确认、参数说明和验收清单见[一键排版模板业务沟通指南](./FORMATTING_TEMPLATE_BUSINESS_GUIDE.md)。

## 1. 模板结构与接入

模板文件根节点是数组。每个模板必须包含 `id`、`name`、`description`、`rules` 四个字段；没有说明文字时，`description` 也要写为 `""`。

```json
[
  {
    "id": "my-document",
    "name": "我的版式",
    "description": "设置正文和一级标题",
    "rules": {
      "p": {
        "fontFamily": "SimSun, serif",
        "fontSize": "16px",
        "lineHeight": 1.75,
        "textIndent": "2em",
        "span": { "fontFamily": "SimSun, serif" },
        "a": { "fontFamily": "SimSun, serif" },
        "strong": { "fontFamily": "SimSun, serif" }
      },
      "h1": {
        "fontSize": "28px",
        "textAlign": "center"
      }
    }
  }
]
```

在 Vue 组件中通过 `formatting` 参数传入。`FormattingOptions`、`FormattingTemplate`、`FormattingStyle` 等类型从包入口导出。

```vue
<script setup lang="ts">
import { AgileEditor, type FormattingOptions } from '@agilehub/agile-editor'
import templates from './formatting-templates.json'

const formatting: FormattingOptions = {
  enabled: true,
  defaultTemplateId: 'my-document',
  templates,
}
</script>

<template>
  <AgileEditor :formatting="formatting" />
</template>
```

也可在 `app.use(useAgileEditor, { formatting })` 中提供全局配置。组件上的同名配置优先；`templates` 数组整体替换，不与全局数组拼接。接口异步返回模板时，更新响应式 `formatting` 参数即可；仅更新模板不会自动修改文档。

### `FormattingOptions` 字段

| 字段                | TypeScript 类型                               | 说明                                                                          |
| ------------------- | --------------------------------------------- | ----------------------------------------------------------------------------- |
| `enabled`           | `boolean`，可选                               | 为 `false` 时隐藏一键排版入口；省略时显示。                                   |
| `defaultTemplateId` | `string`，可选                                | 首次打开弹窗时优先选中的模板 `id`；找不到时选第一项。                         |
| `templates`         | `FormattingTemplate[]`，可选                  | 可选模板数组；省略或为空时显示空状态。                                        |

## 2. 规则树与作用域语义

新模板的 `rules` 是一棵与 HTML 文档结构对应的元素树。`key` 使用 HTML 元素名，属性使用 camelCase 的 CSS 名称，例如 `fontFamily`、`lineHeight`、`textIndent`。

- **最外层 key 只描述对应位置上的元素**。例如 `rules.p` 只处理直接位于文档根节点下的普通段落，不处理表格、图注、列表、引用或自定义容器内部的段落。
- **嵌套 key 限定路径**。例如 `rules.table.caption.p` 只处理表格标题中的段落，`rules.figure.figcaption.p` 只处理图片图注中的段落。
- **行内 key 区分文字类型**。`span` 作用于普通行内文字，`a` 作用于已有链接文字，`strong` 作用于已有加粗文字；它们可以继续出现在 `p`、标题、表题、表头、单元格、图注和列表项中。
- **未声明的元素保持原样**。没有某个元素 key，就不格式化该元素；某个样式属性没有写，就不主动改写该属性。
- **`null` 表示清除**该属性已有的显式设置；要表示“保持原样”时省略属性即可。

模板只接受 HTML 语义字段。正文使用 `p`，表头和单元格分别使用 `th`、`td`；旧版的 `rules.paragraph`、`rules.table.cell`、`rules.heading`、`rules.contexts`、`rules.nodes` 和 `rules.image` 已移除。

示例：

```json
{
  "rules": {
    "p": {
      "fontSize": "18px",
      "textIndent": "2em",
      "span": { "fontFamily": "SimSun, serif" },
      "a": { "color": "#1f4e79" },
      "strong": { "fontWeight": "bold" }
    },
    "table": {
      "th": {
        "p": { "fontSize": "14px", "textIndent": "0" }
      },
      "td": {
        "p": { "fontSize": "14px", "textIndent": "0" }
      },
      "caption": {
        "p": { "fontSize": "14px", "textAlign": "center" }
      }
    },
    "figure": {
      "figcaption": {
        "p": { "fontSize": "14px", "textAlign": "center" }
      }
    }
  }
}
```

上例中，顶层正文和表格、图注分别使用不同规则；顶层段落样式不会泄漏到表格或图注内。

## 3. 支持的元素

所有 `rules` 子项都可选。

| JSON 路径 | 值类型 | 作用范围 |
| --- | --- | --- |
| `rules.p` | 元素规则 | 根节点下的普通段落；可包含 `span`、`a`、`strong` |
| `rules.h1` ～ `rules.h6` | 元素规则 | 对应级别标题；可包含 `p`、`span`、`a`、`strong` |
| `rules.table` | 表格规则 | 表格容器及其专用字段，见第 5 节 |
| `rules.table.caption` | 元素规则 | 表格标题；可包含 `p`、`span`、`a`、`strong` |
| `rules.table.th` | 元素规则 | 表头单元格；可包含 `p`、`span`、`a`、`strong` |
| `rules.table.td` | 元素规则 | 普通单元格；可包含 `p`、`span`、`a`、`strong` |
| `rules.figure` | 元素规则 | 图片外层 figure 容器 |
| `rules.figure.img` | 元素规则 | figure 内嵌图片 |
| `rules.figure.figcaption` | 元素规则 | 图注；可包含 `p`、`span`、`a`、`strong` |
| `rules.img` | 元素规则 | 行内图片 |
| `rules.audio` | 样式对象 | 音频播放器外层 |
| `rules.video` | 样式对象 | 视频播放器外层 |
| `rules.ol`、`rules.ul` | 列表规则 | 有序/无序列表，可包含 `li` |
| `rules.ol.li`、`rules.ul.li` | 元素规则 | 列表项；可包含 `p`、`span`、`a`、`strong` |
| `rules.li` | 元素规则 | 无列表类型上下文时的兼容列表项规则 |
| `rules.codeBlock` | 元素规则 | 代码块外层；可包含 `span`、`a`、`strong` |
| `rules.blockquote` | 元素规则 | 引用块外层；可包含 `p`、`span`、`a`、`strong` |
| `rules.taskItem` | 元素规则 | 任务列表项；可包含 `p`、`span`、`a`、`strong` |
| `rules.footnote` | 元素规则 | 脚注项；可包含 `p`、`span`、`a`、`strong` |

### 3.1 行内元素 `span`、`a`、`strong`

| 行内 key | 作用对象 | 是否创建新标记 |
| --- | --- | --- |
| `span` | 普通行内文字 | 否，只增加或更新行内样式 |
| `a` | 已有链接文字 | 否，保留原链接地址和链接标记 |
| `strong` | 已有加粗文字 | 否，保留原加粗标记 |

`span`、`a`、`strong` 是同级选择器。普通文字使用 `span`，链接文字使用 `a`，加粗文字使用 `strong`。链接中的加粗文字可以同时命中 `a` 和 `strong`；模板不会因为写了 `strong` 就把整段文字变粗，也不会因为写了 `a` 就创建新链接。

```json
{
  "p": {
    "span": { "fontFamily": "SimSun, serif", "fontSize": "18px" },
    "a": { "fontFamily": "SimSun, serif", "fontSize": "18px", "color": "#1f4e79" },
    "strong": { "fontFamily": "SimSun, serif", "fontSize": "18px" }
  }
}
```

由于编辑器 schema 中 `tableCaption` 是 `inline*`、图片节点也以 `inline*` 保存图注，模板中的 `caption.p` 和 `figcaption.p` 会折叠到对应标题/图注容器自身，`span`、`a`、`strong` 会折叠到其直属文字。这样 JSON 仍可表达 HTML 里 `caption > p > span/a/strong` 或 `figcaption > p > span/a/strong` 的意图，同时避免顶层段落规则泄漏。

## 4. 通用样式 `FormattingStyle`

每个属性类型为 `string | number | null`。字符串或数字必须是目标 CSS 属性可接受的值；`null` 表示清除已有显式设置，回到继承样式或编辑器默认值。字段名区分大小写，不能写 CSS 的连字符形式。

| 属性 | 含义 | 示例 |
| --- | --- | --- |
| `fontFamily` | 字体族及回退字体 | `"FangSong, serif"` |
| `fontSize` | 字号 | `"16px"`、`"16pt"` |
| `fontWeight` | 字重 | `"normal"`、`"bold"`、`600` |
| `fontStyle` | 字体样式 | `"normal"`、`"italic"` |
| `color` | 文字颜色 | `"#222222"` |
| `backgroundColor` | 背景颜色 | `"#fff4cc"` |
| `letterSpacing` | 字间距 | `"0.5px"` |
| `lineHeight` | 行高 | `1.75`、`"28pt"` |
| `textAlign` | 文本水平对齐 | `"left"`、`"center"`、`"right"`、`"justify"` |
| `textIndent` | 首行缩进 | `"2em"`、`"0"` |
| `textDecoration` | 文本装饰 | `"underline"`、`"none"` |
| `marginTop` | 上外边距或段前间距 | `"12px"` |
| `marginBottom` | 下外边距或段后间距 | `"8px"` |
| `marginLeft` | 左外边距 | `"0"` |
| `marginRight` | 右外边距 | `"0"` |
| `paddingTop` / `paddingRight` / `paddingBottom` / `paddingLeft` | 内边距 | `"8px"` |
| `border` / `borderColor` / `borderWidth` / `borderStyle` | 边框样式 | `"1px solid #cccccc"` |
| `borderRadius` | 圆角半径 | `"4px"` |
| `width` / `maxWidth` / `minHeight` | 容器尺寸 | `"400px"`、`"100%"` |
| `verticalAlign` | 垂直对齐 | `"middle"` |

校验禁止分号、花括号、尖括号、`url(...)`、`expression(...)` 和 `!important`；在浏览器中还会用 `CSS.supports` 验证 CSS 属性值。

## 5. 表格专用字段

`rules.table` 除通用样式外还接受以下兼容字段。新模板使用 `th`、`td` 和 `caption` 的元素路径；这些字段仍可用于已有模板。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `preset` | 枚举字符串，可选 | 将已有表格设置为指定预设样式 |
| `themeColor` | `string`，可选 | 六位十六进制颜色，用于表格预设主题 |
| `shading` | `string[]`，可选 | 底纹填充位置；`[]` 表示取消预设底纹，省略表示不改原有底纹 |
| `cellText` | `FormattingStyle`，可选 | 旧版单元格段落样式，优先级低于 `th.p` / `td.p` |
| `caption` | 元素或样式规则，可选 | 表格标题；推荐写为 `caption.p` |

`preset` 取值：`plain`、`horizontal`、`header-line`、`double-line`、`vertical`、`grid`、`outline`、`header-grid`、`banded`、`bold-grid`、`columns`、`three-line`。

`shading` 可包含 `first-row`、`first-column`、`alternate-row`、`alternate-column`、`last-row`、`last-column`。设置 `preset` 会清除与预设冲突的旧边框和单元格底色覆盖；合并关系、行高、列宽及标题内容保留。

```json
{
  "table": {
    "maxWidth": "100%",
    "preset": "three-line",
    "themeColor": "#4472c4",
    "shading": ["first-row", "alternate-row"],
    "caption": {
      "p": { "fontSize": "14px", "textAlign": "center" }
    },
    "th": {
      "p": { "fontSize": "14px", "textIndent": "0" }
    },
    "td": {
      "p": { "fontSize": "14px", "textIndent": "0" }
    }
  }
}
```

`table.maxWidth` 作用于表格本身，会与列宽、最小宽度同时保留；已有表格的内联宽度也会被模板中的显式 `maxWidth` 覆盖。

## 6. 图片与媒体

图片块使用 `figure`、`figure.img` 和 `figure.figcaption`；行内图片使用 `img`。图片地址、裁剪、旋转和原有媒体数据不因排版而替换。

```json
{
  "figure": {
    "textAlign": "center",
    "img": { "maxWidth": "100%" },
    "figcaption": {
      "p": { "fontSize": "14px", "textAlign": "center" }
    }
  },
  "img": { "maxWidth": "100%" },
  "audio": { "maxWidth": "100%", "marginTop": "12px" },
  "video": { "maxWidth": "100%", "marginBottom": "12px" }
}
```

## 7. 校验、应用与排查

点击“一键排版”时校验整份 `formatting` 配置及所有模板；应用前再次校验。错误会在弹窗内显示具体字段路径，且禁用应用按钮。例如把 `fontSize` 误写为 `fontSze` 时会看到：

```text
模板数据不正确： formatting.templates[0].rules.p.fontSze: unknown style field
```

排版是一次可撤销的编辑操作；再次应用相同模板且文档已符合规则时，不增加无效撤销记录。编辑器在分析大文档时会分批让出主线程；分析期间若文档变化、进入只读或关闭弹窗，将取消本次操作。页面尺寸、页边距、水印、精确分页、标题序号和公文版心不属于模板规则，需要分别处理。开发回归页为 `/editor-demo/checks/document-formatting.html`。
