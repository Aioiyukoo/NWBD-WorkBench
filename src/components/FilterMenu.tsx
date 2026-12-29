import { useCallback, useEffect, useRef, useState } from 'react'
import * as I from '../ds/lib/icons'
import { useClickOutside } from '../ds/lib/hooks'
import './filter-menu.css'

/*
 * FilterMenu：工具栏筛选（投标管理 / 合同管理共用，业务侧组件）。
 * 为什么不用 ds 的 TbFilter：它固定带分组小标题、胶囊选项与「完成」按钮，触发器为数字角标且无即时生效，
 * 均无法通过 props 调整。这里复用 ds 的 .tb-btn（触发器）、.tb-menu（浮层）、.check（复选框）样式，不新增颜色。
 *
 * 语义：组内 OR、组间 AND；某组未选 = 不限。勾选 150ms 防抖后生效；点外部 / Esc 关闭，选择保留；无「完成」按钮。
 * groups 只用于视觉分组（组间 16 留白，无小标题）；value 以组 key 存放已选项。
 */
export type FilterValue = Record<string, string[]>
export interface FilterGroup {
  key: string
  options: string[]
}

const DEBOUNCE = 150
export const filterCount = (v: FilterValue) => Object.values(v).reduce((n, a) => n + a.length, 0)

/** 组内 OR / 组间 AND；test(组 key, 选项) 判断单个选项是否满足 */
export function matchFilters(v: FilterValue, test: (group: string, option: string) => boolean) {
  return Object.entries(v).every(([g, opts]) => !opts.length || opts.some((o) => test(g, o)))
}

export function FilterMenu({
  groups,
  value,
  onChange,
  label = '筛选',
  icon: Ico = I.IconFilter,
}: {
  groups: FilterGroup[]
  value: FilterValue
  onChange: (v: FilterValue) => void
  /** 触发器与面板标题文案，默认「筛选」（研发部按维度拆分为多个筛选时传入维度名） */
  label?: string
  /** 触发器左侧图标，默认漏斗 */
  icon?: typeof I.IconFilter
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState<FilterValue>(value)
  const wrap = useRef<HTMLSpanElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const timer = useRef(0)

  // 外部清空（如空态「清空筛选」）时同步
  useEffect(() => setDraft(value), [value])

  const commit = (next: FilterValue, immediate = false) => {
    setDraft(next)
    window.clearTimeout(timer.current)
    if (immediate) onChange(next)
    else timer.current = window.setTimeout(() => onChange(next), DEBOUNCE)
  }
  useEffect(() => () => window.clearTimeout(timer.current), [])

  const close = useCallback((refocus: boolean) => {
    setOpen(false)
    if (refocus) trigger.current?.focus()
  }, [])
  // 点外部关闭：焦点仍在面板内时还给触发器
  useClickOutside(
    wrap,
    useCallback(() => {
      if (!open) return
      close(!!wrap.current?.contains(document.activeElement))
    }, [open, close]),
  )
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') (e.preventDefault(), close(true))
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open, close])

  const n = filterCount(draft)
  const toggle = (g: string, o: string) => {
    const cur = draft[g] ?? []
    commit({ ...draft, [g]: cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o] })
  }

  return (
    <span className="tb-pop-anchor fm" ref={wrap}>
      <button
        ref={trigger}
        type="button"
        className={`tb-btn fm-trigger ${n ? 'is-on' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={n ? `${label}，已选 ${n} 项` : label}
        onClick={() => setOpen((v) => !v)}
      >
        <Ico />
        {n ? (
          <>
            {label} · <span className="num">{n}</span>
          </>
        ) : (
          label
        )}
      </button>
      <div className={`tb-menu tb-menu--left fm-panel ${open ? 'is-open' : ''}`} role="dialog" aria-label={`${label}条件`}>
        <div className="fm-panel__head">
          <span className="fm-panel__title">{label}</span>
          {n > 0 && (
            <button type="button" className="btn btn--text btn--sm" onClick={() => commit({}, true)}>
              重置
            </button>
          )}
        </div>
        {groups.map((g) => (
          <div key={g.key} className="fm-panel__group" role="group">
            {g.options.map((o) => {
              const on = (draft[g.key] ?? []).includes(o)
              return (
                <label key={o} className={`check fm-option ${on ? 'is-on' : ''}`}>
                  <input type="checkbox" checked={on} onChange={() => toggle(g.key, o)} />
                  <span>{o}</span>
                </label>
              )
            })}
          </div>
        ))}
      </div>
    </span>
  )
}
