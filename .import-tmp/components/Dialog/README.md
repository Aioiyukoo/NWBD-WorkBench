# Dialog

阻塞浮层：信息展示 `Dialog`、信息确认 `ConfirmDialog`、表单操作 `FormDialog`、抽屉 `Drawer`，均由 `useOverlay()` 控制。**同一时刻只允许一层阻塞浮层**：`show()` 在已有浮层时返回 `false`，调用方应改用行内确认。只有栈顶响应 Esc / Tab。

| 组件 | 主要 props |
|---|---|
| useOverlay(kind?) | 返回 `{ open, show, hide }`；kind：`'dialog' \| 'drawer'` |
| Dialog | `ctl`；`title`；`variant?: 'simple' \| 'long' \| 'doc' \| 'media'`；`meta?`；`children` —— 底部只有「关闭」 |
| ConfirmDialog | `ctl`；`title`（写“要做什么”）；`children`（写后果）；`confirmText`（动词，禁止“确定”）；`danger?`；`onConfirm` |
| FormDialog | `ctl`；`title`；`size?: 'sm' \| 'md' \| 'lg'`；`dirty: boolean`（有改动时关闭先在同一浮层内确认放弃）；`submitText`；`onSubmit: () => Promise<boolean>`（true 关闭，false 保持打开）；`onDiscard?`；`children: (busy: boolean) => ReactNode`（渲染函数，busy 为提交中） |
| Drawer | `ctl`；`title`；`placement?: 'right' \| 'bottom'`；`size?`；`footer?`；`children` |

```tsx
import { ConfirmDialog, useOverlay } from './components/Dialog'

const del = useOverlay()
<Button variant="danger" onClick={() => del.show()}>删除</Button>
<ConfirmDialog ctl={del} danger title="删除记录" confirmText="删除" onConfirm={remove}>删除后不可恢复。</ConfirmDialog>
```
