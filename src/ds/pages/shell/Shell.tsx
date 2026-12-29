import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { IconSidebarCollapse, IconSidebarExpand, IconSpark } from '../../lib/icons'
import { TopBar } from './TopBar'

export interface PageHeadProps {
  /** 父级路径（不含当前页）；为空即一级页面，只显示页名 */
  crumbs?: { label: string; href: string }[]
  title: string
  /** 一级页面可用下划线选项卡代替标题 */
  titleTabs?: ReactNode
  /** v2.12：当前层级的自定义内容（如详情页标题 + 状态徽标） */
  currentSlot?: ReactNode
  actions?: ReactNode
}

interface Props {
  nav: ReactNode
  sideFoot?: ReactNode
  head: PageHeadProps
  children: ReactNode
  contentKey?: string
  /** 侧栏品牌名 */
  brand?: string
}

const KEY = 'sidebar-collapsed'
const WIDE = 1440

/** 断点：< 1440 按 1280 档处理（强制折叠），≥ 1440 为可控档 */
function useBreakpoint() {
  const [wide, setWide] = useState(() => window.innerWidth >= WIDE)
  useEffect(() => {
    const on = () => setWide(window.innerWidth >= WIDE)
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return wide
}

/**
 * 侧栏两套逻辑，不合并：
 * - 1280 档（1280–1439）：强制折叠 72；无折叠按钮；整栏 hover 300ms 后浮层展开 240，移出 300ms 收回；
 *   不响应快捷键；不记忆，进入本档时清除记忆。
 * - ≥ 1440：默认展开 240；展开态 LOGO 右侧 « 仅 hover 显示；折叠态 hover LOGO 区变为 »，点击展开；
 *   [ 与 ⌘B 生效；记忆用户选择。从 1280 档放大回来时恢复默认展开。
 */
function useSidebar() {
  const wide = useBreakpoint()
  const [userCollapsed, setUserCollapsed] = useState(() => (wide ? localStorage.getItem(KEY) === '1' : false))
  const [peek, setPeek] = useState(false)
  const tEnter = useRef(0)
  const tLeave = useRef(0)
  const prevWide = useRef(wide)

  useEffect(() => {
    if (!wide) localStorage.removeItem(KEY) // 1280 档：清除记忆
    if (prevWide.current !== wide) {
      if (wide) setUserCollapsed(false) // 放大到 1440：恢复默认展开
      setPeek(false)
      prevWide.current = wide
    }
  }, [wide])

  const toggle = useCallback(() => {
    if (!wide) return
    setUserCollapsed((c) => {
      localStorage.setItem(KEY, c ? '0' : '1')
      return !c
    })
  }, [wide])

  useEffect(() => {
    if (!wide) return // 快捷键仅 ≥ 1440 生效
    const on = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      const typing = /INPUT|TEXTAREA|SELECT/.test(el.tagName) || el.isContentEditable
      if ((e.key === 'b' && (e.metaKey || e.ctrlKey)) || (e.key === '[' && !typing && !e.metaKey && !e.ctrlKey)) {
        e.preventDefault()
        toggle()
      }
    }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [wide, toggle])

  // 1280 档整栏 hover：进入 300ms 后展开，移出 300ms 后收回
  const enter = () => {
    if (wide) return
    window.clearTimeout(tLeave.current)
    tEnter.current = window.setTimeout(() => setPeek(true), 300)
  }
  const leave = () => {
    if (wide) return
    window.clearTimeout(tEnter.current)
    tLeave.current = window.setTimeout(() => setPeek(false), 300)
  }

  return { wide, collapsed: wide ? userCollapsed : true, peek: !wide && peek, toggle, enter, leave }
}

export function Shell({ nav, sideFoot, head, children, contentKey, brand = 'Kaolin' }: Props) {
  const sb = useSidebar()
  const compact = sb.collapsed && !sb.peek
  const mark = (
    <span className="brand__mark">
      <IconSpark />
    </span>
  )
  return (
    <div className={`shell ${sb.collapsed ? 'is-collapsed' : ''}`} data-bp={sb.wide ? 'wide' : '1280'}>
      <div className="shell-side-slot">
        <aside className={`shell-side ${compact ? 'is-compact' : ''} ${sb.peek ? 'is-peek' : ''}`} onMouseEnter={sb.enter} onMouseLeave={sb.leave}>
          <div className="brand">
            {sb.wide && sb.collapsed ? (
              // ≥ 1440 折叠态：LOGO 区 40×40，hover 时 LOGO 淡出换成 »
              <button className="brand__logo" aria-label="展开侧栏（[ 或 ⌘B）" data-tip="展开侧栏  [ / ⌘B" data-tip-pos="right" onClick={sb.toggle}>
                {mark}
                <IconSidebarExpand className="brand__expand" />
              </button>
            ) : (
              <span className="brand__logo-static">{mark}</span>
            )}
            <div className="brand__name">{brand}</div>
            {sb.wide && !sb.collapsed && (
              <button className="btn btn--ghost btn--icon btn--sm brand__toggle" aria-label="折叠侧栏（[ 或 ⌘B）" data-tip="折叠侧栏  [ / ⌘B" onClick={sb.toggle}>
                <IconSidebarCollapse />
              </button>
            )}
          </div>
          <nav className="shell-nav">{nav}</nav>
          {sideFoot && <div className="shell-side__foot">{sideFoot}</div>}
        </aside>
      </div>
      {sb.peek && <div className="shell-mask" aria-hidden="true" />}
      <main className="shell-main scroll-y" key={contentKey}>
        <TopBar crumbs={head.crumbs} title={head.title} titleTabs={head.titleTabs} currentSlot={head.currentSlot} actions={head.actions} />
        <div className="shell-content">{children}</div>
      </main>
    </div>
  )
}
