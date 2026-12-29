import * as I from '../../lib/icons'

export type EmptyStateKind = 'loading' | 'empty' | 'forbidden' | 'error'

export function EmptyState({ state, emptyText, onRetry }: { state: EmptyStateKind; emptyText?: string; onRetry?: () => void }) {
  if (state === 'loading')
    return (
      <div className="list-state is-loading" role="status" aria-label="加载中">
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} className="skeleton list-state__bar" style={{ width: `${88 - (i % 3) * 18}%` }} />
        ))}
      </div>
    )
  const map = {
    empty: [I.IconInbox, emptyText ?? '暂无数据'],
    forbidden: [I.IconLock, '没有查看权限，请联系管理员开通'],
    error: [I.IconAlert, '加载失败'],
  } as const
  const [Ico, text] = map[state]
  return (
    <div className={`list-state is-${state}`} role={state === 'error' ? 'alert' : 'status'}>
      <Ico />
      <span>{text}</span>
      {state === 'error' && (
        <button type="button" className="btn btn--text btn--sm" onClick={onRetry}>
          <I.IconRefresh />
          重试
        </button>
      )}
    </div>
  )
}
