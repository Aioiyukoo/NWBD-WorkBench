import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import * as I from '../../lib/icons'
import { buildCrumbs, type Crumb } from '../../lib/crumbs'
import { useClickOutside } from '../../lib/hooks'

/* =========================================================================
 * 顶栏（v2.2）：一行，高 56；控件 36、上下 10；上方外边距 14。
 * sticky 吸附于最近的纵向滚动容器；p = min(1, scrollTop / 14) 驱动背景层。
 * ========================================================================= */

function findScroller(el: HTMLElement | null): HTMLElement | null {
  let n = el?.parentElement ?? null
  while (n) {
    const oy = getComputedStyle(n).overflowY
    if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight >= n.clientHeight) return n
    n = n.parentElement
  }
  return null
}

export interface TopBarProps {
  /** 父级路径（不含当前页） */
  crumbs?: Crumb[]
  title: string
  /** 一级页面可用下划线选项卡代替标题 */
  titleTabs?: ReactNode
  /** 当前层级的自定义内容（如行内改名） */
  currentSlot?: ReactNode
  actions?: ReactNode
  /** 指定滚动容器；不传则自动向上查找 */
  scroller?: HTMLElement | null
  /** 容器无页面边距时补 24 左右内边距 */
  bare?: boolean
  /** 固定滚动进度 p（0–1），用于文档静态展示；传入后不监听滚动 */
  progress?: number
  /** 标题是否渲染为 h1（文档演示传 false） */
  asHeading?: boolean
}

export function TopBar({ crumbs = [], title, titleTabs, currentSlot, actions, scroller, bare, progress, asHeading = true }: TopBarProps) {
  const ref = useRef<HTMLElement>(null)
  const bg = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = ref.current
    if (el && progress !== undefined) {
      el.style.setProperty('--tb-p', String(progress))
      el.dataset.stuck = progress >= 1 ? 'true' : 'false'
      return
    }
    const box = scroller ?? findScroller(el)
    if (!el || !box) return
    // 背景层延伸到滚动容器左右边缘
    const measure = () => {
      if (!bg.current) return
      const off = el.getBoundingClientRect().left - box.getBoundingClientRect().left
      bg.current.style.left = `${-off}px`
      bg.current.style.width = `${box.clientWidth}px`
    }
    const onScroll = () => {
      const p = Math.min(1, box.scrollTop / 14)
      el.style.setProperty('--tb-p', String(p))
      el.dataset.stuck = p >= 1 ? 'true' : 'false'
    }
    measure()
    onScroll()
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    ro.observe(el)
    box.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      ro.disconnect()
      box.removeEventListener('scroll', onScroll)
    }
  }, [scroller, progress])

  const level = crumbs.length + 1
  const parent = crumbs[crumbs.length - 1]
  return (
    <header className={`tb ${bare ? 'tb--bare' : ''}`} ref={ref} data-stuck="false">
      <div className="tb__bg" ref={bg} aria-hidden="true" />
      <div className="tb__left">
        {level === 1 ? (
          titleTabs ?? (asHeading ? <h1 className="tb__title">{currentSlot ?? title}</h1> : <div className="tb__title">{currentSlot ?? title}</div>)
        ) : (
          <>
            <a className="tb-back" href={parent.href} aria-label="返回上一级" data-tip="返回上一级">
              <I.IconChevronLeft />
            </a>
            <Breadcrumb crumbs={crumbs} title={title} currentSlot={currentSlot} asHeading={asHeading} />
          </>
        )}
      </div>
      {actions && <div className="tb__right">{actions}</div>}
    </header>
  )
}

function Breadcrumb({ crumbs, title, currentSlot, asHeading }: { crumbs: Crumb[]; title: string; currentSlot?: ReactNode; asHeading: boolean }) {
  const items = buildCrumbs(crumbs, title)
  return (
    <nav className="tb-crumbs" aria-label="面包屑">
      {items.map((it, i) => (
        <span className="tb-crumbs__item" key={i}>
          {i > 0 && <I.IconChevronRight className="tb-crumbs__sep" aria-hidden="true" />}
          {it.kind === 'ellipsis' ? (
            <CrumbEllipsis hidden={it.hidden} />
          ) : it.kind === 'current' ? (
            <span className="tb-crumbs__current" aria-current="page">
              {currentSlot ?? (asHeading ? <h1>{it.label}</h1> : it.label)}
            </span>
          ) : (
            <a className="tb-crumbs__link" href={it.href} title={it.label}>
              {it.label}
            </a>
          )}
        </span>
      ))}
    </nav>
  )
}

function CrumbEllipsis({ hidden }: { hidden: (Crumb & { level: number })[] }) {
  const m = useMenu()
  return (
    <span className="tb-pop-anchor" ref={m.ref}>
      <button type="button" className="tb-crumbs__more" aria-label="显示隐藏的层级" data-tip={m.open ? undefined : "显示隐藏的层级"} aria-haspopup="menu" aria-expanded={m.open} onClick={m.toggle}>
        <I.IconMore />
      </button>
      <div className={`tb-menu tb-menu--left ${m.open ? 'is-open' : ''}`} role="menu">
        {hidden.map((c) => (
          <a key={c.level} className="tb-menu__item" role="menuitem" href={c.href} onClick={m.close}>
            <span className="tb-menu__lv num">{c.level}</span>
            {c.label}
          </a>
        ))}
      </div>
    </span>
  )
}

/* ---------------- 通用：弹出菜单开关（点击外部 / Esc 关闭） ---------------- */
function useMenu() {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useClickOutside(ref, close)
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open])
  return { open, ref, close, toggle: () => setOpen((v) => !v) }
}

const Check = () => <I.IconCheck className="tb-menu__check" aria-hidden="true" />

/* ---------------- 竖线分组 ---------------- */
export const TbDivider = () => <span className="tb-divider" aria-hidden="true" />

/* ---------------- 搜索：36 图标 → 300ms 展开 224 并聚焦 ---------------- */
export function TbSearch({ value, onChange, placeholder = '搜索' }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [open, setOpen] = useState(!!value)
  const wrap = useRef<HTMLSpanElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useClickOutside(
    wrap,
    useCallback(() => {
      if (!input.current?.value) setOpen(false) // 输入为空时点击外部收起
    }, []),
  )
  const expand = useCallback(() => {
    setOpen(true)
    requestAnimationFrame(() => input.current?.focus())
  }, [])
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName)
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault()
        expand()
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [expand])
  return (
    <span className={`tb-search ${open ? 'is-open' : ''}`} ref={wrap}>
      {open ? (
        <span className="tb-search__field">
          <I.IconSearch aria-hidden="true" />
          <input
            ref={input}
            value={value}
            placeholder={placeholder}
            aria-label={placeholder}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onChange('') // Esc 清空并收起
                setOpen(false)
              }
            }}
          />
          {value && (
            <button type="button" className="tb-search__clear" aria-label="清除搜索" data-tip="清除搜索" onClick={() => (onChange(''), input.current?.focus())}>
              <I.IconX />
            </button>
          )}
        </span>
      ) : (
        <button type="button" className="tb-btn tb-btn--icon" aria-label="搜索（/ 或 ⌘K）" data-tip="搜索  / 或 ⌘K" onClick={expand}>
          <I.IconSearch />
        </button>
      )}
    </span>
  )
}

/* ---------------- 下拉：按钮只显示当前值；可带第二组，显示“值 · 值” ---------------- */
export function TbDropdown<A extends string, B extends string>({
  label,
  options,
  value,
  onChange,
  options2,
  value2,
  onChange2,
  icon,
  chevron = true,
}: {
  label: string
  /** 追加变体（本项目新增，待回流 Kaolin，见 docs/DS-TODO.md）：值左侧图标，如排序 IconSort；不传时行为不变 */
  icon?: ReactNode
  /** 追加变体（本项目新增）：是否显示右侧下拉箭头，默认显示；排序下拉传 false */
  chevron?: boolean
  options: A[]
  value: A
  onChange: (v: A) => void
  options2?: B[]
  value2?: B
  onChange2?: (v: B) => void
}) {
  const m = useMenu()
  return (
    <span className="tb-pop-anchor" ref={m.ref}>
      <button type="button" className={`tb-btn ${m.open ? 'is-active' : ''}`} aria-label={label} aria-haspopup="menu" aria-expanded={m.open} onClick={m.toggle}>
        {icon}
        {value}
        {value2 && ` · ${value2}`}
        {chevron && <I.IconChevronDown />}
      </button>
      <div className={`tb-menu ${m.open ? 'is-open' : ''}`} role="menu">
        {options.map((o) => (
          <button key={o} type="button" className="tb-menu__item" role="menuitemradio" aria-checked={o === value} onClick={() => (onChange(o), m.close())}>
            {o}
            {o === value && <Check />}
          </button>
        ))}
        {options2 && (
          <>
            <div className="tb-menu__sep" />
            {options2.map((o) => (
              <button key={o} type="button" className="tb-menu__item" role="menuitemradio" aria-checked={o === value2} onClick={() => (onChange2?.(o), m.close())}>
                {o}
                {o === value2 && <Check />}
              </button>
            ))}
          </>
        )}
      </div>
    </span>
  )
}

/* ---------------- 筛选：生效态 + 圆形数字角标；弹层 280 / 16，分组胶囊，重置 / 完成 ---------------- */
export function TbFilter({ groups, value, onChange }: { groups: { name: string; options: string[] }[]; value: Record<string, string[]>; onChange: (v: Record<string, string[]>) => void }) {
  const m = useMenu()
  const count = Object.values(value).reduce((n, a) => n + a.length, 0)
  const toggle = (g: string, o: string) => {
    const cur = value[g] ?? []
    onChange({ ...value, [g]: cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o] })
  }
  return (
    <span className="tb-pop-anchor" ref={m.ref}>
      <button
        type="button"
        className={`tb-btn ${m.open || count ? 'is-active' : ''}`}
        aria-label={count ? `筛选，已选 ${count} 项` : '筛选'}
        aria-haspopup="dialog"
        aria-expanded={m.open}
        onClick={m.toggle}
      >
        <I.IconFilter />
        筛选
        {count > 0 && <span className="tb-badge num">{count}</span>}
      </button>
      <div className={`tb-menu tb-filter ${m.open ? 'is-open' : ''}`} role="dialog" aria-label="筛选条件">
        {groups.map((g) => (
          <div key={g.name} className="tb-filter__group">
            <span className="tb-filter__name">{g.name}</span>
            <div className="tb-filter__chips">
              {g.options.map((o) => {
                const on = (value[g.name] ?? []).includes(o)
                return (
                  <button key={o} type="button" className={`tb-chip ${on ? 'is-on' : ''}`} aria-pressed={on} onClick={() => toggle(g.name, o)}>
                    {o}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
        <div className="tb-filter__foot">
          <button type="button" className="tb-btn" onClick={() => onChange({})}>
            重置
          </button>
          <button type="button" className="tb-btn tb-btn--primary" onClick={m.close}>
            完成
          </button>
        </div>
      </div>
    </span>
  )
}

/* ---------------- 排序：按钮只显示“排序”；规则 + 方向，当前项打勾 ---------------- */
export type SortRule = '名称' | '创建时间' | '更新时间' | '类型'
export type SortDir = '正序' | '倒序'
export function TbSort({ rule, dir, onChange }: { rule: SortRule; dir: SortDir; onChange: (r: SortRule, d: SortDir) => void }) {
  const m = useMenu()
  return (
    <span className="tb-pop-anchor" ref={m.ref}>
      <button type="button" className={`tb-btn ${m.open ? 'is-active' : ''}`} aria-label="排序" aria-haspopup="menu" aria-expanded={m.open} onClick={m.toggle}>
        <I.IconSort />
        排序
      </button>
      <div className={`tb-menu ${m.open ? 'is-open' : ''}`} role="menu">
        {(['名称', '创建时间', '更新时间', '类型'] as SortRule[]).map((r) => (
          <button key={r} type="button" className="tb-menu__item" role="menuitemradio" aria-checked={r === rule} onClick={() => onChange(r, dir)}>
            {r}
            {r === rule && <Check />}
          </button>
        ))}
        <div className="tb-menu__sep" />
        {(['正序', '倒序'] as SortDir[]).map((d) => (
          <button key={d} type="button" className="tb-menu__item" role="menuitemradio" aria-checked={d === dir} onClick={() => onChange(rule, d)}>
            {d}
            {d === dir && <Check />}
          </button>
        ))}
      </div>
    </span>
  )
}

/* ---------------- 辅助信息：图标 + 数值；悬停 / 聚焦弹出 260 浮层，6px 过渡区 ---------------- */
export function TbAux({ icon, value, label, children }: { icon: ReactNode; value: string; label: string; children: ReactNode }) {
  return (
    <span className="tb-aux">
      <button type="button" className="tb-btn" aria-label={`${label}：${value}`}>
        {icon}
        <span className="num">{value}</span>
      </button>
      <div className="tb-aux__pop" role="tooltip">
        <div className="tb-aux__card">{children}</div>
      </div>
    </span>
  )
}

/* ---------------- 下划线选项卡 ---------------- */
export function TbTabs<T extends string>({ items, value, onChange, label }: { items: [T, string][]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="tb-tabs" role="tablist" aria-label={label}>
      {items.map(([k, l]) => (
        <button key={k} type="button" role="tab" aria-selected={k === value} className="tb-tabs__tab" onClick={() => onChange(k)}>
          {l}
        </button>
      ))}
    </div>
  )
}

/* ---------------- 顶栏按钮 ---------------- */
export function TbButton({ primary, icon, children, ...rest }: { primary?: boolean; icon?: ReactNode } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`tb-btn ${primary ? 'tb-btn--primary' : ''}`} {...rest}>
      {icon}
      {children}
    </button>
  )
}
