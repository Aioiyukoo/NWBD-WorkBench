import type { ComponentType, ReactNode, SVGProps } from 'react'
import { Shell, type PageHeadProps } from './Shell'

/* 应用外壳：侧栏（导航由 props 传入）+ 顶栏 + 内容区。
 * 一级页面（侧栏直达）不传 crumbs，顶栏只显示标题；二级及以下传父级 crumbs，当前页名作为面包屑末位。 */
export interface NavItem {
  href: string
  label: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
  count?: number
}
export interface NavGroup {
  title: string
  items: NavItem[]
}

export function AppShell({
  nav,
  current,
  brand,
  sideFoot,
  children,
  ...head
}: PageHeadProps & {
  nav: NavGroup[]
  /** 当前高亮的导航 href（详情页高亮其所属列表） */
  current: string
  brand?: string
  sideFoot?: ReactNode
  children: ReactNode
}) {
  return (
    <Shell
      brand={brand}
      contentKey={current + head.title}
      sideFoot={sideFoot}
      head={head}
      nav={nav.map((g) => (
        <div key={g.title}>
          <div className="nav-group">{g.title}</div>
          {g.items.map((it) => (
            <a key={it.href + it.label} href={it.href} className="nav-item" aria-current={it.href === current ? 'page' : undefined}>
              <it.icon />
              <span>{it.label}</span>
              {it.count != null && <span className="nav-item__count">{it.count}</span>}
            </a>
          ))}
        </div>
      ))}
    >
      {children}
    </Shell>
  )
}
