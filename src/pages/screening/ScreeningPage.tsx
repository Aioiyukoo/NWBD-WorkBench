import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '../../ds/components/Button'
import { AgentFab } from '../../ds/components/AgentPanel'
import { Dialog, useOverlay } from '../../ds/components/Dialog'
import { EmptyState } from '../../ds/components/EmptyState'
import { Select } from '../../ds/components/Select'
import { Table } from '../../ds/components/Table'
import { Badge, Status, Tag } from '../../ds/components/Tag'
import { TextArea } from '../../ds/components/Textarea'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { findProject } from '../../data/tasks'
import { skillpack } from '../../data/skillpack'
import { screening as S, submittedScreening, type ListTab, type ScreenItem } from '../../data/screening'
import { AgentMark, ModelPill } from '../decision/DecisionPage'
import '../decision/decision.css' // 沿用编制决策的 Agent 对话面板样式（dec-chat / dec-composer / msg）
import './screening.css'

/*
 * 01 筛选报名阶段页（#/tasks/bidding/:id/stage/screening）。
 * 页面不滚动：左任务区（内容滚动 + 底部固定操作条）与右 360 Agent 对话各自滚动。
 * 对话里的「临时条件」只改本页组件状态（本轮生效），离开页面即恢复默认，不写回技能包与一级列表。
 */
const TABS: { key: ListTab; label: string }[] = [
  { key: 'keep', label: '保留' },
  { key: 'pending', label: '待定' },
  { key: 'drop', label: '剔除' },
]
const DUE_NOTE: Record<ScreenItem['tone'], string> = { danger: '，须优先', warning: '，请尽快', info: '' }
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms))
const MATERIALS = [...S.gen.common, ...S.gen.special]
/** 命中关键词：来自「招投标智能检索」技能包关键词配置；fixture 指定的按配置过滤，未指定的用项目名匹配配置 */
const hitKeywords = (p: ScreenItem) => (p.hits ? p.hits.filter((k) => skillpack.keywords.includes(k)) : skillpack.keywords.filter((k) => p.name.includes(k)))

/* ---------------- 检索 Agent 条（左区顶部通栏） ---------------- */
function SearchBar({ rerun, locked }: { rerun: boolean; locked: boolean }) {
  const toast = useToast()
  const [running, setRunning] = useState(false)
  const run = async () => {
    setRunning(true)
    await wait(1500)
    setRunning(false)
    toast('检索完成') // 演示：列表不变
  }
  return (
    <section className="sc-card sc-search">
      <header className="sc-card__head">
        <h3 className="sc-h">检索 Agent</h3>
        <Tag>{S.search.skill}</Tag>
        <span className="sc-card__extra">
          <Button variant="ghost" icon={I.IconRefresh} loading={running} disabled={running || locked} onClick={run}>
            {running ? '运行中…' : '立即执行一次'}
          </Button>
        </span>
      </header>
      <div className="sc-status">
        <Status tone="info">技能包运行中</Status>
        <span className="num">{rerun ? S.search.rerunStats : S.search.stats}</span>
        {rerun && <span className="sc-status__temp">本轮临时条件已生效</span>}
        <span className="sc-status__end num">{S.search.deadline}</span>
      </div>
    </section>
  )
}

/* ---------------- 项目列表（左列，独立滚动；↑↓ 切换） ---------------- */
function ListPane({ lists, tab, onTab, selected, onSelect }: { lists: Record<ListTab, ScreenItem[]>; tab: ListTab; onTab: (t: ListTab) => void; selected: string | null; onSelect: (c: string) => void }) {
  const ref = useRef<HTMLUListElement>(null)
  const rows = lists[tab]
  // 选中项自动滚动到可见
  useEffect(() => {
    ref.current?.querySelector('.is-selected')?.scrollIntoView({ block: 'nearest' })
  }, [selected, tab])
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    e.preventDefault()
    const i = rows.findIndex((r) => r.code === selected)
    const next = rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))]
    if (next) {
      onSelect(next.code)
      ref.current?.querySelector<HTMLButtonElement>(`[data-code="${next.code}"]`)?.focus()
    }
  }
  return (
    <section className="sc-listpane" aria-label="项目列表">
      <div className="sc-list-head">
        <div className="tabs tabs--bare sc-tabs" role="tablist" aria-label="项目列表分组">
          {TABS.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => onTab(t.key)}>
              {t.label}
              <span className="num">{lists[t.key].length}</span>
            </button>
          ))}
        </div>
      </div>
      {rows.length ? (
        <ul className="sc-list" ref={ref} onKeyDown={onKey}>
          {rows.map((p) => (
            <li key={p.code}>
              <button type="button" data-code={p.code} className={`sc-item ${selected === p.code ? 'is-selected' : ''}`} aria-pressed={selected === p.code} onClick={() => onSelect(p.code)}>
                {/* ① 项目名（单行省略 + title）+ 紧迫标签 */}
                <span className="sc-item__row">
                  <span className="sc-item__name" title={p.name}>
                    {p.name}
                  </span>
                  <Status tone={p.tone}>{p.due}</Status>
                </span>
                {/* ② 编号 · 采购单位 */}
                <span className="sc-item__sub">
                  <span className="num">{p.code}</span> · {p.buyer}
                </span>
                {/* ③ 预算 / 报名截止 两列；截止按紧迫度着色 */}
                <span className="sc-item__stats">
                  <span className="sc-item__stat">
                    <span className="sc-item__label">预算</span>
                    <span className="sc-item__value num">{p.budget} 万元</span>
                  </span>
                  <span className="sc-item__stat">
                    <span className="sc-item__label">报名截止</span>
                    <span className={`sc-item__value num sc-due--${p.tone}`}>{p.deadline}</span>
                  </span>
                </span>
                {/* ④ 平台标签 + 阶段 */}
                <span className="sc-item__foot">
                  <span className={`sc-item__progress sc-progress--${tab}`}>{p.progress}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="sc-list sc-list--empty">
          <EmptyState state="empty" emptyText="暂无项目" />
        </div>
      )}
    </section>
  )
}

/* ---------------- 项目详情 ---------------- */
function DetailCard({ item }: { item: ScreenItem }) {
  const toast = useToast()
  const main = item.code === S.projectCode
  const c = main ? S.detail.conf : { code: '公告首页 98%', buyer: '公告首页 98%', budget: '公告正文 96%', time: '公告正文 97%', qual: '公告正文 93%', scope: '公告正文 92%' }
  const rows: [string, React.ReactNode, string][] = [
    ['项目编号', <span className="num">{item.code}</span>, c.code],
    ['采购单位', item.buyer, c.buyer],
    ['预算金额', <span className="num">{Number(item.budget).toFixed(2)} 万元</span>, c.budget],
    ['报名时间', <span className="num">{item.open} → 2026-{item.deadline}</span>, c.time],
    ['资质要求', S.detail.qual, c.qual],
    ['需求范围', item.scope, c.scope],
  ]
  return (
    <>
      {/* 标题行 + 项目名 / 标签：作为详情区直接子级，滚动时整段 sticky 顶部（卡片上半部） */}
      <div className="sc-detail__sticky">
      {/* 项目名作为卡片标题（16/600）；命中关键词取自技能包关键词配置 */}
      <header className="sc-card__head">
        <h3 className="sc-title__name">{item.name}</h3>
        <span className="sc-card__extra">
          <Button variant="link" icon={I.IconExternal} onClick={() => toast('原文链接将在接入数据后打开')}>
            打开原文
          </Button>
        </span>
      </header>
      <div className="sc-title">
        <Badge tone="success">初筛保留</Badge>
        <Tag>{item.platform}</Tag>
        {hitKeywords(item).map((k) => (
          <Badge key={k} tone="info">
            {k}
          </Badge>
        ))}
      </div>
      </div>
      <section className="sc-card sc-detail">
      <p className={`sc-callout st-${item.tone}`}>
        <I.IconWarning aria-hidden="true" />
        <span>
          报名截止 <span className="num">{item.deadline}</span>
        </span>
        <span className="sc-callout__note">
          {item.due}
          {DUE_NOTE[item.tone]}
        </span>
      </p>
      <dl className="sc-fields">
        {rows.map(([k, v, src]) => (
          <div key={k} className="sc-field">
            <dt>{k}</dt>
            <dd>{v}</dd>
            <span className="sc-field__src num">{src}</span>
          </div>
        ))}
      </dl>
    </section>
    </>
  )
}

/* ---------------- 报名生成 Agent ---------------- */
function MatGroup({ title, items }: { title: string; items: { name: string; desc: string; ok: boolean }[] }) {
  return (
    <div className="sc-mats">
      <h4 className="sc-sub">{title}</h4>
      <ul>
        {items.map((m) => (
          <li key={m.name} className={`sc-mat ${m.ok ? 'st-success' : 'st-warning'}`}>
            <span className="sc-mat__dot" aria-hidden="true" />
            <span className="sc-mat__text">
              <span className="sc-mat__name">{m.name}</span>
              <span className="sc-mat__desc num">{m.desc}</span>
            </span>
            <Status tone={m.ok ? 'success' : 'warning'}>{m.ok ? '已生成' : '待补'}</Status>
          </li>
        ))}
      </ul>
    </div>
  )
}
function GenCard() {
  const G = S.gen
  const src = useOverlay()
  return (
    <section className="sc-card">
      <header className="sc-card__head">
        <h3 className="sc-h">报名生成 Agent</h3>
        <Tag>{G.skill}</Tag>
        <span className="sc-card__extra">
          <Button variant="link" icon={I.IconFile} onClick={() => src.show()}>
            抓取来源
          </Button>
        </span>
      </header>
      <Dialog ctl={src} title="抓取来源">
        <ul className="sc-srclist">
          {G.sources.map((s) => (
            <li key={s}>
              <span className="sc-srclist__mark" aria-hidden="true">
                <I.IconFile />
              </span>
              <span className="num">{s}</span>
            </li>
          ))}
        </ul>
      </Dialog>
      <div className="sc-diff" role="note">
        <I.IconWarning aria-hidden="true" />
        <span>
          本项目格式差异 <span className="num">{G.diffs.length}</span> 项：
          {G.diffs.map((d, i) => (
            <span key={d} className="sc-diff__item">
              {'①②③④⑤'[i]} {d}
            </span>
          ))}
        </span>
      </div>
      <MatGroup title="通用资料（跨项目复用）" items={G.common} />
      <MatGroup title="特殊资料（本项目专属）" items={G.special} />
    </section>
  )
}

/* ---------------- 审核导出弹窗（Dialog doc = 880） ---------------- */
function ReviewDialog({ ctl, onPass }: { ctl: ReturnType<typeof useOverlay>; onPass: () => void }) {
  const toast = useToast()
  const [verdicts, setVerdicts] = useState<string[]>(() => MATERIALS.map(() => '通过'))
  useEffect(() => {
    if (ctl.open) setVerdicts(MATERIALS.map(() => '通过'))
  }, [ctl.open])
  const back = verdicts.filter((v) => v === '退回修改').length
  const rows = MATERIALS.map((m, i) => ({ ...m, i }))
  return (
    <Dialog
      ctl={ctl}
      variant="doc"
      title={
        // ds 信息弹窗不带右上角关闭；沿用封标要求弹窗做法，✕ 放在标题行内
        <span className="seal-head">
          <span>
            审核导出 · 报名资料 <span className="num">{MATERIALS.length}</span> 件
          </span>
          <IconButton icon={I.IconX} label="关闭" onClick={() => ctl.hide()} />
        </span>
      }
      footerExtra={
        <>
          <Button variant="ghost" disabled={!back} onClick={() => (toast(`已退回报名生成 Agent 重新生成 ${back} 项`), ctl.hide())}>
            退回修改
          </Button>
          <Button variant="secondary" icon={I.IconDownload} onClick={() => toast(`已导出报名资料包（${MATERIALS.length} 件）`)}>
            导出资料包（{MATERIALS.length} 件）
          </Button>
          {back ? (
            <span className="sc-gate" data-tip={`有 ${back} 项退回修改，无法通过`} tabIndex={0}>
              <Button variant="primary" disabled>
                审核通过（{MATERIALS.length} 件）
              </Button>
            </span>
          ) : (
            <Button variant="primary" onClick={() => (ctl.hide(), onPass())}>
              审核通过（{MATERIALS.length} 件）
            </Button>
          )}
        </>
      }
    >
      <div className="sc-review">
        <p className="sc-info">
          <I.IconInfo aria-hidden="true" />
          {S.review.info}
        </p>
        <Table
          rowKey={(r) => r.name}
          rows={rows}
          columns={[
            {
              key: 'name',
              title: '资料',
              width: 'xl',
              render: (r) => (
                <span className="sc-review__name">
                  <span className="num sc-review__no">{r.i + 1}</span>
                  {r.name}
                </span>
              ),
            },
            { key: 'desc', title: '关键点', width: 'fill', render: (r) => <span className="num">{r.desc}</span> },
            { key: 'st', title: '生成状态', width: 'sm', render: (r) => <Status tone={r.ok ? 'success' : 'warning'}>{r.ok ? '已生成' : '待补印'}</Status> },
            {
              key: 'v',
              title: '审核结论',
              width: 'md',
              render: (r) => (
                <Select size="compact" options={['通过', '退回修改']} value={verdicts[r.i]} aria-label={`${r.name} 审核结论`} onChange={(e) => setVerdicts((l) => l.map((x, j) => (j === r.i ? e.target.value : x)))} />
              ),
            },
          ]}
        />
      </div>
    </Dialog>
  )
}

/* ---------------- 右栏：Agent 对话（沿用编制决策样式；临时条件本轮生效） ---------------- */
type Msg = { id: number; role: 'user' | 'agent'; text: string }
/** 会话状态在页面层持有：对话栏与收起后的抽屉共用，切换不丢内容 */
function useChat(onRerun: () => void, locked: boolean) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const seq = useRef(0)
  const send = async (raw: string) => {
    const t = raw.trim()
    if (!t || busy || locked) return
    setText('')
    setMsgs((m) => [...m, { id: ++seq.current, role: 'user', text: t }])
    setBusy(true)
    await wait(1200)
    setBusy(false)
    setMsgs((m) => [...m, { id: ++seq.current, role: 'agent', text: S.rerunReply }])
    onRerun()
  }
  return { msgs, text, setText, busy, send, locked }
}
type ChatState = ReturnType<typeof useChat>
function Chat({ chat, onCollapse }: { chat: ChatState; onCollapse: () => void }) {
  const { msgs, text, setText, busy, send, locked } = chat
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight })
  }, [msgs, busy])
  return (
    <aside className="dec-chat sc-chat" aria-label="Agent 对话">
      <div className="dec-chat__head">
        <AgentMark />
        <h3 className="dec-chat__title">Agent 对话</h3>
        <IconButton icon={I.IconSidebarCollapse} label="收起对话" size="row" onClick={onCollapse} />
      </div>
      <div className="dec-chat__body" ref={body} aria-live="polite">
        {!msgs.length && !busy ? (
          <>
            <div className="dec-chat__empty">
              <AgentMark size="lg" />
              <h4 className="dec-chat__lead">想换个条件检索，直接告诉我</h4>
              <p className="dec-chat__hint">用自然语言追加临时条件，我会按条件重跑一次检索；离开页面即失效</p>
            </div>
            <div className="dec-chat__examples">
              {S.chatExamples.map((t) => (
                <button key={t} type="button" className="dec-example" disabled={locked} onClick={() => send(t)}>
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
            disabled={locked}
            placeholder="输入临时检索条件…"
            aria-label="输入临时检索条件"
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
            <button type="button" className="dec-send" aria-label="发送" disabled={!text.trim() || busy || locked} onClick={() => send(text)}>
              <I.IconChevronUp />
            </button>
          </div>
        </div>
      </div>
    </aside>
  )
}

/* ---------------- 页面 ---------------- */
const WIDE = '(min-width: 1400px)'
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches)
  useEffect(() => {
    const mq = window.matchMedia(WIDE)
    const on = () => setWide(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return wide
}

export function ScreeningPage({ projectId }: { projectId: string }) {
  const review = useOverlay()
  const wide = useWide()
  const [locked, setLocked] = useState(() => submittedScreening.has(projectId))
  const [tab, setTab] = useState<ListTab>('keep')
  const [rerun, setRerun] = useState(false)
  const [passed, setPassed] = useState(false)
  const chat = useChat(() => setRerun(true), locked)
  const lists: Record<ListTab, ScreenItem[]> = rerun ? { ...S.lists, keep: S.lists.keep.filter((p) => p.code !== S.rerunDropCode) } : S.lists
  const [selected, setSelected] = useState<string | null>(S.lists.keep[0].code)
  const item = lists[tab].find((p) => p.code === selected) ?? null
  const detail = useRef<HTMLDivElement>(null)

  // 当前选中项不在本 tab（切 tab / 重跑移除）→ 选该 tab 第一条；空 tab → 无选中
  useEffect(() => {
    if (!lists[tab].some((p) => p.code === selected)) setSelected(lists[tab][0]?.code ?? null)
  }, [tab, rerun])
  // 切换项目 → 详情区回顶
  useEffect(() => {
    detail.current?.scrollTo({ top: 0 })
  }, [selected])
  // 对话收起 / 展开（同编制决策）：视口 < 1400 默认收起为悬浮球，≥ 1400 默认展开；会话状态在页面层，收起不丢
  const [collapsed, setCollapsed] = useState(!wide)
  useEffect(() => setCollapsed(!wide), [wide])
  const agentCount = chat.msgs.filter((m) => m.role === 'agent').length
  const seen = useRef(0)
  if (!collapsed) seen.current = agentCount
  const unread = collapsed ? agentCount - seen.current : 0

  const submit = () => {
    // 本阶段置为已完成（写回演示数据），进入 02 编制决策
    const p = findProject(projectId)
    if (p) {
      p.stages[0].status = 'done'
      p.stages[0].outputs.forEach((o) => (o.done = true))
      if (p.stages[1].status === 'pending') p.stages[1].status = 'active'
    }
    submittedScreening.add(projectId)
    setLocked(true)
    window.location.hash = `/tasks/bidding/${projectId}/stage/decision`
  }

  return (
    <div className="dec sc">
      {S.warnings.length > 0 && (
        <div className="dec-warn" role="status">
          <I.IconWarning className="dec-warn__icon" aria-hidden="true" />
          <span className="dec-warn__title">
            本阶段预警 <span className="num">{S.warnings.length}</span> 项
          </span>
        </div>
      )}
      <div className={`sc-body ${collapsed ? 'is-narrow' : ''}`}>
        <div className="sc-left">
          {locked && (
            <p className="sc-done" role="status">
              <I.IconSuccess aria-hidden="true" />
              已提交报名
            </p>
          )}
          <fieldset className="sc-fs" disabled={locked}>
            <SearchBar rerun={rerun} locked={locked} />
            <div className="sc-split">
              <ListPane lists={lists} tab={tab} onTab={setTab} selected={selected} onSelect={setSelected} />
              <div className="sc-detailpane" ref={detail}>
                {item ? (
                  <>
                    <DetailCard item={item} />
                    <GenCard />
                    {/* 操作条：吸附在详情区底部，滚动时始终可见 */}
                <div className="sc-bar">
                  <div className="sc-bar__text">
                    <span className="sc-bar__title">
                      <I.IconSuccess aria-hidden="true" />
                      {S.bar.title}
                    </span>
                    {(passed || locked) && (
                      <span className="sc-bar__hint num">
                        审核通过 · {MATERIALS.length} / {MATERIALS.length}
                      </span>
                    )}
                  </div>
                  <Button variant="secondary" disabled={locked} onClick={() => review.show()}>
                    审核导出
                  </Button>
                  {passed && !locked ? (
                    <Button variant="primary" onClick={submit}>
                      提交报名
                    </Button>
                  ) : (
                    <span className="sc-gate" data-tip={locked ? '已提交报名' : '请先完成审核导出'} tabIndex={0}>
                      <Button variant="primary" disabled>
                        提交报名
                      </Button>
                    </span>
                  )}
                </div>
                  </>
                ) : (
                  <div className="sc-card sc-detail-empty">
                    <EmptyState state="empty" emptyText="请选择项目" />
                  </div>
                )}
              </div>
            </div>
          </fieldset>
        </div>
        {!collapsed && <Chat chat={chat} onCollapse={() => setCollapsed(true)} />}
      </div>
      {collapsed && (
        <>
          {/* 同编制决策：悬浮球机器人图标的炫彩流光描边 */}
          <svg className="fab-grad" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="fab-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="24" spreadMethod="reflect">
                <stop offset="0" className="fab-grad__s1" />
                <stop offset="0.35" className="fab-grad__s2" />
                <stop offset="0.7" className="fab-grad__s3" />
                <stop offset="1" className="fab-grad__s4" />
                {!window.matchMedia('(prefers-reduced-motion: reduce)').matches && <animateTransform attributeName="gradientTransform" type="translate" values="-24 -24; 24 24" dur="3s" repeatCount="indefinite" />}
              </linearGradient>
            </defs>
          </svg>
          <AgentFab unread={unread} onOpen={() => setCollapsed(false)} />
        </>
      )}
      <ReviewDialog ctl={review} onPass={() => setPassed(true)} />
    </div>
  )
}
