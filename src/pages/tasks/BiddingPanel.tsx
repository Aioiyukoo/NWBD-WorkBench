import { useEffect, useMemo, useState } from 'react'
import { Button } from '../../ds/components/Button'
import { useOverlay } from '../../ds/components/Dialog'
import { EmptyState } from '../../ds/components/EmptyState'
import { TextInput } from '../../ds/components/Input'
import { Pagination } from '../../ds/components/Pagination'
import { TbDropdown } from '../../ds/pages/shell/TopBar'
import { FilterMenu, matchFilters, type FilterValue } from '../../components/FilterMenu'
import { Skeleton, showsLoading, useLoadingPhase } from '../../ds/components/Skeleton'
import { useToastNotice } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { currentStage, isCompleted, projects, type Project } from '../../data/tasks'
import { ProjectCard } from './ProjectCard'
import { ProjectDrawer } from './ProjectDrawer'
import { NewProjectDialog } from './NewProjectDialog'
import './new-project.css'
import { useNow } from './useNow'

// 两组（仅视觉分组）：组内 OR、组间 AND
const FILTER_GROUPS = [
  { key: 'stage', options: ['筛选报名中', '编制决策中', '投标确认中'] },
  { key: 'risk', options: ['有预警', '已逾期', '已完成'] },
]
// 两段式排序：上排序方式，下升序 / 降序
const SORT_BY = ['剩余时间', '最近更新'] as const
const SORT_DIR = ['升序', '降序'] as const
type SortBy = (typeof SORT_BY)[number]
type SortDir = (typeof SORT_DIR)[number]
const PAGE = 10

function matchStatus(p: Project, s: string, now: number) {
  const cur = currentStage(p).key
  switch (s) {
    case '筛选报名中':
      return !isCompleted(p) && cur === 'screening'
    case '编制决策中':
      return !isCompleted(p) && cur === 'decision'
    case '投标确认中':
      return !isCompleted(p) && cur === 'confirmation'
    case '有预警':
      return p.stages.some((x) => x.status === 'warning')
    case '已逾期':
      return !isCompleted(p) && (new Date(p.deadline).getTime() < now || p.stages.some((x) => x.status === 'overdue'))
    case '已完成':
      return isCompleted(p)
    default:
      return true
  }
}

export function BiddingPanel() {
  const now = useNow()
  const notice = useToastNotice()
  const [loading, setLoading] = useState(true)
  const phase = useLoadingPhase(loading)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<FilterValue>({})
  const [sortBy, setSortBy] = useState<SortBy>('剩余时间')
  const [sortDir, setSortDir] = useState<SortDir>('升序')
  const [page, setPage] = useState(1)
  const drawer = useOverlay('drawer')
  const create = useOverlay()
  const [rev, setRev] = useState(0) // 新建入库后刷新列表
  const [active, setActive] = useState<Project | null>(null)

  // 模拟首次加载（演示骨架阈值）
  useEffect(() => {
    const t = window.setTimeout(() => setLoading(false), 600)
    return () => window.clearTimeout(t)
  }, [])

  const list = useMemo(() => {
    const kw = q.trim().toLowerCase()
    const rows = projects.filter((p) => (!kw || p.name.toLowerCase().includes(kw) || p.code.toLowerCase().includes(kw)) && matchFilters(filter, (_g, o) => matchStatus(p, o, now)))
    // 剩余时间升序：进行中按截止升序，已逾期其次，已完成置底
    const rank = (p: Project) => (isCompleted(p) ? 2 : new Date(p.deadline).getTime() < now ? 1 : 0)
    // 剩余时间：进行中 / 已逾期 / 已完成分组不变，组内按截止时间升降；最近更新：按更新时间升降
    const sign = sortDir === '升序' ? 1 : -1
    return rows.sort((a, b) =>
      sortBy === '最近更新' ? sign * (+new Date(a.updatedAt) - +new Date(b.updatedAt)) : rank(a) - rank(b) || sign * (+new Date(a.deadline) - +new Date(b.deadline)),
    )
  }, [q, filter, sortBy, sortDir, now, rev])

  useEffect(() => setPage(1), [q, filter, sortBy, sortDir])
  const pages = Math.max(1, Math.ceil(list.length / PAGE))
  const rows = list.slice((page - 1) * PAGE, page * PAGE)

  const open = (p: Project) => {
    setActive(p)
    drawer.show()
  }

  return (
    <div className="bidding">
      <div className="bidding__bar">
        <div className="bidding__search">
          <TextInput icon={<I.IconSearch />} placeholder="搜索项目名称 / 编号" aria-label="搜索项目名称 / 编号" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="bidding__filters">
          <FilterMenu groups={FILTER_GROUPS} value={filter} onChange={setFilter} />
          <TbDropdown label="排序" icon={<I.IconSort />} chevron={false} options={[...SORT_BY]} value={sortBy} onChange={setSortBy} options2={[...SORT_DIR]} value2={sortDir} onChange2={setSortDir} />
        </div>
        <Button variant="primary" icon={I.IconPlus} onClick={() => create.show()}>
          新建项目
        </Button>
      </div>

      {loading ? (
        showsLoading(phase) && (
          <div className="bidding__list" aria-busy="true">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} variant="card" rows={2} />
            ))}
          </div>
        )
      ) : rows.length === 0 ? (
        <div className="filter-empty">
          <EmptyState state="empty" emptyText="没有符合条件的项目" />
          <Button variant="link" onClick={() => setFilter({})}>
            清空筛选
          </Button>
        </div>
      ) : (
        <>
          <div className="bidding__list gap-[12px_8px] gap-y-[12px]">
            {rows.map((p) => (
              <ProjectCard key={p.id} project={p} now={now} onOpen={() => open(p)} />
            ))}
          </div>
          {pages > 1 && (
            <div className="bidding__pager">
              <Pagination page={page} total={pages} onChange={setPage} />
            </div>
          )}
        </>
      )}
      <ProjectDrawer ctl={drawer} project={active} />
      <NewProjectDialog
        ctl={create}
        onCreated={(p) => {
          setRev((n) => n + 1)
          notice({ tone: 'success', text: `已入库，进入筛选报名 · ${p.code}` })
          // 等弹窗退出动效结束（ds 在退出后才释放浮层占位）再跳转，避免页面卸载导致占位未释放
          window.setTimeout(() => (window.location.hash = `/tasks/bidding/${p.id}/stage/screening`), 250)
        }}
      />
    </div>
  )
}
