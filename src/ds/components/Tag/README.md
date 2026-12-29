# Tag

标签 `Tag`、状态 `Status`、徽标 `Badge`。

- **Status**：列表 / 表格中的状态，一律「圆点 + 文字」，不加底色。
- **Badge**：淡底徽标，**只用于详情页标题旁**。
- **Tag**：普通标签（可关闭 / 可选择）。标签不是按钮，不用胶囊。

**Status / Tag 的 tone 只允许 success / warning / danger / info / neutral。** 颜色由组件映射到令牌（`--status-*`），页面不得传色值。`Status`、`Badge` 通过 `tone` 传入；`Tag` 本身没有 tone，固定为中性样式。

| 组件 | props |
|---|---|
| Tag | `children`；`onClose?`；`selectable?`；`selected?`；`onToggle?(v)`；`disabled?` |
| Status / Badge | `tone: 'success' \| 'warning' \| 'danger' \| 'info' \| 'neutral'`；`children` |

```tsx
import { Tag, Status, Badge } from './components/Tag'

<Status tone="success">进行中</Status>
<Badge tone="pending">待确认</Badge>
<Tag onClose={() => remove(t)}>{t}</Tag>
```
