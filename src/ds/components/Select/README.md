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
| searchable（追加变体） | `boolean` | — | 框内直接输入，按包含关系模糊过滤选项；无匹配显示「无匹配项」 |
| id / aria-label | `string` | — | 配合 Field 的 htmlFor |

```tsx
import { Select } from './components/Select'
import { Field } from './components/Input'

<Field label="类型" htmlFor="f-type">
  <Select id="f-type" options={['类型一', '类型二', '类型三']} value={type} onChange={(e) => setType(e.target.value)} />
</Field>
```

## MultiSelect（本项目追加，待回流 Kaolin）

多选下拉：触发器与浮层外观同 Select。点击选项反选、浮层保持打开；已选项以可删除 Tag 回显在框内，超出隐藏，滚轮横向滚动。键盘：↑↓ 移动、Enter / 空格反选、Backspace 删除最后一项、Esc / Tab 关闭。

| props | 类型 | 默认 | 说明 |
|---|---|---|---|
| options | `string[]` | — | 选项 |
| value | `string[]` | — | 已选（受控，按 options 顺序输出） |
| onChange | `(v: string[]) => void` | — | |
| size | `'compact' \| 'default' \| 'comfortable'` | `'default'` | |
| error / disabled | `boolean` | — | |
| placeholder | `string` | `'请选择'` | |
| id / aria-label | `string` | — | 配合 Field 的 htmlFor |

```tsx
<Field label="项目经理" htmlFor="f-pm">
  <MultiSelect id="f-pm" options={['张三', '李四']} value={pms} onChange={setPms} />
</Field>
```

## 描边颜色

表单控件（`.input`：Input / Select / DatePicker 触发器等，以及内嵌标签表单外框 `--field-stroke`）的**默认待机描边**使用 `--color-border-control`（`#b0becf`），仅用于表单控件描边，不要用于其它元素。状态沿用原处理：hover `--color-border-strong`、focus `--color-focus-ring`、error `--color-danger`、disabled 不变。`--color-border`（`#7f8fa5`）仍用于 Tag、上传区虚线框、步骤节点圆、分隔竖线等非表单控件。
