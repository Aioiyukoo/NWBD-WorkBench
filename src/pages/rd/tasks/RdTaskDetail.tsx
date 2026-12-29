import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '../../../ds/components/Button'
import { FormDialog, useOverlay, type OverlayCtl } from '../../../ds/components/Dialog'
import { DateInput } from '../../../ds/components/DatePicker'
import { EmptyState } from '../../../ds/components/EmptyState'
import { Field, InlineForm, TextInput } from '../../../ds/components/Input'
import { Select } from '../../../ds/components/Select'
import { Status, Tag } from '../../../ds/components/Tag'
import { TextArea } from '../../../ds/components/Textarea'
import { useToast } from '../../../ds/components/Toast'
import { TbButton } from '../../../ds/pages/shell/TopBar'
import * as I from '../../../ds/lib/icons'
import { IconArrowRight } from '../../../icons'
import { rdProjects } from '../../../data/rdProjects'
import { type RdTask, type TaskStatus } from '../../../data/rdTasks'
import { getTaskDetail, updateTask, useTaskRev, type SkillInput } from '../../../data/rdTaskDetail'
import { AgentMark, ModelPill } from '../../decision/DecisionPage'
import '../../decision/decision.css' // Agent 对话面板（dec-chat / msg / dec-composer）
import '../../tasks/tasks.css' // .pcard__tag
import '../../tasks/new-project.css' // 内嵌标签表单（.np-form / .np-row）
import './rd-task-detail.css'

/*
 * 研发部 · 任务详情二级页（#/rd/tasks/:id）。
 * 页面不滚动：左内容区独立滚动（头部摘要卡 → 下划线选项卡 → 当前 tab）；右 360 Agent 对话（常驻，无悬浮气泡）。
 * 顶栏右侧操作见 RdTaskActions（编辑 / 执行时间线 / 看项目）。
 */
type TabKey = 'run' | 'info' | 'out'
const TABS: { key: TabKey; label: string }[] = [
  { key: 'run', label: '执行' },
  { key: 'info', label: '任务信息' },
  { key: 'out', label: '产出' },
]
const STATUS_TONE: Record<TaskStatus, 'info' | 'neutral' | 'danger' | 'success'> = { 进行中: 'info', 待办: 'neutral', 已逾期: 'danger', 已完成: 'success' }
const PRIORITIES = ['P0', 'P1', 'P2', 'P3']
const dash = (v: string | number | null | undefined) => (v == null || v === '' ? '—' : String(v))
const planText = (t: RdTask, start: string | null) => (start || t.plan ? `${dash(start)} ~ ${dash(t.plan)}` : '—')
const diff = (t: RdTask) => (t.est - t.logged).toFixed(2)

/* ---------------- 顶栏右侧操作 ---------------- */
function EditDialog({ t, ctl }: { t: RdTask; ctl: OverlayCtl }) {
  const d = getTaskDetail(t)
  const init = () => ({ title: t.title, priority: t.priority, start: d.planStart ?? '', end: t.plan ?? '', est: String(t.est), desc: d.desc })
  const [f, setF] = useState(init)
  const [err, setErr] = useState<{ title?: string; est?: string; end?: string }>({})
  useEffect(() => {
    if (ctl.open) (setF(init()), setErr({}))
  }, [ctl.open]) // eslint-disable-line react-hooks/exhaustive-deps
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => (setF((x) => ({ ...x, [k]: v })), setErr((x) => ({ ...x, [k]: undefined })))
  const dirty = JSON.stringify(f) !== JSON.stringify(init())
  const submit = async () => {
    const e: typeof err = {}
    if (!f.title.trim()) e.title = '请填写任务标题'
    if (f.est.trim() && !/^\d+(\.\d{1,2})?$/.test(f.est.trim())) e.est = '预估工时须为数字，最多两位小数'
    if (f.start && f.end && f.start > f.end) e.end = '结束日期不能早于开始日期'
    setErr(e)
    if (Object.keys(e).length) return false
    updateTask(t.id, { title: f.title.trim(), priority: f.priority, planStart: f.start || null, plan: f.end || null, est: Number(f.est.trim() || 0), desc: f.desc.trim() })
    return true
  }
  return (
    <FormDialog ctl={ctl} size="md" dirty={dirty} title="编辑任务" submitText="保存" onSubmit={submit}>
      {() => (
        <InlineForm className="np-form">
          <Field labelPlacement="inline" label="任务标题" required htmlFor="et-title" error={err.title}>
            <TextInput id="et-title" value={f.title} error={!!err.title} onChange={(e) => set('title', e.target.value)} />
          </Field>
          <div className="np-row np-row--2">
            <Field labelPlacement="inline" label="优先级" htmlFor="et-pri">
              <Select id="et-pri" options={PRIORITIES} value={f.priority} aria-label="优先级" onChange={(e) => set('priority', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="预估工时" htmlFor="et-est" error={err.est}>
              <TextInput id="et-est" inputMode="decimal" value={f.est} error={!!err.est} onChange={(e) => set('est', e.target.value)} />
            </Field>
          </div>
          <div className="np-row np-row--2">
            <Field labelPlacement="inline" label="计划开始" htmlFor="et-start">
              <DateInput id="et-start" value={f.start} onChange={(e) => set('start', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="计划结束" htmlFor="et-end" error={err.end}>
              <DateInput id="et-end" value={f.end} error={!!err.end} onChange={(e) => set('end', e.target.value)} />
            </Field>
          </div>
          <Field labelPlacement="inline" label="任务描述" htmlFor="et-desc">
            <TextArea id="et-desc" rows={3} placeholder="选填" value={f.desc} onChange={(e) => set('desc', e.target.value)} />
          </Field>
        </InlineForm>
      )}
    </FormDialog>
  )
}

export function RdTaskActions({ t }: { t: RdTask }) {
  useTaskRev()
  const toast = useToast()
  const edit = useOverlay()
  const project = rdProjects.find((p) => p.name === t.project)
  return (
    <>
      <TbButton icon={<I.IconEdit />} onClick={() => edit.show()}>
        编辑
      </TbButton>
      <TbButton icon={<I.IconClock />} onClick={() => toast('执行时间线待建设')}>
        执行时间线
      </TbButton>
      <TbButton onClick={() => (project ? (window.location.hash = `/rd/projects/${project.id}`) : toast(`「${t.project}」项目详情待建设`))}>
        看项目 <IconArrowRight />
      </TbButton>
      <EditDialog t={t} ctl={edit} />
    </>
  )
}

/* ---------------- 头部摘要卡（只读，不放按钮） ---------------- */
function HeadCard({ t }: { t: RdTask }) {
  const d = getTaskDetail(t)
  return (
    <section className="rtd-head" aria-label="任务概要">
      <div className="rtd-head__title">
        <h2>{t.title}</h2>
        <span className={`pcard__tag is-${STATUS_TONE[t.status]}`}>
          <Tag>{t.status}</Tag>
        </span>
        <span className="pcard__tag is-warning">
          <Tag>{t.priority}</Tag>
        </span>
      </div>
      <div className="rtd-head__row">
        <span className="rtd-head__sub">
          {t.project} · {t.stage}
        </span>
        <span className="rtd-head__people">
          负责人 {d.owner} · 下发人 {d.assigner}
        </span>
      </div>
      <p className="rtd-head__meta">
        计划 <span className="num">{planText(t, d.planStart)}</span> · 预估 <span className="num">{t.est}</span> h / 已记 <span className="num">{t.logged}</span> h
        {t.last && <> · 最后活动 {t.last}</>}
      </p>
    </section>
  )
}

/* ---------------- 执行 tab ---------------- */
function InputItem({ it, refEl }: { it: SkillInput; refEl?: (el: HTMLLIElement | null) => void }) {
  const pending = it.state === '待上传'
  return (
    <li ref={refEl} tabIndex={-1} className={`rtd-in ${pending ? 'is-pending' : ''}`}>
      <div className="rtd-in__head">
        <span className={`pcard__tag is-${pending ? 'warning' : 'success'}`}>
          <Tag>{it.state}</Tag>
        </span>
        <span className="rtd-in__name">{it.name}</span>
        {it.required && <span className="rtd-in__req">必填</span>}
        <span className="rtd-in__fmt">{it.formats}</span>
      </div>
      {it.file && (
        <p className="rtd-in__file">
          <I.IconFile /> 文件：{it.file}
        </p>
      )}
      <p className="rtd-in__note">说明：{it.note}</p>
    </li>
  )
}

function RunTab({ t }: { t: RdTask }) {
  const d = getTaskDetail(t)
  const pending = d.inputs.filter((i) => i.state === '待上传')
  const target = useRef<HTMLLIElement | null>(null)
  const locate = () => {
    target.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    target.current?.focus({ preventScroll: true })
  }
  return (
    <>
      {pending.length > 0 && (
        <div className="rtd-warn" role="status">
          <I.IconWarning className="rtd-warn__icon" aria-hidden="true" />
          <div className="rtd-warn__text">
            <b>
              等待补充输入 · <span className="num">{pending.length}</span> 项
            </b>
            <span>{pending.map((i) => `${i.name}（${i.formats}）待上传`).join('；')} · 由项目负责人上传</span>
          </div>
          <Button variant="link" onClick={locate}>
            去上传
          </Button>
        </div>
      )}
      <section className="rtd-panel" aria-label="任务执行">
        <div className="rtd-sec">
          <h3 className="rtd-sec__title">任务描述</h3>
          <p className="rtd-quiet">{d.desc || '未填写描述'}</p>
        </div>
        <div className="rtd-sec">
          <h3 className="rtd-sec__title">子任务</h3>
          <p className="rtd-quiet">还没有子任务。可以把自己要做的步骤拆在这里。</p>
        </div>
        <div className="rtd-sec">
          <div className="rtd-sec__head">
            <h3 className="rtd-sec__title">执行方式</h3>
            {d.mode !== '—' && <Status tone="info">{d.mode}</Status>}
          </div>
          {d.skill ? (
            <>
              <p className="rtd-line">
                当前状态：{d.runState} · 技能 <span className="rtd-code">{d.skill}</span>
              </p>
              <p className="rtd-quiet">执行者会按任务绑定的技能执行。等待任务负责人补充输入</p>
              <h4 className="rtd-sub">技能输入</h4>
              <ul className="rtd-ins">
                {d.inputs.map((it) => (
                  <InputItem key={it.id} it={it} refEl={it.state === '待上传' && it === pending[0] ? (el) => (target.current = el) : undefined} />
                ))}
              </ul>
            </>
          ) : (
            <p className="rtd-quiet">该任务未绑定执行技能。</p>
          )}
        </div>
      </section>
    </>
  )
}

/* ---------------- 任务信息 tab ---------------- */
function Group({ title, rows }: { title: string; rows: [string, React.ReactNode][] }) {
  return (
    <section className="rtd-group" aria-label={title}>
      <h3 className="rtd-sec__title">{title}</h3>
      <dl className="rtd-dl">
        {rows.map(([k, v]) => (
          <div key={k} className="rtd-dl__row">
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function InfoTab({ t }: { t: RdTask }) {
  const d = getTaskDetail(t)
  const toast = useToast()
  return (
    <div className="rtd-panel">
      <Group
        title="基本信息"
        rows={[
          ['状态', <Status tone={STATUS_TONE[t.status]}>{t.status}</Status>],
          ['优先级', t.priority],
          ['任务类型', d.type],
          ['执行次数', d.round ? `第 ${d.round} 次` : '—'],
          ['所属项目', t.project],
          ['阶段', t.stage],
          ['负责人', d.owner],
          ['下发人', d.assigner],
        ]}
      />
      <Group
        title="时间与工时"
        rows={[
          ['计划', <span className="num">{planText(t, d.planStart)}</span>],
          ['预估工时', <><span className="num">{t.est}</span> h</>],
          ['已记工时', <><span className="num">{t.logged}</span> h</>],
          [
            '工时差额',
            <span className="rtd-inline">
              <span className="num">{diff(t)}</span> h
              <Button variant="link" onClick={() => toast('工时明细待建设')}>
                明细
              </Button>
            </span>,
          ],
          ['最后活动', dash(t.last)],
          ['更新于', dash(d.updatedAt)],
        ]}
      />
      <Group
        title="执行配置"
        rows={[
          ['推荐环境', `平台 ${d.env.platform} / 模型 ${d.env.model}`],
          [
            '绑定技能',
            d.skill ? (
              <span className="rtd-inline">
                1 个：<span className="rtd-code">{d.skill}</span>
                <I.IconExternal className="rtd-ext" aria-label="外部链接" />
                <span className="pcard__tag">
                  <Tag>类型固定</Tag>
                </span>
              </span>
            ) : (
              '—'
            ),
          ],
        ]}
      />
    </div>
  )
}

function OutTab({ t }: { t: RdTask }) {
  const d = getTaskDetail(t)
  return (
    <section className="rtd-panel" aria-label="产出">
      {d.outputs.length ? (
        <ul className="rtd-ins">
          {d.outputs.map((o) => (
            <li key={o.id} className="rtd-in">
              <I.IconFile /> {o.name}
            </li>
          ))}
        </ul>
      ) : (
        <div className="rtd-out-empty">
          <EmptyState state="empty" emptyText="还没有已确认的产出。" />
        </div>
      )}
    </section>
  )
}

/* ---------------- 右栏 Agent 对话（只读问答，常驻 360） ---------------- */
const EXAMPLES = ['这个任务现在卡在哪？', '我还需要补充什么？', '总结这次执行', '帮我起草任务描述']
type Msg = { id: number; role: 'user' | 'agent'; text: string }
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms))

function answer(t: RdTask, q: string) {
  const d = getTaskDetail(t)
  const pend = d.inputs.filter((i) => i.state === '待上传')
  if (q.includes('起草') || q.includes('描述')) return `建议描述：在「${t.stage}」阶段完成「${t.title}」，产出可直接用于后续阶段；计划 ${planText(t, d.planStart)} 完成，预估 ${t.est} h。你可以在顶栏「编辑」中填入。`
  if (q.includes('总结')) return `「${t.title}」${d.round ? `第 ${d.round} 次` : ''}执行：当前${d.runState}，已提供 ${d.inputs.length - pend.length} 项输入，待补充 ${pend.length} 项；已记工时 ${t.logged} h / 预估 ${t.est} h。`
  if (q.includes('补充')) return pend.length ? `还需要补充 ${pend.length} 项：${pend.map((i) => `${i.name}（${i.formats}）`).join('、')}。` : '目前没有待补充的输入。'
  return pend.length ? `「${t.title}」${d.round ? `第 ${d.round} 次` : ''}执行正在等待补充输入：请上传《${pend[0].name}》${pend[0].formats}，上传后技能 ${d.skill} 会继续执行。` : `「${t.title}」目前没有阻塞项。`
}

function Chat({ t }: { t: RdTask }) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const seq = useRef(0)
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight })
  }, [msgs, busy])
  const send = async (raw: string) => {
    const q = raw.trim()
    if (!q || busy) return
    setText('')
    setMsgs((m) => [...m, { id: ++seq.current, role: 'user', text: q }])
    setBusy(true)
    await wait(900)
    setBusy(false)
    setMsgs((m) => [...m, { id: ++seq.current, role: 'agent', text: answer(t, q) }])
  }
  return (
    <aside className="dec-chat rtd-chat" aria-label="Agent 对话">
      <div className="dec-chat__head">
        <AgentMark />
        <div className="rtd-chat__titles">
          <h3 className="dec-chat__title">Agent 对话</h3>
          <span className="rtd-chat__sub">研发任务助手</span>
        </div>
      </div>
      <div className="dec-chat__body" ref={body} aria-live="polite">
        {!msgs.length && !busy ? (
          <>
            <div className="dec-chat__empty">
              <AgentMark size="lg" />
              <p className="dec-chat__hint">我可以帮你解读这个任务的执行状态、补充输入和产出。</p>
            </div>
            <div className="dec-chat__examples">
              {EXAMPLES.map((x) => (
                <button key={x} type="button" className="dec-example" onClick={() => send(x)}>
                  {x}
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
            placeholder="例：我还需要补充什么？"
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
export function RdTaskDetail({ t }: { t: RdTask }) {
  useTaskRev()
  const [tab, setTab] = useState<TabKey>('run')
  return (
    <div className="dec rtd">
      <div className="rtd-body">
        <div className="rtd-main">
          <HeadCard t={t} />
          <div className="tabs rtd-tabs" role="tablist" aria-label="任务详情">
            {TABS.map((x) => (
              <button key={x.key} type="button" role="tab" aria-selected={tab === x.key} onClick={() => setTab(x.key)}>
                {x.label}
              </button>
            ))}
          </div>
          <div className="rtd-content" role="tabpanel">
            {tab === 'run' && <RunTab t={t} />}
            {tab === 'info' && <InfoTab t={t} />}
            {tab === 'out' && <OutTab t={t} />}
          </div>
        </div>
        <Chat t={t} />
      </div>
    </div>
  )
}
