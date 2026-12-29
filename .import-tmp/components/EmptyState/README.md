# EmptyState

区块 / 列表的占位：空、无权限、出错（带重试）、加载（骨架条）。表格与详情区块内部已使用；自己写列表时**必须用它**，不要重写空态。

| props | 类型 | 说明 |
|---|---|---|
| state | `'empty' \| 'forbidden' \| 'error' \| 'loading'` | |
| emptyText | `string` | 空态文案，默认「暂无数据」 |
| onRetry | `() => void` | 出错态的「重试」 |

```tsx
import { EmptyState } from './components/EmptyState'

{rows.length === 0 && <EmptyState state="empty" emptyText="没有符合条件的记录" />}
{failed && <EmptyState state="error" onRetry={reload} />}
```
