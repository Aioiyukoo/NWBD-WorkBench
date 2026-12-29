import { useCallback, useEffect, useRef, useState } from 'react'
import { Tag } from '../Tag'
import * as I from '../../lib/icons'
import { Floating, useDismiss, useFloating } from '../../lib/floating'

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
  searchable,
  'aria-label': ariaLabel,
}: { options: string[]; size?: Size; error?: boolean; placeholder?: string; searchable?: boolean } & Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'>) {
  const [inner, setInner] = useState(String(defaultValue ?? options[0] ?? ''))
  const cur = value !== undefined ? String(value) : inner
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [query, setQuery] = useState('')
  const ref = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const { style, up } = useFloating(open, ref, panel, { matchWidth: true })
  useDismiss(
    open,
    [ref, panel],
    useCallback(() => setOpen(false), []),
  )
  // 追加变体 searchable：框内输入，按包含关系（不区分大小写）模糊过滤
  const kw = query.trim().toLowerCase()
  const list = searchable && kw ? options.filter((o) => o.toLowerCase().includes(kw)) : options
  const show = () => {
    setQuery('')
    setActive(Math.max(0, options.indexOf(cur)))
    setOpen(true)
  }
  const pick = (v: string) => {
    if (value === undefined) setInner(v)
    onChange?.({ target: { value: v }, currentTarget: { value: v } } as unknown as React.ChangeEvent<HTMLSelectElement>)
    setOpen(false)
  }
  const onKey = (e: React.KeyboardEvent) => {
      if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
        e.preventDefault()
        show()
        return
      }
      if (!open) return
      if (e.key === 'ArrowDown') (e.preventDefault(), setActive((a) => Math.min(a + 1, list.length - 1)))
      if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)))
      if (e.key === 'Enter' || (e.key === ' ' && !searchable)) (e.preventDefault(), list[active] !== undefined && pick(list[active]))
      if (e.key === 'Escape' || e.key === 'Tab') setOpen(false)
  }
  return (
    <div className="combo" ref={ref}>
      {searchable ? (
        <div className={`input select-trigger select-trigger--search ${sizeClass(size)} ${error ? 'is-error' : ''} ${disabled ? 'is-disabled' : ''}`} onClick={() => (open || show(), inputRef.current?.focus())}>
          <input
            id={id}
            ref={inputRef}
            className="select-trigger__input"
            role="combobox"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-label={ariaLabel}
            aria-invalid={error || undefined}
            autoComplete="off"
            disabled={disabled}
            placeholder={open && cur ? cur : placeholder}
            value={open ? query : cur}
            onFocus={() => open || show()}
            onChange={(e) => (setQuery(e.target.value), setActive(0), setOpen(true))}
            onKeyDown={onKey}
          />
          <I.IconChevronDown className="input__chevron" />
        </div>
      ) : (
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
        onKeyDown={onKey}
      >
        <span className={`input__value ${cur ? '' : 'is-placeholder'}`}>{cur || placeholder}</span>
        <I.IconChevronDown className="input__chevron" />
      </button>
      )}
      <Floating>
      <div ref={panel} className={`popover popover--floating combo__list scroll-area ${up ? 'popover--up' : ''} ${open ? 'is-open' : ''}`} style={style} role="listbox">
        {searchable && list.length === 0 && <div className="combo__empty">无匹配项</div>}
        {list.map((o, i) => (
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
      </Floating>
    </div>
  )
}

/* ---------- 多选下拉（本项目追加，待回流 Kaolin，见 docs/DS-TODO.md 第 102 条） ----------
 * 触发器外观同 Select（.input.select-trigger）；浮层 / 选项同 Select（.popover.combo__list / .menu-item）。
 * 点击选项反选、浮层保持打开；已选项以可删除 Tag 回显，超出隐藏，滚轮转横向滚动。
 * 触发器为 div[role=combobox]：内含 Tag 删除按钮，不能嵌套在 button 内。
 * 浮层经 lib/floating portal 到 body + fixed 定位（同 Select），避免在 Dialog / Drawer 滚动区内被裁切。 */
export function MultiSelect({
  options,
  value,
  onChange,
  size,
  error,
  disabled,
  id,
  placeholder = '请选择',
  'aria-label': ariaLabel,
}: {
  options: string[]
  value: string[]
  onChange: (v: string[]) => void
  size?: Size
  error?: boolean
  disabled?: boolean
  id?: string
  placeholder?: string
  'aria-label'?: string
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const panel = useRef<HTMLDivElement>(null)
  const tags = useRef<HTMLDivElement>(null)
  // 浮层 portal 到 body、fixed 定位（lib/floating）：不被弹窗 / 抽屉滚动区裁切
  const { style, up } = useFloating(open, ref, panel, { matchWidth: true })
  useDismiss(
    open,
    [ref, panel],
    useCallback(() => setOpen(false), []),
  )
  // 滚轮纵向位移转为回显区横向滚动（需非 passive 监听才能阻止页面滚动）
  useEffect(() => {
    const el = tags.current
    if (!el) return
    const on = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
      e.preventDefault()
      el.scrollLeft += e.deltaY
    }
    el.addEventListener('wheel', on, { passive: false })
    return () => el.removeEventListener('wheel', on)
  }, [])
  // 选中结果按 options 顺序输出
  const toggle = (o: string) => onChange(value.includes(o) ? value.filter((x) => x !== o) : options.filter((x) => x === o || value.includes(x)))
  const show = () => {
    if (disabled) return
    setActive(0)
    setOpen(true)
  }
  return (
    <div className="combo mselect" ref={ref}>
      <div
        id={id}
        tabIndex={disabled ? -1 : 0}
        className={`input select-trigger mselect__trigger ${sizeClass(size)} ${error ? 'is-error' : ''} ${disabled ? 'is-disabled' : ''}`}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-invalid={error || undefined}
        aria-disabled={disabled || undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return
          if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault()
            show()
            return
          }
          if (e.key === 'Backspace' && value.length) return onChange(value.slice(0, -1))
          if (!open) return
          if (e.key === 'ArrowDown') (e.preventDefault(), setActive((a) => Math.min(a + 1, options.length - 1)))
          if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => Math.max(a - 1, 0)))
          if (e.key === 'Enter' || e.key === ' ') (e.preventDefault(), options[active] !== undefined && toggle(options[active]))
          if (e.key === 'Escape' || e.key === 'Tab') setOpen(false)
        }}
      >
        <div className="mselect__tags" ref={tags}>
          {value.length ? (
            value.map((v) => (
              // 删除按钮点击不触发展开 / 收起
              <span key={v} className="mselect__tag" onClick={(e) => e.stopPropagation()}>
                <Tag onClose={() => onChange(value.filter((x) => x !== v))} disabled={disabled}>
                  {v}
                </Tag>
              </span>
            ))
          ) : (
            <span className="input__value is-placeholder">{placeholder}</span>
          )}
        </div>
        <I.IconChevronDown className="input__chevron" />
      </div>
      <Floating>
      <div
        ref={panel}
        className={`popover popover--floating combo__list scroll-area ${up ? 'popover--up' : ''} ${open ? 'is-open' : ''}`}
        style={style}
        role="listbox"
        aria-multiselectable="true"
      >
        {options.map((o, i) => (
          <button
            type="button"
            key={o}
            role="option"
            tabIndex={-1}
            aria-selected={value.includes(o)}
            className={`menu-item ${i === active ? 'is-active' : ''}`}
            onMouseEnter={() => setActive(i)}
            onClick={() => toggle(o)}
          >
            {value.includes(o) ? <I.IconCheck /> : <span className="menu-item__pad" />}
            {o}
          </button>
        ))}
      </div>
      </Floating>
    </div>
  )
}
