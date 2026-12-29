import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../ds/components/Button'
import { useOverlay } from '../../../ds/components/Dialog'
import { EmptyState } from '../../../ds/components/EmptyState'
import { TextInput } from '../../../ds/components/Input'
import { Pagination } from '../../../ds/components/Pagination'
import { Table, type Column } from '../../../ds/components/Table'
import { TbDropdown } from '../../../ds/pages/shell/TopBar'
import { FilterMenu, type FilterValue } from '../../../components/FilterMenu'
import * as I from '../../../ds/lib/icons'
import { POSTS, SORT_FIELDS, TITLES, people, queryPeople, type Person, type SortField } from '../../../data/rdResources'
import { IconAlarmClock, IconBatteryLow, IconCircleCheckBig, IconGauge, IconListChecks, IconNetwork, IconTriangleAlert } from '../../../icons'
import { PersonDialog } from './PersonDialog'
import '../../reports/reports.css' // 统计报表 KPI 卡（.rp-kpis / .rp-kpi）
import '../../tasks/tasks.css' // 工具栏（.bidding__bar / __search）
import './rd-resources.css'

/*
 * 研发部 · 资源视图（一级页面，标题与「刷新」在外壳顶栏）。
 * KPI 8 卡（4 × 2，无分组标题）→ 工具行（搜索 / 岗位 / 头衔 / 排序）→ on-canvas 人员表 → 分页。
 */
const PAGE = 10

/** 岗位 / 头衔：与研发项目页同一 FilterMenu（图标 + 维度名，勾选即时生效） */
const FILTERS = [
  { key: 'post', label: '岗位', icon: I.IconUsers, options: [...POSTS] },
  { key: 'title', label: '头衔', icon: I.IconLayers, options: [...TITLES] },
]
const DIRS = ['正序', '倒序'] as const

type Base = 'info' | 'success' | 'neutral'
/** icon 底色 = tone（逾期 / 超载 > 0 时 danger / warning）否则 base；pct 有值时在数字下方显示细进度轨 */
type Kpi = { label: string; value: string; icon: typeof I.IconUsers; base: Base; tone?: 'danger' | 'warning'; pct?: number | null }

export function RdResourcesPage() {
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<FilterValue>({})
  const [field, setField] = useState<SortField>('项目任务')
  const [desc, setDesc] = useState(true)
  const [page, setPage] = useState(1)
  const [active, setActive] = useState<Person | null>(null)
  const dlg = useOverlay()
  const top = useRef<HTMLDivElement>(null)

  // 与「在办任务 / 项目参与关系 / 逾期任务」相关的 3 个统计为 fixture 常量，其余由人员数据计算
  const kpis: Kpi[] = useMemo(() => {
    const overload = people.filter((p) => p.saturation > 100).length
    const low = people.filter((p) => p.saturation < 50).length
    const avgSat = Math.round(people.reduce((s, p) => s + p.saturation, 0) / people.length)
    const done = people.filter((p) => p.completion !== null)
    const avgDone = done.length ? `${Math.round(done.reduce((s, p) => s + (p.completion ?? 0), 0) / done.length)}%` : '—'
    const overdue = 0
    const avgDoneN = done.length ? Math.round(done.reduce((s, p) => s + (p.completion ?? 0), 0) / done.length) : null
    return [
      { label: '可见人员', value: String(people.length), icon: I.IconUsers, base: 'info' },
      { label: '项目参与关系', value: '4', icon: IconNetwork, base: 'info' },
      { label: '在办任务', value: '3', icon: IconListChecks, base: 'info' },
      { label: '逾期任务', value: String(overdue), icon: IconAlarmClock, base: 'neutral', tone: overdue > 0 ? 'danger' : undefined },
      { label: '当月平均完成率', value: avgDone, icon: IconCircleCheckBig, base: 'success', pct: avgDoneN },
      { label: '当月平均饱和度', value: `${avgSat}%`, icon: IconGauge, base: 'info', pct: avgSat },
      { label: '超载人员（>100%）', value: String(overload), icon: IconTriangleAlert, base: 'neutral', tone: overload > 0 ? 'warning' : undefined },
      { label: '低负荷人员（<50%）', value: String(low), icon: IconBatteryLow, base: 'neutral' },
    ]
  }, [])

  const post = filter.post ?? []
  const title = filter.title ?? []
  // 每个维度单独的 value，避免 FilterMenu 在防抖期间被父级重渲染重置草稿
  const values = useMemo(() => Object.fromEntries(FILTERS.map(({ key }) => [key, { [key]: filter[key] ?? [] }])) as Record<string, FilterValue>, [filter])
  const list = useMemo(() => queryPeople(people, { q, post, title, field, desc }), [q, filter, field, desc])
  // 搜索 / 筛选 / 排序任何变化回到第 1 页
  useEffect(() => setPage(1), [q, filter, field, desc])
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const rows = list.slice((page - 1) * PAGE, page * PAGE)
  const filtered = !!q.trim() || post.length > 0 || title.length > 0
  const clear = () => (setQ(''), setFilter({})) // 排序保持
  const goPage = (n: number) => {
    setPage(n)
    // 翻页回到表格顶部
    window.requestAnimationFrame(() => top.current?.scrollIntoView({ block: 'start' }))
  }

  const columns: Column<Person>[] = [
    { key: 'name', title: '姓名', width: 'sm' },
    { key: 'post', title: '岗位 / 头衔', width: 'fill', render: (p) => `${p.post} · ${p.title}` },
    { key: 'project', title: '项目任务', width: 'sm', numeric: true },
    { key: 'daily', title: '日常任务', width: 'sm', numeric: true },
    { key: 'completion', title: '当月完成率', width: 'sm', numeric: true, render: (p) => (p.completion === null ? '—' : `${p.completion}%`) },
    { key: 'saturation', title: '当月饱和度', width: 'sm', numeric: true, render: (p) => `${p.saturation}%` },
    { key: 'release', title: '截止释放日', width: 'md', render: (p) => <span className="num">{p.release ?? '—'}</span> },
  ]

  return (
    <div className="rs">
      <div className="rp-kpis rs-kpis">
        {kpis.map((k) => (
          <div key={k.label} className={`rp-kpi rs-kpi ${k.tone ? `is-${k.tone}` : ''}`}>
            <span className={`rs-kpi__ico is-${k.tone ?? k.base}`}>
              <k.icon />
            </span>
            <div className="rs-kpi__body">
              <span className="rp-kpi__label">{k.label}</span>
              <span className="rp-kpi__value">
                <span className="rp-kpi__num">{k.value}</span>
              </span>
              {/* 进度轨只在文字列；值为 — 或 0% 时占位不可见，保证 8 张卡等高 */}
              {k.pct ? (
                <span className={`rs-kpi__track is-${k.base}`} role="progressbar" aria-label={k.label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.max(0, k.pct))}>
                  <span style={{ width: `${Math.min(100, Math.max(0, k.pct))}%` }} />
                </span>
              ) : (
                <span className="rs-kpi__track is-none" aria-hidden="true" />
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="bidding__bar rs-bar">
        <div className="bidding__search">
          <TextInput icon={<I.IconSearch />} placeholder="输入姓名搜索" aria-label="输入姓名搜索" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="bidding__filters">
          {FILTERS.map(({ key, label, icon, options }) => (
            <FilterMenu key={key} label={label} icon={icon} groups={[{ key, options }]} value={values[key]} onChange={(v) => setFilter((f) => ({ ...f, [key]: v[key] ?? [] }))} />
          ))}
          <TbDropdown
            label="排序"
            icon={<I.IconSort />}
            chevron={false}
            options={SORT_FIELDS}
            value={field}
            onChange={setField}
            options2={[...DIRS]}
            value2={desc ? '倒序' : '正序'}
            onChange2={(d) => setDesc(d === '倒序')}
          />
        </div>
        {filtered && (
          <Button variant="link" onClick={clear}>
            重置筛选
          </Button>
        )}
      </div>

      <div className="rs-tbl" ref={top}>
        {list.length === 0 ? (
          <div className="rs-empty">
            <EmptyState state="empty" emptyText="没有符合筛选条件的人员" />
            <Button variant="link" onClick={clear}>
              清空筛选
            </Button>
          </div>
        ) : (
          <Table
            columns={columns}
            rows={rows}
            rowKey={(p) => p.id}
            actions={(p) => (
              <Button
                variant="link"
                onClick={() => {
                  setActive(p)
                  dlg.show()
                }}
              >
                查看
              </Button>
            )}
          />
        )}
      </div>

      {list.length > 0 && (
        <div className="rs-pager">
          <span>
            共 <span className="num">{list.length}</span> 人 · 每页 <span className="num">{PAGE}</span> 条
          </span>
          {list.length > PAGE && <Pagination page={page} total={pages} onChange={goPage} />}
        </div>
      )}

      <PersonDialog ctl={dlg} person={active} />
    </div>
  )
}
