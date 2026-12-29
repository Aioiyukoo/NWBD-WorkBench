# Skeleton

骨架与加载指示，以及**延迟阈值**：`useLoadingPhase(loading)` → `idle / pending（0–300ms，不显示任何加载态）/ skeleton（300ms–3s）/ slow（3–10s，追加说明）/ timeout（> 10s，转出错态）`。

| API | 说明 |
|---|---|
| `useLoadingPhase(loading)` / `showsLoading(phase)` | 阈值状态机；showsLoading = skeleton 或 slow |
| `Skeleton` | `variant: 'text' \| 'card' \| 'chart'`；`rows?`；`height?` |
| `SkeletonText` / `SkeletonRows` | 文本骨架（`lines`）/ 表格行骨架（`rows`、`cols`、`check?`；表头保持真实） |
| `Spinner` / `ProgressBar` | 行内指示器 / 进度条（`value?` 无值为不确定；`thin` 用于局部刷新） |

```tsx
import { Skeleton, showsLoading, useLoadingPhase } from './components/Skeleton'
import { EmptyState } from './components/EmptyState'

const phase = useLoadingPhase(loading)
{showsLoading(phase) ? <Skeleton variant="card" /> : phase === 'timeout' ? <EmptyState state="error" onRetry={reload} /> : content}
```
