import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import * as I from '../../lib/icons'
import { useClickOutside } from '../../lib/hooks'
import { EmptyState } from '../EmptyState'
import { ProgressBar, SkeletonRows, Spinner, showsLoading, useLoadingPhase } from '../Skeleton'

/* 数据表格（不含业务列定义）。只有 numeric 列右对齐并使用等宽数字（.is-num）。
 * 加载遵守延迟阈值：300ms 内不显示；之后骨架；3s 起追加说明；10s 转出错态（onRetry）。
 * refreshing：排序 / 筛选 / 翻页等局部刷新，只显示顶部细进度条。勾选：表头全选支持半选。 */
/* ================= v3.0 · 数据表格 Table =================
 * 列宽档位：Column.width 只接受 'auto' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'fill'（缺省 auto），不接受数值。
 *   - 全部为 auto：维持原自动布局（按内容）。
 *   - 有任一列设了档位：表格改为固定布局，<colgroup> 每列一个 <col class="col-档位">，宽度引用 --table-col-*；
 *     fill 占满剩余宽度（一张表最多一个，多余的按 auto 处理；最小 --table-col-fill-min）；固定布局下 auto 列最小按 sm 计算。
 *   - 勾选列（--table-col-check）与操作列（--table-col-actions）由组件固定，不接受外部配置。
 * 冻结列：固定列总宽 + fill 最小宽 > 容器宽（表格实际溢出）时，冻结左侧 1 列（含勾选列）+ 右侧操作列；
 *   容器 < FREEZE_MIN 时不冻结，整表横向滚动。冻结的数据列必须是固定档位 sm / md / lg / xl（主信息列用 xl）；
 *   fill 列不冻结（可伸缩列放在中间），xs / auto 作首列时不冻结并在控制台警告。
 * v3.2：横向滚动条常显；v3.3：表格主体内滚轮按需接管为横向（见 onWheel，接管时 preventDefault，不与页面同时滚动）；聚焦表格时 ← → 滚动 1/3 屏，Home / End 到两端。
 *   滚动阴影只在横向滚动进行中出现，停止 SHADOW_HIDE_MS 后消失。 */
export type ColumnWidth = 'auto' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'fill'
export interface Column<T> {
  key: string
  title: ReactNode
  /** 数值列：右对齐 + 等宽数字 */
  numeric?: boolean
  /** 列宽档位，缺省 auto */
  width?: ColumnWidth
  /** 单元格内容；缺省时取 row[key] */
  render?: (row: T) => ReactNode
  /** 附加到 td 的类名 */
  className?: string
}

export const FREEZE_MIN = 1024
const SHADOW_HIDE_MS = 300
const MIN_VAR: Record<ColumnWidth, string> = {
  auto: 'var(--table-col-sm)',
  xs: 'var(--table-col-xs)',
  sm: 'var(--table-col-sm)',
  md: 'var(--table-col-md)',
  lg: 'var(--table-col-lg)',
  xl: 'var(--table-col-xl)',
  fill: 'var(--table-col-fill-min)',
}
const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ') || undefined

export function Table<T>({
  columns,
  rows,
  rowKey,
  rowLabel,
  selectable,
  selected,
  onSelectChange,
  actions,
  loading = false,
  refreshing = false,
  emptyText = '暂无数据',
  onRetry,
  footer,
  frozenKeys,
  headerAccessory,
}: {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  /** 勾选框的无障碍名称 */
  rowLabel?: (row: T) => string
  selectable?: boolean
  selected?: Set<string>
  onSelectChange?: (next: Set<string>) => void
  /** 行操作列（右侧，宽度固定）；建议使用 RowActions */
  actions?: (row: T) => ReactNode
  loading?: boolean
  refreshing?: boolean
  emptyText?: string
  onRetry?: () => void
  /** 表格底部（分页条等） */
  footer?: ReactNode
  /**
   * 追加变体（本项目新增，待回流 Kaolin，见 docs/DS-TODO.md）：指定冻结列的 key（须为 columns 开头的连续列，且使用固定档位）。
   * 不传时保持默认行为：溢出时只冻结左侧 1 列。传入时同样只在溢出且容器 ≥ FREEZE_MIN 时生效。
   */
  frozenKeys?: string[]
  /** 追加变体：表头附件渲染入口（如冻结 pin / lock 图标），渲染在列标题之后；frozen 表示该列是否在 frozenKeys 中 */
  headerAccessory?: (col: Column<T>, frozen: boolean) => ReactNode
}) {
  const phase = useLoadingPhase(loading)
  const refreshPhase = useLoadingPhase(refreshing)
  const sel = selected ?? new Set<string>()
  const keys = rows.map(rowKey)
  const allOn = keys.length > 0 && keys.every((k) => sel.has(k))
  const someOn = keys.some((k) => sel.has(k))
  const toggle = (k: string) => {
    const n = new Set(sel)
    if (n.has(k)) n.delete(k)
    else n.add(k)
    onSelectChange?.(n)
  }

  // 列宽档位：最多一个 fill
  let seenFill = false
  const widths = columns.map((c): ColumnWidth => {
    const w = c.width ?? 'auto'
    if (w !== 'fill') return w
    if (seenFill) return 'auto'
    seenFill = true
    return w
  })
  const fills = columns.filter((c) => c.width === 'fill').length
  useEffect(() => {
    if (fills > 1) console.warn('[Table] 一张表最多一个 fill 列，多余的已按 auto 处理')
  }, [fills])
  const fixed = widths.some((w) => w !== 'auto')
  const minWidth = fixed ? `calc(${[selectable && 'var(--table-col-check)', ...widths.map((w) => MIN_VAR[w]), actions && 'var(--table-col-actions)'].filter(Boolean).join(' + ')})` : undefined

  // 冻结：测量容器宽度与是否溢出
  const boxRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const tableRef = useRef<HTMLTableElement>(null)
  const [layout, setLayout] = useState({ width: 0, over: false })
  useLayoutEffect(() => {
    const wrap = scrollRef.current
    const table = tableRef.current
    if (!wrap || !table) return
    const measure = () => {
      const width = wrap.clientWidth
      const over = table.offsetWidth > width + 1
      setLayout((l) => (l.width === width && l.over === over ? l : { width, over }))
    }
    measureRef.current = measure
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(wrap)
    ro.observe(table)
    return () => ro.disconnect()
  }, [])
  // 列或数据变化后立即重新测量（不等 ResizeObserver），避免用旧的溢出状态渲染一帧
  const measureRef = useRef<() => void>(() => {})
  useLayoutEffect(() => measureRef.current())
  // v3.1：只在 固定列总宽 + fill 最小宽 > 容器宽（即实际溢出）时冻结；容器 < FREEZE_MIN 时整表横向滚动、不冻结
  const frozen = layout.width >= FREEZE_MIN && layout.over
  const firstOk = widths[0] === 'sm' || widths[0] === 'md' || widths[0] === 'lg' || widths[0] === 'xl'
  // 追加变体：frozenKeys 指定的开头连续列全部冻结；未传时沿用「首列」规则
  const multi = frozenKeys ? columns.findIndex((c, i) => !frozenKeys.includes(c.key) || i >= frozenKeys.length) : -1
  const multiCount = frozenKeys ? (multi < 0 ? columns.length : multi) : 0
  const freezeFirst = frozenKeys ? frozen && multiCount > 0 : frozen && columns.length > 0 && firstOk
  const freezeLeft = frozen && (!!selectable || freezeFirst)
  const freezeRight = frozen && !!actions
  // fill 列按规则不冻结（不警告）；xs / auto 作首列才警告
  const badFrozen = !frozenKeys && frozen && columns.length > 0 && !firstOk && widths[0] !== 'fill'
  useEffect(() => {
    if (!badFrozen) return
    // 布局稳定后仍满足才警告，避免切换列时的过渡帧误报
    const t = window.setTimeout(() => console.warn('[Table] 冻结列必须使用固定档位 sm / md / lg / xl：首列未冻结'), 500)
    return () => window.clearTimeout(t)
  }, [badFrozen])
  const frozenWidths = frozenKeys ? widths.slice(0, multiCount) : widths.slice(0, 1)
  const leftEdge = [selectable && 'var(--table-col-check)', ...(freezeFirst ? frozenWidths.map((w) => `var(--table-col-${w})`) : [])].filter(Boolean).join(' + ')

  // 滚动阴影：只在横向滚动进行中出现
  const lastLeft = useRef(0)
  const hideTimer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(hideTimer.current), [])
  const onScroll = () => {
    const wrap = scrollRef.current
    const box = boxRef.current
    if (!wrap || !box) return
    const left = wrap.scrollLeft
    if (left === lastLeft.current) return
    lastLeft.current = left
    box.setAttribute('data-scrolling', '')
    box.toggleAttribute('data-hidden-l', left > 0)
    box.toggleAttribute('data-hidden-r', left < wrap.scrollWidth - wrap.clientWidth - 1)
    window.clearTimeout(hideTimer.current)
    hideTimer.current = window.setTimeout(() => box.removeAttribute('data-scrolling'), SHADOW_HIDE_MS)
  }

  // v3.3 · 滚轮接管（{ passive: false }，修正 v3.2 的“表格横向 + 页面纵向”双滚动）：
  //   1) 表格纵向溢出（高于所在滚动视口）→ return，不 preventDefault，页面正常纵向滚动；
  //   2) 纵向不溢出、横向溢出 → preventDefault，只做横向滚动（冻结列上不接管）；
  //   3) 两者都不溢出 → return；
  //   Shift + 滚轮：横向溢出时始终接管为横向并 preventDefault；触控板横向手势（deltaX 为主）交给浏览器原生处理。
  useEffect(() => {
    const wrap = scrollRef.current
    if (!wrap) return
    const viewportH = () => {
      for (let p = wrap.parentElement; p; p = p.parentElement) {
        const oy = getComputedStyle(p).overflowY
        if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight) return p.clientHeight
      }
      return window.innerHeight
    }
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return
      if (wrap.scrollWidth <= wrap.clientWidth + 1) return
      const unit = e.deltaMode === 1 ? 16 : 1
      if (e.shiftKey) {
        e.preventDefault()
        wrap.scrollLeft += (Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit
        return
      }
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
      if (wrap.offsetHeight > viewportH()) return
      if ((e.target as Element | null)?.closest?.('.is-frozen')) return
      e.preventDefault()
      wrap.scrollLeft += e.deltaY * unit
    }
    wrap.addEventListener('wheel', onWheel, { passive: false })
    return () => wrap.removeEventListener('wheel', onWheel)
  }, [])
  // v3.2 · 键盘：表格滚动区聚焦时 ← → 滚动 1/3 屏，Home / End 到两端
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const wrap = e.currentTarget
    if (e.target !== wrap) return
    const max = wrap.scrollWidth - wrap.clientWidth
    const to = e.key === 'ArrowRight' ? wrap.scrollLeft + wrap.clientWidth / 3 : e.key === 'ArrowLeft' ? wrap.scrollLeft - wrap.clientWidth / 3 : e.key === 'Home' ? 0 : e.key === 'End' ? max : null
    if (to === null) return
    e.preventDefault()
    wrap.scrollTo({ left: Math.max(0, Math.min(max, to)), behavior: 'smooth' })
  }

  const checkCls = cx('is-check', freezeLeft && 'is-frozen is-frozen-l', freezeLeft && !freezeFirst && 'is-frozen-edge')
  const firstCls = freezeFirst ? cx('is-frozen', selectable ? 'is-frozen-l2' : 'is-frozen-l', 'is-frozen-edge') : undefined
  // 追加变体：第 i 个冻结列的 left = 勾选列 + 前 i 列档位宽之和；最后一个冻结列带分隔线
  const frozenAt = (i: number): { className?: string; style?: CSSProperties } => {
    if (!frozenKeys) return i === 0 ? { className: firstCls } : {}
    if (!freezeFirst || i >= multiCount) return {}
    const parts = [selectable && 'var(--table-col-check)', ...widths.slice(0, i).map((w) => `var(--table-col-${w})`)].filter(Boolean)
    return { className: cx('is-frozen', i === multiCount - 1 && 'is-frozen-edge'), style: { left: parts.length ? `calc(${parts.join(' + ')})` : 0 } }
  }
  const actCls = cx('is-actions', freezeRight && 'is-frozen is-frozen-r')
  const span = columns.length + (selectable ? 1 : 0) + (actions ? 1 : 0)
  const ready = phase === 'idle' || phase === 'pending'
  return (
    <div className={`table-card refresh-zone ${showsLoading(refreshPhase) ? 'is-refreshing' : ''}`} aria-busy={loading || refreshing || undefined}>
      {showsLoading(refreshPhase) && <ProgressBar thin label="正在刷新" />}
      <div className="table-scroll-box" ref={boxRef}>
        <div className="table-scroll" ref={scrollRef} onScroll={onScroll} onKeyDown={onKeyDown} tabIndex={layout.over ? 0 : undefined} role={layout.over ? 'region' : undefined} aria-label={layout.over ? '表格（可横向滚动）' : undefined}>
          <table ref={tableRef} className={cx('table table--flush refresh-zone__body', fixed && 'table--fixed', frozen && 'table--frozen')} style={minWidth ? { minWidth } : undefined}>
            <colgroup>
              {selectable && <col className="col-check" />}
              {widths.map((w, i) => (
                <col key={columns[i].key} className={`col-${w}`} />
              ))}
              {actions && <col className="col-actions" />}
            </colgroup>
            <thead>
              <tr>
                {selectable && (
                  <th className={checkCls}>
                    <label className="check">
                      <input
                        type="checkbox"
                        aria-label="全选"
                        checked={allOn}
                        ref={(el) => {
                          if (el) el.indeterminate = someOn && !allOn
                        }}
                        onChange={() => onSelectChange?.(allOn ? new Set() : new Set(keys))}
                      />
                    </label>
                  </th>
                )}
                {columns.map((c, i) => {
                  const f = frozenAt(i)
                  return (
                    <th key={c.key} className={cx(c.numeric && 'is-num', f.className)} style={f.style}>
                      {c.title}
                      {headerAccessory?.(c, !!frozenKeys?.includes(c.key))}
                    </th>
                  )
                })}
                {actions && <th className={actCls}>操作</th>}
              </tr>
            </thead>
            <tbody>
              {showsLoading(phase) && <SkeletonRows rows={rows.length || 10} cols={columns.length + (actions ? 1 : 0)} check={selectable} />}
              {phase === 'slow' && (
                <tr>
                  <td colSpan={span}>
                    <span className="loading-note">
                      <Spinner /> 正在加载…
                    </span>
                  </td>
                </tr>
              )}
              {phase === 'timeout' && (
                <tr>
                  <td colSpan={span}>
                    <EmptyState state="error" onRetry={onRetry} />
                  </td>
                </tr>
              )}
              {ready &&
                rows.map((r) => {
                  const k = rowKey(r)
                  return (
                    <tr key={k} aria-selected={sel.has(k)}>
                      {selectable && (
                        <td className={checkCls}>
                          <label className="check">
                            <input type="checkbox" aria-label={`选择 ${rowLabel?.(r) ?? k}`} checked={sel.has(k)} onChange={() => toggle(k)} />
                          </label>
                        </td>
                      )}
                      {columns.map((c, i) => {
                        const f = frozenAt(i)
                        return (
                          <td key={c.key} className={cx(c.numeric && 'is-num', f.className, c.className)} style={f.style}>
                            {c.render ? c.render(r) : String((r as Record<string, unknown>)[c.key] ?? '—')}
                          </td>
                        )
                      })}
                      {actions && <td className={actCls}>{actions(r)}</td>}
                    </tr>
                  )
                })}
              {ready && rows.length === 0 && (
                <tr>
                  <td colSpan={span}>
                    <EmptyState state="empty" emptyText={emptyText} />
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {freezeLeft && <span className="table-shadow table-shadow--l" style={{ left: `calc(${leftEdge})` }} aria-hidden="true" />}
        {freezeRight && <span className="table-shadow table-shadow--r" style={{ right: 'var(--table-col-actions)' }} aria-hidden="true" />}
      </div>
      {footer}
    </div>
  )
}

/* ================= v3.0 · 单元格 TableCell =================
 * Primary：主文案 --text-body（传 href 或 onClick 时可点击）+ 可选副文案 --text-body-s（tertiary），
 * 同一行、基线对齐、间距 --table-primary-gap；空间不足时副文案先截断，主文案再省略。 */
function Primary({ children, sub, href, onClick }: { children: ReactNode; sub?: ReactNode; href?: string; onClick?: () => void }) {
  return (
    <div className="cell-primary">
      {href ? (
        <a className="cell-primary__main" href={href} onClick={onClick}>
          {children}
        </a>
      ) : onClick ? (
        <button type="button" className="cell-primary__main" onClick={onClick}>
          {children}
        </button>
      ) : (
        <span className="cell-primary__main">{children}</span>
      )}
      {sub != null && sub !== false && <span className="cell-primary__sub">{sub}</span>}
    </div>
  )
}
export const TableCell = { Primary }

/** 行操作：一个主操作（中性文字色）+ ⋯ 收纳其余；危险项放最后并以分隔线隔开 */
export function RowActions({ primary, items, onAction }: { primary: string; items: { label: string; danger?: boolean }[]; onAction: (a: string) => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useClickOutside(
    ref,
    useCallback(() => setOpen(false), []),
  )
  return (
    <div className="row-actions" ref={ref}>
      <button className="btn btn--text" onClick={() => onAction(primary)}>
        {primary}
      </button>
      <button className="btn btn--ghost icon-btn icon-btn--row" aria-label="更多操作" data-tip={open ? undefined : '更多操作'} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <I.IconMore />
      </button>
      <div className={`popover popover--right ${open ? 'is-open' : ''}`} style={{ top: '100%' }} role="menu">
        {items.map((it, i) => (
          <div key={it.label}>
            {it.danger && i > 0 && <div className="menu-sep" />}
            <button
              role="menuitem"
              className={`menu-item ${it.danger ? 'is-danger' : ''}`}
              onClick={() => {
                setOpen(false)
                onAction(it.label)
              }}
            >
              {it.label}
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}
