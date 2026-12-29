import { useEffect, useRef, useState } from 'react'
import { AgentFab } from '../../../ds/components/AgentPanel'
import { Button, IconButton } from '../../../ds/components/Button'
import { useOverlay } from '../../../ds/components/Dialog'
import { EmptyState } from '../../../ds/components/EmptyState'
import { Table, type Column } from '../../../ds/components/Table'
import { Status, Tag, type StatusTone } from '../../../ds/components/Tag'
import { TextArea } from '../../../ds/components/Textarea'
import { useToast } from '../../../ds/components/Toast'
import * as I from '../../../ds/lib/icons'
import { IconBlocks } from '../../../icons'
import { RD_MILESTONES, type RdProject, type RdStage } from '../../../data/rdProjects'
import { getDetail, issuedTasks, stageDoneCount, useRdStore, type RdTask, type StageInfo, type TaskStatus } from '../../../data/rdProjectDetail'
import { AgentMark, ModelPill } from '../../decision/DecisionPage'
import { ChangeDialog, RiskDialog } from './RdDialogs'
import { RdPending } from './RdPending'
import '../../decision/decision.css' // Agent 对话面板（dec-chat / msg / dec-composer）
import '../../tasks/tasks.css' // 头部卡沿用项目卡 .pcard 标题元素
import './rd-detail.css'

/*
 * 研发部 · 项目详情二级页（#/rd/projects/:id）。
 * 页面不滚动：左内容区独立滚动（头部卡 → 待确认横幅 → 页内选项卡 → 当前 tab）；右 360 Agent 对话（可收起为悬浮球）。
 * 顶栏操作区见 RdDetailActions；数据见 data/rdProjectDetail（详情页与顶栏共用 store）。
 */
type TabKey = 'tasks' | 'contract' | 'members' | 'risks' | 'files'
const TABS: { key: TabKey; label: string }[] = [
  { key: 'tasks', label: '里程碑与任务' },
  { key: 'contract', label: '合同与预算' },
  { key: 'members', label: '成员' },
  { key: 'risks', label: '风险与变更' },
  { key: 'files', label: '附件' },
]
const TASK_TONE: Record<TaskStatus, StatusTone> = { 进行中: 'info', 已完成: 'success', 未下发: 'neutral', 未开始: 'neutral' }
const STAGE_TONE: Record<StageInfo['status'], StatusTone> = { 已完成: 'success', 进行中: 'info', 未开始: 'neutral' }
const WIDE = '(min-width: 1400px)'
const dash = (v: string | number | null | undefined) => (v == null || v === '' ? '—' : String(v))
const hours = (n: number | null) => (n == null ? '—' : String(n))

/* ---------------- 头部项目卡（只读） ---------------- */
function HeadCard({ p }: { p: RdProject }) {
  return (
    <section className="rdh" aria-label="项目概要">
      <div className="rdh__main">
        <div className="pcard__name rdh__name">
          <span className="pcard__mark" aria-hidden="true">
            <IconBlocks />
          </span>
          <h2 className="pcard__title" title={p.name}>
            {p.name}
          </h2>
          <span className="pcard__tag">
            <Tag>{p.type}</Tag>
          </span>
          {p.source === '钉钉审批' && (
            <span className="pcard__tag is-info">
              <Tag>钉钉审批</Tag>
            </span>
          )}
        </div>
        <p className="rdh__meta">
          <span>
            编号 <span className="num">{p.code}</span>
          </span>
          <span>客户 {p.customer || '—'}</span>
          <span>项目经理 {p.pms.join('、') || '—'}</span>
        </p>
      </div>
      <div className="rdh__pct">
        <span className="rdh__pct-value">{p.progress}%</span>
        <span className="rdh__pct-label">整体进度</span>
      </div>
    </section>
  )
}

/* ---------------- 5.1 里程碑与任务：一张 on-canvas 分组表 ----------------
 * 仍用 ds Table（共用一套列头 / 固定列宽）。ds Table 没有组头行 / 跨列单元格 / 行级样式，
 * 这里把「阶段组头」「暂无任务」也作为表中的一行，由 rd-detail.css 的 :has() 规则让其铺满整行（见 DS-TODO 第 105 条）。 */
const OTHER = '__other'
type Group = { id: string; stage: StageInfo | null; no: number; name: string; tasks: RdTask[] }
type GRow = { id: string; kind: 'group'; g: Group; open: boolean } | { id: string; kind: 'task'; task: RdTask } | { id: string; kind: 'empty' }

function GroupHead({ g, open, onToggle }: { g: Group; open: boolean; onToggle: () => void }) {
  const s = g.stage
  // 内容顺序：展开箭头 → 序号 → 阶段名 → 状态 → 门禁 / 并行 → x/y 完成；右侧为组自己的计划 / 合同 / 实际摘要
  return (
    <button type="button" className="rdm-g" aria-expanded={open} onClick={onToggle}>
      <I.IconChevronRight className="rdm-g__chev" aria-hidden="true" />
      {s ? (
        <>
          <span className={`rdm__no num st-${STAGE_TONE[s.status]}`}>{s.status === '已完成' ? <I.IconCheck /> : g.no}</span>
          <span className="rdm__name">{s.name}</span>
          <Status tone={STAGE_TONE[s.status]}>{s.status}</Status>
          <span className="pcard__tag">
            <Tag>{s.gate === '并行' ? '并行' : '门禁 —'}</Tag>
          </span>
          <span className="pcard__tag">
            <Tag>
              <span className="num">{stageDoneCount(s)}</span> 完成
            </Tag>
          </span>
          <span className="rdm-g__sum">
            {(
              [
                ['计划', s.plan],
                ['合同', s.contract],
                ['实际', s.actual],
              ] as const
            ).map(([k, v]) => (
              <span key={k} className="rdm-g__sum-item">
                <span className="rdm-g__sum-k">{k}</span>
                <span className="rdm-g__sum-v num">{dash(v)}</span>
              </span>
            ))}
          </span>
        </>
      ) : (
        <span className="rdm__name">
          {g.name} · <span className="num">{g.tasks.length}</span> 个任务
        </span>
      )}
    </button>
  )
}

const dash0 = (t: RdTask) => (t.status === '未下发' ? '—' : `${hours(t.est)} / ${hours(t.actual)} h`)

function Milestones({ p }: { p: RdProject }) {
  const d = getDetail(p)
  // 只显示 8 个里程碑（节点计划仍按 11 阶段）；未归入里程碑放最后
  const stages = d.stages.filter((s) => RD_MILESTONES.includes(s.name))
  const groups: Group[] = [
    ...stages.map((s, i) => ({ id: s.name, stage: s, no: i + 1, name: s.name, tasks: s.tasks })),
    ...(d.unassigned.length ? [{ id: OTHER, stage: null, no: 0, name: '未归入里程碑', tasks: d.unassigned }] : []),
  ]
  const [closed, setClosed] = useState<Set<string>>(() => new Set()) // 默认全部展开
  // 下发任务后确保对应阶段展开
  useEffect(() => {
    if (!d.focus) return
    const f = d.focus
    d.focus = undefined
    setClosed((c) => {
      if (!c.has(f)) return c
      const n = new Set(c)
      n.delete(f)
      return n
    })
  })
  const toggle = (id: string) =>
    setClosed((c) => {
      const n = new Set(c)
      n.has(id) ? n.delete(id) : n.add(id)
      return n
    })
  const allClosed = groups.every((g) => closed.has(g.id))
  const rows: GRow[] = groups.flatMap((g): GRow[] => {
    const open = !closed.has(g.id)
    const head: GRow = { id: `g:${g.id}`, kind: 'group', g, open }
    if (!open) return [head]
    return g.tasks.length ? [head, ...g.tasks.map((t): GRow => ({ id: t.id, kind: 'task', task: t }))] : [head, { id: `e:${g.id}`, kind: 'empty' }]
  })
  const columns: Column<GRow>[] = [
    {
      key: 'name',
      title: '任务',
      width: 'fill',
      render: (r) => (r.kind === 'group' ? <GroupHead g={r.g} open={r.open} onToggle={() => toggle(r.g.id)} /> : r.kind === 'empty' ? <span className="rdm-empty">暂无任务</span> : <span className="rdm-task">{r.task.name}</span>),
    },
    { key: 'owner', title: '负责人', width: 'sm', className: 'rdm-sec', render: (r) => (r.kind === 'task' ? r.task.owner : null) },
    { key: 'plan', title: '计划', width: 'lg', className: 'rdm-sec', render: (r) => (r.kind === 'task' ? <span className="num">{`${dash(r.task.start)} ~ ${dash(r.task.end)}`}</span> : null) },
    { key: 'hours', title: '预估 / 实际', width: 'md', numeric: true, className: 'rdm-sec', render: (r) => (r.kind === 'task' ? dash0(r.task) : null) },
    { key: 'status', title: '状态', width: 'sm', render: (r) => (r.kind === 'task' ? <Status tone={TASK_TONE[r.task.status]}>{r.task.status}</Status> : null) },
  ]
  return (
    <div className="rd-sec">
      <div className="rd-sec__head">
        <h3 className="rd-sec__title">里程碑与任务</h3>
        <span className="rd-sec__sub num">
          {stages.length} 个里程碑 · 已下发 {issuedTasks(d).length} 个任务
        </span>
        <Button variant="link" className="rd-sec__action" onClick={() => setClosed(allClosed ? new Set() : new Set(groups.map((g) => g.id)))}>
          {allClosed ? '全部展开' : '全部收起'}
        </Button>
      </div>
      <div className="rdm-table">
        <Table columns={columns} rows={rows} rowKey={(r) => r.id} />
      </div>
    </div>
  )
}

/* ---------------- 5.2 合同与预算 ---------------- */
function ContractTab({ p }: { p: RdProject }) {
  const d = getDetail(p)
  const rows: [string, React.ReactNode][] = [
    ['合同金额', p.amount == null ? '—' : <span className="num">{p.amount} 万</span>],
    ['预算', p.budget == null ? '—' : <span className="num">{p.budget} 万</span>],
    ['已发生成本', d.cost == null ? <>— <span className="rd-dl__note">未填，不判定</span></> : <span className="num">{d.cost} 万</span>],
    ['人力预算', <>{d.laborBudget == null ? '—' : <span className="num">{d.laborBudget} 万</span>} · 人力费率 {d.laborRate == null ? '未设置' : <span className="num">{d.laborRate} 元/工时</span>}</>],
  ]
  return (
    <div className="rd-sec">
      <div className="rd-sec__head">
        <h3 className="rd-sec__title">合同与预算</h3>
      </div>
      <dl className="rd-dl">
        {rows.map(([k, v]) => (
          <div key={k} className="rd-dl__row">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

/* ---------------- 5.3 成员 ---------------- */
function MembersTab({ p }: { p: RdProject }) {
  const d = getDetail(p)
  return (
    <div className="rd-sec">
      <div className="rd-sec__head">
        <h3 className="rd-sec__title">项目成员</h3>
        <span className="rd-sec__sub num">{d.members.length} 人</span>
      </div>
      <Table
        columns={[
          { key: 'name', title: '姓名', width: 'md' },
          {
            key: 'post',
            title: '岗位',
            width: 'md',
            render: (m) => (
              <span className="rd-post">
                {m.post}
                {m.primary && (
                  <span className="pcard__tag is-info">
                    <Tag>主</Tag>
                  </span>
                )}
              </span>
            ),
          },
          { key: 'duty', title: '职责', width: 'fill' },
          { key: 'status', title: '状态', width: 'sm', render: (m) => <Status tone="success">{m.status}</Status> },
          { key: 'invest', title: '投入', width: 'sm', numeric: true, render: (m) => `${m.invest}%` },
        ]}
        rows={d.members}
        rowKey={(m) => `${m.post}-${m.name}`}
      />
    </div>
  )
}

/* ---------------- 5.4 风险与变更 ---------------- */
function RisksTab({ p }: { p: RdProject }) {
  const d = getDetail(p)
  const risk = useOverlay()
  const change = useOverlay()
  const open = d.risks.filter((r) => !r.resolved).length
  return (
    <>
      <div className="rd-sec">
        <div className="rd-sec__head">
          <h3 className="rd-sec__title">风险管理</h3>
          <span className="rd-sec__sub num">未解决 {open}</span>
          <Button className="rd-sec__action" icon={I.IconPlus} onClick={() => risk.show()}>
            登记风险
          </Button>
        </div>
        {d.risks.length ? (
          <Table
            columns={[
              { key: 'title', title: '标题', width: 'fill' },
              { key: 'type', title: '类型 · 等级', width: 'md', render: (r) => `${r.type} · ${r.level}` },
              { key: 'owner', title: '责任人', width: 'sm' },
              { key: 'due', title: '目标解决日', width: 'md', render: (r) => <span className="num">{dash(r.due)}</span> },
              { key: 'status', title: '状态', width: 'sm', render: (r) => <Status tone={r.resolved ? 'success' : 'warning'}>{r.resolved ? '已解决' : '未解决'}</Status> },
            ]}
            rows={d.risks}
            rowKey={(r) => r.id}
          />
        ) : (
          <EmptyState state="empty" emptyText="暂无风险" />
        )}
      </div>
      <div className="rd-sec">
        <div className="rd-sec__head">
          <h3 className="rd-sec__title">项目变更</h3>
          <Button className="rd-sec__action" icon={I.IconPlus} onClick={() => change.show()}>
            发起变更
          </Button>
        </div>
        {d.changes.length ? (
          <Table
            columns={[
              { key: 'type', title: '变更类型', width: 'md' },
              { key: 'content', title: '内容', width: 'fill' },
              { key: 'source', title: '变更来源', width: 'sm' },
              { key: 'date', title: '提交日期', width: 'md', render: (c) => <span className="num">{c.date}</span> },
              { key: 'status', title: '状态', width: 'sm', render: (c) => <Status tone="info">{c.status}</Status> },
            ]}
            rows={d.changes}
            rowKey={(c) => c.id}
          />
        ) : (
          <EmptyState state="empty" emptyText="暂无变更" />
        )}
      </div>
      <RiskDialog ctl={risk} p={p} />
      <ChangeDialog ctl={change} p={p} />
    </>
  )
}

/* ---------------- 5.5 附件 ---------------- */
function FilesTab({ p }: { p: RdProject }) {
  const toast = useToast()
  const d = getDetail(p)
  return (
    <div className="rd-sec">
      <div className="rd-sec__head">
        <h3 className="rd-sec__title">附件</h3>
      </div>
      <dl className="rd-dl">
        <div className="rd-dl__row">
          <dt>策划书</dt>
          <dd>{d.planDoc ?? <span className="rd-dl__note">未上传</span>}</dd>
        </div>
        <div className="rd-dl__row">
          <dt>文件目录</dt>
          <dd className="rd-dir">
            <span>{d.dir}</span>
            {d.dirReady && (
              <span className="pcard__tag is-success">
                <Tag>已就绪</Tag>
              </span>
            )}
            <Button variant="link" onClick={() => toast('已补建项目目录')}>
              补建目录
            </Button>
          </dd>
        </div>
      </dl>
      <p className="rd-note">由「项目策划」任务的产出（.docx）解析，完成任务后填入阶段计划与预算。</p>
    </div>
  )
}

/* ---------------- 右栏 Agent 对话（只读问答） ---------------- */
const EXAMPLES = ['总结当前进度', '有哪些任务还没下发？', '检查节点计划', '生成一条风险说明']
type Msg = { id: number; role: 'user' | 'agent'; text: string }
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms))

function answer(p: RdProject, q: string) {
  const d = getDetail(p)
  const issued = issuedTasks(d)
  const doing = issued.filter((t) => t.status !== '已完成').length
  const ms = d.stages.filter((s) => RD_MILESTONES.includes(s.name))
  const pend = d.pending
  const cur = ms.find((s) => s.status === '进行中')?.name
  const done = ms.filter((s) => s.status === '已完成').length
  const openRisks = d.risks.filter((r) => !r.resolved).length
  if (q.includes('没下发')) {
    const rest = d.stages.flatMap((s) => s.tasks.filter((t) => t.status === '未下发').map((t) => `${s.name} · ${t.name}`))
    return rest.length ? `还有 ${rest.length} 个任务未下发：${rest.slice(0, 6).join('；')}${rest.length > 6 ? ' 等' : ''}。可在顶栏「下发任务」中逐个下发。` : '所有任务都已下发。'
  }
  if (q.includes('节点计划')) {
    const empty = d.stages.filter((s) => s.status !== '已完成' && !s.plan).length
    return empty ? `${empty} 个未完成阶段还没有填写计划完成日，合同要求完成日也均为空。建议先在「填写节点计划」中补齐，便于跟踪延期。` : '各阶段计划完成日已填写，暂未发现早于合同要求的冲突。'
  }
  if (q.includes('风险')) return `建议登记：「${cur ?? '当前阶段'}」产出物依赖项目策划书，若策划书延期提交，后续阶段计划与预算无法确定。等级 中，责任人 ${p.pms[0] ?? '项目经理'}，应对措施：明确策划书提交日并每周跟踪。`
  return `整体进度 ${p.progress}%：${ms.length} 个里程碑${done ? `已完成 ${done} 个` : '均未完成'}${cur ? `，当前「${cur}」进行中` : ''}；已下发 ${issued.length} 个任务（在办 ${doing} / 已完成 ${issued.length - doing}），未关闭风险 ${openRisks} 项${pend.length ? `；有 ${pend.length} 项待确认的${pend.map((x) => x.kind).join('、')}` : ''}。`
}

function Chat({ p, onCollapse }: { p: RdProject; onCollapse: () => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const seq = useRef(0)
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight })
  }, [msgs, busy])
  const send = async (raw: string) => {
    const t = raw.trim()
    if (!t || busy) return
    setText('')
    setMsgs((m) => [...m, { id: ++seq.current, role: 'user', text: t }])
    setBusy(true)
    await wait(900)
    setBusy(false)
    setMsgs((m) => [...m, { id: ++seq.current, role: 'agent', text: answer(p, t) }])
  }
  return (
    <aside className="dec-chat rd-chat" aria-label="Agent 对话">
      <div className="dec-chat__head">
        <AgentMark />
        <div className="rd-chat__titles">
          <h3 className="dec-chat__title">Agent 对话</h3>
          <span className="rd-chat__sub">研发项目助手</span>
        </div>
        <IconButton icon={I.IconSidebarCollapse} label="收起对话" size="row" onClick={onCollapse} />
      </div>
      <div className="dec-chat__body" ref={body} aria-live="polite">
        {!msgs.length && !busy ? (
          <>
            <div className="dec-chat__empty">
              <AgentMark size="lg" />
              <p className="dec-chat__hint">我可以帮你读这个项目的进度、任务、节点计划和风险。</p>
            </div>
            <div className="dec-chat__examples">
              {EXAMPLES.map((t) => (
                <button key={t} type="button" className="dec-example" onClick={() => send(t)}>
                  {t}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="msgs">
            {msgs.map((m) =>
              m.role === 'user' ? (
                <div key={m.id} className="msg msg--user">
                  {m.text}
                </div>
              ) : (
                <div key={m.id} className="msg msg--agent">
                  <AgentMark size="sm" />
                  <div className="msg__content">
                    <p className="msg__text">{m.text}</p>
                  </div>
                </div>
              ),
            )}
            {busy && (
              <div className="msg msg--agent">
                <AgentMark size="sm" />
                <span className="msg__thinking" role="status">
                  思考中
                  <span className="dots" aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </span>
                </span>
              </div>
            )}
          </div>
        )}
      </div>
      <div className="dec-chat__foot">
        <div className="dec-composer">
          <TextArea
            rows={2}
            placeholder="例：有哪些任务还没下发？"
            aria-label="输入问题"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send(text)
              }
            }}
          />
          <div className="dec-composer__bar">
            <ModelPill />
            <button type="button" className="dec-send" aria-label="发送" disabled={!text.trim() || busy} onClick={() => send(text)}>
              <I.IconChevronUp />
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}

/* ---------------- 页面 ---------------- */
export function RdProjectDetail({ p }: { p: RdProject }) {
  useRdStore()
  const [tab, setTab] = useState<TabKey>('tasks')
  const [collapsed, setCollapsed] = useState(() => !window.matchMedia(WIDE).matches)
  return (
    <div className="dec rdd">
      {/* 待确认卡组：通栏，跨左内容 + 右对话；无待确认项时整块不渲染 */}
      <RdPending p={p} />
      <div className={`rdd-body ${collapsed ? 'is-collapsed' : ''}`}>
        <div className="rdd-main">
          <HeadCard p={p} />
          <div className="tabs rdd-tabs" role="tablist" aria-label="项目详情">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
                {t.label}
              </button>
            ))}
          </div>
          <div className="rdd-panel" role="tabpanel">
            {tab === 'tasks' && <Milestones p={p} />}
            {tab === 'contract' && <ContractTab p={p} />}
            {tab === 'members' && <MembersTab p={p} />}
            {tab === 'risks' && <RisksTab p={p} />}
            {tab === 'files' && <FilesTab p={p} />}
          </div>
        </div>
        {!collapsed && <Chat p={p} onCollapse={() => setCollapsed(true)} />}
      </div>
      {collapsed && <AgentFab unread={0} onOpen={() => setCollapsed(false)} />}
    </div>
  )
}
