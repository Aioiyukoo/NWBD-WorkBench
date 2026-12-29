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
import { RISK_LEVELS, RISK_STATUSES, isOpen, isOverdue, useRdRisks, type Risk, type RiskLevel, type RiskStatus } from '../../../data/rdRisks'
import { IconAlarmClock, IconCircleAlert, IconCircleCheckBig, IconTriangleAlert } from '../../../icons'
import { RiskDialog } from './RiskDialog'
import '../../reports/reports.css' // KPI 卡（.rp-kpis / .rp-kpi），同资源视图
import '../../tasks/tasks.css' // 工具栏（.bidding__bar / __search / __filters）
import '../resources/rd-resources.css' // 表头、分页脚、空态（同资源视图）
import './rd-risks.css'

/* 研发部 · 风险管理（一级页面）：KPI 4 卡 → 工具行（搜索 / 状态 / 等级 / 登记风险）→ 风险记录表 → 分页 */
const PAGE = 10
const FILTERS = [
  { key: 'status', label: '状态', icon: I.IconClock, options: [...RISK_STATUSES] },
  { key: 'level', label: '等级', icon: I.IconWarning, options: [...RISK_LEVELS] },
]
const LEVEL_TONE: Record<RiskLevel, StatusTone> = { 高: 'danger', 中: 'warning', 低: 'neutral' }
const STATUS_TONE: Record<RiskStatus, StatusTone> = { 未解决: 'warning', 监控中: 'info', 已发生: 'danger', 已解决: 'success' }

function match(r: Risk, kw: string, f: FilterValue) {
  const k = kw.trim().toLowerCase()
  return (!k || [r.title, r.code, r.project].some((s) => s.toLowerCase().includes(k))) && matchFilters(f, (g, o) => (g === 'status' ? r.status : r.level) === o)
}

export function RdRisksPage() {
  const toast = useToast()
  const all = useRdRisks()
  const dlg = useOverlay()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<FilterValue>({})
  const [page, setPage] = useState(1)
  const top = useRef<HTMLDivElement>(null)
  // 每个维度单独的 value，避免 FilterMenu 在防抖期间被父级重渲染重置草稿
  const values = useMemo(() => Object.fromEntries(FILTERS.map(({ key }) => [key, { [key]: filter[key] ?? [] }])) as Record<string, FilterValue>, [filter])

  // base = 数量为 0 时的图标底色；tone = 数量 > 0 时的语义色
  const kpis: { label: string; value: number; icon: typeof I.IconWarning; base: 'info' | 'success' | 'neutral'; tone?: 'warning' | 'danger' }[] = [
    { label: '未解决', value: all.filter(isOpen).length, icon: IconCircleAlert, base: 'info' },
    { label: '高等级', value: all.filter((r) => isOpen(r) && r.level === '高').length, icon: IconTriangleAlert, base: 'neutral', tone: 'warning' },
    { label: '已超期', value: all.filter(isOverdue).length, icon: IconAlarmClock, base: 'neutral', tone: 'danger' },
    { label: '已解决', value: all.filter((r) => !isOpen(r)).length, icon: IconCircleCheckBig, base: 'success' },
  ]

  const list = useMemo(() => all.filter((r) => match(r, q, filter)), [all, q, filter])
  useEffect(() => setPage(1), [q, filter])
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const rows = list.slice((page - 1) * PAGE, page * PAGE)
  const filtered = !!q.trim() || Object.values(filter).some((a) => a.length)
  const clear = () => (setQ(''), setFilter({}))
  const goPage = (n: number) => {
    setPage(n)
    window.requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' }))
  }

  const columns: Column<Risk>[] = [
    { key: 'code', title: '编号', width: 'sm', render: (r) => <span className="num">{r.code}</span> },
    { key: 'title', title: '标题', width: 'fill' },
    { key: 'project', title: '项目', width: 'md' },
    { key: 'type', title: '类型', width: 'xs' },
    { key: 'level', title: '等级', width: 'xs', render: (r) => <Status tone={LEVEL_TONE[r.level]}>{r.level}</Status> },
    { key: 'status', title: '状态', width: 'sm', render: (r) => <Status tone={STATUS_TONE[r.status]}>{r.status}</Status> },
    { key: 'owner', title: '责任人', width: 'sm' },
    { key: 'due', title: '目标解决日', width: 'md', render: (r) => <span className={`num ${isOverdue(r) ? 'rk-overdue' : ''}`}>{r.due ?? '—'}</span> },
  ]

  return (
    <div className="rs rk">
      <div className="rp-kpis rs-kpis">
        {kpis.map((k) => (
          <div key={k.label} className={`rp-kpi rs-kpi ${k.tone && k.value > 0 ? `is-${k.tone}` : ''}`}>
            <span className={`rs-kpi__ico is-${k.tone && k.value > 0 ? k.tone : k.base}`}>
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
          <TextInput icon={<I.IconSearch />} placeholder="搜索标题 / 编号 / 项目" aria-label="搜索标题 / 编号 / 项目" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="bidding__filters">
          {FILTERS.map(({ key, label, icon, options }) => (
            <FilterMenu key={key} label={label} icon={icon} groups={[{ key, options }]} value={values[key]} onChange={(v) => setFilter((f) => ({ ...f, [key]: v[key] ?? [] }))} />
          ))}
        </div>
        {filtered && (
          <Button variant="link" onClick={clear}>
            重置筛选
          </Button>
        )}
        <Button className="rk-add" variant="primary" icon={I.IconPlus} onClick={() => dlg.show()}>
          登记风险
        </Button>
      </div>

      <div className="rs-tbl" ref={top}>
        {all.length === 0 ? (
          <div className="rs-empty">
            <EmptyState state="empty" emptyText="暂无风险记录" />
          </div>
        ) : list.length === 0 ? (
          <div className="rs-empty">
            <EmptyState state="empty" emptyText="没有符合条件的风险" />
            <Button variant="link" onClick={clear}>
              清空筛选
            </Button>
          </div>
        ) : (
          <Table columns={columns} rows={rows} rowKey={(r) => r.id} />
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

      <RiskDialog ctl={dlg} onCreated={() => toast('已登记风险')} />
    </div>
  )
}
