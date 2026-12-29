# ListPage · 列表页模板

> 参考模板：不参与运行、不注册路由，复制到业务目录后使用。

结构：顶栏（一级页面只显示标题；右侧 搜索 / 筛选 / 排序 / 主行动）→ 工具条（状态选项卡、已选 N 项 + 批量操作、视图切换）→ 表格（`components/Table`）+ 分页 → 卡片视图（`components/Card`）。数据从 props 传入，缺省使用 `fixtures/list.ts`。

## 复制之后要改的地方

1. **数据类型与来源**：把 `RecordRow` / `statusMeta`（`fixtures/list.ts`）换成你的类型；通过 `rows`、`total`、`pageCount` 传入真实数据，或在页面内接入请求，并把 `loading` 交给表格（表格已遵守 300ms / 10s 阈值）。
2. **列定义**：改 `columns`。模板列为 主信息（`xl`，`TableCell.Primary`：主文案 + 副文案同一行）、编号（`sm`）、状态（`xs`）、负责人（`fill`，可伸缩列）、更新时间（`md`）。列宽只用档位，不写像素；一张表最多一个 `fill`。只有数值列设 `numeric: true`；状态列用 `Status`。固定列总宽 + fill 最小宽（`--table-col-fill-min`）超出容器时表格自动横向滚动并冻结勾选列与操作列；首个数据列（主信息 `xl`）随之冻结；冻结列必须是 `sm` / `md` / `lg` / `xl`，不能是 `fill`。
3. **状态选项卡**：改 `TABS` 与 `statusMeta` 的文案和色调。
4. **顶栏工具**：搜索占位文案、筛选分组（`TbFilter groups`）、排序规则（`TbSort`）、主行动文案 `primaryAction`。主行动全页唯一。
5. **行操作与批量操作**：`RowActions` 的 `items`（危险项放最后）、`batchAction` 与其处理函数。
6. **导航与标题**：`title`、`nav`（`pages/shell/demoNav.ts`）、`current`（当前高亮的导航 href）。
7. **打开详情**：`onOpen(row)`，默认跳到 `#/detail`。

## 不要改的地方

- 一级页面不传 `crumbs`（顶栏只显示标题）。
- 不在列表页加底部操作栏；批量操作出现在工具条，只在有勾选时出现。
- 空态 / 骨架 / 出错用表格内置的 `EmptyState` 与 `Skeleton`，不要自己写。
