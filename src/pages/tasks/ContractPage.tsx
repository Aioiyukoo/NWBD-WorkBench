import { useEffect, useRef, useState } from 'react'
import { AgentFab } from '../../ds/components/AgentPanel'
import { Button, IconButton } from '../../ds/components/Button'
import { FormDialog, useOverlay } from '../../ds/components/Dialog'
import { EmptyState } from '../../ds/components/EmptyState'
import { Field, InlineForm, TextInput } from '../../ds/components/Input'
import { SkeletonText } from '../../ds/components/Skeleton'
import { Table } from '../../ds/components/Table'
import { Badge, Status, Tag } from '../../ds/components/Tag'
import { TextArea } from '../../ds/components/Textarea'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { DIR, contractConfirm as C } from '../../data/contractConfirm'
import { AgentMark, ModelPill } from '../decision/DecisionPage'
import '../decision/decision.css' // 沿用编制决策的步骤轨道（dec-rail / dec-step）与 Agent 对话面板样式
import './contract-confirm.css'

/*
 * 04 合同确认二级页（#/tasks/contracts/:id）。
 * 页面不滚动：左任务区 = 步骤轨道 + 当前步骤内容（独立滚动）；右 360 Agent 对话（可收起为悬浮球，同筛选报名 / 编制决策）。
 * 合同正文预览内嵌在「合同模板选择与起草」卡片中；步骤底部为「在本地打开」与「审核通过并发起钉钉审批」。
 */
type StepKey = 'draft' | 'approve' | 'archive'
type StepState = 'done' | 'active' | 'pending'
const STEP_TONE: Record<StepState, string> = { done: 'st-success', active: 'st-info', pending: 'st-neutral' }
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms))

/* ---------------- 步骤轨道：沿用编制决策 dec-rail / dec-step ---------------- */
function Track({ steps, view, onView }: { steps: { key: StepKey; name: string; meta: string; state: StepState }[]; view: StepKey; onView: (k: StepKey) => void }) {
  return (
    <div className="dec-rail cc-rail">
      <div className="dec-rail__steps" role="tablist" aria-label="合同确认步骤">
        {steps.map((s, i) => (
          <div key={s.key} className="dec-rail__item">
            <button type="button" role="tab" aria-selected={view === s.key} className={`dec-step ${STEP_TONE[s.state]} is-${s.state} ${view === s.key ? 'is-view' : ''}`} onClick={() => onView(s.key)}>
              <span className="dec-step__row">
                <span className="dec-step__dot" aria-hidden="true">
                  {s.state === 'done' ? <I.IconCheck /> : <span className="num">{i + 1}</span>}
                </span>
                <span className="dec-step__text">
                  <span className="dec-step__name">{s.name}</span>
                  <span className="dec-step__meta num">{s.meta}</span>
                </span>
              </span>
            </button>
            {i < steps.length - 1 && (
              <span className={`dec-rail__link ${steps[i + 1].state === 'done' ? 'is-passed' : ''}`} aria-hidden="true">
                <I.IconChevronRight />
                <I.IconChevronRight />
                <I.IconChevronRight />
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

function CardHead({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="cc-card__head">
      <span className="cc-card__titles">
        <h3 className="cc-h">{title}</h3>
        {sub && <span className="cc-sub">{sub}</span>}
      </span>
      {children && <span className="cc-card__extra">{children}</span>}
    </header>
  )
}

/* ---------------- ① 合同起草 ---------------- */
type PartyA = typeof C.partyA
const PARTY_FIELDS: [keyof PartyA, string][] = [
  ['contact', '甲方对接人'],
  ['phone', '联系电话'],
  ['email', '电子邮箱'],
  ['address', '联系地址'],
]
function PartyACard() {
  const toast = useToast()
  const [info, setInfo] = useState<PartyA>(C.partyA)
  const [draft, setDraft] = useState<PartyA | null>(null)
  const [tried, setTried] = useState(false)
  const err = (k: keyof PartyA) => {
    if (!draft) return false
    const v = draft[k].trim()
    if (!v) return '必填项，请填写'
    if (k === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return '邮箱格式不正确，请检查 @ 与域名'
    if (k === 'phone' && !/\d{3,}/.test(v)) return '电话格式不正确，请填写至少一组号码'
    return false
  }
  const save = () => {
    setTried(true)
    if (PARTY_FIELDS.some(([k]) => err(k))) return
    setInfo(draft!)
    setDraft(null)
    setTried(false)
    toast('已保存甲方信息')
  }
  return (
    <section className="cc-card">
      <CardHead title="甲方信息">
        {!draft && (
          <Button variant="link" icon={I.IconEdit} onClick={() => setDraft(info)}>
            编辑
          </Button>
        )}
      </CardHead>
      {draft ? (
        <div className="cc-form">
          {PARTY_FIELDS.map(([k, label]) => (
            <Field key={k} label={label} required error={tried && err(k)}>
              <TextInput value={draft[k]} error={tried && !!err(k)} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} />
            </Field>
          ))}
          <div className="cc-form__foot">
            <Button variant="ghost" onClick={() => (setDraft(null), setTried(false))}>
              取消
            </Button>
            <Button variant="secondary" onClick={save}>
              保存
            </Button>
          </div>
        </div>
      ) : (
        <dl className="cc-kv cc-kv--4">
          {PARTY_FIELDS.map(([k, label]) => (
            <div key={k} className="cc-kv__row">
              <dt>{label}</dt>
              <dd className="num">{info[k]}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  )
}

type TplKey = (typeof C.templates)[number]['key']
function DraftStep({ tpl, onPick, file, onReplace, fill, version }: { tpl: TplKey; onPick: (k: TplKey) => void; file: string | null; onReplace: () => void; fill: 'busy' | 'done'; version: string }) {
  const tplName = C.templates.find((t) => t.key === tpl)!.name
  return (
    <>
      <section className="cc-card">
        <CardHead title="合同要素" />
        <dl className="cc-kv cc-kv--2">
          {C.elements.map(([k, v]) => (
            <div key={k} className="cc-kv__row">
              <dt>{k}</dt>
              <dd className="num">{v}</dd>
            </div>
          ))}
        </dl>
      </section>

      <PartyACard />

      <section className="cc-card">
        <CardHead title="合同模板选择与起草" />
        <div className="cc-tpls" role="radiogroup" aria-label="合同模板">
          {C.templates.map((t) => (
            <div key={t.key} className={`cc-tpl ${tpl === t.key ? 'is-selected' : ''}`}>
              <button type="button" role="radio" aria-checked={tpl === t.key} className="cc-tpl__hit" onClick={() => onPick(t.key)}>
                <span className="cc-tpl__name">
                  <span className="cc-radio" aria-hidden="true" />
                  {t.name}
                </span>
                <span className="cc-tpl__desc">{t.desc}</span>
                <span className="cc-tpl__src num">{t.src}</span>
              </button>
              {t.key === 'party' && file && (
                <span className="cc-tpl__file">
                  <I.IconFile aria-hidden="true" />
                  <span className="cc-tpl__fname">{file}</span>
                  <Button variant="link" onClick={onReplace}>
                    更换模板
                  </Button>
                </span>
              )}
            </div>
          ))}
        </div>
        {/* 合同正文预览（原审核预览抽屉内容）：随模板选择与智能体填写实时更新 */}
        <ContractPreview version={version} tplName={tplName} fill={fill} />
      </section>
    </>
  )
}

/* ---------------- ② 审批与修订 ---------------- */
function ApproveStep({ started }: { started: boolean }) {
  const toast = useToast()
  if (!started)
    return (
      <section className="cc-card cc-empty">
        <EmptyState state="empty" emptyText="尚未发起钉钉审批。请在「合同起草」步骤底部核对合同正文后点击「审核通过并发起钉钉审批」。" />
      </section>
    )
  return (
    <section className="cc-card">
      <CardHead title="钉钉合同审批意见">
        <span className="cc-sub num">HT-DD-2026-0233 · 实时同步</span>
      </CardHead>
      <div className="cc-round">
        <img className="cc-round__icon" src="/icons/DigDing.svg" alt="" aria-hidden="true" width={16} height={16} />
        <span className="num">当前第 1 轮 · 审批流转中 · 3 人已提交 · 6 条意见</span>
        <span className="cc-round__end">
          <Badge tone="info">审批中</Badge>
        </span>
      </div>
      <ol className="cc-ops">
        {C.opinions.map((o, i) => (
          <li key={o.at} className="cc-op">
            <div className="cc-op__head">
              <span className="num cc-op__no">{String(i + 1).padStart(2, '0')}</span>
              <span className="cc-op__node">前置会签</span>
              <span className="cc-op__dept">{o.dept}</span>
              <Status tone="success">采纳</Status>
              <span className="cc-op__at num">{o.at}</span>
            </div>
            <p className="cc-op__text">{o.text}</p>
            <p className="cc-op__ai">
              <AgentMark size="sm" />
              智能体处理：已修订 第 <span className="num">{o.clause}</span> 条
            </p>
          </li>
        ))}
      </ol>
    </section>
  )
}

/* ---------------- ③ 合同归档 ---------------- */
function ArchiveStep({ archived, onUpload }: { archived: boolean; onUpload: () => void }) {
  const toast = useToast()
  return (
    <section className="cc-card">
      <CardHead title="合同归档">
        <Badge tone={archived ? 'success' : 'warning'}>{archived ? '已归档' : '待盖章'}</Badge>
      </CardHead>
      {/* 合同类型 / 份数：内嵌标签只读字段 */}
      <InlineForm className="cc-archive">
        <Field labelPlacement="inline" label="合同类型" htmlFor="cc-arc-type">
          <TextInput id="cc-arc-type" value="销售合同" readOnly />
        </Field>
        <Field labelPlacement="inline" label="份数" htmlFor="cc-arc-copies">
          <TextInput id="cc-arc-copies" className="num" value="正本 2 / 副本 4" readOnly />
        </Field>
      </InlineForm>
      <div className="cc-server">
        <I.IconFolderClosed aria-hidden="true" />
        <span className="num cc-server__path">{DIR}</span>
        <Button variant="ghost" icon={I.IconFolderOpen} onClick={() => toast('服务器目录将在接入后打开')}>
          打开查看
        </Button>
      </div>
      <div className="cc-drop">
        <I.IconUpload className="cc-drop__icon" aria-hidden="true" />
        <span className="cc-drop__title">双方盖章后上传扫描件（PDF / 图片，支持多页）</span>
        <span className="cc-drop__hint">上传即写入服务器指定目录并置为只读；项目档案同步更新</span>
        <Button variant="secondary" icon={I.IconUpload} disabled={archived} onClick={() => (onUpload(), toast('已上传扫描件，合同确认节点完成'))}>
          上传扫描件
        </Button>
      </div>
    </section>
  )
}

/* ---------------- 合同正文预览（内嵌于模板卡片） ---------------- */
function ContractPreview({ version, tplName, fill }: { version: string; tplName: string; fill: 'busy' | 'done' }) {
  const toast = useToast()
  const meta: [string, string][] = [
    ['甲方', '陆军某部参谋部'],
    ['乙方', '陕西诺维北斗信息科技股份有限公司'],
    ['合同金额', '4,280,000.00 元'],
    ['履约工期', '165 日历天'],
    ['保存目录', DIR],
    ['最近修订', '11-20 10:26 · 合同专员 张静'],
  ]
  const busy = fill === 'busy'
  return (
    <div className="cc-pv" aria-busy={busy || undefined}>
      <div className="cc-pv__head">
        {/* 模板名随模板选择变化 */}
        <div className="cc-pv__titlerow">
          <h4 className="cc-pv__title">销售合同（{tplName}）</h4>
          <Button variant="link" icon={I.IconExternal} onClick={() => toast('本地打开将在接入后支持')}>
            在本地打开
          </Button>
        </div>
        <span className="cc-sub num">
          {C.name} · {C.code}
        </span>
        <span className="cc-pv__tags">
          <Tag>版本 {busy ? '生成中' : version}</Tag>
          {!busy && <Badge tone="success">已按对话意见修订 2 处</Badge>}
          <Tag>共 12 条 · 4 页</Tag>
          <Tag>销售合同</Tag>
        </span>
      </div>
      {/* 元信息单行显示，超出省略，悬停气泡显示完整 */}
      <dl className="cc-kv cc-kv--2 cc-kv--ellipsis">
        {meta.map(([k, v]) => (
          <div key={k} className="cc-kv__row">
            <dt>{k}</dt>
            <dd className="num" data-tip={v} tabIndex={0}>
              {v}
            </dd>
          </div>
        ))}
      </dl>
      <h4 className="cc-pv__sec">合同条款（自动填写结果）</h4>
      {/* 智能体填写 / 解析中：条款区为骨架，完成后显示填写结果 */}
      {busy ? (
        <div className="cc-pv__skel" role="status" aria-label="智能体填写中">
          <SkeletonText lines={6} />
        </div>
      ) : (
        <Table
          rowKey={(r) => r[0]}
          rows={C.clauses}
          columns={[
            { key: 'no', title: '条款', width: 'xs', render: (r) => r[0] },
            { key: 'name', title: '条款名称', width: 'md', render: (r) => r[1] },
            { key: 'body', title: '内容', width: 'fill', render: (r) => <span className="num">{r[2]}</span> },
            { key: 'st', title: '状态', width: 'sm', render: (r) => <Status tone={r[3] ? 'warning' : 'neutral'}>{r[3] ? '已修订' : '原填'}</Status> },
          ]}
        />
      )}
    </div>
  )
}

/* ---------------- 上传甲方模板弹窗（640） ---------------- */
function UploadDialog({ ctl, onDone }: { ctl: ReturnType<typeof useOverlay>; onDone: (name: string) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<string | null>(null)
  const [tried, setTried] = useState(false)
  useEffect(() => {
    if (ctl.open) (setFile(null), setTried(false))
  }, [ctl.open])
  return (
    <FormDialog
      ctl={ctl}
      size="md"
      title="上传甲方合同模板"
      dirty={false}
      submitText="上传完成并解析"
      onSubmit={async () => {
        setTried(true)
        if (!file) return false
        onDone(file)
        return true
      }}
    >
      {() => (
        <div className="cc-up">
          <p className="cc-info">
            <I.IconInfo aria-hidden="true" />
            上传甲方另行提供的合同文本（纸质件扫描或电子件）。上传后智能体自动解析条款结构、抽取关键要素，并与招标文件 / 投标文件承诺逐条比对差异。单文件 ≤ 50 MB。
          </p>
          <div
            className={`cc-drop ${tried && !file ? 'is-error' : ''}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const f = e.dataTransfer.files[0]
              if (f) setFile(f.name)
            }}
          >
            <I.IconUpload className="cc-drop__icon" aria-hidden="true" />
            <span className="cc-drop__title">拖拽甲方合同模板到此处，或点击选择文件</span>
            <span className="cc-drop__hint">PDF / DOC / DOCX / ZIP · 单个 ≤ 50 MB</span>
            <Button variant="secondary" icon={I.IconUpload} onClick={() => input.current?.click()}>
              选择文件
            </Button>
            <input ref={input} type="file" hidden accept=".pdf,.doc,.docx,.zip" onChange={(e) => (e.target.files?.[0] && setFile(e.target.files[0].name), (e.target.value = ''))} />
            {file && (
              <span className="cc-tpl__file">
                <I.IconFile aria-hidden="true" />
                <span className="cc-tpl__fname">{file}</span>
              </span>
            )}
            {tried && !file && <span className="cc-drop__err">未选择文件，请先选择甲方合同模板再解析</span>}
          </div>
          <div className="cc-parse">
            <span className="cc-sub">解析项</span>
            {['条款结构', '甲乙方', '金额', '工期', '付款', '验收', '违约', '知识产权'].map((t) => (
              <Tag key={t}>{t}</Tag>
            ))}
          </div>
        </div>
      )}
    </FormDialog>
  )
}

/* ---------------- 右栏 Agent 对话（同筛选报名：标题 + 收起，收起为悬浮球） ---------------- */
type Msg = { id: number; role: 'agent' | 'user'; text: string }
function Chat({ onCollapse, onRevise }: { onCollapse: () => void; onRevise: () => string }) {
  const [msgs, setMsgs] = useState<Msg[]>(() => C.chatPreset.map((m, i) => ({ id: i + 1, ...m })))
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const seq = useRef(C.chatPreset.length)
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
    await wait(1200)
    setBusy(false)
    const v = onRevise()
    setMsgs((m) => [...m, { id: ++seq.current, role: 'agent', text: `已修改：${t}。版本 ${v}；文件仍保存在初始目录 ${DIR}，未新建路径，历史版本按版本号留档可回溯。` }])
  }
  return (
    <aside className="dec-chat cc-chat" aria-label="Agent 对话">
      <div className="dec-chat__head">
        <AgentMark />
        <h3 className="dec-chat__title">Agent 对话</h3>
        <IconButton icon={I.IconSidebarCollapse} label="收起对话" size="row" onClick={onCollapse} />
      </div>
      <div className="dec-chat__body" ref={body} aria-live="polite">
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
      </div>
      <div className="dec-chat__foot">
        {/* 快捷指令：用户在本页发出第一条消息后消失（预置消息不算） */}
        {msgs.length <= C.chatPreset.length && (
          <div className="cc-quick">
            {C.chatQuick.map((q) => (
              <button key={q} type="button" className="dec-example cc-quick__item" disabled={busy} onClick={() => send(q)}>
                {q}
              </button>
            ))}
          </div>
        )}
        <div className="dec-composer">
          <TextArea
            rows={2}
            placeholder="例：第 4.1 条付款比例改为 3:3:4，预付附保函"
            aria-label="输入修改指令"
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
const WIDE = '(min-width: 1400px)'
export function ContractPage() {
  const toast = useToast()
  const upload = useOverlay()
  const [view, setView] = useState<StepKey>('draft')
  const [tpl, setTpl] = useState<TplKey>('party')
  const [file, setFile] = useState<string | null>('甲方合同模板.pdf')
  const [fill, setFill] = useState<'busy' | 'done'>('done')
  const [minor, setMinor] = useState(1) // V2.{minor}
  const [started, setStarted] = useState(false)
  const [archived, setArchived] = useState(false)
  const [collapsed, setCollapsed] = useState(() => !window.matchMedia(WIDE).matches)
  const main = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  const version = `V2.${minor}`
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    main.current?.scrollTo({ top: 0 })
  }, [view])

  // 重新自动填写：约 1.2s 后完成并递增版本号
  const refill = (msg?: string) => {
    setFill('busy')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      setFill('done')
      setMinor((m) => m + 1)
      if (msg) toast(msg)
    }, 1200)
  }
  const pick = (k: TplKey) => {
    if (k === tpl) return
    if (k === 'party' && !file) return upload.show()
    setTpl(k)
    refill('智能体已自动填写合同')
  }
  const onUploaded = (name: string) => {
    setFile(name)
    setTpl('party')
    refill('智能体已自动填写合同')
  }
  // 对话修订：版本号 +1，审核预览同步
  const revise = () => {
    const next = minor + 1
    setMinor(next)
    return `V2.${next}`
  }
  const start = () => {
    setStarted(true)
    setView('approve')
    toast('已发起钉钉审批（第 1 轮）')
  }

  const steps = [
    { key: 'draft' as const, name: '合同起草', meta: fill === 'busy' ? '填写中…' : `已完成 · ${version}`, state: (fill === 'done' ? 'done' : 'active') as StepState },
    { key: 'approve' as const, name: '审批与修订', meta: started ? '审批中 · 第 1 轮' : '待发起', state: (started ? 'active' : 'pending') as StepState },
    { key: 'archive' as const, name: '合同归档', meta: archived ? '已归档' : '待盖章', state: (archived ? 'done' : 'pending') as StepState },
  ]

  return (
    <div className="dec cc">
      {C.warnings.length > 0 && (
        <div className="dec-warn" role="status">
          <I.IconWarning className="dec-warn__icon" aria-hidden="true" />
          <span className="dec-warn__title">
            本阶段预警 <span className="num">{C.warnings.length}</span> 项
          </span>
        </div>
      )}
      <div className={`cc-body ${collapsed ? 'is-collapsed' : ''}`}>
        <div className="cc-left">
          <Track steps={steps} view={view} onView={setView} />
          <div className="cc-main" ref={main}>
            {view === 'draft' && <DraftStep tpl={tpl} onPick={pick} file={file} onReplace={() => upload.show()} fill={fill} version={version} />}
            {view === 'approve' && <ApproveStep started={started} />}
            {view === 'archive' && <ArchiveStep archived={archived} onUpload={() => setArchived(true)} />}
          </div>
          {/* 固定操作条：左区底部始终可见，随步骤切换；③ 合同归档无推进动作 */}
          {view === 'draft' && (
            <div className="cc-actionbar">
              <span className="cc-actionbar__text num">合同条款 {C.clauses.length} 条已审阅 · 版本 {fill === 'busy' ? '生成中' : version}</span>
              {started ? (
                <Button variant="primary" disabled>
                  已发起钉钉审批
                </Button>
              ) : (
                <Button variant="primary" disabled={fill === 'busy'} onClick={start}>
                  审核通过并发起钉钉审批
                </Button>
              )}
            </div>
          )}
          {view === 'approve' && started && (
            <div className="cc-actionbar">
              <span className="cc-actionbar__text num">{C.opinions.length} 条采纳意见已归集 · 第 1 轮审批中</span>
              <Button variant="primary" onClick={() => toast('已按审批意见生成修订稿')}>
                按审批意见生成修订稿
              </Button>
            </div>
          )}
        </div>
        {!collapsed && <Chat onCollapse={() => setCollapsed(true)} onRevise={revise} />}
      </div>
      {collapsed && <AgentFab unread={0} onOpen={() => setCollapsed(false)} />}
      <UploadDialog ctl={upload} onDone={onUploaded} />
    </div>
  )
}
