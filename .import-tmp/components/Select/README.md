# Select

下拉选择：触发器外观与输入框一致，列表为自绘浮层（不使用原生 select）。浮层默认在下方左对齐，下方放不下时向上展开。键盘：↑↓ 移动、Enter / 空格选择、Esc 关闭。

| props | 类型 | 默认 | 说明 |
|---|---|---|---|
| options | `string[]` | — | 选项 |
| value / defaultValue | `string` | 首项 | 受控 / 非受控 |
| onChange | `(e) => void` | — | 兼容原生签名：`e.target.value` |
| size | `'compact' \| 'default' \| 'comfortable'` | `'default'` | |
| error / disabled | `boolean` | — | |
| placeholder | `string` | `'请选择'` | |
| id / aria-label | `string` | — | 配合 Field 的 htmlFor |

```tsx
import { Select } from './components/Select'
import { Field } from './components/Input'

<Field label="类型" htmlFor="f-type">
  <Select id="f-type" options={['类型一', '类型二', '类型三']} value={type} onChange={(e) => setType(e.target.value)} />
</Field>
```
