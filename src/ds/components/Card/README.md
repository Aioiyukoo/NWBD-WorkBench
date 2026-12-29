# Card

卡片骨架：头部（标题 / 副标题 / 右上操作）、主体（状态 + 内容）、底部（元信息 + 次级操作）三个槽位。内边距 `--card-padding`，圆角 `--radius-card`。

| props | 类型 | 说明 |
|---|---|---|
| title / subtitle | `ReactNode` | 标题唯一（容器标题用 Semibold） |
| leading | `ReactNode` | 标题左侧（头像 / 图标） |
| actions | `ReactNode` | 右上角操作 |
| status | `ReactNode` | 主体顶部的状态（用 `Status`） |
| footer / footerActions | `ReactNode` | 底部元信息 / 次级操作 |
| selected / onClick | `boolean` / `() => void` | 可点击卡片的选中态 |

```tsx
import { Card } from './components/Card'
import { Status } from './components/Tag'

<Card title="示例记录" subtitle="REC-0001" status={<Status tone="success">进行中</Status>} footer="更新 2024-12-06">
  <dl className="kv"><dt>金额（元）</dt><dd className="num">128,000</dd></dl>
</Card>
```
