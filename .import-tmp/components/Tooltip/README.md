# Tooltip（信息气泡）

信息气泡是**注释**：只放文本、不可交互，移入 400ms 后出现，移出即消失，层级 `--z-tooltip`。纯图标按钮必须有气泡。

| 用法 | 说明 |
|---|---|
| `data-tip="文案"` | 任意元素加属性即可（推荐）；`data-tip-pos="top" \| "right"` 指定方向。由 `ToastProvider` 内的 `TooltipLayer` 统一渲染 |
| `<Tooltip content placement?>` | 包裹单个子元素的组件写法 |

```tsx
import { Tooltip } from './components/Tooltip'

<button className="btn btn--ghost icon-btn icon-btn--md" aria-label="导出" data-tip="导出当前筛选结果">…</button>
<Tooltip content="按更新时间倒序"><span>排序</span></Tooltip>
```
