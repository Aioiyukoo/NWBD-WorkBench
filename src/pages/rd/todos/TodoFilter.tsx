import { useCallback, useEffect, useRef, useState } from 'react'
import { Button } from '../../../ds/components/Button'
import { useClickOutside } from '../../../ds/lib/hooks'
import * as I from '../../../ds/lib/icons'
import { TODO_TYPES, type TodoType } from '../../../data/rdTodos'
import '../../../components/filter-menu.css'

/*
 * 我的待办 · 类型筛选。外观复用 FilterMenu 的 ds 类（.tb-btn / .tb-menu / .fm-panel / .check）。
 * 为什么不直接用 FilterMenu：它是「未选 = 不限」、无数量、无重置为全选；这里是「默认全选、全部取消 = 无结果」，
 * 每项带数量（0 项灰显但可选），面板头为「类型」。语义不同，故业务侧另写薄组件。点选即时生效；面板外点击 / Esc 关闭。
 */
export function TodoFilter({ counts, value, onChange }: { counts: Record<TodoType, number>; value: Set<TodoType>; onChange: (v: Set<TodoType>) => void }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLSpanElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const close = useCallback((refocus = false) => {
    setOpen(false)
    if (refocus) trigger.current?.focus()
  }, [])
  useClickOutside(
    wrap,
    useCallback(() => open && close(), [open, close]),
  )
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && (e.preventDefault(), close(true))
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open, close])

  const n = value.size
  const partial = n < TODO_TYPES.length // 全选时只显示「筛选」
  const toggle = (t: TodoType) => {
    const next = new Set(value)
    next.has(t) ? next.delete(t) : next.add(t)
    onChange(next)
  }
  return (
    <span className="tb-pop-anchor fm" ref={wrap}>
      <button
        ref={trigger}
        type="button"
        className={`tb-btn fm-trigger ${partial ? 'is-on' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={partial ? `筛选，已选 ${n} 类` : '筛选'}
        onClick={() => setOpen((v) => !v)}
      >
        <I.IconFilter />
        {partial ? (
          <>
            筛选 · <span className="num">{n}</span>
          </>
        ) : (
          '筛选'
        )}
      </button>
      <div className={`tb-menu tb-menu--left fm-panel ${open ? 'is-open' : ''}`} role="dialog" aria-label="筛选类型">
        <div className="fm-panel__head">
          <span className="fm-panel__title">类型</span>
          <Button variant="link" onClick={() => onChange(new Set(TODO_TYPES))}>
            重置
          </Button>
        </div>
        <div className="td-fm__list">
          {TODO_TYPES.map((t) => (
            <label key={t} className={`check fm-option td-fm__opt ${value.has(t) ? 'is-on' : ''} ${counts[t] ? '' : 'is-zero'}`}>
              <input type="checkbox" checked={value.has(t)} onChange={() => toggle(t)} />
              <span>{t}</span>
              <span className="td-fm__n num">{counts[t]}</span>
            </label>
          ))}
        </div>
      </div>
    </span>
  )
}
