import type { ReactNode } from 'react'
import * as I from '../../lib/icons'

/* ---------------- 标签 ----------------
 * 默认（浅底深字）/ 可关闭 / 可选择（选中为品牌浅底）。标签不是按钮，形状固定 --radius-tag。 */
export function Tag({
  children,
  onClose,
  selectable,
  selected,
  onToggle,
  disabled,
}: {
  children: ReactNode
  onClose?: () => void
  selectable?: boolean
  selected?: boolean
  onToggle?: (v: boolean) => void
  disabled?: boolean
}) {
  if (selectable)
    return (
      <button type="button" className={`tag tag--select ${selected ? 'is-selected' : ''}`} aria-pressed={!!selected} disabled={disabled} onClick={() => onToggle?.(!selected)}>
        {selected && <I.IconCheck />}
        {children}
      </button>
    )
  return (
    <span className={`tag tag--default ${onClose ? 'tag--closable' : ''}`}>
      {children}
      {onClose && (
        <button type="button" className="tag__close" aria-label={`移除 ${typeof children === 'string' ? children : ''}`.trim()} data-tip="移除" onClick={onClose} disabled={disabled}>
          <I.IconX />
        </button>
      )}
    </span>
  )
}

/* ---------------- 状态 ----------------
 * 列表 / 表格内的状态一律「圆点 + 文字」，不加底色（.status）；
 * 淡底徽标（.badge）只用于详情页标题旁。tone 只允许 success / warning / danger / info / neutral，由组件映射到 --status-* 令牌。 */
/** 只允许五种语义；颜色由组件映射到 --status-* 令牌，页面不得传色值 */
export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'
export function Status({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return <span className={`status st-${tone}`}>{children}</span>
}
export function Badge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return <span className={`badge st-${tone}`}>{children}</span>
}
