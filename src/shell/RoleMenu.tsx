import { useCallback, useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '../ds/components/Button'
import * as I from '../ds/lib/icons'
import { useClickOutside } from '../ds/lib/hooks'
import { useToast } from '../ds/components/Toast'
import { roles, roleLabel, type Role } from '../data/roles'

/*
 * 用户卡片 + 用户菜单（切换角色二级菜单 + 退出登录）。
 * 为什么自建菜单：ds 的 components/ 中没有 Menu / Dropdown 组件；顶栏的 TbDropdown 是 TopBar 内部实现，
 * 只支持纯字符串选项，无法表达说明行、禁用项与「待建设」标注，且未导出可复用的开关逻辑。
 * 因此在业务外壳内自建，视觉完全复用 ds 已有的 .tb-menu / .tb-menu__item 类与令牌，不新增颜色。
 * 禁用项使用原生 disabled：不可点击、不进入 Tab 序列，hover 无高亮（见 shell.css）。
 */
export function UserCard({ role, onSwitch, unread }: { role: Role; onSwitch: (r: Role) => void; unread: number }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const [sub, setSub] = useState(false)
  const subRef = useRef<HTMLDivElement>(null)
  const toast = useToast()
  const close = useCallback(() => (setOpen(false), setSub(false)), [])
  const openSub = () => {
    setSub(true)
    // 键盘进入：聚焦第一个可选角色
    requestAnimationFrame(() => (subRef.current?.querySelector('button:not(:disabled)') as HTMLElement | null)?.focus())
  }
  // 演示登录：无真实会话，退出即回到登录页
  const logout = () => {
    close()
    toast('已退出登录')
    window.location.hash = '/login'
  }
  useClickOutside(ref, close)
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open, close])

  return (
    <div className="user-card" ref={ref}>
      <Button variant="ghost" className="user-card__trigger" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="avatar avatar--img">
          <img src="/images/avatar.png" alt="" />
        </span>
        <span className="user-card__text">
          <span className="user-card__name">{role.user.name}</span>
          <span className="user-card__role" title={role.post || role.dept}>
            {role.post || role.dept}
          </span>
        </span>
      </Button>
      <span className="user-card__bell">
        <IconButton icon={I.IconBell} label={unread ? `通知，${unread} 条未读` : '通知'} size="md" tipPlacement="top" />
        {unread > 0 && <span className="user-card__dot" aria-hidden="true" />}
      </span>
      <div className={`tb-menu tb-menu--left role-menu ${open ? 'is-open' : ''}`} role="menu" aria-label="用户菜单">
        {/* 切换角色：收起为一项，悬浮 / 聚焦时右侧展开 5 个角色 */}
        <div
          className="role-menu__group"
          onMouseEnter={() => setSub(true)}
          onMouseLeave={() => setSub(false)}
          onFocus={() => setSub(true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setSub(false)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowLeft' && sub) {
              e.stopPropagation()
              setSub(false)
              ;(e.currentTarget.querySelector('.role-menu__parent') as HTMLElement | null)?.focus()
            }
          }}
        >
          <button
            type="button"
            className="tb-menu__item role-menu__parent"
            role="menuitem"
            aria-haspopup="menu"
            aria-expanded={sub}
            onClick={openSub}
            onKeyDown={(e) => e.key === 'ArrowRight' && openSub()}
          >
            <I.IconUsers className="role-menu__icon" aria-hidden="true" />
            切换角色
            <span className="role-menu__current">{roleLabel(role)}</span>
            <I.IconChevronRight className="role-menu__chev" aria-hidden="true" />
          </button>
          <div ref={subRef} className={`tb-menu role-submenu ${sub ? 'is-open' : ''}`} role="menu" aria-label="切换角色">
            {roles.map((r) => (
              <button
                key={r.id}
                type="button"
                className="tb-menu__item role-menu__item"
                role="menuitemradio"
                aria-checked={r.id === role.id}
                disabled={!r.available}
                onClick={() => {
                  close()
                  onSwitch(r)
                }}
              >
                {roleLabel(r)}
                {!r.available && <span className="role-menu__tag">待建设</span>}
                {r.id === role.id && <I.IconCheck className="tb-menu__check" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </div>
        <div className="tb-menu__sep" />
        <button type="button" className="tb-menu__item" role="menuitem" onClick={logout}>
          <I.IconLogOut className="role-menu__icon" aria-hidden="true" />
          退出登录
        </button>
      </div>
    </div>
  )
}
