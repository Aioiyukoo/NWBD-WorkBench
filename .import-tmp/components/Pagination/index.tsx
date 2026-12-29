import * as I from '../../lib/icons'

export function Pagination({ page, total, onChange }: { page: number; total: number; onChange: (p: number) => void }) {
  const pages: (number | '…')[] = []
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - page) <= 1) pages.push(i)
    else if (pages[pages.length - 1] !== '…') pages.push('…')
  }
  return (
    <nav className="pagination" aria-label="分页">
      <button disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="上一页" data-tip="上一页">
        <I.IconChevronLeft />
      </button>
      {pages.map((p, i) =>
        p === '…' ? (
          <button key={`e${i}`} disabled>
            …
          </button>
        ) : (
          <button key={p} aria-current={p === page ? 'page' : undefined} onClick={() => onChange(p)}>
            {p}
          </button>
        ),
      )}
      <button disabled={page === total} onClick={() => onChange(page + 1)} aria-label="下一页" data-tip="下一页">
        <I.IconChevronRight />
      </button>
    </nav>
  )
}
