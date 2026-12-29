# Notice（站内通知）

站内通知是**消息**：别人或系统发生的事（被指派、到期提醒）。右上角，层级 `--z-notification`；次要通知（`level: 'minor'`）自动消失，重要通知（`level: 'important'`）需手动关闭；同时最多 3 条，其余排队。需要根部的 `ToastProvider`。

| API | 说明 |
|---|---|
| `useNotice()` | 返回 `(input) => void`；input：`{ level?: 'minor' \| 'important'; title; body?; time?; icon?; tone?; action?: { label, onClick, link? } }`（action 仅 important 可带，最多 1 个） |

```tsx
import { useNotice } from './components/Notice'

const notice = useNotice()
notice({ level: 'important', title: '你被指派了一条记录', body: 'REC-0001 需要在本周内处理', action: { label: '查看', onClick: open } })
```
