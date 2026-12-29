import type { ReactNode } from 'react'

/* ---------- Card 骨架：头部 / 主体 / 底部 三个槽位 ---------- */
export function Card({
  title,
  subtitle,
  status,
  actions,
  leading,
  footer,
  footerActions,
  children,
  selected,
  onClick,
}: {
  title: ReactNode
  subtitle?: ReactNode
  status?: ReactNode
  actions?: ReactNode
  leading?: ReactNode
  footer?: ReactNode
  footerActions?: ReactNode
  children?: ReactNode
  selected?: boolean
  onClick?: () => void
}) {
  return (
    <article className={`card ccard ${onClick ? 'card--interactive' : ''}`} aria-pressed={onClick ? !!selected : undefined} onClick={onClick}>
      <header className="ccard__head">
        <div className="row" style={{ gap: 'var(--space-3)', flexWrap: 'nowrap', minWidth: 0 }}>
          {leading}
          <div className="ccard__title">
            <b>{title}</b>
            {subtitle && <span>{subtitle}</span>}
          </div>
        </div>
        {actions && <div className="ccard__corner">{actions}</div>}
      </header>
      {(status || children) && (
        <div className="ccard__body">
          {status && <div className="ccard__status">{status}</div>}
          {children}
        </div>
      )}
      {(footer || footerActions) && (
        <footer className="ccard__foot">
          <div className="ccard__meta">{footer}</div>
          {footerActions}
        </footer>
      )}
    </article>
  )
}
