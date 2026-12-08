# 一键排版模板业务沟通指南

本文面向业务编辑、版式设计和项目沟通人员，用于确认“一键排版”需要调整哪些版式，以及这些参数如何落到模板中。实现细节和 TypeScript 接入方式见[一键排版模板 JSON 与扩展指南](./FORMATTING_TEMPLATES.md)。

## 1. 一键排版能做什么

一键排版用于把一套已经确认的版式规则应用到整篇文档。它只修改模板中**明确写出的样式**，不会修改正文内容、链接、图片地址、音视频地址和表格结构。

可以控制：

- 正文段落的字体、字号、行距、首行缩进、段前段后间距和对齐方式。
- 一级到六级标题的字体、字号、字重、行距、间距和对齐方式。
- 表格整体宽度、段前段后间距、表题、表头和单元格内段落。
- 图片容器、图片本身、图注和行内图片。
- 有序列表、无序列表、列表项、引用、代码块、任务项和脚注。
- 文字颜色、背景色、边框、内边距、圆角和常用容器尺寸。

不负责控制：

- 页面尺寸、纸张方向、页边距、水印、精确分页和页码。
- 标题自动编号、目录页码和公文版心。
- 表格行列增删、合并单元格、图片裁剪和媒体播放设置。
- 图片、附件、音视频和链接资源的替换。

这些属于页面设置或内容结构，需要在编辑器其他配置或业务系统中单独处理。

## 2. 一份模板由什么组成

模板文件是一个数组，每个数组项代表一套可选版式。

```json
[
  {
    "id": "standard-ebook-document",
    "name": "标准数字教材",
    "description": "统一正文、标题、表格和图注版式。",
    "rules": {
      "p": {
        "fontFamily": "宋体, Times New Roman",
        "fontSize": "18px",
        "lineHeight": 1.75,
        "textIndent": "2em",
        "span": { "fontFamily": "宋体, Times New Roman" },
        "a": { "fontFamily": "宋体, Times New Roman" },
        "strong": { "fontFamily": "宋体, Times New Roman" }
      }
    }
  }
]
```

| 字段 | 业务含义 | 沟通时确认什么 |
| --- | --- | --- |
| `id` | 模板的唯一标识 | 同一份配置中不能重复，建议使用稳定的英文短名 |
| `name` | 排版弹窗中显示的名称 | 面向业务人员的名称，例如“标准数字教材” |
| `description` | 模板说明 | 用一句话说明适用文档和版式特点 |
| `rules` | 具体版式规则 | 按“正文、标题、表格、图片、列表”等对象逐项确认 |

模板中所有样式字段都使用驼峰命名，例如 `fontSize`、`lineHeight`、`marginTop`，不能写成 `font-size`。

## 3. 最重要的规则：作用域

模板的 `rules` 不是“全局搜索某个标签”，而是一棵按文档层级描述的元素树。同一个标签出现在不同位置时，需要分别声明。

### 3.1 最外层只描述最外层元素

```json
{
  "p": {
    "fontSize": "18px"
  }
}
```

这里的 `p` 只作用于文档根节点下直接存在的普通段落，不会自动作用于：

- 表格单元格里的段落。
- 图注里的段落。
- 引用块里的段落。
- 列表项里的段落。

### 3.2 嵌套 key 只描述指定路径

```json
{
  "table": {
    "caption": {
      "p": {
        "fontSize": "14px",
        "textAlign": "center"
      }
    },
    "th": {
      "p": {
        "fontSize": "14px",
        "textIndent": "0"
      }
    },
    "td": {
      "p": {
        "fontSize": "14px",
        "textIndent": "0"
      }
    }
  },
  "figure": {
    "figcaption": {
      "p": {
        "fontSize": "14px",
        "textAlign": "center"
      }
    }
  }
}
```

| 写法 | 只作用于 |
| --- | --- |
| `p` | 文档最外层普通段落 |
| `table.caption.p` | 表格标题中的段落 |
| `table.th.p` | 表头单元格中的段落 |
| `table.td.p` | 普通单元格中的段落 |
| `figure.figcaption.p` | 图片图注中的段落 |
| `blockquote.p` | 引用块中的段落 |
| `ol.li` / `ul.li` | 有序列表项 / 无序列表项 |
| `taskItem.p` | 任务列表项中的段落 |
| `footnote.p` | 脚注项中的段落 |

未写出的路径保持原样。例如只写 `table.th.p` 或 `table.td.p`，不会影响正文和表题；只写 `figure.figcaption.p`，不会影响正文。

> 编辑器中表题和图注的底层结构比较特殊，但业务沟通时仍然按“表题里的段落”“图注里的段落”描述即可，开发会把模板语义正确落到编辑器节点上。

### 3.3 普通文字、链接和加粗文字

`span`、`a`、`strong` 是同一层的行内选择器，可以出现在正文、标题、表题、表头、单元格、图注、列表项和脚注中。

| 写法 | 作用对象 | 业务确认点 |
| --- | --- | --- |
| `span` | 普通行内文字 | 普通文字的字体、字号和颜色 |
| `a` | 已有链接文字 | 链接文字的字体、字号和颜色；不修改链接地址 |
| `strong` | 已有加粗文字 | 加粗文字的字体、字号和颜色；不会把普通文字变成加粗 |

```json
{
  "p": {
    "span": { "fontFamily": "宋体, Times New Roman", "fontSize": "18px" },
    "a": { "fontFamily": "宋体, Times New Roman", "fontSize": "18px" },
    "strong": { "fontFamily": "宋体, Times New Roman", "fontSize": "18px" }
  }
}
```

链接中的加粗文字会同时命中 `a` 和 `strong`。业务侧只需要确认“链接文字”和“加粗文字”的样式，不需要理解编辑器内部的链接标记或加粗标记。

### 3.4 省略与清除

- 不写某个元素：该元素完全不变。
- 不写某个属性：该属性完全不变。
- 属性写 `null`：清除该属性已有的显式设置，回到继承样式或编辑器默认值。

示例：只清除标题首行缩进，不修改标题字号。

```json
{
  "h1": {
    "textIndent": "0"
  }
}
```

## 4. 支持的元素一览

| 业务对象 | 模板路径 | 可以继续包含 |
| --- | --- | --- |
| 正文段落 | `p` | `span`、`a`、`strong` |
| 一级到六级标题 | `h1` ～ `h6` | `p`、`span`、`a`、`strong` |
| 表格整体 | `table` | `caption`、`th`、`td` |
| 表格标题 | `table.caption` | `p`、`span`、`a`、`strong` |
| 表头 | `table.th` | `p`、`span`、`a`、`strong` |
| 普通单元格 | `table.td` | `p`、`span`、`a`、`strong` |
| 图片外层容器 | `figure` | `img`、`figcaption` |
| 图片本身 | `figure.img` | 样式 |
| 图注 | `figure.figcaption` | `p`、`span`、`a`、`strong` |
| 行内图片 | `img` | 样式 |
| 音频/视频 | `audio` / `video` | 样式 |
| 有序/无序列表 | `ol` / `ul` | `li` |
| 列表项 | `ol.li` / `ul.li` / `li` | `p`、`span`、`a`、`strong` |
| 引用块 | `blockquote` | `p`、`span`、`a`、`strong` |
| 代码块 | `codeBlock` | `span`、`a`、`strong` |
| 任务列表项 | `taskItem` | `p`、`span`、`a`、`strong` |
| 脚注项 | `footnote` | `p`、`span`、`a`、`strong` |
| 直接行内文字 | 元素下的 `span` / `a` / `strong` | 样式 |

`li` 是没有明确列表类型时的回退规则。正式模板优先写 `ol.li` 或 `ul.li`，便于区分有序列表和无序列表。

## 5. 样式参数说明

所有样式值可以使用字符串或数字。带单位的值建议明确写单位，例如 `px`、`pt`、`em`、`%`；行高可以写数字，例如 `1.75`。

### 5.1 字体与文字

| 参数 | 业务含义 | 常用值 |
| --- | --- | --- |
| `fontFamily` | 字体族和回退字体 | `"宋体, Times New Roman"` |
| `fontSize` | 字号 | `"18px"`、`"14pt"` |
| `fontWeight` | 字重 | `"normal"`、`"bold"`、`600` |
| `fontStyle` | 正体或斜体 | `"normal"`、`"italic"` |
| `color` | 文字颜色 | `"#222222"` |
| `backgroundColor` | 文字或容器背景色 | `"#fff4cc"` |
| `letterSpacing` | 字间距 | `"0.5px"` |
| `lineHeight` | 行距/行高 | `1.75`、`"28pt"` |
| `textDecoration` | 下划线、删除线等 | `"underline"`、`"none"` |

### 5.2 段落、间距与对齐

| 参数 | 业务含义 | 常用值 |
| --- | --- | --- |
| `textAlign` | 水平对齐 | `"left"`、`"center"`、`"right"`、`"justify"` |
| `textIndent` | 首行缩进 | `"2em"`、`"0"` |
| `marginTop` | 段前间距或上外边距 | `"12px"` |
| `marginBottom` | 段后间距或下外边距 | `"8px"` |
| `marginLeft` | 左外边距 | `"0"`、`"12px"` |
| `marginRight` | 右外边距 | `"0"`、`"12px"` |
| `paddingTop` | 上内边距 | `"8px"` |
| `paddingRight` | 右内边距 | `"8px"` |
| `paddingBottom` | 下内边距 | `"8px"` |
| `paddingLeft` | 左内边距 | `"8px"` |

### 5.3 容器、边框与尺寸

| 参数 | 业务含义 | 常用值 |
| --- | --- | --- |
| `border` | 完整边框 | `"1px solid #cccccc"` |
| `borderColor` | 边框颜色 | `"#cccccc"` |
| `borderWidth` | 边框宽度 | `"1px"` |
| `borderStyle` | 边框线型 | `"solid"`、`"dashed"` |
| `borderRadius` | 圆角 | `"4px"` |
| `width` | 固定宽度 | `"400px"` |
| `maxWidth` | 最大宽度 | `"100%"` |
| `minHeight` | 最小高度 | `"40px"` |
| `verticalAlign` | 垂直对齐 | `"middle"` |

校验不允许在样式值中写分号、花括号、尖括号、`url(...)`、`expression(...)` 和 `!important`。一个属性只填写一个 CSS 值，不直接写多段 CSS 声明。

## 6. 常见版式写法

### 6.1 正文与标题

```json
{
  "p": {
    "fontFamily": "宋体, Times New Roman",
    "fontSize": "18px",
    "lineHeight": 1.75,
    "textAlign": "justify",
    "textIndent": "2em",
    "marginTop": "15px",
    "marginBottom": "15px",
    "span": { "fontFamily": "宋体, Times New Roman", "fontSize": "18px" },
    "a": { "fontFamily": "宋体, Times New Roman", "fontSize": "18px" },
    "strong": { "fontFamily": "宋体, Times New Roman", "fontSize": "18px" }
  },
  "h1": {
    "fontSize": "30px",
    "fontWeight": "bold",
    "lineHeight": 2,
    "textAlign": "center",
    "textIndent": "0",
    "marginTop": "24px",
    "marginBottom": "12px"
  },
  "h2": {
    "fontSize": "26px",
    "fontWeight": "bold",
    "lineHeight": 1.75,
    "textIndent": "0",
    "marginTop": "20px",
    "marginBottom": "10px"
  }
}
```

### 6.2 表格、表题与单元格

```json
{
  "table": {
    "maxWidth": "100%",
    "marginTop": "14px",
    "marginBottom": "14px",
    "caption": {
      "p": {
        "fontSize": "14px",
        "lineHeight": 1,
        "textAlign": "center",
        "textIndent": "0",
        "marginTop": "0px",
        "marginBottom": "0px"
      }
    },
    "th": {
      "p": {
        "fontFamily": "宋体, Times New Roman",
        "fontSize": "14px",
        "lineHeight": 1,
        "textIndent": "0",
        "marginTop": "0px",
        "marginBottom": "0px"
      }
    },
    "td": {
      "p": {
        "fontFamily": "宋体, Times New Roman",
        "fontSize": "14px",
        "lineHeight": 1,
        "textIndent": "0",
        "marginTop": "0px",
        "marginBottom": "0px"
      }
    }
  }
}
```

`table.maxWidth` 作用于表格本身，会与列宽和最小宽度同时保留；已有表格的内联宽度会被模板中的显式 `maxWidth` 覆盖。

### 6.3 表格预设样式

如果需要统一表格边框和底纹，可以在 `table` 中增加预设字段：

```json
{
  "table": {
    "maxWidth": "100%",
    "preset": "three-line",
    "themeColor": "#4472c4",
    "shading": ["first-row", "alternate-row"],
    "th": {
      "p": {
        "fontSize": "14px",
        "textIndent": "0"
      }
    },
    "td": {
      "p": {
        "fontSize": "14px",
        "textIndent": "0"
      }
    }
  }
}
```

`preset` 可选值：

`plain`、`horizontal`、`header-line`、`double-line`、`vertical`、`grid`、`outline`、`header-grid`、`banded`、`bold-grid`、`columns`、`three-line`。

`shading` 可选值：

`first-row`、`first-column`、`alternate-row`、`alternate-column`、`last-row`、`last-column`。

`themeColor` 使用六位十六进制颜色。设置预设样式会清除与该预设冲突的旧边框和单元格底色覆盖，但不会删除行列、合并关系、行高、列宽和表格内容。

### 6.4 图片与图注

```json
{
  "figure": {
    "textAlign": "center",
    "img": {
      "maxWidth": "100%"
    },
    "figcaption": {
      "p": {
        "fontSize": "14px",
        "lineHeight": 1,
        "textAlign": "center",
        "textIndent": "0",
        "marginTop": "0px",
        "marginBottom": "0px"
      }
    }
  },
  "img": {
    "maxWidth": "100%"
  }
}
```

`figure` 是图片外层容器，`figure.img` 是块级图片本身，`figure.figcaption` 是图注，顶层 `img` 是行内图片。图片地址、裁剪、旋转和媒体数据不会被排版替换。

### 6.5 列表

```json
{
  "ol": {
    "li": {
      "fontSize": "18px",
      "lineHeight": 1.5,
      "textAlign": "left",
      "marginLeft": "0",
      "textIndent": "0"
    }
  },
  "ul": {
    "li": {
      "fontSize": "18px",
      "lineHeight": 1.5,
      "textAlign": "left",
      "marginLeft": "0",
      "textIndent": "0"
    }
  }
}
```

列表项样式会作用在列表项容器上；如果只有某一种列表需要特殊样式，分别写 `ol.li` 和 `ul.li`。

### 6.6 引用、代码块和脚注

```json
{
  "blockquote": {
    "marginTop": "12px",
    "marginBottom": "12px",
    "p": {
      "fontSize": "16px",
      "lineHeight": 1.75
    }
  },
  "codeBlock": {
    "fontSize": "14px",
    "lineHeight": 1.5
  },
  "footnote": {
    "fontSize": "12px",
    "lineHeight": 1.5,
    "textIndent": "0"
  }
}
```

## 7. 和业务编辑确认版式的填写模板

沟通时可以直接复制下面这段，让业务编辑按项目填写。

```text
模板名称：
适用文档：
参考样例（文件/截图/链接）：

正文：
- 字体：
- 字号：
- 行距：
- 首行缩进：
- 段前/段后：
- 对齐方式：
- 颜色：
- 链接文字字体/字号/颜色：
- 加粗文字字体/字号/颜色：

一级标题：
- 字体/字号/字重：
- 行距：
- 段前/段后：
- 对齐：

二级标题：
三级标题：
四级标题：
五级标题：
六级标题：

表格：
- 表格最大宽度：
- 表格段前/段后：
- 表题字体/字号/行距/对齐：
- 表头和单元格字体/字号/行距/缩进：
- 是否需要预设边框/底纹：

图片：
- 图片最大宽度：
- 图片对齐：
- 图注字体/字号/行距/对齐：

列表：
- 有序列表字体/字号/行距：
- 无序列表字体/字号/行距：

引用/代码块/脚注：
- 字体/字号/行距/间距：

不需要改变的内容：
不能改变的内容：
验收时使用的样例文档：
```

## 8. 业务验收清单

模板应用后，建议使用一篇同时包含正文、标题、表格、图片、列表和引用的样例文档逐项验收。

- 正文段落样式正确，且没有泄漏到表格、图注和列表内部。
- 普通文字、链接文字和加粗文字分别符合 `span`、`a`、`strong` 的规则，链接地址和加粗语义没有改变。
- 表题、表头和单元格内段落分别符合要求。
- 图片宽度、对齐和图注样式正确。
- 有序列表和无序列表符合各自规则。
- 引用、代码块和脚注没有被错误覆盖。
- 模板未声明的元素和属性保持原样。
- 再次应用同一模板时，文档没有额外变化。
- 排版后可以撤销和重做，正文文字、链接、图片和媒体数据没有改变。
- 保存并重新打开文档后，表格宽度、图注和主要样式仍然保留。

## 9. 常见沟通误区

| 误区 | 正确理解 |
| --- | --- |
| “正文段落统一 18px” | 默认只影响最外层正文；表格单元格、图注和列表要分别写路径 |
| “所有标题都加粗” | 需要分别确认 `h1` ～ `h6`，未写的标题级别保持原样 |
| “表格文字改小” | 要明确是表题、表头、单元格，还是表格外部正文 |
| “图片宽度 100%” | 要区分块级图片 `figure.img` 和行内图片 `img` |
| “写了 strong 就要把正文变粗” | `strong` 只调整已有加粗文字，不会把普通文字变成加粗 |
| “写了 a 就会生成链接” | `a` 只调整已有链接文字，链接地址和链接关系保持不变 |
| “把旧样式全部清掉” | 不写属性表示保持；写 `null` 才表示清除该属性 |
| “模板会改页面边距” | 页面尺寸、页边距、水印和分页不属于一键排版模板 |

## 10. 推荐协作流程

1. 业务编辑提供版式样例、Word/HTML 样例或截图。
2. 按“填写模板”确认正文、标题、表格、图片、列表和特殊块的具体参数。
3. 开发按元素作用域转换成模板 JSON，避免把正文规则写成全局规则。
4. 使用样例文档应用模板，检查未声明内容是否保持原样。
5. 保存、重载、撤销和再次应用，完成最终验收。
6. 将确认后的样例和模板一起归档，后续改版时只调整差异项。

需要接入配置、校验规则或 TypeScript 类型时，继续阅读[一键排版模板 JSON 与扩展指南](./FORMATTING_TEMPLATES.md)。
