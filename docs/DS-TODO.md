# DS-TODO：业务侧对设计系统的偏离与待补项

业务侧覆盖统一写在 `src/shell/shell.css`（侧栏精修段），`src/ds/` 未改动。回补到 ds 时按「期望」列落地，再删除业务侧覆盖。

| # | 项 | 现状（业务侧） | 期望（回到 ds 时） | 来源 |
|---|---|---|---|---|
| 1 | 侧栏选中态 | 无左侧 2px 标线；选中为品牌色 8% 底（`--list-row-selected-bg`）、圆角 8、左右内缩 8，文字与图标 `--color-text-1` / 500 | ds 规范删除「左侧 2px 标线」描述，`.nav-item[aria-current]` 改为上述样式 | 侧栏精修 |
| 2 | 侧栏密度 | 行高 44、项距 4、组距 24、组标题 12/500 距首项 8；图标 20、图文间距 12 | 在 tokens.css 登记侧栏密度令牌（如 `--nav-item-h`），ds `.nav-item` / `.nav-group` 使用这些令牌（当前 ds 为行高 40、无项距、组标题上 16 下 4、图标 16） | 侧栏精修 |
| 3 | 用户卡第二行 | 只显示岗位（13/tertiary），超长省略并用 `title` 显示全称；无岗位时显示部门 | ds 提供用户卡组件/规范，第二行定义为岗位 | 侧栏精修 |
| 4 | 铃铛尺寸与未读样式 | 铃铛 16（`IconButton size="row"`）；未读为 8px 红点（`--color-danger`），不显示数字 | ds 增加「红点」型未读徽标（现仅有数字型 `.tb-badge`） | 侧栏精修 |
| 5 | Logo 区折叠按钮 | Logo 区高 64、Logo 24 + 名称 16/600；折叠图标在右侧，仅 hover Logo 区时显示 | ds `.brand` 高度改为 64（现为 `--size-brand` 与顶栏等高），Logo 尺寸改为 24；hover 显示规则保留 | 侧栏精修 |
| 6 | 层级底色（更正） | 页面 `.shell-main` 用 canvas（#F7F8FA）；侧栏与卡片用 surface（#FFFFFF），白为抬起层；侧栏与内容区无描边 | ds `--color-bg-sidebar` 指向 surface，`.shell` 内容区保持 canvas | 侧栏精修 → 我的任务修正 |
| 7 | `--color-bg-subtle` | 业务侧临时令牌 `#FAFBFC`（`src/pages/tasks/tasks.css` 的 `:root`），用于卡片下段「过程」分区底色 | 登记进 tokens.css 语义色 | 我的任务修正 |
| 8 | 下拉控件 chevron | 业务侧把 `.input__chevron` 改为行内（12、距文字 8），下拉最小宽 112，工具栏控件高 36（`--tb-ctl`） | ds `Select` 必须带 chevron 且不覆盖文字，最小宽 112；提供工具栏尺寸 36 | 我的任务修正 |
| 9 | 步骤条连接线 | `ProjectStepper` 业务侧实现：线 1px、垂直居中于圆心，从节点右侧 8 连到下一节点圆左侧 8；节点列最大 280、整组左对齐 | ds Stepper 补充连接线规格、节点状态与第二行文案 | 我的任务修正 |
| 10 | 内容区边距 | 业务侧覆盖 `--page-inline` 为 32（ds 为 24）；卡片内边距 20 | ds `--grid-margin` / 卡片内边距按此调整 | 我的任务修正 |
| 11 | 顶栏分类切换 | 「我的任务」顶栏右侧放下划线选项卡（`TbTabs` 经 `actions` 传入），品牌色下划线、项间 24；顶栏不放主按钮与搜索 | ds TopBar 规范补充「右侧下划线选项卡作分类切换」的用法，下划线为品牌色 | 顶栏修正 |
| 12 | 步骤条极简状态点变体 | 8px 状态点、无序号；进行中加 2px 外环、未开始空心；连线 1px 垂直居中于名称行，从节点右侧 8 到下一节点点左侧 8 | ds Stepper 增加 `dot` 变体 | 顶栏修正 |
| 13 | 工具条控件 | 搜索为胶囊（宽 280、左侧放大镜），下拉带 12px chevron（状态最小 112、排序最小 140），统一高 36 | ds 提供工具条尺寸（36）、胶囊搜索样式与带 chevron 的下拉 | 顶栏修正 |
| 14 | 内容区与卡片边距 | 内容区左右 32、卡片内边距 20（同第 10 条，本次在顶栏 / 工具条 / 卡片 / 分页全量对齐） | 同第 10 条 | 顶栏修正 |
| 15 | 步骤条日期 | 只有当前阶段显示一个日期「计划 MM-DD」，其余节点不显示日期（原为全部显示区间）；日期区间改由详情抽屉的「执行时间」承载；三节点 flex:1 均分；仅进行中 / 预警 / 逾期状态文字着色 | ds Stepper `dot` 变体支持「仅当前节点副文案」与状态文字着色规则 | 卡片瘦身 |
| 16 | 卡片右上截止前缀 | 右上为「投标截止 剩 X 天 · 待办 N 项」，「投标截止」为 tertiary，剩余时间四档着色；避免与节点「逾期」混淆 | 列表卡片规范补充倒计时需带对象前缀 | 卡片瘦身 |
| 17 | 侧栏铃铛 | 恢复 20px（`IconButton size="md"`），在用户卡内垂直居中；8px 红点在右上角（第 4 条中 16–18 的判断作废） | 同第 4 条，尺寸以 20 为准 | 卡片瘦身 |
| 18 | 步骤条轨道式变体 | 卡片用 `ProjectStepper variant="track"`：1px 轨道从首圆心连到末圆心；左侧节点已完成的段为 success、其余 border-subtle；圆 10 压线，带 2px surface 外环；名称在圆下 8；抽屉仍用 `dot` 变体 | ds Stepper 增加 `track` 变体 | 轨道式 + 标签化 |
| 19 | 待办小号中性标签 | 「待办 N」用 ds `Tag`，业务侧覆盖为 高 20 / 12 / 内边距 0 6 / 圆角 4，底 canvas、字 secondary | ds Tag 增加 `size="sm"` 档 | 轨道式 + 标签化 |
| 20 | 剩余时间临界标签 | ≤ 1 天或已逾期时升格为 danger 淡底深字标签「投标截止 剩 X 小时」（status-danger-bg / text）；其余保持文字四档着色；时间单位：分钟 / 小时 / 天 | ds Tag 增加 `tone`（仅 danger / neutral） | 轨道式 + 标签化 |
| 21 | 状态永不使用标签（重申） | 已完成 / 进行中 / 预警 / 逾期 / 未开始 保持「圆点 + 文字」，不加底色 | 与 ds 决策清单第 6 条一致，无需改动 | 轨道式 + 标签化 |
| 22 | 页面底色加深 | 内容区 `--color-bg-canvas` 业务侧覆盖为 #F1F5F9（= 已有 `--neutral-100`，仅作用于 `.shell-main`），卡片与背景对比更明确；侧栏与卡片仍为 surface | ds `--color-bg-canvas` 由 #F7F8FA 加深为 #F1F5F9 | 自适应步骤区 |
| 23 | 卡片 hover | 整卡叠加 3% 淡底（`color-mix(--color-text-1 3%)`，覆盖上下两段），120ms；边框不加深、不加阴影 | ds 卡片 hover 统一为 3% 叠底色，不使用描边加深 | 自适应步骤区 |
| 24 | 超大弹窗组件 | ds 未导出 MegaDialog（只有 `.dialog--mega` 样式与 `--mega-*` 令牌）。合同台账用 ds `Dialog` 承载，经 `:has(.ledger-dlg)` 套用 mega 尺寸（四边距 24、HEAD 56）；Dialog 标题区无关闭按钮与右侧操作位，「全部台账 →」与 ✕ 放在标题节点内 | ds 导出 `MegaDialog`（含 HEAD 右侧操作插槽与关闭按钮） | 合同管理 |
| 25 | 表格冻结两列 + 表头吸顶 | ds Table 只自动冻结左侧 1 列，表头吸顶为未实现能力，且禁止自写 sticky 列；台账表首列合并「合同名称 + 销售合同编号」（`TableCell.Primary`），冻结一列即同时冻结两项信息 | ds Table 支持 `frozenLeft` 列数与表头吸顶 | 合同管理 |
| 26 | 业务步骤条通用化 | `ProjectStepper` 拆出通用 `Stepper`（steps + 可选 onNode）；不传 onNode 时为静态节点（无 hover / 手型 / 焦点），用于合同卡四节点 | 同第 12、18 条，回补 ds Stepper 时一并支持静态模式 | 合同管理 |
| 27 | 浅底容器取值 | 内容区 canvas 已加深为 #F1F5F9，催款提醒若用 `--color-bg-canvas` 与页面同色不可辨，暂取 `--neutral-50`（#F7F8FA，原 canvas 值） | ds 增加「页面内浅底容器」语义令牌（如 `--color-bg-subtle-block`） | 合同管理 |
| 28 | 新增令牌 `--space-card-gap` | 已追加到 `src/ds/tokens.css`（间距 · 留白分级组）：`--space-card-gap: var(--space-2)` = 8px；适用范围：卡片列表的卡片上下间距（投标管理、合同管理 `.bidding__list`）。`--space-group`（16）值未改。改动文件：`src/ds/tokens.css`、`src/pages/tasks/tasks.css`。ds 列表页模板为表格结构、无卡片列表，未改 | 回流 Kaolin：登记 `--space-card-gap` 并在规范中区分「卡片列表间距 8」与「卡片之间 / 字段之间 16（--space-group）」 | 卡片列表间距 |
| 29 | ds 修改规则调整 | AGENTS.md 硬约束新增第 9 条：允许向 `src/ds` 追加令牌 / 组件变体，不得修改已有令牌值或组件行为；每次追加记入本文件，导入新 Kaolin 包前核对回流 | 回流后删除对应追加项 | 卡片列表间距 |
| 30 | Table 追加变体：多列冻结 + 表头附件 | `src/ds/components/Table` 新增两个可选 props：`frozenKeys?: string[]`（指定开头连续的冻结列；仍只在溢出且容器 ≥ 1024 时生效，第 i 列 `left` = 前 i 列档位宽之和，最后一列带分隔线，阴影位置随之计算）与 `headerAccessory?: (col, frozen) => ReactNode`（列标题后渲染附件，用于 pin / lock）。不传时代码路径与原来一致（仍「溢出只冻结左侧 1 列」），未改表格其他样式。使用方：合同台账 83 列表（`src/pages/tasks/LedgerTable.tsx`，冻结状态存 localStorage `ledger-frozen`，序号固定冻结）。「表头吸顶」需求已撤回 | 回流 Kaolin：Table 正式支持 `frozenKeys` / `headerAccessory`，并在 README 补充用法；替代第 25 条 | 合同台账 83 列 |
| 31 | 台账列宽 | 受「列宽只用档位」约束，改为按内容自动选档（测量表头与全部单元格，取能完整容纳的最小档位），保证内容完整显示；原需求的 56 / 220 / 140 不再使用 | 如需精确宽度，回流时评估新增窄档（如 `--table-col-2xs`） | 合同台账 83 列 |
| 32 | 业务图标补充 `IconPin` | `lib/icons.tsx` 无 pin；在业务侧 `src/icons.tsx` 包装 Lucide `Pin`（同 `IconBlocks` 方式） | 回流 ds `lib/icons.tsx` | 合同台账 83 列 |
| 33 | Dialog 追加变体：footerExtra | `src/ds/components/Dialog` 的 `Dialog` 新增可选 `footerExtra?: ReactNode`，渲染在内置「关闭」按钮之后；不传时行为不变。使用方：合同台账弹窗（「全部台账」主按钮放在「关闭」右侧） | 回流 Kaolin：Dialog 支持底部额外操作插槽（或导出 MegaDialog 时一并提供） | 合同台账弹窗 |
| 34 | 面包屑规范 | 只有页级层级进入面包屑，选项卡（投标管理 / 合同管理 / 客户管理 / 宣传推广）不是层级、不入面包屑；二级页面包屑恰好两段「我的任务 › 当前页」，返回「我的任务」保持进入前的 tab（台账 / 合同详情刷新后也回到合同管理） | ds 面包屑规范补充「选项卡不入面包屑」 | 台账二级页整合 |
| 35 | 二级页 = 默认态 + 搜索态 | 合同台账取消 MegaDialog 与「全部台账」第三级页：二级页默认即全部台账（搜索 + chips + 导出），搜索态隐藏 chips、显示「找到 N 条 · 清除搜索」，仅 N = 1 时显示项目文件区。第 24、33 条（MegaDialog 承载 / Dialog `footerExtra`）随之不再使用；`footerExtra` 变体仍保留在 ds 中、当前无使用方 | ds 列表页规范补充「默认态 + 搜索态」模式；回流时评估是否保留 `footerExtra` | 台账二级页整合 |
| 36 | 文件区与预览抽屉 | 路径面包屑（全部文件 / 01 投标 / …，可逐级返回）+ 卡片网格（auto-fill minmax 168，gap 16，48 图标，名称 13/500，副标题 12/tertiary，文件夹在前）；不做目录树；点击文件打开 Drawer 720 预览（图片 contain / PDF 内嵌 / 文本正文 / 其他空态 + 下载） | ds 增加文件卡片与预览抽屉规范 | 台账二级页整合 |
| 37 | 文件类型色令牌（已废弃） | 文件图标已改用 public/icons 下的 SVG，`--file-*` 令牌已删除。原记录： 业务侧 `:root`（`src/pages/tasks/ledger.css`）新增 `--file-folder / word / excel / pdf / ppt / html / video / image / audio / archive / other`，仅文件图标使用、不表达状态；全部映射到已有色板（status-*-fill / brand / text-3），不新增色值 | 回流 Kaolin：登记文件类型色语义令牌 | 台账二级页整合 |
| 38 | 表格内下拉浮层 | ds Select 浮层为 absolute，会被表格横向滚动容器裁切；台账行内编辑时由业务侧把浮层改为 fixed 并逐帧按触发器位置定位，滚动时退出编辑 | ds Select 支持 portal / fixed 定位（如 `portal` prop） | 台账二级页整合 |
| 39 | 新增令牌 `--color-border-soft` | 已追加到 `src/ds/tokens.css`：`color-mix(in srgb, var(--color-border) 20%, transparent)`；用途限定为 canvas 上的白色搜索框描边（合同台账页搜索框、投标 / 合同工具条搜索框），表单输入框不用。`tasks.css` 原 color-mix 派生已改为引用该令牌，全站唯一来源。注：tokens 中无 `--color-border-control`，表单输入框沿用 ds 默认 `--color-border` | 回流 Kaolin：登记 `--color-border-soft` | 台账最后修正 |
| 40 | 台账列对齐与序号 | 仅 27 个金额 / 税率 / 百分比列右对齐（等宽数字，表头同样右对齐），序号 / 次数 / 天数 / 日期 / 标签 / 文本全部左对齐；序号 = 当前排序下行号（1…N），不取数据字段 | ds 表格规范补充「次数 / 天数 / 序号左对齐，只有金额 / 税率 / 百分比右对齐」 | 台账最后修正 |
| 41 | 紧急行竖条 | 序号单元格左侧 3px 竖条（上下各留 6、右圆角 2，绝对定位不占文字空间，随冻结列滚动）：距离交付到期日已逾期 `--status-danger-fill`、15 天内 `--status-warning-fill`；不加整行底色。「紧急 / 不紧急」chips 维度同此规则，「项目标志」列值为 重点项目 / 一般 | ds 表格补充行级严重度竖条变体 | 台账最后修正 |
| 42 | 文件区标题与图标 | 标题行 = 「项目文件」+ 路径面包屑（过长保留首尾，删除数量统计）；副标题 文件夹「N 个文件 · MM-DD」/ 文件「MM-DD」，大小与完整时间放 tooltip；文件类型图标改用 `public/icons/filetype-*.svg`（48×48，装饰性） | 回流时把文件类型 SVG 纳入 ds 资源 | 台账最后修正 |
| 43 | 表头白底方案（试行） | 台账表头：`--color-bg-surface` 白底 + 1px `--color-border` 下边框（tokens 无 `--color-border-default`）+ secondary / 500；未新增表头令牌、未包白卡 | 观察效果后决定是否登记专用表头令牌 | 台账表头 / 文件卡 |
| 44 | 数值列右内边距 | 27 个右对齐列单元格右内边距 32（= 表头图标槽 20 + 常规 12），表头 pin 定位在右侧 12；数字右缘与表头文字右缘对齐（实测差 0） | ds Table 支持「表头附件槽」时数值列内边距随之对齐 | 台账表头 / 文件卡 |
| 45 | 序号列 48 宽 | 档位最小为 xs 96；台账表格内局部把 `--table-col-xs` 指向已有 `--space-7`（48），只有序号列用 xs，其余列从 sm 起；序号列内边距收紧为 左 12 / 右 4；序号无 lock、不可取消冻结 | 回流时评估新增窄档 `--table-col-2xs: 48px`，替代局部覆盖 | 台账表头 / 文件卡 |
| 46 | 单选筛选面板 | 「全部 / 紧急 / 不紧急」改为触发器「筛选 / 筛选 · 值」+ radio 一行一项（含数量），选中即应用并关闭；沿用 `.tb-btn` / `.tb-menu` / `.check` | ds 提供单选筛选面板（TbDropdown 支持数量与前缀文案） | 台账表头 / 文件卡 |
| 47 | 文件卡 | 网格 minmax(200)、gap 16；正方形卡、左右 16 / 底 8；图标 96 在文字块上方剩余空间居中（需求验收写 56，按正文规格 96 实现）；标题 14/500/22、副标题 12/18，左对齐，间距 2；hover 3% 淡底 + 品牌 35% 描边 | ds 增加文件卡规范 | 台账表头 / 文件卡 |
| 48 | 新增令牌 `--color-bg-table-header` | 已追加到 `src/ds/tokens.css`：`#E8EDF5`（比业务页面底色 #F1F5F9 深一档）；合同台账表头改用该色带 + 1px `--color-border-subtle` 下边框，文字 secondary / 500（取代第 43 条白底试行方案） | 回流 Kaolin：登记表头色带令牌 | 台账表头 |
| 49 | 顶栏返回按钮常显底色变体 | 二级页面顶栏 `.tb-back` 业务侧覆盖为 32×32、圆角 8、常显 `--color-bg-surface` 白底；hover 叠品牌 8%（淡主题色）、active 叠品牌 14%（inset 阴影铺满，非渐变），过渡 120ms；focus-visible 2px 品牌 outline；与面包屑间距、tooltip 不变（`src/shell/shell.css`） | 回流 Kaolin：TopBar 返回按钮提供常显底色变体 | 返回按钮 |
| 50 | 阶段工作台默认折叠侧栏（内容型二级页） | 进入 `#/tasks/bidding/:id/stage/*` 时侧栏自动折叠为 72，可手动展开到 240 并在本页保持；再次进入仍默认折叠，离开时恢复进入前状态，其他页面不变。ds Shell 不暴露折叠控制，业务侧（`src/shell/BizShell.tsx`）通过 Shell 已有的 ⌘B 快捷键切换实现，未改 src/ds | ds Shell 提供受控折叠 prop（如 `defaultCollapsed` / `collapsed`），替代快捷键模拟 | 编制决策第一轮修正 |
| 51 | 阶段型页面流程路径面包屑 + 项目名后缀 | 阶段页面包屑按流程路径：我的任务 › 已走过阶段（可点）› 当前阶段（primary/600）·  项目名（12/tertiary、单行省略 + tooltip、max ≈ 216），不显示后续阶段；通过 TopBar `currentSlot` 实现，未改 ds。另：第 50 条自动折叠修正为下一拍执行，避免 StrictMode 双次 effect 抵消 | ds 面包屑区分「层级面包屑」与「流程路径面包屑」，并提供当前段后缀插槽 | 编制决策完整修正 |
| 52 | 文件编写部分卡 + 版本抽屉 | 3 列部分卡：标题 + x/y（满分 success / 未满 warning）、6px 进度条、评审表行（12/tertiary + Status）、Word 文件行 + 版本号 + 打开 / 文件夹 / 预览；底部校验结论 / 版本入口 / 最近导出；版本入口打开 Drawer sm（480），每个版本可展开三部分文件 | ds 增加「生成文件部分卡」与「版本记录抽屉」模式 | 编制决策完整修正 |
| 53 | 对话面板 Agent 渐变身份 / 模型胶囊 / 圆形发送 | Agent 区专用：28 渐变方块（`--gradient-brand` + sparkle）、48 渐变头像；输入盒内左侧模型胶囊（canvas 底、999、12/500，无箭头，点击向上弹 `.tb-menu`），右侧 32 圆形品牌发送（禁用浅灰）；ds 图标包装无 ArrowUp，发送图标暂用 ChevronUp | ds AgentPanel 增加身份块、模型胶囊、圆形发送变体；icons 增补 ArrowUp / Sparkles | 编制决策完整修正 |
| 54 | 评估状态标签 + hover 审批气泡；封标要求弹窗 | 状态标签「已通过 · 投标」（钉钉图标暂用 lucide MessageCircle），hover / focus 弹 400 宽气泡（白底、12、e1、可移入），竖向 4 步审批流 + 补查 / 在钉钉打开 / 同步时间；ds Tooltip 只承载文本，故业务侧实现。封标要求用 Dialog `long`（640）+ `meta` 副标题；ds 信息弹窗无右上 ✕、底部「关闭」为 secondary 按钮，✕ 放在标题行内补齐 | ds Tooltip 支持富内容可交互气泡；信息 Dialog 支持右上关闭与按钮变体 | 编制决策完整修正 |
| 55 | 链接色令牌 + Button `link` 变体 | 已追加到 `src/ds`：令牌 `--color-text-link`（= `--color-brand-base`）、`--color-text-link-hover`（品牌 82% 混黑）；`Button` 追加 `variant="link"`，渲染 `.btn--link.btn--textlink`，样式只挂在 `.btn--textlink`：无框无底、13/500、文字与图标同为链接色、点击区 ≥ 24、hover 加深 + 下划线、focus-visible 2px 品牌 ring、disabled 为 `--color-text-3` 且无下划线 / 无 hover。原有直接写 `.btn--link` 的用法（DatePicker「今天」、通知操作、DetailPage 展开）未改。相邻链接间距 ≥ 12 由容器 gap 保证 | 回流 Kaolin：登记链接色令牌与 Button link 变体；评估合并既有 `.btn--link` | 链接色统一 |
| 56 | 文字链接 / 幽灵按钮判定规范 | **文字链接**：无边框、无底色、与正文 / 卡片混排的点击文字一律 `variant="link"`（品牌色），如 下载、打开、文件夹、预览、版本入口、查看、清除搜索、清空筛选、展开 / 收起、资料成果目录 →、打开原文、补查、在钉钉打开；**幽灵按钮**：工具栏中带 hover 底色的按钮保持原文字色（筛选、排序、封标要求、导出、全部台账）；**次级 / 主按钮**保持现状；禁止 primary 黑色用于无框无底的纯文字操作；链接图标与文字同色。路径面包屑（文件区 `lf__crumb-link`）按面包屑规范保持 tertiary，不属于文字操作 | 回流 Kaolin：写入按钮使用规范 | 链接色统一 |
| 57 | 价格测算模块 | 编制决策 ③ 文件编写下的独立卡（`src/pages/decision/PricingSection.tsx`）：标题行 + 建议价标签（品牌 8% 底）；6 列概览（canvas 底小卡，label 12 / value 16/600，「预计竞争对手」可编辑小弹层：Field + NumberInput + 取消 / 应用）；**成本条**（名称 + 6px canvas 轨道品牌填充，宽度 ∝ 值 / 最大值，数值等宽右对齐，底部合计）；**组合图**（见第 58 条）；**档位表**用 ds Table，数值列 `numeric`，判定列 Badge（推荐 success / 已写入 neutral / 毛利不足 danger）；Table 不支持行样式，推荐行在单元格内放标记并以 `tr:has()` 着品牌 4% 底；**结论条**（`--gradient-brand` 底、12 圆角、16 20 内边距、白字，价格用 `--font-num` 28/600）。建议价与正式稿报价分开存：建议价由档位表推导，正式稿报价只由对话修改 | ds 增加「指标概览 / 成本条 / 结论条」模式；Table 支持 `rowClassName` 以替代 `:has()` | 价格测算 |
| 58 | 组合图用原生 SVG 的约定 | 不引入图表库：固定 `viewBox`（560×248）+ `width:100%` 自适应；柱、线、网格、刻度的颜色与字号全部经 CSS 类引用令牌（`fill` / `stroke: var(--…)`，`font-size: var(--text-caption)`），SVG 内只出现坐标几何数值；双轴各自线性映射（左 0–9.5%、右 0–100%）；高亮柱用品牌实色、其余品牌 20%；建议价竖向虚线 + 小标；`stroke-width` / `stroke-dasharray` 为 SVG 用户单位的无单位数值 | ds 增加 Chart 组合图（柱 + 线 + 双轴）组件，替代业务侧 SVG | 价格测算 |
| 59 | 投标确认阶段页布局 | `#/tasks/bidding/:id/stage/confirmation`：页面不滚动；左任务区（吸顶任务轨道：卡片 + 箭头，选中品牌 1px 描边 + 4% 底，已有结果序号圆 success ✓，无流动动效；④ 仅中标后淡入出现）+ 右栏「开标现场须知」360（白底、16 圆角、内部滚动：开标信息 / 所带资料清单只读小方块 bullet + 出处 / 演示要求 `.segmented` 切换、展开全部、状态行）；无 Agent 对话；预警条仅有预警时渲染。info / success 提示条用状态浅底令牌业务实现（ds 无行内提示条组件）。注：面包屑四级时 ds 折叠为「我的任务 › ⋯ › 编制决策 › 投标确认」 | ds 增加「阶段页右栏须知」模式与行内提示条（Alert）组件；面包屑支持流程路径完整显示 | 投标确认 |
| 60 | 行内编辑的投标结果 | 同一张卡在只读 key-value 与编辑控件间切换（Select / TextInput / NumberInput / `datetime-local` TextInput / TextArea + 取消 / 保存结果），替代弹窗表单；选「中标」自动填本公司；保存后回只读并提示，中标则轨道新增 ④。宣布时间用 ds 追加变体 `DateTimeInput`（见第 62 条） | ds 增加行内编辑卡模式；DatePicker 支持日期时间 | 投标确认 |
| 61 | 中标结果确认的公示信息卡 | 数据源行（来源 + 抓取时间 + 打开原文链接）、success 提示条、两列 key-value（公示信息 / 公示期跟踪，无来源列）、中标通知书块（状态 Badge、服务器目录、上传 / 打开目录、归档说明）；「进入合同确认 →」主按钮未上传通知书时置灰 + tooltip。现有合同数据暂无本项目合同，跳转目标暂指向已有合同二级页（`confirmation.contractId`） | ds 增加公示信息卡模式；待合同数据接入后替换跳转目标 | 投标确认 |
| 62 | DatePicker 追加日期时间变体 `DateTimeInput` | 已追加到 `src/ds/components/DatePicker`（新导出，原 `DateInput` / `DateRange` 不变）：复用原日历面板与「今天」，右侧追加「时 / 分」两列（单元格沿用 `.dp__day`：悬停、选中、字号与日期一致；列表与日历网格同高、隐藏滚动条），底部「完成」；值 `YYYY-MM-DDTHH:mm`，显示 `YYYY-MM-DD HH:mm`，`minuteStep` 默认 5，未选时间默认 09:00；样式只追加 `.dtp*` 类（`components.css`），README 已补 | 回流 Kaolin：登记 DateTimeInput 变体 | 投标确认 |
| 63 | 任务日志页布局 | 一级页 `#/logs`：说明行（13/tertiary）+ 右侧「共 N 条日志」+ 导出日志（次级）；工具行 280 胶囊搜索（150ms 防抖，匹配项目名称 / 编号 / 节点）+ 项目 Select（与搜索 AND）；白底日志卡（标题 + 提示 + 当前 n / N 条）内为 ds Table：两行式单元格（主 14/500 + 副 12/tertiary）、耗时 / 积分 `numeric` 右对齐、执行结果列为状态 + 链接色产出成果（›）；行高约 56；ds Table 不支持行点击，容器上委托按行内 `data-log` 标记打开详情，产出成果链接 stopPropagation；无结果 EmptyState + 清空筛选 | ds Table 支持 `onRowClick` 与两行式单元格（TableCell.Primary 多行变体） | 任务日志 |
| 64 | 日志详情抽屉四段结构 | Drawer lg（720）：标题「日志详情」+ 留痕编号 Tag；① 结果横幅（状态图标 + 节点 · 结果 · 时效，第二行产出摘要；底色按阻断 > 超时 > 进行中 > 通过 / 完成取 `--st-bg`）② 基本信息 2 列 key-value ③ 执行信息 2 列 ④ 依据与过程通栏；footer 关闭（幽灵）+ 导出本条日志（次级）。产出成果预览抽屉（720）演示数据无文件内容，统一空态 + 下载 | ds 增加「详情抽屉：横幅 + 分段 key-value」模式 | 任务日志 |
| 65 | 日志状态标签映射 | 通过 / 完成 = success、阻断 = danger、超时 = warning、进行中 = info；表格内用 `Status`（圆点 + 文字，按规范状态不加底色），可多个并列 | ds 规范登记执行结果类状态映射 | 任务日志 |
| 66 | 资料成果抽屉结构 | 任务日志：点表格「执行结果」产出成果链接（stopPropagation，不触发行点击）或日志详情里的执行结果链接 → Drawer lg（720）「资料成果 · {流程节点}」：success 结果横幅（产出 + 归档 / 留痕说明）→ 基本信息 label 左 / value 右（项目、节点、产出时间 · 耗时 · 积分、归档位置）→ 成果文件列表（filetype 图标 24 + 文件名 14/500 + 大小 · 已归档，右侧预览 / 下载链接按钮，行间 1px border-subtle）→ 归档说明 12/tertiary；footer 关闭（幽灵）+ 打包导出（次级）。不接真实文件，操作给 Toast。ds 同一时刻只允许一层抽屉：从日志详情进入时先关详情、退出动效后再开 | ds 增加「成果文件列表 + 归档说明」抽屉模式；评估是否允许抽屉内跳转到同级抽屉 | 任务日志 |
| 67 | 我要帮助：顶栏选项卡 | 一级页 `#/help` 顶栏右侧「上报问题 / 我的上报」下划线选项卡，复用 ds `TbTabs` + 「我的任务」的 `.tasks-tabs` 外层样式；选中状态由外壳保存，提交上报后切到「我的上报」。上报表单：2 列 Select（关联项目 / 所在环节）+ 通栏 TextArea + 虚线附件区（多文件 chip 可删）；必填就地报错并聚焦第一处 | ds 提供页面级选项卡（TbTabs）标准外层样式，替代业务侧 `.tasks-tabs` 复用 | 我要帮助 |
| 68 | 上报记录卡与处理进展时间线 | 记录卡：状态 `Status`（处理中 info / 待我补充 warning / 已解决 success）+ 编号 + 影响 `Badge`（已阻断投标 danger / 影响今日进度 warning / 一般咨询 neutral）+ 右侧时间；标题（需求 15/600，字号规范无 15，取 16/600）；项目 · 阶段 › 节点 · 分类 12/tertiary；回复块 canvas 底 8 圆角；底部「查看处理进展（n）」「催办」链接（已解决不显示催办）。处理进展抽屉 720：标题 + 编号 Badge；顶部标题 / 路径 / 状态；问题描述 + 附件；竖向时间线（品牌描边圆点 + 1px 连线，回复正文为 canvas 底块）；「待我补充」时追加补充材料上传 + 提交补充 | ds 增加记录卡与时间线（Timeline）组件 | 我要帮助 |
| 69 | TbDropdown 追加 `icon` 参数 | 已追加到 `src/ds/pages/shell/TopBar.tsx`：`icon?: ReactNode` 渲染在值左侧，不传时行为不变；另追加 `chevron?: boolean`（默认 true），排序下拉传 false 去掉右侧箭头；业务侧排序下拉统一传 `IconSort`（投标管理、合同管理、我的上报），与筛选按钮的图标对齐 | 回流 Kaolin：TbDropdown 支持前置图标；规范登记「排序 = IconSort」 | 排序图标 |
| 70 | 关键词库标签编辑器 | 招投标智能检索：关键词 chip（高 28、圆角 6、左右 8）= 关键词按钮（点击启用 / 禁用，`aria-pressed`）+ × 删除按钮（stopPropagation）；启用品牌 8% 底 + 品牌字，禁用 canvas 底 + tertiary 字（加删除线辅助辨识）；输入框回车 / 添加按钮追加，重复词 Toast 提示；启用数 ≥ 20 显示「词库校验通过」success，不足显示 warning，保存被阻时转 danger | ds 增加可启停标签编辑器（TagInput）组件 | 技能包配置 |
| 71 | 平台登录状态列表 + 阻断提示 | 5 行（行高 52、1px 分隔）：状态点 + 平台名（13/500）+ 右侧「已登录」success Badge 或「登录」次级按钮（loading 约 1.2s 后转已登录）；汇总行：已登录 ≥ 3 success「已达最低要求」，否则 warning「检索被阻断」；info 浅底说明条（ds 无行内提示条组件，业务侧实现） | ds 增加连接状态列表与行内 Alert 组件 | 技能包配置 |
| 72 | 技能包配置页布局 | 一级页 `#/bidding`：顶栏右侧「保存技能包」主按钮，有改动时左侧 12/tertiary「有未保存的修改」（页面与顶栏经模块级 store 共享 dirty / 启用数 / 失败态）；说明行；一张白卡分块（1px 分隔）：头部条（L3 Badge + 包名版本）→ 关键词库 → 发布日期 / 区域（2 列 Select + help）→ 平台集；启用关键词 < 20 时阻止保存并 Toast | ds 增加「配置页：分块卡 + 顶栏保存 / 未保存提示」模式 | 技能包配置 |
| 73 | 报表数据色板 `--chart-1..10` | 已追加到 `src/ds/tokens.css`：#2B5CE6 / #22C55E / #F59E0B / #06B6D4 / #EF4444 / #8B5CF6 / #94A3B8 / #EC4899 / #84CC16 / #CBD5E1；仅图表用，不复用为状态色。注：tokens 已有 v1.3 的 `--chart-series-1..8`（色值与顺序不同），两套并存，回流时需合并取舍 | 回流 Kaolin：统一数据可视化色板（合并 chart-series 与 chart-N） | 统计报表 |
| 74 | 统计报表页布局 | 一级页 `#/reports`：顶栏「投标统计 / 合同统计」TbTabs（复用 `.tasks-tabs`）+ 导出报表（次级）；说明行 + 数据源行；4 张 KPI 卡（label 12 / value `--font-num` 28/600 + 单位 13）；两列柱图 + 通栏柱图（原生 SVG，固定高度、viewBox 自适应宽，数值标签在柱顶，hover 其余柱降透明度 + `<title>` 原生提示）；投标结果结构（SVG 环形图 stroke-dasharray + 两列图例：色块 + 名称 + 数量 · 占比）；明细表 ds Table（两行式项目名、预算 numeric、阶段品牌浅底标签、结果 Status）。合计标签为对应 chart 色 12% 浅底 | ds 增加 Chart（柱图 / 环图）组件与 KPI 卡 | 统计报表 |
| 75 | 筛选报名阶段页布局 | `#/tasks/bidding/:id/stage/screening`：沿用阶段页骨架（侧栏自动折叠 72、阶段路径面包屑、预警条仅有预警时渲染、页面不滚动）。左任务区 = 检索 Agent（技能包 Tag + 状态条 + 项目列表 `.tabs` 小页签 + 可选中列表项：品牌 1px 描边 + 品牌 4% 底）→ 项目详情（16/600 名称 + 详情徽标 + 截止 callout + 字段 label / value / 来源置信度三列）→ 报名生成 Agent（抓取来源、格式差异 warning 块、通用 / 特殊资料行：状态点 + 名称 14/500 + 描述 13 + 右侧 Status）；左区底部固定操作条（审核导出 次级 + 提交报名 主按钮，未审核置灰 + data-tip）；右 360 Agent 对话沿用编制决策 `.dec-chat` 样式（`AgentMark` / `ModelPill` 从编制决策页导出复用）。已提交后整块 `fieldset disabled` + 顶部「已提交报名」 | ds 增加「阶段工作台：左任务区 + 底部固定操作条 + 右对话」页面模板；ds 导出 Agent 对话面板（含模型胶囊、示例卡） | 筛选报名 |
| 76 | 审核导出弹窗 | Dialog `doc`（880）+ `footerExtra`（第 33 条变体）：退回修改（幽灵，有退回项才可点）/ 导出资料包（次级）/ 审核通过（主，有退回项置灰 + tooltip）；ds 信息弹窗内置「关闭」充当需求中的「取消」（文案与样式不可改，未写成幽灵「取消」）；✕ 沿用封标要求弹窗放在标题行内。表格审核结论列用 `Select compact` | ds 提供「审核型弹窗」：自定义底部按钮组（含取消）+ 右上关闭 | 筛选报名 |
| 77 | 对话临时条件「本轮生效」 | 对话发送 → 思考中 → 回复后，仅修改阶段页组件状态（状态条统计 + 「本轮临时条件已生效」、保留列表过滤）；不写回技能包配置与一级投标管理列表，离开 / 重新进入页面（组件重新挂载）即恢复默认 | ds 对话面板规范补充「临时条件」提示行（标题下 12/tertiary）与生效范围说明 | 筛选报名 |
| 78 | 筛选报名三栏主从布局 + 响应式收起对话（取代第 75 条布局部分） | 左任务区 = 检索 Agent 条（通栏）→ 项目列表 `clamp(--master-list-min 260, 22vw, --master-list-max 300)` ‖ 详情区（flex 1，min 560 = `--dialog-w-sm` + 64 + 16）→ 底部固定操作条（通栏）；右对话 360。列表、详情、对话三处各自滚动，页面不滚。详情「标题行 + 项目名 / 标签」作为详情区直接子级 sticky（卡片上半部），下半部卡片接续。视口 < 1400：对话收起为 ds `AgentFab`（本页覆盖为 32 白底轻阴影；编制决策页对 `.agent-fab` 有全局 60 黑底样式，本页以 `.sc .agent-fab` 局部覆盖），点击打开 ds `Drawer`（经 `:has(.sc-chat--drawer)` 设为 360），会话状态在页面层持有，开关不丢。新增令牌 `--master-list-min/max` | ds 增加「主从布局」模板与列表列宽令牌；ds Drawer 增加 360 档；AgentFab 支持尺寸 / 图标变体（需求为渐变 sparkle，ds 固定为 Bot 图标）；编制决策页 `.agent-fab` 全局覆盖应收窄到本页 | 筛选报名 |
| 79 | 项目列表：独立滚动 + 计数 tab + 空态 | ds `.tabs.tabs--bare` 计数页签，本页收紧为 12 号、间距 12、不折行（260 宽一行放下 4 个）；列表 `overflow-y:auto` 细滚动条；选中项 `scrollIntoView({block:'nearest'})`；↑↓ 切换选中；切 tab 时当前选中不在该 tab 则选第一条，空 tab 列表与详情分别显示 ds EmptyState「暂无项目」/「请选择项目」；切换项目详情区回顶 | ds 列表页规范补充「主从列表」交互（键盘切换、自动可见、空态联动） | 筛选报名 |
| 80 | 审核导出弹窗 / 对话「本轮生效」 | 同第 76、77 条，本轮未变 | — | 筛选报名 |
| 81 | 筛选报名调整（修订第 78 条） | 对话改为与编制决策一致：标题栏仅「Agent 对话」+ 收起按钮，无副标题；收起后为编制决策同款悬浮球（AgentFab + 流光描边），主区占满；视口 < 1400 默认收起、≥ 1400 默认展开（取消 360 抽屉方案）。项目列表隐藏滚动条、保留滚动。操作条去掉副说明，收进详情区底部随内容滚动（不再固定）；「提交报名」去掉箭头 | — | 筛选报名 |
| 82 | 合同确认二级页布局 | `#/tasks/contracts/:id`：侧栏自动折叠 72（同阶段页）；面包屑 我的任务 › 合同管理 › 合同确认；顶栏唯一主按钮「审核预览」（模块级小总线打开页面内抽屉）。左区 = 3 步轨道（沿用编制决策 `dec-rail / dec-step`）+ 当前步骤内容独立滚动；右 360 Agent 对话（同筛选报名：标题 + 收起，收起为 AgentFab；预置消息 + 快捷指令 + 输入区脚注） | ds 增加「阶段工作台：步骤轨道 + 右对话」模板 | 合同确认 |
| 83 | 审核预览抽屉 / 上传甲方模板弹窗 / 钉钉审批意见列表 | 审核预览用 Drawer lg（720）+ footer（在本地打开 / 关闭 / 审核通过并发起钉钉审批）；上传甲方模板用 FormDialog md（640），ds 底部为「取消」+ 主按钮，「取消」承担需求中的「稍后上传」，未选文件时提交给出行内错误（FormDialog 不支持主按钮置灰）；审批意见卡 = 序号 + 节点 + 审批人 + Status 采纳 + 时间 / 全文 / 智能体处理 | ds FormDialog 支持自定义取消文案与 submitDisabled；ds 增加审批意见列表模式 | 合同确认 |
| 84 | 侧栏 LOGO 与折叠按钮常显 | ds Shell 的 LOGO 固定为 Spark 标记、品牌名为文字，且展开态折叠按钮仅 hover 显示。本项目在 `src/shell/shell.css` 业务层覆盖：展开态隐藏标记，品牌名位置以背景图显示 `/icons/logo_full.svg`（高 28，文字保留给读屏）；折叠态标记背景换为 `/icons/logo_icon.svg`；`.brand__toggle` 常显。未改 ds 文件 | ds Shell 增加 `logo` / `logoCompact` 插槽与「折叠按钮常显」选项 | 全局外壳 |
| 85 | Skill 标识（新视觉元素 · 彩色图标例外） | 「招投标智能检索」导航项不用 Lucide 线性图标，改用 `public/icons/skill-bidding.svg`：24×24 容器 + 彩色面性图形（`src/shell/SkillIcon.tsx` 的 `skillIcon(src, fallback)`，图片缺失 / 加载失败时退回原 Lucide 图标）；以负外边距抵消与 20 线性图标的尺寸差，文字对齐与折叠态居中不变；不参与导航选中态的颜色变化（图形本身为彩色）。**适用范围：只限 Skill 类入口**（承载技能包 / Agent 能力的导航项与入口，如「招投标智能检索」）；普通页面导航、按钮、表格操作、状态等一律继续使用 Lucide 线性图标（`lib/icons.tsx`），不得用彩色或面性图形。当前素材 `skill-bidding.svg` 尚未放入 `public/icons`，补齐前显示退回图标 | **回流 Kaolin**：AGENTS.md「图标只用 Lucide」增加例外条款——仅 Skill 类入口允许使用 24 容器 + 彩色面性的 Skill 标识，素材自托管于 `icons/`，须提供 Lucide 退回；ds 增加 `SkillMark` 组件（尺寸 24、与 20 图标同占位）与导航项 `icon` 支持 Skill 标识；Skill 标识的设计规范（画板、色板、面性风格）一并收录 | 全局导航 |
| 86 | Skill 标识素材更新（修订第 85 条） | 「招投标智能检索」改用 `public/icons/smart_search.svg`（20×20，图形自带品牌蓝圆角底）；按素材原尺寸 20 显示，与线性图标同占位，不再套 24 容器、不额外加背景；第 85 条的「仅限 Skill 类入口」适用范围与回流 Kaolin 的彩色图标例外条款不变 | 回流时 Skill 标识尺寸按 20 定稿 | 全局导航 |
| 87 | 左侧导航 Skill 分组 + 线性图标精修 | 导航新增第二分组「Skill」（`nav.ts` 的 `skill`，角色 marketing 引用），只含「招投标智能检索」；组标题沿用「工作区」样式；两组间 1px `--color-border-subtle` 分隔线，展开 / 折叠均保留（折叠时组标题隐藏）。线性图标：我的任务 ClipboardCheck / 任务日志 ScrollText（**在 `src/ds/lib/icons.tsx` 追加 `IconLog`**，不再用时钟）/ 统计报表 ChartColumn / 我要帮助 CircleHelp；20×20 框居中，默认次级文字色，悬停 / 选中跟随文字色。**线宽仍为 ds 统一的 1.5（`--icon-stroke`），未按需求改为 1.75**（与「线宽统一、不随尺寸变化」冲突，待确认）。Skill 标识：导航改用精简版 `public/icons/smart_search_nav.svg`（22 外框、淡蓝圆角底 `#e6edfc`、文档块 + 放大镜两层面性图形，去掉装饰阴影与重复描影），以负外边距仍占 20 位 | 回流 Kaolin：导航支持多分组 + 分隔线；`IconLog`（ScrollText）入图标映射表；导航线性图标线宽是否允许 1.75 的导航专用档；Skill 标识 22 外框规格 | 全局导航 |
| 88 | 导航调整（修订第 87 条） | 「招投标智能检索」恢复使用 `public/icons/smart_search.svg`（原尺寸 20，不加外框与背景），删除精简版 `smart_search_nav.svg`；去掉两组之间的分隔线，仅靠组间距区分 | — | 全局导航 |
| 89 | 表单数字输入左对齐 | ds `.input--number input` 默认 `text-align: right`（沿用表格数值列规则）。表单输入框中的金额不应右对齐：本项目在 `new-project.css` 以 `#np-budget` 局部覆盖为左对齐，等宽数字保留 | 回流 Kaolin：NumberInput 默认左对齐（或提供 `align` 参数），「数值右对齐」仅限 Table 数值列 | 新建项目 |
| 90 | ds 修改：NumberInput 左对齐（取代第 89 条局部覆盖） | 经用户确认直接修改 `src/ds/styles/components.css`：`.input--number input` 由 `text-align: right` 改为 `left`（等宽数字保留）；「数值右对齐 + 等宽数字」规则只适用于 Table 的 `numeric` 列。删除 `new-project.css` 中 `#np-budget` 的局部覆盖。影响全站数字输入框：新建项目预算、编制决策「预计竞争对手」、投标确认中标金额等 | 回流 Kaolin：NumberInput 默认左对齐；规范「表格」章节注明右对齐仅限表格数值列 | 全站表单 |
| 91 | ds 修改：所有弹窗点遮罩 / Esc 均可关闭 | 经用户确认修改 `src/ds/components/Dialog`：FormDialog 由 `maskClosable={false}` 改为可点遮罩关闭（与 Esc 同走 `requestClose`，有未保存修改时仍先在同一浮层内确认放弃）；危险 ConfirmDialog 由 `maskClosable={!danger}` 改为始终可点遮罩关闭（等同取消）。信息 Dialog 与 Drawer 原本即可点遮罩 / Esc 关闭。统一规则：所有阻塞浮层均支持 ✕ / 取消、点遮罩、Esc 三种关闭方式；进行中（busy）时 Esc 与遮罩不关闭 | 回流 Kaolin：弹窗规范改为「遮罩与 Esc 一律可关闭，表单有修改时先确认放弃」 | 全站弹窗 |
| 92 | FormField inline 变体（追加） | `src/ds/components/Input`：`Field` 增加 `labelPlacement: 'top' \| 'inline'`（默认 top，输出与原来逐字一致）；新增 `InlineForm` 容器测量最长标签（含 `*`）写入 `--field-label-width`，超上限 `--field-label-max-width`（96）时标签列内折行 ≤ 2 行，仍放不下整表回退 top。inline 同壳：Field 绘制外壳（`.field__box`），`--field-stroke` 同时驱动边框与分割线（default / hover / focus / error / disabled 同步）；分割线高 = 单行控件高 50%、在单行带内居中；值域内 `.input` 去掉自身外壳，图标 / 单位 / 下拉箭头在分割线之后；TextArea 首行与标签中线对齐、换行悬挂值域列；无 `.input` 的控件（checkbox / radio / switch）不画框、分割线隐藏、选项从值域列开始；`<label for>` 保留。样式追加在 `components.css` 末尾；文档见 Input README。新增令牌：`--field-label-max-width`、`--field-label-width` | **待回流 Kaolin**：FormField `labelPlacement`、`InlineForm`、两枚令牌；规范写明 inline 只用于 Dialog / Drawer、同表不混用、Upload 不套 inline | 设计系统 |
| 93 | Upload 四变体（追加，替代旧单一多文件上传） | 新增 `src/ds/components/Upload`（index.tsx + README）：`variant` = image-single / image-multiple / file-single / file-multiple；`accept` / `maxSize` / `max` / `uploader` / `onChange` 由 props 传入，未传 `uploader` 为演示上传。状态 idle / uploading / done / error / disabled；取消 / 删除即中止并移除（不确认、无「已取消」）；失败「上传失败，重试」；超大小直接失败并提示；无「更换」。单图 contain + canvas 留白 + 名称大小 + 预览区进度遮罩 + hover × + 点击放大；多图首格上传方格（＋ n/max，到上限禁用）+ 等大 cover 缩略图 + 格内进度 + hover ×；单文件 filetype 图标 + 名称大小 + 进度；多文件上传框在顶、列表追加尾部、卡片背景伪层从左到右填充进度（不用渐变）、`repeat(auto-fill, minmax(--upload-col-min, 1fr))` 多列。图片放大层 `.lightbox` 为独立 portal（`--z-lightbox` 700，叠在弹窗之上；不进阻塞浮层栈，以免弹窗内无法打开），遮罩 / Esc（window 捕获拦截，不连带关闭下层弹窗）/ ✕ 关闭，多图左右描边圆箭头 + ←/→。新增令牌：`--upload-single-h`、`--upload-thumb`、`--upload-col-min`、`--color-bg-lightbox`、`--z-lightbox`。业务页现有自写上传区（投标确认、合同确认、编制决策等）本轮未迁移 | **待回流 Kaolin**：Upload 组件与五枚令牌；浮层规范补充「图片放大层可叠在弹窗之上」例外；后续将各页自写上传区迁移到 Upload | 设计系统 |
| 94 | InlineForm 迁移清单 | **已迁移：新建项目弹窗**（投标管理 · `NewProjectDialog`）——表单根节点换为 `InlineForm`，10 个 Field 全部 `labelPlacement="inline"`（含下拉、日期时间、textarea），列数 / 顺序 / 默认值 / 校验 / 提交行为不变；标签列宽由 InlineForm 计算为 88（最长标签「投标截止时间 *」，未超上限）；弹窗宽 720（ds FormDialog 仅 480 / 640 / 880，以 `.dialog:has(.np)` 局部覆盖 `--dialog-w`），高度 698 → 551。未改 DS 代码。待迁移：其他 Dialog / Drawer 内表单（合同确认甲方信息、上传甲方模板等） | 回流 Kaolin 时评估 FormDialog 增加 720 档 | 新建项目 |
| 95 | InlineForm 测宽最小修复；新建项目弹窗重排 | **ds 最小修复**：`InlineForm` 测量标签自然宽度由 `offsetWidth`（会把小数宽度取整，列宽可能比文字窄零点几像素，导致必填星号折到第二行）改为 `getBoundingClientRect().width` 再向上取整。新建项目弹窗：取消 2 / 3 列混排，统一两列等宽 + 项目名称、备注两条通栏；标签「预算（万元）」→「预算」（单位仅在值域「万元」后缀出现一次）、「投标截止时间」→「投标截止」；标签列宽 63，全部标签含星号单行 | 回流 Kaolin：InlineForm 测宽修复 | 新建项目 |
| 96 | Upload 迁移清单 | **已迁移：投标确认 · 开标唱标**——自写拖拽区与文件 chips 替换为 ds `Upload variant="file-multiple"`（accept JPG / PNG / PDF、单个 ≤ 20 MB、最多 20 个；标题「上传开标现场文件」，hint 合并原两行说明）；上传完成的文件名同步给页面，新增文件触发识别核算，全部删除回到「待上传现场文件」。旧 `.cf-drop / .cf-chips` 样式已不再使用。待迁移：投标确认中标通知书、合同确认（甲方模板弹窗 / 盖章扫描件）、编制决策招标文件上传 | — | 投标确认 |
| 97 | 任务日志表格：9 列单行 + 左右冻结 | 拆为 9 列单行（项目名称 xl / 项目编号 md / 流程节点 lg / 动作 · 阶段 md / 起止时间 lg / 耗时 sm / 积分消耗 xs / 执行结果 xs / 产出成果＝ds 操作列）；冻结用 ds Table 自带能力（首列 xl 左冻结 + `actions` 操作列右冻结，溢出且容器 ≥ 1024 时生效），未自写 sticky。`.tl-table` 补 `min-width: 0`（网格子项被表格撑开导致整页横向滚动、表格容器无法滚动）。超时改为耗时值后的 warning 小标识（时钟图标代替闹钟，ds 图标表无 AlarmClock）。**未实现（需改 ds）**：① 操作列表头固定为「操作」，不能显示「产出成果」；② 表头纵向吸顶（README 标注为未实现能力，且横向滚动容器会使纵向 sticky 失效）；③ 列宽「按内容」——ds 冻结要求固定档位布局，现按内容选定档位并保证不省略 | 回流 Kaolin：Table `actionsTitle`、表头吸顶、AlarmClock 图标 | 任务日志 |
| 98 | 顶栏按钮禁用态（追加） | ds `.tb-btn` 无禁用样式：`disabled` 时不可点但外观与可点击相同（悬停变色、按下缩放）。在 `src/ds/styles/pages.css` 末尾追加 `.tb-btn:disabled`（`--opacity-disabled` + not-allowed 指针），禁用时主按钮悬停不变色、按下不缩放。受益：投标确认「合同确认」、编制决策「定稿」 | 回流 Kaolin：TbButton 禁用态 | 顶栏 |

## 99. 登录页布局（背景图 + 登录卡 + 两种登录视图）· 待回流 Kaolin
- 令牌追加：`--login-card-w`（400px 登录卡宽）、`--login-qr`（172px 二维码块边长）。
- 图标追加：`lib/icons.tsx` 新增 `IconEye` / `IconEyeOff`（密码显隐）。
- 组合样式：`src/pages/login/login.css`（全屏背景图 + 左侧文案 + 右侧白卡；钉钉扫码视图含假二维码与过期遮罩；账号视图含输入框内右置眼睛按钮）。
- 待 Kaolin 评估：TextInput 尾部插槽（suffix，替代绝对定位眼睛按钮）、TextInput 转发 ref、横向「透明→画布色」过渡渐变令牌（规范仅允许四种渐变，本轮未做背景叠层）。
- 未改动既有令牌值与组件默认行为。
- 追加（用户确认）：字号令牌 `--text-hero: 50px` / `--text-hero-lh: 64px`，仅用于登录页主标题；突破「五档字号」约束，待 Kaolin 评估是否纳入展示级。

## 100. 用户卡片菜单：二级角色选单 + 退出登录 · 待回流 Kaolin
- 图标追加：`lib/icons.tsx` 新增 `IconLogOut`。
- 组合样式：`src/shell/shell.css` 的 `.role-submenu`（复用 `.tb-menu` 右侧弹出的二级菜单，悬浮 / 聚焦展开）。待 Kaolin 评估提供通用 Menu / 子菜单组件。

## 101. 研发部「我的项目」：项目卡变体 · 待回流 Kaolin
- 卡片复用市场部 `.pcard`（tasks.css）与业务 `Stepper` 紧凑式静态节点；`src/pages/rd/projects/rd-projects.css` 仅补变体差异：标题下 meta 行、8 步「圆上名下」节点排布并隐藏状态行、步骤区悬浮翻面（`.rd-card__flow` 正面 8 步 / 背面四项统计，200ms，reduced-motion 直接切换）、`.pcard__tag.is-info` 淡底标签。
- 待 Kaolin 评估：ds Stepper 增加「节点状态 + 名称在下」紧凑变体；Tag 语气色（info / neutral 淡底标签）。
- 未新增令牌，未改既有 DS。

## 102. MultiSelect 多选下拉 · 待回流 Kaolin
- 组件追加：`components/Select/index.tsx` 导出 `MultiSelect`（用户确认新增：ds Select 仅支持单值，无法通过 props 扩展为多选）；README 已补 props 表与示例。
- 样式追加：`styles/components.css` 的 `.mselect__trigger` / `.mselect__tags` / `.mselect__tag`；触发器、浮层、选项复用 `.input.select-trigger` / `.popover.combo__list` / `.menu-item`。
- 行为：浮层 portal 到 body + fixed 定位（不被 Dialog 滚动区裁切）；点击选项反选、浮层不关闭；已选以可删除 Tag 回显，超出隐藏，滚轮横向滚动；Backspace 删除最后一项。
- 首个使用处：研发部「新建项目」弹窗 · 项目经理。未改既有 Select 行为与令牌。

## 103. 浮层 portal 定位 + InlineForm 列宽测量修复 · 待回流 Kaolin（用户要求的缺陷修复，改动既有组件行为）
- 新增 `lib/floating.tsx`：`useFloating`（fixed 坐标，下方放不下向上、右侧放不下右对齐，随滚动 / 窗口变化跟随）、`useDismiss`（点外部关闭，触发器与浮层都算内部）、`Floating`（portal 到 body）。
- `Select`、`DateInput` / `DateRange` / `DateTimeInput`（`useDatePop`）、`MultiSelect` 的浮层改为 portal + `.popover--floating`（fixed、层级 `--z-dialog + 1`，覆盖 `.popover` 的 `min-width: 100%`）。修复：Dialog / Drawer 滚动内容区内浮层被裁切、撑出内容区滚动条。外观、选项、键盘行为不变；`usePlacement` / `useClickOutside` 保留供其他组件使用。
- `InlineForm` 标签列宽：测量改用计算样式宽度（布局宽度），不再用 `getBoundingClientRect`——弹窗进入动效带 `scale`，动效期间测得宽度偏小，列宽写窄导致「*」换行直到下次重渲染。另加 ResizeObserver 监听探针 + `document.fonts.ready`，字体切换后重新测量。

## 104. 研发部项目详情二级页 · 组合规范待回流 Kaolin
- 顶栏操作区自适应收起（`src/pages/rd/detail/RdDetailActions.tsx`）：ResizeObserver 监听顶栏，按「平铺宽度」计算操作区起点到面包屑自然末端的间距，< 24 收起次要入口进「⋯ 更多」（状态 chip 与主按钮常驻）；以平铺宽度判断避免收起 / 展开抖动。更多菜单内二级子菜单向左展开。待 Kaolin 评估：通用 Menu / 子菜单组件、TopBar 操作区溢出收纳能力。
- 顶栏状态 / 风险标识 chip：TbButton + Status（圆点 + 文字）+ 下拉箭头，菜单复用 `.tb-menu`。
- 详情页组合样式（`rd-detail.css`）：只读头部卡（复用 `.pcard__name` 系列）、warning 待确认横幅、里程碑 accordion（序号圆同 stepper 紧凑节点）、只读定义列表 `.rd-dl`、节点计划表表头吸顶（ds Table 未提供）、项目配置抽屉局部加宽到 860（ds 抽屉仅 480 / 640 / 720）、项目人员岗位卡片。
- 待 Kaolin 评估：Select 分组标题（下发任务「任务类型」需「日常任务 / 项目任务」不可选组标题，本轮按顺序平铺）；Table 表头吸顶；抽屉 860 档。
- 未新增令牌，未改 src/ds。

## 106. 表单控件描边语义令牌 `--color-border-control` · 待回流 Kaolin
- 新增令牌：`tokens.css` 追加 `--color-border-control: #b0becf`（仅表单控件默认待机描边）；不改 `--color-border`（#7f8fa5）、`--color-border-strong`、`--color-focus-ring`、`--color-danger` 的值，`--color-border-soft` 仍由 `--color-border` 派生。
- 改引用：`styles/components.css` 的 `.input` 默认描边、`.field--inline` 的 `--field-stroke`（外框描边与 50% 分割线共用）改为 `var(--color-border-control)`。Input / Select / 日期触发器都共用 `.input`，自动生效。内嵌标签表单 disabled 态的 `--field-stroke` 与 hover / focus / error 规则保持原样。
- 未改动：Tag、上传区虚线框、步骤节点圆、分隔竖线、任务详情流程点、`.btn--secondary`、`.agent-input` 等其它 `--color-border` 使用方；不改任何页面业务样式。
- README：Input / Select 补「描边颜色」说明。
- 收尾核验补充：内嵌标签表单 disabled 态原先 `--field-stroke: var(--color-border)`（#7f8fa5），比正常态（#b0becf）还深，改为 `color-mix(in srgb, var(--color-border-control) 60%, transparent)`（比正常态浅、轮廓仍可辨；未选 `--color-border-subtle`，其 6% 透明度在禁用底色上几乎不可见）。

## 107. 表单标签字重降一档 · 待回流 Kaolin（修改既有令牌值，用户要求）
- `tokens.css`：`--label-weight` 由 `var(--weight-medium)`（500）改为 `var(--weight-regular)`（400）。该令牌只被表单标签使用：`.field__label`（顶部标签）、`.field--inline .field__label-text`（内嵌标签）、`.field__probe`（内嵌标签列宽测量，随之重新计算）。
- 影响：全站表单标签（含新建项目 / 登录等弹窗与页面）统一变为常规字重；其它文字、`--weight-medium` 的其它使用方不变。

## 108. 研发部「我的待办」：业务侧组合与 ds 缺口 · 待回流 Kaolin
- 待办卡片复用 ds `Card`（leading 放类型标签、title、actions 放所属项目、footer / footerActions），外加浅描边（Card 本身只有阴影）；工具栏复用市场部 `.bidding__bar / __search / __filters`；内容「… 展开全文」为业务侧 `Clamp`（2 行截断 + 链接绝对定位盖住被截断的字）。
- `TodoFilter`（业务侧）：外观复用 FilterMenu 的 ds 类；语义与 FilterMenu 不同（默认全选、全部取消 = 无结果、每项带数量、0 项灰显可选、面板头「类型」+「重置」= 全选），故另写薄组件。待 Kaolin 评估：FilterMenu 增加「数量 / 默认全选」模式。
- 执行监控：用 ds `Dialog`（variant long，宽度局部覆盖为 960）。ds Dialog 头部无 ✕、底部固定为「关闭」，业务层用 `.dialog:has(.td-mon)` 隐藏内置「关闭」、footerExtra 放「自动刷新说明 + 刷新」、✕ 绝对定位到头部右侧。待 Kaolin 评估：Dialog 增加 `closable`（头部 ✕）与自定义底部能力。
- 侧栏「我的待办」徽标：BizShell 渲染 ds 既有 `.nav-item__count`（此前 NavItem.count 已定义但未渲染）；研发部「我的待办」读 `useRdTodos()` 的待办数。
- 图标：`src/icons.tsx` 追加 `IconActivity`（执行监控）。未改 src/ds、未新增令牌。

## 109. Select 追加变体 `searchable` · 待回流 Kaolin
- `Select` 新增可选 prop `searchable`：触发器改为框内输入（`.select-trigger--search` + `.select-trigger__input`），输入按包含关系（不区分大小写）模糊过滤，无匹配显示 `.combo__empty`「无匹配项」；键盘 ↑↓ / Enter / Esc / Tab 同原行为（空格在输入中不触发选择）。不传时行为与 DOM 不变。
- 首个使用方：研发部「风险管理 · 登记风险」的项目字段。
