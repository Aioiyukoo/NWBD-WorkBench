import { useMemo, useState } from 'react'
import { Button } from '../../../ds/components/Button'
import { EmptyState } from '../../../ds/components/EmptyState'
import { TextInput } from '../../../ds/components/Input'
import { Tag } from '../../../ds/components/Tag'
import * as I from '../../../ds/lib/icons'
import { IconAlarmClock, IconInbox, IconLayoutList, IconLoaderCircle } from '../../../icons'
import { TASK_TABS, countOf, rdTasks, taskMatches, type RdTask, type TaskStatus, type TaskTab } from '../../../data/rdTasks'
import '../../reports/reports.css' // KPI 卡（.rp-kpis / .rp-kpi）
import '../../tasks/tasks.css' // 工具栏 / .pcard
import '../resources/rd-resources.css' // KPI 图标块（.rs-kpi）
import './rd-tasks.css'

/* 研发部 · 我的任务（一级页面）：KPI 4 卡 → 操作栏（左搜索 / 右状态选项卡）→ 任务卡片 2 列网格 */
const STATUS_TONE: Record<TaskStatus, 'info' | 'neutral' | 'danger' | 'success'> = { 进行中: 'info', 待办: 'neutral', 已逾期: 'danger', 已完成: 'success' }

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rt-card__field">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  )
}

function TaskCard({ t }: { t: RdTask }) {
  // 阶段与标题同名时第一行只显示所属项目
  const sub = t.stage === t.title ? t.project : `${t.project} · ${t.stage}`
  return (
    <li>
      <a className="pcard rt-card" href={`#/rd/tasks/${t.id}`}>
        <div className="rt-card__top">
          <p className="rt-card__sub" title={sub}>
            {sub}
          </p>
          <div className="rt-card__tags">
            <span className={`pcard__tag is-${STATUS_TONE[t.status]}`}>
              <Tag>{t.status}</Tag>
            </span>
            <span className="pcard__tag is-warning">
              <Tag>{t.priority}</Tag>
            </span>
          </div>
        </div>
        <div className="rt-card__titlerow">
          <h3 className="rt-card__title" title={t.title}>
            {t.title}
          </h3>
          {t.tags.map((x) => (
            <span key={x} className="pcard__tag is-success">
              <Tag>{x}</Tag>
            </span>
          ))}
        </div>
        <dl className="rt-card__foot">
          <Field label="计划">
            <span className="num">{t.plan ?? '—'}</span>
          </Field>
          <Field label="预估工时">
            <span className="num">{t.est}</span> h
          </Field>
          <Field label="已记工时">
            <span className="num">{t.logged}</span> h
          </Field>
          <Field label="最后活动">{t.last ?? '—'}</Field>
        </dl>
      </a>
    </li>
  )
}

export function RdTasksPage() {
  const [q, setQ] = useState('')
  const [tab, setTab] = useState<TaskTab>('全部')
  const overdue = countOf('已逾期')
  const kpis = [
    { label: '全部', value: countOf('全部'), icon: IconLayoutList, tone: 'info' },
    { label: '待办', value: countOf('待办'), icon: IconInbox, tone: 'neutral' },
    { label: '进行中', value: countOf('进行中'), icon: IconLoaderCircle, tone: 'info' },
    { label: '已逾期', value: overdue, icon: IconAlarmClock, tone: overdue > 0 ? 'danger' : 'neutral' },
  ]
  // 搜索与 tab 为 AND；tab 数字固定为全量计数
  const list = useMemo(() => rdTasks.filter((t) => (tab === '全部' || t.status === tab) && taskMatches(t, q)), [q, tab])

  return (
    <div className="rs">
      <div className="rp-kpis rs-kpis">
        {kpis.map((k) => (
          <div key={k.label} className={`rp-kpi rs-kpi ${k.tone === 'danger' ? 'is-danger' : ''}`}>
            <span className={`rs-kpi__ico is-${k.tone}`}>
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
          <TextInput icon={<I.IconSearch />} placeholder="搜索标题 / 项目 / 标签" aria-label="搜索标题 / 项目 / 标签" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="tabs rt-tabs" role="tablist" aria-label="任务状态">
          {TASK_TABS.map((k) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
              {k}
              <span className="num">{countOf(k)}</span>
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <div className="rt-empty">
          <EmptyState state="empty" emptyText="没有找到相关任务" />
          {q.trim() && (
            <Button variant="link" onClick={() => setQ('')}>
              清空搜索
            </Button>
          )}
        </div>
      ) : (
        <ul className="rt-grid">
          {list.map((t) => (
            <TaskCard key={t.id} t={t} />
          ))}
        </ul>
      )}
    </div>
  )
}
