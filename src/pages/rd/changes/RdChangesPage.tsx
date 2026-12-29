import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../ds/components/Button'
import { useOverlay } from '../../../ds/components/Dialog'
import { EmptyState } from '../../../ds/components/EmptyState'
import { TextInput } from '../../../ds/components/Input'
import { Pagination } from '../../../ds/components/Pagination'
import { Table, type Column } from '../../../ds/components/Table'
import { Status, type StatusTone } from '../../../ds/components/Tag'
import { useToast } from '../../../ds/components/Toast'
import * as I from '../../../ds/lib/icons'
import { FilterMenu, matchFilters, type FilterValue } from '../../../components/FilterMenu'
import { CHANGE_STATUSES, useRdChanges, type Change, type ChangeStatus } from '../../../data/rdChanges'
import { IconListChecks } from '../../../icons'
import { ChangeDialog } from './ChangeDialog'
import '../../reports/reports.css' // KPI 卡（.rp-kpis / .rp-kpi），同风险管理
import '../../tasks/tasks.css' // 工具栏（.bidding__bar / __search / __filters）
import '../resources/rd-resources.css' // KPI 图标块、表头、分页脚、空态
import '../risks/rd-risks.css' // 主按钮靠右

/* 研发部 · 变更管理（一级页面）：KPI 2 卡 → 工具行（搜索 / 状态 / 发起变更）→ 变更记录表 → 分页 */
const PAGE = 10
const STATUS_TONE: Record<ChangeStatus, StatusTone> = { 审批中: 'info', 已通过: 'success', 已否决: 'danger', 已撤销: 'neutral' }

function match(c: Change, kw: string, f: FilterValue) {
  const k = kw.trim().toLowerCase()
  return (!k || [c.content, c.code, c.project].some((s) => s.toLowerCase().includes(k))) && matchFilters(f, (_g, o) => c.status === o)
}

export function RdChangesPage() {
  const toast = useToast()
  const all = useRdChanges()
  const dlg = useOverlay()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<FilterValue>({})
  const [page, setPage] = useState(1)
  const top = useRef<HTMLDivElement>(null)
  const status = useMemo(() => ({ status: filter.status ?? [] }), [filter])

  const kpis = [
    { label: '审批中', value: all.filter((c) => c.status === '审批中').length, icon: I.IconClock, base: 'info' },
    { label: '合计', value: all.length, icon: IconListChecks, base: 'neutral' },
  ]

  const list = useMemo(() => all.filter((c) => match(c, q, filter)), [all, q, filter])
  useEffect(() => setPage(1), [q, filter])
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const rows = list.slice((page - 1) * PAGE, page * PAGE)
  const filtered = !!q.trim() || Object.values(filter).some((a) => a.length)
  const clear = () => (setQ(''), setFilter({}))
  const goPage = (n: number) => {
    setPage(n)
    window.requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' }))
  }

  const columns: Column<Change>[] = [
    { key: 'code', title: '编号', width: 'sm', render: (c) => <span className="num">{c.code}</span> },
    { key: 'content', title: '变更内容', width: 'fill' },
    { key: 'project', title: '项目', width: 'md' },
    { key: 'type', title: '变更类型', width: 'xs' },
    { key: 'source', title: '变更来源', width: 'xs' },
    { key: 'budget', title: '项目实施预算', width: 'sm', numeric: true, render: (c) => c.budget ?? '—' },
    { key: 'newBudget', title: '变更后预算', width: 'sm', numeric: true, render: (c) => c.newBudget ?? '—' },
    { key: 'deliver', title: '变更后交付日期', width: 'sm', render: (c) => <span className="num">{c.deliver ?? '—'}</span> },
    { key: 'status', title: '状态', width: 'xs', render: (c) => <Status tone={STATUS_TONE[c.status]}>{c.status}</Status> },
  ]

  return (
    <div className="rs rk">
      <div className="rp-kpis rs-kpis">
        {kpis.map((k) => (
          <div key={k.label} className="rp-kpi rs-kpi">
            <span className={`rs-kpi__ico is-${k.base}`}>
              <k.icon />
            </span>
            <div className="rs-kpi__body">
              <span className="rp-kpi__label">{k.label}</span>
              <span className="rp-kpi__value">
                <span className="rp-kpi__num">{k.value}</span>
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="bidding__bar rs-bar">
        <div className="bidding__search">
          <TextInput icon={<I.IconSearch />} placeholder="搜索内容 / 编号 / 项目" aria-label="搜索内容 / 编号 / 项目" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="bidding__filters">
          <FilterMenu label="状态" icon={I.IconClock} groups={[{ key: 'status', options: [...CHANGE_STATUSES] }]} value={status} onChange={(v) => setFilter({ status: v.status ?? [] })} />
        </div>
        {filtered && (
          <Button variant="link" onClick={clear}>
            重置筛选
          </Button>
        )}
        <Button className="rk-add" variant="primary" icon={I.IconPlus} onClick={() => dlg.show()}>
          发起变更
        </Button>
      </div>

      <div className="rs-tbl" ref={top}>
        {all.length === 0 ? (
          <div className="rs-empty">
            <EmptyState state="empty" emptyText="暂无变更记录" />
          </div>
        ) : list.length === 0 ? (
          <div className="rs-empty">
            <EmptyState state="empty" emptyText="没有符合条件的变更" />
            <Button variant="link" onClick={clear}>
              清空筛选
            </Button>
          </div>
        ) : (
          <Table columns={columns} rows={rows} rowKey={(c) => c.id} />
        )}
      </div>

      {list.length > 0 && (
        <div className="rs-pager">
          <span>
            共 <span className="num">{list.length}</span> 条 · 每页 <span className="num">{PAGE}</span> 条
          </span>
          {list.length > PAGE && <Pagination page={page} total={pages} onChange={goPage} />}
        </div>
      )}

      <ChangeDialog ctl={dlg} onCreated={() => toast('已提交变更')} />
    </div>
  )
}
