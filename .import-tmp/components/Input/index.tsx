import type { ReactNode } from 'react'
import * as I from '../../lib/icons'

export type Size = 'compact' | 'default' | 'comfortable'
const sizeClass = (s: Size = 'default') => (s === 'default' ? '' : `input--${s}`)

/* ---------- 字段外壳：标签 / 帮助 / 错误 ---------- */
export function Field({
  label,
  required,
  optional,
  help,
  error,
  htmlFor,
  className = '',
  children,
}: {
  label: string
  required?: boolean
  optional?: boolean
  help?: ReactNode
  error?: string | false
  htmlFor?: string
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`field ${className}`}>
      <label className="field__label" htmlFor={htmlFor}>
        {label}
        {required && <em>*</em>}
        {optional && <small>（选填）</small>}
      </label>
      {children}
      {error ? (
        <span className="field__error" role="alert">
          <I.IconAlert /> {error}
        </span>
      ) : help ? (
        <span className="field__help">{help}</span>
      ) : null}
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
