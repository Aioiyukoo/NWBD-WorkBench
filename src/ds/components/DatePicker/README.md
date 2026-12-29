# DatePicker

日期 `DateInput` 与日期区间 `DateRange`。值统一为 `YYYY-MM-DD`；自绘日历浮层（单元格 `--dp-cell-w` × `--dp-cell-h`），日期区间为左右两个连续月份；浮层下方放不下向上、右侧放不下右对齐。

| 组件 | props | 说明 |
|---|---|---|
| DateInput | `value / defaultValue`；`onChange(e)`（`e.target.value`）；`min` / `max`；`error`；`disabled`；`placeholder = '选择日期'`；`id` | 单月 |
| DateRange | `start: string`；`end: string`；`onChange(start, end)`；`error?` | 依次点选开始、结束；倒序自动交换；已选开始时悬停预览区间 |
| DateTimeInput（追加变体） | 同 DateInput；值为 `YYYY-MM-DDTHH:mm`；`minuteStep = 5`；`placeholder = '选择日期时间'` | 原日历 + 右侧「时 / 分」两列（单元格沿用日期格样式）；即时写入，「完成」/ Esc / 点击外部关闭；未选时间默认 09:00 |

```tsx
import { DateInput, DateRange } from './components/DatePicker'

<DateInput id="f-date" value={date} onChange={(e) => setDate(e.target.value)} />
<DateRange start={from} end={to} onChange={(s, e) => (setFrom(s), setTo(e))} />
<DateTimeInput value={at} onChange={(e) => setAt(e.target.value)} />
```
