# Pagination

分页：首尾页常显，当前页前后各 1 页，其余折叠为「…」。

| props | 类型 | 说明 |
|---|---|---|
| page | `number` | 当前页（从 1 开始） |
| total | `number` | 总页数 |
| onChange | `(p: number) => void` | |

```tsx
import { Pagination } from './components/Pagination'

<footer className="list-pager">
  <span>共 <span className="num">128</span> 条</span>
  <Pagination page={page} total={12} onChange={setPage} />
</footer>
```
