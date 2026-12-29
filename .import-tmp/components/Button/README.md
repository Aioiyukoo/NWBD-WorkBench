# Button

按钮与纯图标按钮。主行动（`variant="primary"`）是黑胶囊，**同一页面只允许一个**；品牌色不用于按钮。

| props | 类型 | 默认 | 说明 |
|---|---|---|---|
| variant | `'primary' \| 'secondary' \| 'ghost' \| 'text' \| 'danger' \| 'danger-solid' \| 'danger-ghost'` | `'secondary'` | primary = 黑胶囊主行动；danger-solid 只用于危险确认弹窗的主按钮 |
| icon | `ComponentType<SVGProps>` | — | 左侧图标（来自 `lib/icons`） |
| loading | `boolean` | — | 图标位换成旋转指示器，宽度不变、禁用点击 |
| children | `ReactNode` | — | 文案：动词开头，不超过 4 个字 |
| …button 原生属性 | | | onClick / disabled / type 等 |

`IconButton`：`icon`、`label`（必填，同时作为 aria-label 与气泡文案）、`size: 'tb' \| 'md' \| 'row'`、`tipPlacement`。

```tsx
import { Button, IconButton } from './components/Button'
import * as I from './lib/icons'

<Button variant="primary" icon={I.IconPlus} loading={saving} onClick={save}>新建</Button>
<IconButton icon={I.IconMore} label="更多" />
```
