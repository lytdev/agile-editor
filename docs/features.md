# 功能说明

本文汇总 README 之外的扩展功能。基础安装和组件 API 见 [README](../README.md) 与 [组件方法与事件](./api.md)。

## DOCX 文档导入

“工具 → 导入文档”支持 `.docx` 文件：

- 使用 `@agilehub/docx-converter` 在浏览器本地解析。
- `convertToJson` 输出 HTML 元素树，再映射为 Tiptap 节点。
- 支持标题、段落、列表、表格、图片、公式、附件资源和样式。
- 导入期间显示全屏进度：文件上传、文件解析、文件转码、内容解析。
- 超大文件可能受转换器资源限制影响。

配置 `onFileUpload` 后，转换器通过 `imageHandler.processLargeImage` 提交的资源会交给编辑器上传回调。`imageHandler.base64ImageSize` 控制 Base64 与上传的阈值：

```ts
const converterOptions = {
  imageHandler: {
    base64ImageSize: 4 * 1024,
    processLargeImage: async (blob, suffix, fileName) => {
      const file = new File([blob], fileName)
      const uploaded = await onFileUpload(file)
      return {
        fileUrl: uploaded.url,
        fileSize: uploaded.size,
        fileName: uploaded.name,
      }
    },
  },
}
```

可通过 `disableExtensions: ['import-docx']` 隐藏入口。

## 公式

公式使用 `@agilehub/latex-formula` 编辑，通过 MathJax 生成 PNG 或 SVG。

工具栏“公式”支持：

- 可视化编辑和 LaTeX 源码输入。
- 行内公式和块级公式。
- 点击已有公式重新编辑。
- 公式图片、LaTeX 和尺寸随文档保存。

公式图片会包含：

```html
<img
  class="agile-formula formula-item"
  data-type="inline-math"
  data-latex="x"
/>
```

HTML 清洗需要保留 `class`、`data-type`、`data-latex`、`src`、`width` 和 `height`。

禁用入口：

```js
const options = {
  disableExtensions: ['math'],
}
```

## 音视频

播放器使用 npm 包 @videojs/html（Video.js 10），不依赖 Agile CDN。

- 音频支持标题和 VTT 字幕。
- 字幕随 HTML/JSON 保存。
- 字幕面板支持拖动和缩放。
- 独立展示导出的 HTML 时，字幕面板需要编辑器脚本支持。

离线部署时需要在 `src/utils/player.ts` 配置自托管图标和空白视频资源。

## Mermaid、PlantUML 和图表

| 功能 | 实现 |
| --- | --- |
| Mermaid | 官方 `mermaid` 包，按需渲染 SVG |
| PlantUML | 官方 Server `/svg/{encoded}` 协议 |
| Flowchart | `flowchart.js`，兼容旧文档 |
| 原生图表 | 转换 Word 图表缓存后生成图片 |
| 图表组件 | ECharts |

PlantUML 默认不发送任何内容。需要显式配置服务：

```js
const options = {
  plantUml: {
    serverURL: 'https://www.plantuml.com/plantuml',
  },
}
```

编码不是加密，图表源码会发送到配置的服务端。敏感文档应使用可信自建服务。

## 时间轴

“插入 → 时间轴”支持：

- 添加、删除和排序节点。
- 标题、时间和详情。
- 图片上传。
- 垂直/水平、交替/同侧布局。
- 编辑模式点击节点重新编辑。
- 只读模式查看和大屏预览。

时间轴图片复用 `onFileUpload(file)`。

禁用入口：

```js
const options = {
  disableExtensions: ['timeline'],
}
```

## 文件与附件

附件、图片、音视频等资源都通过业务侧文件回调保存：

```ts
async onFileUpload(file) {
  // 返回持久 URL
}

onFileDelete(id, url, type) {
  // 根据业务引用关系决定是否删除
}
```

不要在正式环境中把 `URL.createObjectURL()` 生成的临时地址保存到文档。

## 一键排版

“工具 → 一键排版”按外部 JSON 模板修改文档样式：

- 支持一次撤销/重做。
- 保留文字、链接、媒体和业务数据。
- 模板按需加载。
- 自定义节点可通过适配器扩展。

完整模板结构见 [一键排版模板指南](./FORMATTING_TEMPLATES.md)。

```js
const options = {
  formatting: {
    enabled: true,
    defaultTemplateId: 'standard-document',
    templates,
  },
}
```

## 主题、语言和布局

组件支持：

- `light`、`dark`、`auto` 主题。
- `default`、`modern` 皮肤。
- `zh-CN`、`en-US` 语言。
- Web 布局和页面布局。

页面配置见 [完整配置](./configuration.md#页面布局)。

## 禁用内置功能

```js
const options = {
  disableExtensions: [
    'import-docx',
    'math',
    'timeline',
  ],
}
```

扩展名、菜单标识和文件夹名可能不同。新增自定义功能时应同时控制扩展注册和菜单显示。


## 全文字体

在「工具」菜单的「表注自动化」右侧点击「全文字体」，勾选需要设置的中文字体或西文字体，再选择字体。可以单独应用其中一项，也可以同时应用。未勾选的文字保留当前字体，已有的另一类全文字体规则继续有效。应用范围包含正文、标题、列表、表格、图题和表题，覆盖所勾选类别已有的局部字体设置。字号、粗体、斜体、颜色及段落排版保留。代码、公式、Emoji、气泡注释和嵌入内容保留专用显示方式。

默认规则下，汉字、中文标点、全角符号、弯引号、破折号和省略号使用中文字体。拉丁字母、半角数字和半角标点使用西文字体。其他文字系统沿用原有字体或浏览器回退。后续输入、回车新建段落及粘贴正文会使用全文设置。

应用后可使用字体菜单手动设置局部字体。再次应用全文字体会覆盖这些局部例外。全文应用是独立的撤销步骤。设置随文档 JSON 和 HTML 保存，阅读器显示相同的字体分配。设备需要具备所选字体，或通过业务字体资源加载它。

混排选区的字体菜单显示「混合字体」，使用全文设置的空段落显示「全文字体」。读取 HTML 后也可继续使用该设置。


### 自定义符号设置

展开「全文字体」中的「自定义符号设置」，勾选「应用自定义符号规则」，点击「添加符号规则」，输入需要处理的符号，例如 —、…、引号或业务专用字符。每行可选择跟随中文字体、跟随西文字体、指定字体或保留原字体。

同一行的多个字符分别使用该行规则。同一字符只能配置一次，输入内容按字符匹配。配置句点会同时影响小数点等所有同字符。删除对应行并应用，可恢复该字符的默认中西文分配规则。

中文、西文和自定义符号规则可以分别勾选应用。取消勾选表示本次保留已有设置。规则随 JSON、HTML 保存，后续输入和阅读器使用相同分配规则。旧文档已保存的破折号、省略号及弯引号分类规则会转换为可编辑的字符规则，已有显式字符设置优先保留。
