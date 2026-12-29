import type { ButtonHTMLAttributes, ComponentType, ReactNode, SVGProps } from 'react'
import * as I from '../../lib/icons'

type Icon = ComponentType<SVGProps<SVGSVGElement>>

/* 追加变体（本项目新增，待回流 Kaolin，见 docs/DS-TODO.md）：variant="link" 文字链接，额外带 .btn--textlink，
 * 样式只挂在该类上；原有直接写 .btn--link 的用法（DatePicker / 通知操作）不受影响。 */
/* ---------------- 按钮 loading ----------------
 * 图标位置换成 16px 旋转指示器；文字不变、宽度不变；禁用点击。 */
export function Button({
  variant = 'secondary',
  icon: Ico,
  loading,
  children,
  className = '',
  disabled,
  ...rest
}: { variant?: 'primary' | 'secondary' | 'ghost' | 'text' | 'danger' | 'danger-solid' | 'danger-ghost' | 'link'; icon?: ComponentType<SVGProps<SVGSVGElement>>; loading?: boolean; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`btn btn--${variant} ${variant === 'link' ? 'btn--textlink' : ''} ${loading ? 'is-busy' : ''} ${loading && !Ico ? 'is-busy--center' : ''} ${className}`.trim()}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {/* 有图标：图标位换成指示器；无图标：文字保留占位（宽度不变），指示器居中覆盖 */}
      {loading ? <I.IconLoading className="spin" /> : Ico ? <Ico /> : null}
      <span className="btn__label">{children}</span>
    </button>
  )
}

/* ---------------- 纯图标按钮 ----------------
 * tb 36（图标 16）/ md 32（图标 20）/ row 24（图标 16）；胶囊；hover 沿用幽灵按钮底色。
 * aria-label 与 tooltip 文案同为 label，必填。 */
export function IconButton({
  icon: Ico,
  label,
  size = 'md',
  tipPlacement = 'bottom',
  className = '',
  ...rest
}: { icon: Icon; label: string; size?: 'tb' | 'md' | 'row'; tipPlacement?: 'top' | 'bottom' } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'aria-label'>) {
  return (
    <button type="button" className={`btn btn--ghost icon-btn icon-btn--${size} ${className}`.trim()} aria-label={label} data-tip={label} data-tip-pos={tipPlacement} {...rest}>
      <Ico />
    </button>
  )
}
