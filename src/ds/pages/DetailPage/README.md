# DetailPage · 详情页模板

> 参考模板：不参与运行、不注册路由，复制到业务目录后使用。

结构：顶栏（父级面包屑 + 对象名 + 状态徽标；右侧「编辑」主行动 +「更多」）→ 标签页（概览 / 关联 / 附件 / 动态）→ 分组字段 → 右侧 Agent 面板。布局 **16 + 8**：主区 span 16 直接铺在页面底色上（不套整卡），面板 span 8 是页面上唯一浮起的卡片；面板收起后主区变为 span 24，右下角出现悬浮球，点击原地恢复。**无底部操作栏**。数据缺省使用 `fixtures/detail.ts`。

区块件（`DetailTabs`、`DetailSection`、`DetailMeta`、`ListSection`、`AttachmentList`、`Timeline`）在 `parts.tsx`，只服务本模板。

## 复制之后要改的地方

1. **数据**：按 `DetailData`（`fixtures/detail.ts`）准备对象数据，经 `data` 传入；`groups` 为「组标题 + 字段」，字段类型支持 text / longtext（超 3 行折叠）/ amount / datetime / status / person / link / file，空值显示「—」；敏感字段标 `sensitive`，配合 `maskSensitive` 显示 `***`。
2. **面包屑**：`crumbs` 只放父级（不含当前页、不含编号）；当前页名作为面包屑末位自动显示。编号放在字段里。
3. **侧栏高亮**：`current` 设为所属列表的导航 href。
4. **标签页**：增删标签与对应区块；标签数保持 2–5 个。区块标题（「关联记录」等）改成你的对象名。
5. **顶栏操作**：「编辑」「更多」的处理函数；主行动全页唯一。
6. **Agent 面板**：`data.agent` 中的 `suggestions`、`intro`、`placeholder`、`respond`（接入你的模型或服务，返回 `AgentReply`）。
7. **加载**：示例用 900ms 定时器模拟首次加载，换成真实请求；区块级骨架与 300ms / 10s 阈值已内置。

## 不要改的地方

- 不加底部操作栏；提交、确认等主流程操作不放进 Agent 面板。
- 面板宽度恒为 span 8；面板顶边与主区第一块内容对齐（`--detail-aside-offset`）。
- 状态徽标（淡底）只用在标题旁；正文中的状态用「圆点 + 文字」。
