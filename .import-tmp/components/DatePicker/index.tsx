import { useCallback, useRef, useState } from 'react'
import * as I from '../../lib/icons'
import { useClickOutside } from '../../lib/hooks'
import { usePlacement } from '../../lib/placement'

/* ---------- 日期 / 日期区间（v2.17：自绘日历浮层，替代原生日期控件） ----------
 * 值格式统一 YYYY-MM-DD；浮层在输入框下方左对齐，下方放不下时向上展开 */
const pad2 = (n: number) => String(n).padStart(2, '0')

const ymd = (y: number, m: number, d: number) => `${y}-${pad2(m + 1)}-${pad2(d)}`

const todayStr = () => {
  const t = new Date()
  return ymd(t.getFullYear(), t.getMonth(), t.getDate())
}

const parseYM = (s?: string) => {
  const m = /^(\d{4})-(\d{2})/.exec(s ?? '')
  const t = new Date()
  return m ? { y: Number(m[1]), m: Number(m[2]) - 1 } : { y: t.getFullYear(), m: t.getMonth() }
}

const WEEK = ['一', '二', '三', '四', '五', '六', '日']

const addMonths = (v: { y: number; m: number }, n: number) => ({ y: v.y + Math.floor((v.m + n) / 12), m: (((v.m + n) % 12) + 12) % 12 })

/** 单月网格：固定 6 行，高度稳定；双月模式下不显示相邻月份的日期，避免同一天出现两次 */
function MonthGrid({
  y,
  m,
  hideOut,
  isSel,
  rs,
  re,
  ranged,
  min,
  max,
  onPick,
  onHover,
}: {
  y: number
  m: number
  hideOut: boolean
  isSel: (s: string) => boolean
  rs: string
  re: string
  ranged: boolean
  min?: string
  max?: string
  onPick: (d: string) => void
  onHover: (d: string) => void
}) {
  const today = todayStr()
  const lead = (new Date(y, m, 1).getDay() + 6) % 7 // 周一为第一列
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(y, m, i - lead + 1)
    return { s: ymd(d.getFullYear(), d.getMonth(), d.getDate()), day: d.getDate(), out: d.getMonth() !== m }
  })
  return (
    <div className="dp__grid" role="grid" aria-label={`${y} 年 ${m + 1} 月`}>
      {WEEK.map((w) => (
        <span key={w} className="dp__week">
          {w}
        </span>
      ))}
      {cells.map((c) => {
        if (c.out && hideOut) return <span key={c.s} className="dp__blank" aria-hidden="true" />
        const off = (!!min && c.s < min) || (!!max && c.s > max)
        const inRange = ranged && !!rs && !!re && c.s > rs && c.s < re
        return (
          <button
            key={c.s}
            type="button"
            role="gridcell"
            aria-selected={isSel(c.s)}
            aria-label={c.s}
            disabled={off}
            className={`dp__day num ${c.out ? 'is-out' : ''} ${c.s === today ? 'is-today' : ''} ${inRange ? 'is-in-range' : ''} ${ranged && c.s === rs && re && rs !== re ? 'is-start' : ''} ${ranged && c.s === re && rs && rs !== re ? 'is-end' : ''}`}
            onMouseEnter={() => onHover(c.s)}
            onClick={() => onPick(c.s)}
          >
            {c.day}
          </button>
        )
      })}
    </div>
  )
}

/** 日期选择：单月；日期区间：左右两个连续月份，左侧「上一月」、右侧「下一月」 */
function Calendar({ value, range, min, max, onPick }: { value?: string; range?: [string, string]; min?: string; max?: string; onPick: (d: string) => void }) {
  const [view, setView] = useState(() => parseYM(value || range?.[0] || range?.[1]))
  const [hover, setHover] = useState('')
  const ranged = !!range
  const today = todayStr()
  const months = ranged ? [view, addMonths(view, 1)] : [view]
  // 区间：已选开始、未选结束时，悬停预览区间
  const [rs, re] = range ? (range[0] && !range[1] && hover ? [range[0], hover].sort() : range) : ['', '']
  const isSel = (s: string) => s === value || (ranged && (s === rs || s === re))
  const navBtn = (dir: -1 | 1) => (
    <button type="button" className="btn btn--ghost icon-btn icon-btn--md" aria-label={dir < 0 ? '上一月' : '下一月'} data-tip={dir < 0 ? '上一月' : '下一月'} onClick={() => setView((v) => addMonths(v, dir))}>
      {dir < 0 ? <I.IconChevronLeft /> : <I.IconChevronRight />}
    </button>
  )
  return (
    <div className={`dp ${ranged ? 'dp--range' : ''}`}>
      <div className="dp__months" onMouseLeave={() => setHover('')}>
        {months.map((mo, i) => (
          <div key={`${mo.y}-${mo.m}`} className="dp__month">
            <div className="dp__head">
              {i === 0 ? navBtn(-1) : <span className="dp__nav-pad" />}
              <b className="dp__title">
                <span className="num">{mo.y}</span> 年 <span className="num">{mo.m + 1}</span> 月
              </b>
              {i === months.length - 1 ? navBtn(1) : <span className="dp__nav-pad" />}
            </div>
            <MonthGrid y={mo.y} m={mo.m} hideOut={ranged} isSel={isSel} rs={rs} re={re} ranged={ranged} min={min} max={max} onPick={onPick} onHover={setHover} />
          </div>
        ))}
      </div>
      <div className="dp__foot">
        {range && (
          <span className="dp__hint">
            {range[0] && !range[1] ? '请选择结束日期' : '依次点选开始与结束日期'}
          </span>
        )}
        <button type="button" className="btn btn--link" onClick={() => (setView(parseYM(today)), onPick(today))}>
          今天
        </button>
      </div>
    </div>
  )
}

function useDatePop() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const { up, right } = usePlacement(open, ref, panel)
  useClickOutside(
    ref,
    useCallback(() => setOpen(false), []),
  )
  return { open, setOpen, ref, panel, up, right }
}

export function DateInput({ error, value, defaultValue, onChange, id, disabled, min, max, placeholder = '选择日期', 'aria-label': ariaLabel }: { error?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  const [inner, setInner] = useState(String(defaultValue ?? ''))
  const cur = value !== undefined ? String(value) : inner
  const p = useDatePop()
  const pick = (d: string) => {
    if (value === undefined) setInner(d)
    onChange?.({ target: { value: d }, currentTarget: { value: d } } as unknown as React.ChangeEvent<HTMLInputElement>)
    p.setOpen(false)
  }
  return (
    <div className="combo date-field" ref={p.ref}>
      <button
        type="button"
        id={id}
        className={`input select-trigger ${error ? 'is-error' : ''} ${disabled ? 'is-disabled' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={p.open}
        aria-label={ariaLabel}
        aria-invalid={error || undefined}
        disabled={disabled}
        onClick={() => p.setOpen(!p.open)}
        onKeyDown={(e) => e.key === 'Escape' && p.setOpen(false)}
      >
        <I.IconCalendar />
        <span className={`input__value ${cur ? 'num' : 'is-placeholder'}`}>{cur || placeholder}</span>
      </button>
      <div ref={p.panel} className={`popover popover--date ${p.up ? 'popover--up' : ''} ${p.right ? 'popover--end' : ''} ${p.open ? 'is-open' : ''}`} role="dialog" aria-label="选择日期">
        <Calendar key={p.open ? 'open' : 'closed'} value={cur} min={String(min ?? '')} max={String(max ?? '')} onPick={pick} />
      </div>
    </div>
  )
}

export function DateRange({ start, end, onChange, error }: { start: string; end: string; onChange: (s: string, e: string) => void; error?: boolean }) {
  const p = useDatePop()
  // 依次点选开始、结束；第二次点在开始之前则自动交换
  const pick = (d: string) => {
    if (!start || end) return onChange(d, '')
    const [s, e] = [start, d].sort()
    onChange(s, e)
    p.setOpen(false)
  }
  return (
    <div className="combo date-field" ref={p.ref}>
      <button
        type="button"
        className={`input select-trigger ${error ? 'is-error' : ''}`}
        aria-haspopup="dialog"
        aria-expanded={p.open}
        aria-label="选择日期区间"
        aria-invalid={error || undefined}
        onClick={() => p.setOpen(!p.open)}
        onKeyDown={(e) => e.key === 'Escape' && p.setOpen(false)}
      >
        <I.IconCalendar />
        <span className={`input__value ${start ? 'num' : 'is-placeholder'}`}>{start || '开始日期'}</span>
        <span className="input__sep">至</span>
        <span className={`input__value ${end ? 'num' : 'is-placeholder'}`}>{end || '结束日期'}</span>
      </button>
      <div ref={p.panel} className={`popover popover--date ${p.up ? 'popover--up' : ''} ${p.right ? 'popover--end' : ''} ${p.open ? 'is-open' : ''}`} role="dialog" aria-label="选择日期区间">
        <Calendar key={p.open ? 'open' : 'closed'} range={[start, end]} onPick={pick} />
      </div>
    </div>
  )
}
