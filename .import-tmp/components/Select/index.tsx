import { useCallback, useRef, useState } from 'react'
import * as I from '../../lib/icons'
import { useClickOutside } from '../../lib/hooks'
import { usePlacement } from '../../lib/placement'

type Size = 'compact' | 'default' | 'comfortable'
const sizeClass = (s: Size = 'default') => (s === 'default' ? '' : `input--${s}`)

/* ---------- 下拉选择（v2.17：自绘浮层，替代原生 select 的系统下拉框） ---------- */
export function Select({
  options,
  size,
  error,
  value,
  defaultValue,
  onChange,
  id,
  disabled,
  placeholder = '请选择',
  'aria-label': ariaLabel,
}: { options: string[]; size?: Size; error?: boolean; placeholder?: string } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'>) {
  const [inner, setInner] = useState(String(defaultValue ?? options[0] ?? ''))
  const cur = value !== undefined ? String(value) : inner
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const { up } = usePlacement(open, ref, panel)
  useClickOutside(
    ref,
    useCallback(() => setOpen(false), []),
  )
  const show = () => {
    setActive(Math.max(0, options.indexOf(cur)))
    setOpen(true)
  }
  const pick = (v: string) => {
    if (value === undefined) setInner(v)
    onChange?.({ target: { value: v }, currentTarget: { value: v } } as unknown as React.ChangeEvent<HTMLSelectElement>)
    setOpen(false)
  }
  return (
    <div className="combo" ref={ref}>
      <button
        type="button"
        id={id}
        className={`input select-trigger ${sizeClass(size)} ${error ? 'is-error' : ''} ${disabled ? 'is-disabled' : ''}`}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-invalid={error || undefined}
        disabled={disabled}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
            e.preventDefault()
            show()
            return
          }
          if (!open) return
          if (e.key === 'ArrowDown') (e.preventDefault(), setActive((a) => Math.min(a + 1, options.length - 1)))
          if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)))
          if (e.key === 'Enter' || e.key === ' ') (e.preventDefault(), options[active] !== undefined && pick(options[active]))
          if (e.key === 'Escape' || e.key === 'Tab') setOpen(false)
        }}
      >
        <span className={`input__value ${cur ? '' : 'is-placeholder'}`}>{cur || placeholder}</span>
        <I.IconChevronDown className="input__chevron" />
      </button>
      <div ref={panel} className={`popover combo__list scroll-area ${up ? 'popover--up' : ''} ${open ? 'is-open' : ''}`} role="listbox">
        {options.map((o, i) => (
          <button
            type="button"
            key={o}
            role="option"
            tabIndex={-1}
            aria-selected={o === cur}
            className={`menu-item ${i === active ? 'is-active' : ''}`}
            onMouseEnter={() => setActive(i)}
            onClick={() => pick(o)}
          >
            {o === cur ? <I.IconCheck /> : <span className="menu-item__pad" />}
            {o}
          </button>
        ))}
      </div>
    </div>
  )
}
