# Kaolin

Kaolin 是一套可直接放进 React + Vite（Figma Make）项目的后台设计系统：令牌、自托管字体、16 个核心组件、2 个参考页面模板，以及写明硬约束的 AGENTS.md。

## 包内结构

- `AGENTS.md`：约束入口（首行即“本项目必须遵循本文件”）。
- `App.tsx`：应用根组件**空壳**，引入样式、用 `ToastProvider` 包住应用，不含任何页面。
- `tokens.css`、`styles/`：令牌与样式；`fonts/`：只有 woff2 字体文件。
- `components/`：16 个核心组件，每个目录都有 `index.tsx` 和 `README.md`；`lib/`：组件共用的 hooks、图标、浮层定位等。
- `pages/`：`ListPage`、`DetailPage` 参考模板。**模板不参与运行，复制到业务目录后使用。** `fixtures/` 是模板的示例数据。
- `tools/font-subset/`：中文字体子集化脚本 `subset.mjs` 与字表 `charset.txt`。
- 本包**不带**脚手架（`index.html`、`main.tsx`、`package.json`、`vite.config.ts`、`tsconfig.json`），一律使用项目自己的。

## 怎么用

1. **复制到项目根目录**：把本包内容复制到项目根目录（或任一目录，保持包内相对结构不变）。安装唯一依赖 `lucide-react`。`fonts/` 必须能以 `/fonts/` 路径访问（放在项目根目录或 `public/` 下均可）。
2. **让 AGENTS.md 生效**：项目没有 AGENTS.md 时直接使用本包的；已有时把本包内容并入，并把“本项目必须遵循本文件。违反硬约束的产出视为不合格。”放在最顶部。
3. **第一条消息让 AI 复述约束**：例如「请先复述 AGENTS.md 中的硬约束与设计决策清单，再开始写代码」。复述不完整（尤其是“必须复用 components/、禁止重写”和设计决策清单）时，让它重读后再开始。
4. **用 ToastProvider 包住应用根组件（从 components/Toast 导入）**：本包的 `App.tsx` 空壳已经这样写好，可以直接作为根组件（在项目入口渲染它），也可以照抄到项目自己的根组件；同时按顺序引入 `tokens.css`、`styles/base.css`、`styles/components.css`、`styles/pages.css`。

## 怎么验证

- 入口渲染 `App.tsx` 后页面为空白且控制台无报错；正文文字为 Noto Sans SC / Inter（开发者工具的网络面板能看到 `/fonts/*.woff2` 加载）。
- 需要页面时，把 `pages/ListPage`（或 `DetailPage`）连同 `pages/shell/` 复制到业务目录，在 `App.tsx` 的 `ToastProvider` 内渲染：应看到 `screens/list.png` / `screens/detail.png` 所示的页面。

中文字体需要按新项目文案重新子集化时，见 `tools/font-subset/subset.mjs` 文件头（需先在项目中安装 `subset-font`）。
