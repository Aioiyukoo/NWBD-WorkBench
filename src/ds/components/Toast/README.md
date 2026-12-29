# Toast（全局提醒）

全局提醒是**回执**：你刚做的事的结果。居中靠上，自动消失（带「撤销」时停留更久），最多同时 2 条，层级 `--z-alert`。应用根部必须包一层 `ToastProvider`（同时提供站内通知与信息气泡层）。时长以 `lib/feedback.tsx` 中的常量为准。

| API | 说明 |
|---|---|
| `ToastProvider` | 根组件；渲染全局提醒、站内通知与信息气泡三层 |
| `useToast()` | 返回 `(text) => void`，成功回执的简写 |
| `useToastNotice()` | 返回 `(input) => void`；input：`{ tone?: 'success' \| 'danger' \| 'warning' \| 'info'; text; action?: { label: '撤销', onClick }; closable? }` |

```tsx
import { ToastProvider, useToast } from './components/Toast'

<ToastProvider><App /></ToastProvider>
const toast = useToast()
toast('已保存')
```
