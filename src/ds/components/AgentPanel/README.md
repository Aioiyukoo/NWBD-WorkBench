# AgentPanel

右侧辅助对话面板（详情页 span 8）+ 收起后的悬浮球 `AgentFab`。头部与输入区固定、消息区独立滚动；回复依次为：开场白（逐字流式，约 20ms / 字）→ 工具调用（可展开参数）→ 正文 → 可选结果卡。流式中发送键变为停止键。**面板内不放提交、确认、删除等主流程操作**；结果卡按钮只做页面内定位。所有业务文案通过 props 传入。

| props | 类型 | 默认 | 说明 |
|---|---|---|---|
| context / objectName | `string` | — | 当前对象编号 / 名称（输入 @ 时插入名称 chip） |
| suggestions | `string[]` | — | 空态建议问题（点击即发送） |
| intro | `string` | 中性说明 | 空态说明文案 |
| placeholder | `string` | `'输入问题…'` | 输入框占位 |
| respond | `(q) => AgentReply` | 中性示例回复 | `{ lead, tool: { name, args }, answer, card?: { title, summary, action }, error? }`；有 error 时显示出错 + 重试 |
| mentionQuestion | `string` | `'介绍一下这个对象'` | 只发 @ 引用时的默认问题 |
| onCollapse | `() => void` | — | 收起 |
| onAssistantReply | `() => void` | — | 收起期间用于累计未读 |
| onLocate | `() => void` | — | 结果卡按钮 |

`AgentFab`：`unread: number`、`onOpen()`；固定在右下角 `--agent-fab-offset`，直径 `--agent-fab`。

```tsx
import { AgentPanel, AgentFab } from './components/AgentPanel'

{open ? <AgentPanel context="REC-0001" objectName="示例记录" suggestions={['总结一下']} respond={(q) => myReply(q)}
  onCollapse={() => setOpen(false)} onAssistantReply={() => setUnread((n) => n + 1)} />
  : <AgentFab unread={unread} onOpen={() => (setOpen(true), setUnread(0))} />}
```
