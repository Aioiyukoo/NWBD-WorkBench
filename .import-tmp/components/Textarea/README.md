# Textarea

多行输入，可显示字数。

| props | 类型 | 默认 | 说明 |
|---|---|---|---|
| max | `number` | — | 最大字数，同时显示「已输入 / max」 |
| error | `boolean` | — | 出错描边 |
| value / onChange | | | 受控 |
| …textarea 原生属性 | | | rows / placeholder / readOnly 等 |

```tsx
import { TextArea } from './components/Textarea'
import { Field } from './components/Input'

<Field label="备注" optional htmlFor="f-note">
  <TextArea id="f-note" max={200} value={note} onChange={(e) => setNote(e.target.value)} />
</Field>
```
