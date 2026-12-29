# EXPORT-REPORT · Kaolin v1

来源：Kaolin Design System 源码 v3.4。本包从源码提取，组件结构、类名与令牌值与源码一致；上一版导出包（`export/`、`design-system-v1.zip`）由本包替换。

## 一、包内有什么

- `README.md`：包是什么、四步接入、怎么验证。`AGENTS.md`：约束入口，首行“本项目必须遵循本文件”。
- `App.tsx`：应用根组件空壳，只引入样式并用 `ToastProvider` 包住应用，不含页面与路由。
- `tokens.css`：329 个令牌（源码 388 个；去掉零引用、未导出组件专用与时长令牌）。`styles/`：base / components / pages 三个样式文件。
- `fonts/`：只有 8 个 woff2。`tools/font-subset/`：`subset.mjs` 与 `charset.txt`。
- `components/`：16 个核心组件（每个都有 `index.tsx` + `README.md`）；`lib/`：hooks、面包屑、图标包装、反馈层、浮层定位。
- `pages/`：`ListPage`、`DetailPage` 参考模板（不参与运行，复制到业务目录后使用）与共用外壳 `pages/shell/`；`fixtures/`：模板示例数据。
- `screens/`：`list.png`、`detail.png`，1440×900，由本包在临时验证工程中渲染截取。

## 二、本轮修了哪 8 条（盲测）

1. **剔除脚手架**：不再包含 `index.html`、`main.tsx`、`package.json`、`vite.config.ts`、`tsconfig.json`。
2. **ToastProvider 命名统一**：`lib/feedback.tsx` 中实现名为 `FeedbackProvider`，只以 `export { FeedbackProvider as ToastProvider }` 导出并注释说明二者同一组件；`components/Toast` 转出 `ToastProvider`，所有 README 都指向 `components/Toast`。
3. **字体辅助文件分离**：`subset.mjs`、`charset.txt` 移到 `tools/font-subset/`，脚本默认路径同步修改；`fonts/` 只放 woff2。
4. **App.tsx 空壳**：新增空壳根组件；README、ListPage / DetailPage README 写明“模板不参与运行，复制到业务目录后使用”。
5. **AGENTS.md 首行**：`本项目必须遵循本文件。违反硬约束的产出视为不合格。`
6. **平台条款**：AGENTS.md 技术栈一节加入“平台若自带 Tailwind，保持不引入其样式，禁止添加 @import 'tailwindcss'。”
7. **README 第四步**：用 ToastProvider 包住应用根组件（从 components/Toast 导入）。
8. **tone 取值**：Tag README 写明 Status / Tag 的 tone 只允许 success / warning / danger / info / neutral，颜色由组件映射到令牌，页面不得传色值；`StatusTone` 类型同步收窄为这五个值（模板中的“待确认”改用 warning、“处理中”改用 info；对应的 `.st-processing` / `.st-pending` 样式与两个专用底色令牌从包中删除）。

同时同步了源码 v3.2 的表格能力：`Column.width` 档位（新增 `xl`；fill 最小 `--table-col-fill-min`）、横向滚动条常显与滚轮 / 键盘横向滚动、单行 `TableCell.Primary`（副文案先截断，行高 44）、溢出时自动冻结列；ListPage 列改为 主信息（xl，TableCell.Primary，溢出时冻结）/ 编号（sm）/ 状态（xs）/ 负责人（fill）/ 更新时间（md）。

## 三、没带走什么

规范站、七个业务页面、图表、预览器、判定面板、穿梭框、树、其余 L1 外组件与 `src/tokens.ts`，原因与上一版相同：它们是展示载体、含业务数据，或不在 L1 的 16 个组件内。

## 四、还剩的已知缺口

- **模板与源码列表页不完全一致**：按本轮要求，模板列表只有五列，金额列移出表格（卡片视图仍显示）；源码合同列表页只换了首列单元格，列宽与列数未改（不改现有页面布局）。
- **零引用令牌**：仍有 35 个令牌在包内没有 `var()` 引用。其中 3 个（`--tooltip-gap`、`--scrollbar-delay-in/out`）由 JS 按名读取；其余是 AGENTS.md 引用的基础阶梯（第五档字号、四种渐变）与语义 / 图表色板，保留。
- **行操作菜单在表格最后几行会被裁切**：表格容器裁切溢出（与源码一致），菜单固定向下展开。
- **冻结列的预览限制**：容器 < 1024 时按规则不冻结；在较窄的预览窗口里需要放大后才能看到冻结效果。
- **编号列**：模板编号列为 `sm`（本轮指定），13 位编号用正文字体刚好放下；规范站冻结列演示的编号列用 `md`。
- **评审包遗留**（编号沿用历史评审记录，见提交 7914a33）：#2（`--ease-emphasized` 与 `--ease-standard` 同值）、#25（同值令牌）、#19 / #33（没有完整文字版规范）、#11（模板计数为演示默认值）仍未解决。
- **验证方式**：本包没有脚手架，验证在临时工程中进行（复制本包 + 自备脚手架：安装、类型检查、构建、浏览器渲染 App 空壳与两个模板、样式类覆盖检查），该工程不随包发布。
