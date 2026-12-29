# Input

字段外壳 `Field` + 单行输入 `TextInput` + 数字输入 `NumberInput`。

| 组件 | props | 说明 |
|---|---|---|
| Field | `label: string`；`required?`；`optional?`（显示“选填”）；`help?: ReactNode`；`error?: string \| false`；`htmlFor?`；`className?` | 标签在上；error 优先于 help 显示，写清“哪里错 + 怎么改” |
| TextInput | `size?: 'compact' \| 'default' \| 'comfortable'`；`error?: boolean`；`icon?: ReactNode`；…input 原生属性 | 高 32 / 40 / 48 |
| NumberInput | `unit: string`；`size?`；`error?`；…input 原生属性 | 单位固定在右侧 |

```tsx
import { Field, TextInput, NumberInput } from './components/Input'

<Field label="名称" required htmlFor="f-name" error={err && '名称不能为空'}>
  <TextInput id="f-name" value={name} onChange={(e) => setName(e.target.value)} error={!!err} />
</Field>
<NumberInput unit="元" value={amount} onChange={(e) => setAmount(e.target.value)} />
```
