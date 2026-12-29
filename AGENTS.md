本项目必须遵循本文件。违反硬约束的产出视为不合格。

# figma-make-app

React + Vite + Tailwind CSS project running inside Figma Make.

## Development Server

A Vite development server is **already running** on `$PORT` (default 8443). You don't need to start it manually.

- Preview URL: The user can access the running app through the preview panel
- Hot reload: Changes to source files are reflected immediately

## Project Structure

This is the canonical project structure. Start with task-relevant files below. Only follow imports or inspect other files when required, when a documented path is missing, or when the repository contradicts this guide.

- `src/main.tsx` - React entrypoint; imports `src/index.css` and mounts `src/App.tsx` into the `#root` element
- `src/App.tsx` - Primary application component and the usual starting point for UI work
- `src/index.css` - Global CSS entrypoint and Tailwind CSS v4 import
- `index.html` - Vite HTML shell containing the `#root` element and loading `src/main.tsx`
- `package.json` - Project dependencies and the Vite build, development, preview, and formatting scripts
- `vite.config.ts` - Vite configuration with React, Tailwind CSS v4, and Figma Make plugins plus the `@` alias for `src`
- `.mise.toml` - Toolchain versions for Node.js and pnpm

## Dependencies

- Runtime: React 19 and React DOM 19
- Styling: Tailwind CSS v4 with the `@tailwindcss/vite` plugin
- Build tooling: Vite 8, TypeScript 5.7, and `@vitejs/plugin-react`
- Formatting: oxfmt

## Styling

This project uses **Tailwind CSS v4** through the `@tailwindcss/vite` plugin configured in `vite.config.ts`. `src/index.css` imports Tailwind with `@import 'tailwindcss';`. Use Tailwind utility classes directly in JSX and put global CSS or Tailwind v4 theme customization in `src/index.css`. This scaffold does not need a Tailwind config file or PostCSS config.

`src/main.tsx` imports `src/index.css`, so global font wiring belongs in `src/index.css`. Keep CSS `@import` statements first, then add any `@font-face` rules and font-family defaults there.

（已被下方「设计系统规则（Kaolin）」覆盖：本项目不使用 Tailwind，见文件末尾优先级声明。）

## 设计系统规则（Kaolin）

## Kaolin Design System

本文件是在本项目中写界面时的规则入口。所有约束都是**硬约束**，不是建议；与之冲突的需求先提出来，不要自行变通。

### 一、技术栈

- React + Vite + TypeScript。
- 样式只用本包的自有 CSS 类 + CSS 变量（设计令牌）：`tokens.css`、`styles/base.css`、`styles/components.css`、`styles/pages.css`。
- **禁止**引入 Tailwind CSS；**禁止**引入任何 UI 组件库（MUI、Ant Design、shadcn、Radix 等）。
- 图标只用 Lucide（`lucide-react`），并且只通过 `lib/icons.tsx` 的包装引用；**禁止**引入第二套图标库，禁止手绘 SVG 图标。
- 字体全部自托管在 `fonts/`（只放 woff2，以 `/fonts/` 路径提供），不使用外部 CDN；子集化工具在 `tools/font-subset/`。
- 平台若自带 Tailwind，保持不引入其样式，禁止添加 @import 'tailwindcss'。
- 应用根组件从 `App.tsx` 空壳开始：它引入样式并用 `ToastProvider` 包住应用。`pages/` 中的模板不参与运行、不注册路由，复制到业务目录后使用。

### 二、硬约束

1. **令牌**：所有颜色、间距、圆角、阴影、字号必须引用 `tokens.css` 中的令牌（`var(--…)`）。**禁止裸 hex / 裸 px**；需要新值时，先在 `tokens.css` 登记令牌再使用。
2. **必须复用组件，禁止重写**：弹窗、抽屉、按钮、表格、标签、空态、骨架、全局提醒、站内通知，**必须 import `components/` 中已有组件**，禁止自己写同类实现（包括“先写个简单版”）：
   - 弹窗 / 抽屉 → `components/Dialog`（Dialog、ConfirmDialog、FormDialog、Drawer）
   - 按钮 → `components/Button`；表格 → `components/Table`；标签 / 状态 / 徽标 → `components/Tag`
   - 空态 → `components/EmptyState`；骨架与加载 → `components/Skeleton`
   - 全局提醒 → `components/Toast`；站内通知 → `components/Notice`；信息气泡 → `components/Tooltip`（或 `data-tip`）
   - 表单控件 → `components/Input`、`Textarea`、`Select`、`DatePicker`；分页 → `components/Pagination`；卡片 → `components/Card`；对话面板 → `components/AgentPanel`
3. **字号只有五档**：12 / 13 / 14 / 16 / 28，对应 `--text-caption` / `--text-body-s` / `--text-body`（`--text-title-s`）/ `--text-title` / `--text-display`。禁止第六档。字重只用 400 / 500 / 600，禁止 700。
4. **新增组件前必须先说明为什么现有组件不满足**（缺什么能力、为什么不能通过 props 扩展），得到确认后再写；新组件同样只能用令牌与 `styles/components.css` 的类。
5. 时长以组件常量为准：信息气泡延迟、全局提醒 / 站内通知停留时长、加载阈值写在 `lib/feedback.tsx` 与 `components/Skeleton` 中，`tokens.css` 不登记对应令牌；动效曲线与过渡时长仍用 `--ease-*` / `--duration-*`。
6. 只有浅色主题，禁止新增暗色主题或 `data-theme`。
7. **颜色只经组件与令牌**：页面不得传色值。`Status` / `Badge` 的 `tone` 只允许 `success` / `warning` / `danger` / `info` / `neutral`，颜色由组件映射到令牌。
8. **列宽只用档位**：`Table` 的 `Column.width` 只接受 `auto`（缺省）/ `xs` / `sm` / `md` / `lg` / `xl` / `fill`，禁止传像素或任意数值；一张表最多一个 `fill`；勾选列与操作列宽度由组件固定。
9. **src/ds 修改规则**：允许向 `src/ds` 追加令牌 / 组件变体，**不得修改已有令牌的值或组件行为**；每次追加必须记入 `docs/DS-TODO.md`，并在导入新 Kaolin 包前核对回流情况。

### 三、设计决策清单

逐条遵守；写页面时对照检查。

1. **主行动**：主行动按钮是全站唯一的黑胶囊（`Button variant="primary"` / 顶栏 `TbButton primary`），同一页面只有一个。品牌色只用于链接、焦点环、选中态，**不用于主按钮**。
2. **标题字重**：字重 600（Semibold）只用于容器标题（页面 / 区块 / 卡片 / 弹窗）；同一容器内标题唯一。标题颜色为主文字色，不用品牌色。
3. **面包屑**：一级页面（从侧栏直接进入）不显示面包屑，只显示标题；二级及以下显示父级面包屑，当前页名作为面包屑末位。面包屑不放对象编号。
4. **详情页**：16 + 8 布局（主区 span 16 + 右侧面板 span 8），主区不套整卡，**无底部操作栏**；面板收起后主区为 span 24，右下角出现悬浮球。**审核页**为左原文右判定（原文 span 16 + 判定区 span 8，两区各自滚动）。
5. **表格**：只有数值列右对齐，并且使用等宽数字（`Table` 的 `numeric` 列）；其余列左对齐。主信息列用 `TableCell.Primary`（主文案 + 副文案同一行，副文案先截断）。固定列总宽 + fill 最小宽 > 容器宽时，组件自动冻结左侧 1 列（含勾选列）与右侧操作列；冻结列必须用固定档位 `sm` / `md` / `lg` / `xl`（主信息列用 `xl`），禁止 `fill`；容器 < 1024 时不冻结。不要自己写 sticky 列。
6. **状态**：状态标签用「圆点 + 文字」（`Status`），不加底色；淡底只用于详情页标题旁的徽标（`Badge`）。
7. **渐变**：只允许 `tokens.css` 中的四种（`--gradient-brand` / `--gradient-surface` / `--gradient-shimmer` / `--gradient-glow`）；**表格区禁用渐变**。
8. **加载**：300ms 以下不显示任何加载态；300ms 后显示骨架；超过 10s 转为出错态并提供重试（`useLoadingPhase`）。排序 / 筛选 / 翻页为局部刷新，不整页骨架。
9. **浮层**：同一时刻只允许一层阻塞浮层（弹窗 / 确认 / 抽屉互斥）；`useOverlay().show()` 返回 `false` 时改用行内确认。
10. **文案**：按钮动词开头、不超过 4 个字，禁止“确定 / 提交 / 是”等无信息量词；危险操作写明对象（删除记录）；错误文案写清“哪里错 + 怎么改”。

### 四、阅读顺序

1. `README.md`：这个包是什么、怎么用、怎么验证。
2. `AGENTS.md`：本文件。
3. `tokens.css`：全部令牌（只读，新增需登记）。
4. `components/` 中与任务相关的组件：先读该组件的 `README.md`（props 表 + 调用示例），再读 `index.tsx`。
5. `pages/` 示例：`ListPage`（列表页）、`DetailPage`（详情页）及各自的 `README.md`，新页面从复制模板开始。

若上文平台说明与本节的样式约束冲突，以本节为准。特别是：禁止引入 Tailwind，不得添加 @import 'tailwindcss'。
