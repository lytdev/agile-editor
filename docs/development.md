# 本地开发与构建

本文面向需要运行、修改或发布本仓库的开发者。只使用 npm 包的读者可以从 [README](../README.md) 开始。

## 环境要求

- Node.js：`^22.22.1 || ^24.11.0 || >=26.0.0`
- 包管理器：建议使用 pnpm
- 浏览器：支持现代 ES Module 和 Vue 3 的浏览器

## 安装依赖

```bash
pnpm install
```

## 启动开发服务

```bash
npm run dev
```

- 默认端口：`9000`
- Vite `base`：`/editor`
- 本机访问：`http://localhost:9000/editor`
- 局域网访问：启动后使用终端输出的 `Network` 地址，例如
  `http://192.168.3.237:9000/editor`

开发服务默认监听 `0.0.0.0`，同一局域网内的设备可直接访问 `Network` 地址。

开发入口链路：

```text
dev/index.html
  → dev/main.ts
  → dev/app.vue
  → src/components/index.ts
```

## 常用命令

| 命令 | 说明 |
| --- | --- |
| `npm run dev` | 启动开发服务并强制重新预构建依赖 |
| `npm run typecheck` | 检查 TypeScript 和 Vue SFC |
| `npm run build` | 类型检查并构建 JS、CSS、类型声明 |
| `npm run lint` | 执行 `oxlint --fix src`，会修改源码 |
| `npm run format` | 执行 `oxfmt --write .`，会格式化整个仓库 |
| `npm run analyzer` | 分析构建体积 |

项目当前没有自动化测试。修改功能后应执行 `npm run build`，并在开发页面验证相关交互。

## 构建产物

```text
src/components/index.ts
  → dist/agile-editor.js
  → dist/agile-editor.css
  → dist/types/
```

构建时会外部化以下依赖，由使用方项目负责解析：

- `vue`
- `@vueuse/*`
- `@tiptap/*`
- `prosemirror-*`
- `package.json` 中的 `dependencies`

## 发布边界

- npm 包只发布 `dist`。
- 业务项目不能从 `@agilehub/agile-editor/src/...` 导入源码。
- 需要公开的组件、类型或插件必须从 [components/index.ts](../src/components/index.ts) 导出。
- `prepublishOnly` 会执行 `npm run build`。

## 调试建议

1. 先在 `dev/app.vue` 配置最小复现参数。
2. 使用 `created` 事件确认 Editor 已初始化。
3. 菜单问题先检查 `classic.vue`、`ribbon.vue` 和对应插槽。
4. 节点问题先检查 `extensions/index.ts` 是否注册，再检查 `renderHTML()` 和 NodeView。
5. 样式覆盖优先使用 `.agile-*` 和 `--agile-*`，局部覆盖使用 `:deep()`。

## 相关文档

- [项目架构](./architecture.md)
- [菜单扩展](./menu-extension.md)
- [二次开发指南](./SECONDARY_DEVELOPMENT.md)
