import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import * as I from '../../lib/icons'

export type Size = 'compact' | 'default' | 'comfortable'
const sizeClass = (s: Size = 'default') => (s === 'default' ? '' : `input--${s}`)

/* ---------- inline 表单容器（本项目追加，待回流 Kaolin，见 docs/DS-TODO.md 第 92 条） ----------
 * 统一同一表单的 inline 标签列宽：取最长标签（含 *）的自然宽度，写入 --field-label-width，不超过 --field-label-max-width；
 * 超过上限的标签在列内折行（≤ 2 行）；仍放不下 → 整张表单回退 top。只用于 Dialog / Drawer 内的表单。 */
const InlineCtx = createContext<{ inForm: boolean; fallback: boolean }>({ inForm: false, fallback: false })
export function InlineForm({ className = '', children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)
  // 字体切换（font-display: swap，备用字体 → Noto Sans SC）后标签自然宽度会变：
  // 监听探针尺寸变化触发重新测量，避免首屏按备用字体测得的列宽偏窄导致「*」被挤换行（DS-TODO 第 103 条）
  const [, remeasure] = useState(0)
  useEffect(() => {
    const root = ref.current
    if (!root || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => remeasure((n) => n + 1))
    root.querySelectorAll('.field__probe').forEach((p) => ro.observe(p))
    document.fonts?.ready.then(() => remeasure((n) => n + 1))
    return () => ro.disconnect()
  }, [])
  useLayoutEffect(() => {
    const root = ref.current
    if (!root || fallback) return
    const probes = [...root.querySelectorAll<HTMLElement>('.field__probe')]
    if (!probes.length) return
    // 用精确宽度再向上取整：offsetWidth 会把小数宽度取整，列宽可能比文字窄零点几像素导致星号折行。
    // 取计算样式宽度（布局宽度）而非 getBoundingClientRect：弹窗进入动效带 scale，动效期间测得的视觉宽度偏小，
    // 会把列宽写窄、「*」被挤换行，直到下次重渲染才恢复（DS-TODO 第 103 条）
    const natural = Math.ceil(Math.max(...probes.map((p) => parseFloat(getComputedStyle(p).width) || p.offsetWidth)))
    const cap = root.querySelector<HTMLElement>('.field__cap')?.offsetWidth ?? natural
    root.style.setProperty('--field-label-width', `${Math.min(natural, cap)}px`)
    if (natural <= cap) return
    // 超出上限：检查折行后是否 ≤ 2 行
    const tooTall = [...root.querySelectorAll<HTMLElement>('.field--inline .field__label-text')].some((el) => {
      const lh = parseFloat(getComputedStyle(el).lineHeight) || 20
      return el.offsetHeight > lh * 2 + 1
    })
    if (tooTall) setFallback(true)
  })
  return (
    <InlineCtx.Provider value={{ inForm: true, fallback }}>
      <div ref={ref} className={`inline-form ${fallback ? 'is-fallback' : ''} ${className}`.trim()}>
        <span className="field__cap" aria-hidden="true" />
        {children}
      </div>
    </InlineCtx.Provider>
  )
}

/* ---------- 字段外壳：标签 / 帮助 / 错误 ---------- */
export function Field({
  label,
  required,
  optional,
  help,
  error,
  htmlFor,
  className = '',
  labelPlacement = 'top',
  children,
}: {
  label: string
  required?: boolean
  optional?: boolean
  help?: ReactNode
  error?: string | false
  htmlFor?: string
  className?: string
  /** 本项目追加：'top'（默认，行为不变）| 'inline'（标签在框内左侧，仅 Dialog / Drawer 表单） */
  labelPlacement?: 'top' | 'inline'
  children: ReactNode
}) {
  const ctx = useContext(InlineCtx)
  const msg = error ? (
    <span className="field__error" role="alert">
      <I.IconAlert /> {error}
    </span>
  ) : help ? (
    <span className="field__help">{help}</span>
  ) : null
  if (labelPlacement === 'inline' && !ctx.fallback)
    return (
      <div className={`field field--inline ${className}`.trim()}>
        <div className="field__box">
          <label className="field__label" htmlFor={htmlFor}>
            <span className="field__label-text">
              {label}
              {required && <em>*</em>}
            </span>
          </label>
          {/* 测量用：标签自然宽度（不折行） */}
          <span className="field__probe" aria-hidden="true">
            {label}
            {required && <em>*</em>}
          </span>
          <span className="field__divider" aria-hidden="true" />
          <div className="field__value">{children}</div>
        </div>
        {msg}
      </div>
    )
  return (
    <div className={`field ${className}`}>
      <label className="field__label" htmlFor={htmlFor}>
        {label}
        {required && <em>*</em>}
        {optional && <small>（选填）</small>}
      </label>
      {children}
      {msg}
    </div>
  )
}

export function TextInput({
  size,
  error,
  icon,
  ...rest
}: { size?: Size; error?: boolean; icon?: ReactNode } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>) {
  return (
    <div className={`input ${sizeClass(size)} ${error ? 'is-error' : ''} ${rest.disabled ? 'is-disabled' : ''}`}>
      {icon}
      <input {...rest} aria-invalid={error || undefined} />
    </div>
  )
}

export function NumberInput({
  unit,
  size,
  error,
  ...rest
}: { unit: string; size?: Size; error?: boolean } & Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>) {
  return (
    <div className={`input input--number ${sizeClass(size)} ${error ? 'is-error' : ''}`}>
      <input type="number" inputMode="decimal" {...rest} aria-invalid={error || undefined} />
      <span className="input__unit">{unit}</span>
    </div>
  )
}
