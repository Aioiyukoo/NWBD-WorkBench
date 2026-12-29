# Table

数据表格 `Table`（不含业务列定义）+ 主信息单元格 `TableCell.Primary` + 行操作 `RowActions`。只有 `numeric` 列右对齐并用等宽数字；状态列用 `Status`（圆点 + 文字）。加载遵守延迟阈值：300ms 内不显示，之后骨架，3s 起追加说明，10s 转出错态。

| props | 类型 | 说明 |
|---|---|---|
| columns | `Column<T>[]`：`{ key, title, numeric?, width?, render?(row), className? }` | 列定义 |
| columns[].width | `'auto' \| 'xs' \| 'sm' \| 'md' \| 'lg' \| 'xl' \| 'fill'` | 列宽档位，缺省 `auto`；**只接受这些字符串，禁止像素或任意数值** |
| rows / rowKey | `T[]` / `(row) => string` | 数据与主键 |
| selectable / selected / onSelectChange | `boolean` / `Set<string>` / `(next) => void` | 勾选；表头全选支持半选 |
| rowLabel | `(row) => string` | 勾选框的无障碍名称 |
| actions | `(row) => ReactNode` | 行操作列，建议放 `RowActions` |
| loading / refreshing | `boolean` | 首次加载（骨架）/ 局部刷新（顶部细进度条） |
| emptyText / onRetry | `string` / `() => void` | 空态文案 / 超时重试 |
| footer | `ReactNode` | 表格底部（分页条） |

**列宽档位**：`xs` 状态、短列（`--table-col-xs`）· `sm` 编号、负责人（`--table-col-sm`）· `md` 时间、金额（`--table-col-md`）· `lg` 短描述（`--table-col-lg`）· `xl` 主信息列，需要冻结时用它（`--table-col-xl`）· `fill` 占满剩余宽度（一张表最多一个，最小 `--table-col-fill-min`）· `auto` 不设宽度。全部为 `auto` 时维持原自动布局；有任一列设了档位时，组件渲染 `<colgroup>` 并改为固定布局，超长文字省略。勾选列（`--table-col-check`）与操作列（`--table-col-actions`）宽度由组件固定，不接受外部配置。

**冻结列（自动）**：固定列总宽 + fill 最小宽 > 容器宽（表格实际溢出）时，冻结左侧 1 列（含勾选列）+ 右侧操作列；冻结列有 surface 底色与 1px 分区线，悬停 / 选中时与滚动区同步变色；滚动阴影（`--table-frozen-shadow`）只在横向滚动进行中出现。容器 < 1024 时不冻结、整表横向滚动。**冻结列必须使用固定档位 `sm` / `md` / `lg` / `xl`，禁止 `fill`**：主信息列用 `xl` 并放在首列，可伸缩列（`fill`）放在中间；首列为 xs / auto 时不冻结并在控制台警告。

**滚动模型**：纵向滚动属于内容区，表格不设内部纵向滚动、高度随行数增长；表头与分页随内容滚动（表头吸顶为未实现能力）。横向滚动属于表格容器，不构成嵌套滚动。

**横向滚动（v3.2）**：可横向滚动时底部滚动条常显（高 `--table-scrollbar-h`，滚动条全局规则的唯一例外）；表格主体内滚轮按需接管（非 passive）：表格纵向溢出时不接管、页面正常纵向滚动；纵向不溢出、横向溢出时接管为横向并阻止页面滚动（只滚一处）；冻结列上不接管；`Shift + 滚轮` 始终横向；触控板横向手势交给浏览器；聚焦表格时 `←` `→` 滚动 1/3 屏，`Home` / `End` 到两端。

**TableCell.Primary**：`children` 主文案（`--text-body`）；`sub?` 副文案（`--text-body-s`，tertiary）；`href?` / `onClick?` 传入时主文案可点击。同一行、基线对齐，间距 `--table-primary-gap`，行高仍为密度档（44）；空间不足时副文案先截断，主文案再显示省略号。

`RowActions`：`primary`（主操作文案）、`items: { label, danger? }[]`、`onAction(label)`。

```tsx
import { Table, TableCell, RowActions } from './components/Table'

<Table columns={[{ key: 'name', title: '名称', width: 'fill', render: (r) => <TableCell.Primary onClick={() => open(r)} sub={r.group}>{r.name}</TableCell.Primary> },
  { key: 'code', title: '编号', width: 'sm' }, { key: 'updated', title: '更新时间', width: 'md' }]}
  rows={rows} rowKey={(r) => r.id} selectable selected={sel} onSelectChange={setSel}
  actions={(r) => <RowActions primary="查看" items={[{ label: '删除', danger: true }]} onAction={(a) => handle(a, r)} />} />
```
