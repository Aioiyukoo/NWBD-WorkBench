import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { useOverlay } from '../../../ds/components/Dialog'
import { Status, type StatusTone } from '../../../ds/components/Tag'
import { useToast } from '../../../ds/components/Toast'
import { TbButton } from '../../../ds/pages/shell/TopBar'
import { useClickOutside } from '../../../ds/lib/hooks'
import * as I from '../../../ds/lib/icons'
import { RD_RISKS, RD_STATUSES, type RdProject, type RdRiskFlag } from '../../../data/rdProjects'
import { update, useRdStore } from '../../../data/rdProjectDetail'
import { ConfigDrawer, DeleteProjectDialog, EditInfoDialog, IssueTaskDialog, MembersDialog, NodePlanDialog } from './RdDialogs'

/*
 * 研发项目详情 · 顶栏右侧操作区。
 * 平铺：状态 ▾ / 编辑信息 / 填写节点计划 / 项目配置 / 项目人员 / 风险标识 ▾ / | / 删除项目 / ＋下发任务。
 * 自适应：面包屑自然末端到操作区（按平铺宽度计算）起点 < 24 时收起 6 项进「⋯ 更多」；状态与下发任务始终在外。
 * 菜单复用 ds .tb-menu / .tb-menu__item（ds 无通用 Menu 组件，同侧栏用户菜单）。
 */
export const STATUS_TONE: Record<RdProject['status'], StatusTone> = { 未开始: 'neutral', 进行中: 'info', 暂停中: 'warning', 已结束: 'success', 已取消: 'neutral', 售后中: 'info' }
export const RISK_TONE: Record<RdRiskFlag, StatusTone> = { 高风险: 'danger', 低风险: 'warning', 正常: 'success', 未标记: 'neutral' }
const MIN_GAP = 24

/** 锚在触发器下方的小菜单（右对齐）；点外部 / Esc 关闭 */
function PopMenu({ trigger, label, children }: { trigger: (p: { open: boolean; toggle: () => void }) => ReactNode; label: string; children: (close: () => void) => ReactNode }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useClickOutside(ref, close)
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open, close])
  return (
    <span className="tb-pop-anchor rd-pop" ref={ref}>
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      <div className={`tb-menu ${open ? 'is-open' : ''}`} role="menu" aria-label={label}>
        {children(close)}
      </div>
    </span>
  )
}

function MenuItem({ children, checked, danger, onClick, ...rest }: { children: ReactNode; checked?: boolean; danger?: boolean; onClick: () => void } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" className={`tb-menu__item ${danger ? 'rd-menu__danger' : ''}`} role={checked === undefined ? 'menuitem' : 'menuitemradio'} aria-checked={checked} onClick={onClick} {...rest}>
      {children}
      {checked && <I.IconCheck className="tb-menu__check" aria-hidden="true" />}
    </button>
  )
}

export function RdDetailActions({ p }: { p: RdProject }) {
  useRdStore()
  const toast = useToast()
  const issue = useOverlay()
  const edit = useOverlay()
  const plan = useOverlay()
  const config = useOverlay('drawer')
  const members = useOverlay()
  const del = useOverlay()

  // ---- 自适应收起 ----
  const wrap = useRef<HTMLDivElement>(null)
  const fullW = useRef(0)
  const [collapsed, setCollapsed] = useState(false)
  useLayoutEffect(() => {
    const el = wrap.current
    const tb = el?.closest('.tb')
    if (!el || !tb) return
    const measure = () => {
      if (!collapsed) fullW.current = el.scrollWidth // 平铺宽度只在平铺态测量
      const crumbs = tb.querySelector<HTMLElement>('.tb-crumbs')
      const right = tb.querySelector<HTMLElement>('.tb__right')
      if (!crumbs || !right) return
      const crumbEnd = crumbs.getBoundingClientRect().left + crumbs.scrollWidth
      const start = right.getBoundingClientRect().right - fullW.current
      setCollapsed(start - crumbEnd < MIN_GAP)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(tb)
    return () => ro.disconnect()
  }, [collapsed])

  const setStatus = (s: RdProject['status']) => {
    if (s === p.status) return
    update(p, (_d, pp) => (pp.status = s))
    toast(`项目状态已改为「${s}」`)
  }
  const setRisk = (r: RdRiskFlag) => {
    if (r === p.risk) return
    update(p, (_d, pp) => (pp.risk = r))
    toast(r === '未标记' ? '已清除风险标识' : `风险标识已改为「${r}」`)
  }
  const riskItems = (close: () => void) => (
    <>
      {RD_RISKS.map((r) => (
        <MenuItem key={r} checked={p.risk === r} onClick={() => (close(), setRisk(r))}>
          <Status tone={RISK_TONE[r]}>{r}</Status>
        </MenuItem>
      ))}
      <div className="tb-menu__sep" />
      <MenuItem onClick={() => (close(), setRisk('未标记'))}>清除标记</MenuItem>
    </>
  )

  const statusMenu = (
    <PopMenu
      label="项目状态"
      trigger={({ open, toggle }) => (
        <TbButton aria-haspopup="menu" aria-expanded={open} aria-label={`项目状态：${p.status}`} onClick={toggle}>
          <Status tone={STATUS_TONE[p.status]}>{p.status}</Status>
          <I.IconChevronDown className="rd-chip__chev" />
        </TbButton>
      )}
    >
      {(close) =>
        RD_STATUSES.map((s) => (
          <MenuItem key={s} checked={p.status === s} onClick={() => (close(), setStatus(s))}>
            {s}
          </MenuItem>
        ))
      }
    </PopMenu>
  )
  const riskMenu = (
    <PopMenu
      label="风险标识"
      trigger={({ open, toggle }) => (
        <TbButton aria-haspopup="menu" aria-expanded={open} aria-label={`风险标识：${p.risk}`} onClick={toggle}>
          <Status tone={RISK_TONE[p.risk]}>{p.risk}</Status>
          <I.IconChevronDown className="rd-chip__chev" />
        </TbButton>
      )}
    >
      {riskItems}
    </PopMenu>
  )
  const issueBtn = (
    <TbButton primary icon={<I.IconPlus />} onClick={() => issue.show()}>
      下发任务
    </TbButton>
  )

  return (
    <div className={`rd-actions ${collapsed ? 'is-collapsed' : ''}`} ref={wrap}>
      {statusMenu}
      {collapsed ? (
        <PopMenu
          label="更多操作"
          trigger={({ open, toggle }) => (
            <TbButton icon={<I.IconMore />} aria-haspopup="menu" aria-expanded={open} onClick={toggle}>
              更多
            </TbButton>
          )}
        >
          {(close) => (
            <>
              <MenuItem onClick={() => (close(), edit.show())}>编辑信息</MenuItem>
              <MenuItem onClick={() => (close(), plan.show())}>填写节点计划</MenuItem>
              <MenuItem onClick={() => (close(), config.show())}>项目配置</MenuItem>
              <MenuItem onClick={() => (close(), members.show())}>项目人员</MenuItem>
              <div className="rd-menu__group">
                <button type="button" className="tb-menu__item rd-menu__parent" role="menuitem" aria-haspopup="menu">
                  风险标识
                  <span className="rd-menu__current">{p.risk}</span>
                  <I.IconChevronRight className="rd-menu__chev" aria-hidden="true" />
                </button>
                <div className="tb-menu rd-submenu" role="menu" aria-label="风险标识">
                  {riskItems(close)}
                </div>
              </div>
              <div className="tb-menu__sep" />
              <MenuItem danger onClick={() => (close(), del.show())}>
                删除项目
              </MenuItem>
            </>
          )}
        </PopMenu>
      ) : (
        <>
          <TbButton onClick={() => edit.show()}>编辑信息</TbButton>
          <TbButton onClick={() => plan.show()}>填写节点计划</TbButton>
          <TbButton onClick={() => config.show()}>项目配置</TbButton>
          <TbButton onClick={() => members.show()}>项目人员</TbButton>
          {riskMenu}
          <span className="rd-actions__sep" aria-hidden="true" />
          <button type="button" className="tb-btn rd-tb-danger" onClick={() => del.show()}>
            删除项目
          </button>
        </>
      )}
      {issueBtn}

      <IssueTaskDialog ctl={issue} p={p} />
      <EditInfoDialog ctl={edit} p={p} />
      <NodePlanDialog ctl={plan} p={p} />
      <ConfigDrawer ctl={config} p={p} />
      <MembersDialog ctl={members} p={p} />
      <DeleteProjectDialog ctl={del} p={p} />
    </div>
  )
}
