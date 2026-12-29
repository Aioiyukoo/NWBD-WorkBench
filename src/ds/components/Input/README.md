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

## labelPlacement（本项目追加，待回流 Kaolin）

`Field` 新增 `labelPlacement?: 'top' | 'inline'`，默认 `top`（行为不变）。

| 值 | 结构 | 适用 |
|---|---|---|
| `top` | 标签在框上方 | 所有表单（默认） |
| `inline` | 同壳变体：框内左侧「标签列 + 1px 分割线 + 值域」 | **只用于 Dialog / Drawer 内的表单** |

inline 规则：
- 外壳、圆角、边框、聚焦环、错误态、禁用、placeholder 全部沿用 `.input`；内部控件（TextInput / NumberInput / TextArea / Select / 日期时间）去掉自身外壳，图标 / 单位 / 下拉箭头在分割线之后、值域之内。
- 分割线高 = 单行控件高度 × 50%，在单行高度带内垂直居中；颜色 = 当前描边色（default / hover / focus / error / disabled 同步）。
- 标签与值域首行同一水平中线；必填 `*` 在标签后（与 top 一致）。
- TextArea：标签与分割线锚定首行高度带，不随文本框增高；换行文字悬挂在值域列，不进入标签下方。
- checkbox / radio / switch 等无框控件：不画框、无分割线；标签左缘与标签列对齐，选项组从值域列开始。
- 标签仍是 `<label for>`：传 `htmlFor` 与控件 `id` 一致，点击标签聚焦控件、读屏可读。

标签列宽（必须用 `InlineForm` 包住整张表单）：
- 同一表单统一宽度 = 最长标签（含 `*`）的自然宽度，由 `InlineForm` 写入 `--field-label-width`，所有值域起点对齐。
- 上限令牌 `--field-label-max-width`（96）。超过上限：该标签在列内折行（最多两行）；两行仍放不下 → **整张表单退回 top**。不按内容逐个撑开。

约束：同一张表单不混用 top / inline；`Upload` 不套 inline 标签（上传框自解释）。

```tsx
import { Field, InlineForm, TextInput } from './components/Input'
import { Select } from './components/Select'
import { TextArea } from './components/Textarea'

<Drawer ctl={drawer} title="编辑联系人">
  <InlineForm>
    <Field labelPlacement="inline" label="姓名" required htmlFor="c-name" error={err && '姓名不能为空，请填写'}>
      <TextInput id="c-name" value={name} error={!!err} onChange={(e) => setName(e.target.value)} />
    </Field>
    <Field labelPlacement="inline" label="角色" htmlFor="c-role">
      <Select id="c-role" options={['甲方', '乙方']} value={role} onChange={(e) => setRole(e.target.value)} />
    </Field>
    <Field labelPlacement="inline" label="备注" htmlFor="c-note">
      <TextArea id="c-note" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
    </Field>
  </InlineForm>
</Drawer>
```

## 描边颜色

表单控件（`.input`：Input / Select / DatePicker 触发器等，以及内嵌标签表单外框 `--field-stroke`）的**默认待机描边**使用 `--color-border-control`（`#b0becf`），仅用于表单控件描边，不要用于其它元素。状态沿用原处理：hover `--color-border-strong`、focus `--color-focus-ring`、error `--color-danger`、disabled 不变。`--color-border`（`#7f8fa5`）仍用于 Tag、上传区虚线框、步骤节点圆、分隔竖线等非表单控件。
