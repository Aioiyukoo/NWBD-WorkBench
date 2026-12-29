import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../ds/components/Button'
import { useOverlay } from '../../../ds/components/Dialog'
import { EmptyState } from '../../../ds/components/EmptyState'
import { TextInput } from '../../../ds/components/Input'
import { FilterMenu, matchFilters, type FilterValue } from '../../../components/FilterMenu'
import { Status, Tag, type StatusTone } from '../../../ds/components/Tag'
import { useToast } from '../../../ds/components/Toast'
import * as I from '../../../ds/lib/icons'
import { IconBlocks } from '../../../icons'
import { Stepper, type StepItem } from '../../../components/ProjectStepper'
import { RD_PROJECT_TYPES, RD_RISKS, RD_SOURCES, RD_MILESTONES, RD_STATUSES, milestoneDone, rdProjects, type RdProject } from '../../../data/rdProjects'
import { RdNewProjectDialog } from './RdNewProjectDialog'
import '../../tasks/tasks.css'
import './rd-projects.css'

/*
 * 研发部 · 我的项目（一级页面，标题由外壳顶栏显示）。
 * 顶部工具行（搜索 + 筛选 + 新建）沿用市场部投标管理样式，实时过滤；卡片复用市场部 .pcard 外观（hover 品牌描边、整卡单一热区）。
 */
type FilterKey = 'type' | 'status' | 'risk' | 'source'
/** 四个筛选维度：与市场部同一 FilterMenu（左图标 + 维度名，勾选即时生效）；组内多选 OR、维度间 AND */
const FILTERS: { key: FilterKey; label: string; icon: typeof I.IconFilter; options: string[] }[] = [
  { key: 'type', label: '类型', icon: I.IconLayers, options: [...RD_PROJECT_TYPES] },
  { key: 'status', label: '状态', icon: I.IconClock, options: [...RD_STATUSES] },
  { key: 'risk', label: '风险标识', icon: I.IconWarning, options: [...RD_RISKS] },
  { key: 'source', label: '项目来源', icon: I.IconExternal, options: [...RD_SOURCES] },
]

function match(p: RdProject, kw: string, f: FilterValue) {
  const k = kw.trim().toLowerCase()
  return (!k || [p.name, p.code, p.customer].some((s) => s.toLowerCase().includes(k))) && matchFilters(f, (g, o) => p[g as FilterKey] === o)
}

/** 项目状态 → 语义色：未开始 / 已取消 中性，进行中 / 售后中 info，暂停中 warning，已结束 success */
const STATUS_TONE: Record<RdProject['status'], StatusTone> = {
  未开始: 'neutral',
  进行中: 'info',
  暂停中: 'warning',
  已结束: 'success',
  已取消: 'neutral',
  售后中: 'info',
}

/*
 * 研发项目卡：市场部投标卡 .pcard 的内容变体（同一外壳 / 标题行 / 下段浅底 + 右侧百分比暗印），
 * 阶段区复用市场部 Stepper 紧凑式静态节点（8 步）；卡片唯一热区为整卡。
 */
function RdProjectCard({ p, onOpen }: { p: RdProject; onOpen: () => void }) {
  // 卡片节点：8 个里程碑（已完成数由 11 阶段口径换算）
  const md = milestoneDone(p.stageDone)
  const steps: StepItem[] = RD_MILESTONES.map((name, i) => ({
    key: name,
    name,
    status: i < md ? 'done' : i === md ? 'active' : 'pending',
    current: i === md,
  }))
  const meta = [
    ['项目编号', p.code],
    ['客户', p.customer || '—'],
    ['项目经理', p.pms.join('、') || '—'],
    ['预算', p.budget == null ? '—' : `${p.budget}万元`],
  ] as const
  // 颜色只表达语义：在办 info / 已完成 success / 成员主文字 / 风险 0 中性、>0 danger
  const stats = [
    ['在办任务', p.doing, 'info'],
    ['已完成', p.done, 'success'],
    ['成员', p.members, 'plain'],
    ['未关闭风险', p.openRisks, p.openRisks > 0 ? 'danger' : 'muted'],
  ] as const
  // 悬浮翻面：离开延迟 100ms，避免在边界处来回抖动
  const [flipped, setFlipped] = useState(false)
  const leaveTimer = useRef(0)
  const enter = () => (window.clearTimeout(leaveTimer.current), setFlipped(true))
  const leave = () => (leaveTimer.current = window.setTimeout(() => setFlipped(false), 100))
  useEffect(() => () => window.clearTimeout(leaveTimer.current), [])
  return (
    <article
      className="pcard rd-card"
      role="button"
      tabIndex={0}
      aria-label={`${p.name}，打开详情`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onOpen()
        }
      }}
    >
      <div className="pcard__head rd-card__head">
        <div className="pcard__name">
          <span className="pcard__mark" aria-hidden="true">
            <IconBlocks />
          </span>
          <h3 className="pcard__title" title={p.name}>
            {p.name}
          </h3>
          {/* 类型 / 来源标签紧跟名称 */}
          <span className="pcard__tag">
            <Tag>{p.type}</Tag>
          </span>
          {p.source === '钉钉审批' && (
            <span className="pcard__tag is-info">
              <Tag>钉钉审批</Tag>
            </span>
          )}
        </div>
        <div className="pcard__info rd-card__info">
          <Status tone={STATUS_TONE[p.status]}>{p.status}</Status>
        </div>
      </div>
      {/* 副标题行：标签：值，字段间纵向短线分隔 */}
      <p className="rd-card__meta">
        {meta.map(([k, v]) => (
          <span key={k} className="rd-card__meta-item">
            {k}：<span className={k === '项目编号' ? 'num' : undefined}>{v}</span>
          </span>
        ))}
      </p>
      <div className="pcard__steps rd-card__steps">
        {/* 步骤区：悬浮翻面展示统计（正面 8 步 + 总进度暗印 / 背面四项统计，等高覆盖，不改卡片高度）；点击仍冒泡到整卡 */}
        <div className={`rd-card__flow ${flipped ? 'is-flipped' : ''}`} onMouseEnter={enter} onMouseLeave={leave}>
          <div className="rd-card__face rd-card__face--front">
            <Stepper variant="compact" steps={steps} label={`阶段进度：当前 ${RD_MILESTONES[md] ?? '已结项'}`} />
            {/* 整体进度：装饰性淡印（同市场部），随正面一起翻转 */}
            <div className="pcard__progress" aria-hidden="true">
              <span className="pcard__progress-value">{p.progress}%</span>
            </div>
          </div>
          <dl className="rd-card__face rd-card__face--back rd-card__stats" aria-label="项目统计">
            {stats.map(([k, v, tone]) => (
              <div key={k} className={`rd-card__stat is-${tone}`}>
                <dt className="rd-card__stat-label">{k}</dt>
                <dd className="rd-card__stat-value">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </article>
  )
}

export function RdProjectsPage() {
  const toast = useToast()
  const create = useOverlay()
  const [rev, setRev] = useState(0)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<FilterValue>({})
  // 每个维度单独的 value：仅 filter 变化时重建，避免 FilterMenu 在防抖期间被父级重渲染重置草稿
  const values = useMemo(() => Object.fromEntries(FILTERS.map(({ key }) => [key, { [key]: filter[key] ?? [] }])) as Record<FilterKey, FilterValue>, [filter])
  const list = useMemo(() => rdProjects.filter((p) => match(p, q, filter)), [q, filter, rev])
  const clear = () => (setQ(''), setFilter({}))
  const open = (p: RdProject) => (window.location.hash = `/rd/projects/${p.id}`)

  return (
    <div className="rd-projects">
      {/* 顶部工具行：与市场部「我的任务 · 投标管理」同一结构与样式 */}
      <div className="bidding__bar">
        <div className="bidding__search">
          <TextInput icon={<I.IconSearch />} placeholder="搜索项目名称 / 编号 / 客户" aria-label="搜索项目名称 / 编号 / 客户" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="bidding__filters">
          {FILTERS.map(({ key, label, icon, options }) => (
            <FilterMenu
              key={key}
              label={label}
              icon={icon}
              groups={[{ key, options }]}
              value={values[key]}
              onChange={(v) => setFilter((f) => ({ ...f, [key]: v[key] ?? [] }))}
            />
          ))}
        </div>
        <Button variant="primary" icon={I.IconPlus} onClick={() => create.show()}>
          新建项目
        </Button>
      </div>

      {list.length === 0 ? (
        <div className="filter-empty rd-projects__empty">
          <EmptyState state="empty" emptyText="没有符合条件的项目" />
          <Button variant="link" onClick={clear}>
            清空筛选
          </Button>
        </div>
      ) : (
        <div className="bidding__list">
          {list.map((p) => (
            <RdProjectCard key={p.id} p={p} onOpen={() => open(p)} />
          ))}
        </div>
      )}

      <RdNewProjectDialog
        ctl={create}
        onCreated={() => {
          setRev((n) => n + 1)
          toast('已创建项目')
        }}
      />
    </div>
  )
}
