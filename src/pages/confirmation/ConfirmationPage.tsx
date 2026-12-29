import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { Button } from '../../ds/components/Button'
import { DateTimeInput } from '../../ds/components/DatePicker'
import { Field, NumberInput, TextInput } from '../../ds/components/Input'
import { Select } from '../../ds/components/Select'
import { SkeletonText, showsLoading, useLoadingPhase } from '../../ds/components/Skeleton'
import { Table } from '../../ds/components/Table'
import { Badge, Status } from '../../ds/components/Tag'
import { Upload } from '../../ds/components/Upload'
import { TextArea } from '../../ds/components/Textarea'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { TbButton } from '../../ds/pages/shell/TopBar'
import { confirmation as C } from '../../data/confirmation'
import './confirmation.css'

/*
 * 03 投标确认阶段页（#/tasks/bidding/:id/stage/confirmation）。
 * 无 Agent 对话；右栏为「开标现场须知」。页面不滚动：左任务区与右栏各自滚动。
 * 任务轨道：① 开标唱标 ② 投标结果 ③ 投标复盘 ④ 中标结果确认（始终显示；仅 ② 保存为「中标」后可进入）。
 */
type StepKey = 'opening' | 'result' | 'award' // 投标结果与投标复盘合为一个步骤

/* ---------------- 共享状态：顶栏「合同确认」按钮需要知道是否中标、通知书是否已上传 ---------------- */
let gate = { won: false, uploaded: false }
const gateSubs = new Set<() => void>()
const setGate = (g: Partial<typeof gate>) => {
  gate = { ...gate, ...g }
  gateSubs.forEach((f) => f())
}
const useGate = () =>
  useSyncExternalStore(
    (f) => (gateSubs.add(f), () => gateSubs.delete(f)),
    () => gate,
  )

/* 顶栏右侧：合同确认（主按钮）；只在上传中标通知书后可点，其他时候置灰 + tooltip */
export function ConfirmationActions() {
  const g = useGate()
  const ready = g.uploaded
  if (ready)
    return (
      <TbButton primary onClick={() => (window.location.hash = `/tasks/contracts/${C.contractId}`)}>
        合同确认
      </TbButton>
    )
  return (
    <span className="cf-gate" data-tip="请先上传中标通知书" tabIndex={0}>
      <TbButton primary disabled>
        合同确认
      </TbButton>
    </span>
  )
}
type Tone = 'neutral' | 'info' | 'success'
type Step = { key: StepKey; name: string; meta: string; state: 'done' | 'active' | 'pending'; disabled?: boolean }
const RESULTS = ['中标', '未中标', '废标', '流标']
type ResultForm = { result: string; winner: string; amount: string; time: string; note: string }
const EMPTY: ResultForm = { result: '', winner: '', amount: '', time: '', note: '' }

/* ---------------- 任务轨道：沿用编制决策页步骤条样式（dec-rail / dec-step，样式在 decision.css） ---------------- */
type StepState = 'done' | 'active' | 'pending'
const STEP_TONE: Record<StepState, string> = { done: 'st-success', active: 'st-info', pending: 'st-neutral' }
function Track({ steps, view, onView }: { steps: Step[]; view: StepKey; onView: (k: StepKey) => void }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const enabled = steps.filter((s) => !s.disabled)
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const cur = enabled.findIndex((s) => s.key === steps[i].key)
    const next = enabled[(cur + (e.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length]
    refs.current[steps.findIndex((s) => s.key === next.key)]?.focus()
    onView(next.key)
  }
  return (
    <div className="dec-rail dec-rail--equal cf-rail">
      <div className="dec-rail__steps" role="tablist" aria-label="任务">
        {steps.map((s, i) => (
          <div key={s.key} className="dec-rail__item">
            <button
              ref={(el) => {
                refs.current[i] = el
              }}
              type="button"
              role="tab"
              aria-selected={view === s.key}
              aria-controls="cf-panel"
              tabIndex={view === s.key ? 0 : -1}
              disabled={s.disabled}
              className={`dec-step ${STEP_TONE[s.state]} is-${s.state} ${view === s.key ? 'is-view' : ''}`}
              onClick={() => onView(s.key)}
              onKeyDown={(e) => onKey(e, i)}
            >
              <span className="dec-step__row">
                <span className="dec-step__dot" aria-hidden="true">
                  {s.state === 'done' ? <I.IconCheck /> : <span className="num">{i + 1}</span>}
                </span>
                <span className="dec-step__text">
                  <span className="dec-step__name">{s.name}</span>
                  <span className="dec-step__meta">
                    {s.state === 'active' && <span className="dec-step__live" aria-hidden="true" />}
                    {s.meta}
                  </span>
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

function CardHead({ title, tag, tone, children }: { title: string; tag: string; tone: Tone; children?: React.ReactNode }) {
  return (
    <header className="cf-card__head">
      <h3 className="cf-h">{title}</h3>
      <Badge tone={tone}>{tag}</Badge>
      {children && <span className="cf-card__extra">{children}</span>}
    </header>
  )
}

/* ---------------- ① 开标唱标 ---------------- */
type OpenState = 'idle' | 'recognizing' | 'done'
function OpeningStep({ files, state, onAdd, onRemove }: { files: string[]; state: OpenState; onAdd: (names: string[]) => void; onRemove: (n: string) => void }) {
  const toast = useToast()
  const phase = useLoadingPhase(state === 'recognizing')
  const tag = state === 'done' ? '已核算' : state === 'recognizing' ? '识别中…' : '待上传现场文件'
  return (
    <section className="cf-card">
      <CardHead title="开标唱标" tag={tag} tone={state === 'done' ? 'success' : state === 'recognizing' ? 'info' : 'neutral'} />
      <p className="cf-info">
        <I.IconInfo aria-hidden="true" />
        {C.priceRule}
      </p>
      {/* ds Upload（file-multiple）：上传框在顶、文件列表追加在尾；上传完成的文件同步给页面触发识别核算 */}
      <Upload
        variant="file-multiple"
        accept=".jpg,.jpeg,.png,.pdf"
        maxSize={20 * 1024 * 1024}
        max={20}
        title="上传开标现场文件"
        hint="唱标记录照片 · 开标一览表 · 评标价格表；JPG / PNG / PDF · 单个 ≤ 20 MB · 支持多文件"
        onChange={(items) => {
          const done = items.filter((x) => x.status === 'done').map((x) => x.name)
          const added = done.filter((n) => !files.includes(n))
          if (added.length) onAdd(added)
          files.filter((n) => !done.includes(n)).forEach(onRemove)
        }}
      />
      {state === 'recognizing' && showsLoading(phase) && (
        <div className="cf-result" aria-label="识别中" role="status">
          <div className="cf-skel">
            <SkeletonText lines={5} />
          </div>
          <div className="cf-skel">
            <SkeletonText lines={5} />
          </div>
        </div>
      )}
      {state === 'done' && (
        <>
          <div className="cf-result">
            <div className="cf-bids">
              <Table
                rowKey={(r) => r.supplier}
                rows={C.bids}
                columns={[
                  { key: 'supplier', title: '供应商', render: (r) => <span className={r.self ? 'cf-self-mark' : undefined}>{r.supplier}</span> },
                  { key: 'quote', title: '报价（万元）', numeric: true },
                  { key: 'score', title: '价格得分', numeric: true },
                  { key: 'rank', title: '排名' },
                ]}
              />
            </div>
            {/* 核算结论卡片：结论列表 + 底部等宽「保存记录」 */}
            <div className="cf-concl">
              <dl className="cf-kv">
                <dt className="cf-concl__title">核算结论</dt>
                {C.conclusion.map((c) => (
                  <div key={c.label} className="cf-kv__row">
                    <dt>{c.label}</dt>
                    <dd className="num">{c.value}</dd>
                  </div>
                ))}
              </dl>
              <Button variant="secondary" className="cf-concl__save" onClick={() => toast('已保存核算记录')}>
                保存记录
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  )
}

/* ---------------- ② 投标结果（行内编辑） ---------------- */
function ResultStep({ saved, editing, onEdit, onCancel, onSave }: { saved: ResultForm | null; editing: boolean; onEdit: () => void; onCancel: () => void; onSave: (f: ResultForm) => void }) {
  const [f, setF] = useState<ResultForm>(saved ?? EMPTY)
  useEffect(() => {
    if (editing) setF(saved ?? EMPTY)
  }, [editing, saved])
  const set = (k: keyof ResultForm, v: string) => setF((x) => ({ ...x, [k]: v }))
  const tag = saved && !editing ? '已填写' : editing ? '填写中' : '待填写'
  const rows: [string, string][] = [
    ['宣布结果', saved?.result || '—'],
    ['中标单位', saved?.winner || '—'],
    ['中标金额（万元）', saved?.amount || '—'],
    ['宣布时间', saved?.time ? saved.time.replace('T', ' ') : '—'],
    ['现场备注', saved?.note || '—'],
  ]
  const lost = saved && saved.result !== '中标' && !editing
  return (
    <section className="cf-card">
      <CardHead title="投标结果" tag={tag} tone={tag === '已填写' ? 'success' : tag === '填写中' ? 'info' : 'neutral'}>
        {!editing && (
          <Button variant="secondary" icon={I.IconEdit} onClick={onEdit}>
            {saved ? '编辑' : '填写'}
          </Button>
        )}
      </CardHead>
      {editing ? (
        <div className="cf-form">
          <Field label="宣布结果" required>
            <Select
              options={RESULTS}
              value={f.result}
              placeholder="请选择"
              aria-label="宣布结果"
              onChange={(e) => {
                const v = e.target.value
                // 选「中标」自动填本公司（可改）
                setF((x) => ({ ...x, result: v, winner: v === '中标' && !x.winner ? C.company : x.winner }))
              }}
            />
          </Field>
          <Field label="中标单位">
            <TextInput value={f.winner} placeholder="输入中标单位" onChange={(e) => set('winner', e.target.value)} />
          </Field>
          <Field label="中标金额（万元）">
            <NumberInput unit="万元" value={f.amount} step={0.01} placeholder="输入金额" onChange={(e) => set('amount', e.target.value)} />
          </Field>
          <Field label="宣布时间">
            <DateTimeInput value={f.time} aria-label="宣布时间" onChange={(e) => set('time', e.target.value)} />
          </Field>
          <Field label="现场备注" className="cf-form__full">
            <TextArea
              rows={3}
              value={f.note}
              aria-label="现场备注"
              placeholder="登记开标现场突发状况与说明：到达时间、缺件补交、评委口头问询、唱标记录异常、质疑提交、废标或流标原因等（不影响投标实质性内容）"
              onChange={(e) => set('note', e.target.value)}
            />
          </Field>
          <div className="cf-foot cf-form__full">
            <Button variant="ghost" onClick={onCancel}>
              取消
            </Button>
            <Button variant="secondary" disabled={!f.result} onClick={() => onSave(f)}>
              保存结果
            </Button>
          </div>
        </div>
      ) : (
        <>
          <dl className="cf-kv cf-kv--grid">
            {rows.map(([k, v]) => (
              <div key={k} className={`cf-kv__row ${k === '现场备注' ? 'cf-form__full' : ''}`}>
                <dt>{k}</dt>
                <dd className={k === '中标金额（万元）' ? 'num' : undefined}>{v}</dd>
              </div>
            ))}
          </dl>
          {lost && <p className="cf-ended">未中标，本项目流程结束</p>}
        </>
      )}
    </section>
  )
}

/* ---------------- ③ 投标复盘 ---------------- */
function ReviewStep({ saved, onSave }: { saved: boolean; onSave: () => void }) {
  const [win, setWin] = useState('')
  const [lose, setLose] = useState('')
  return (
    <section className="cf-card">
      <CardHead title="投标复盘" tag={saved ? '已保存' : '待填写'} tone={saved ? 'success' : 'neutral'} />
      <div className="cf-review">
        <Field label="中标项目经验总结" help="中标项目沉淀为后续同类项目的报价与技术方案复用依据。">
          <TextArea rows={4} value={win} aria-label="中标项目经验总结" placeholder="可复用的做法：报价策略与基准价判断、技术方案亮点、演示与答疑表现、评审加分项、客户关系与响应速度等" onChange={(e) => setWin(e.target.value)} />
        </Field>
        <Field label="未中标的投标复盘" help="复盘写入项目档案，作为下次同类项目投标的改进清单。">
          <TextArea rows={4} value={lose} aria-label="未中标的投标复盘" placeholder="失分与差距：价格偏离、技术偏离或覆盖不足、资质与业绩缺项、演示与答疑失误、对手策略判断等，以及下一次的改进动作" onChange={(e) => setLose(e.target.value)} />
        </Field>
      </div>
      <div className="cf-foot">
        <Button variant="secondary" onClick={onSave}>
          保存复盘
        </Button>
      </div>
    </section>
  )
}

/* ---------------- ④ 中标结果确认 ---------------- */
function AwardStep({ uploaded, onUpload }: { uploaded: boolean; onUpload: () => void }) {
  const toast = useToast()
  const A = C.award
  return (
    <section className="cf-card">
      <CardHead title="中标结果确认" tag="已公示" tone="success" />
      <div className="cf-src">
        <span className="cf-src__name">{A.source}</span>
        <span className="cf-src__meta num">{A.fetched}</span>
        <Button variant="link" icon={I.IconExternal} onClick={() => toast('原文链接将在接入数据后打开')}>
          打开原文
        </Button>
      </div>
      <p className="cf-success">
        <I.IconSuccess aria-hidden="true" />
        {A.banner}
      </p>
      <div className="cf-two">
        <div className="cf-box">
          <h4 className="cf-box__title">公示信息</h4>
          <dl className="cf-kv">
            {A.info.map((r) => (
              <div key={r.label} className="cf-kv__row">
                <dt>{r.label}</dt>
                <dd className="num">{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="cf-box">
          <h4 className="cf-box__title">公示期跟踪</h4>
          <dl className="cf-kv">
            {A.track.map((r) => (
              <div key={r.label} className="cf-kv__row">
                <dt>{r.label}</dt>
                <dd className="num">{r.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="cf-box">
        <div className="cf-box__row">
          <h4 className="cf-box__title">中标通知书</h4>
          <Badge tone={uploaded ? 'success' : 'neutral'}>{uploaded ? '已上传' : '待上传'}</Badge>
        </div>
        <p className="cf-dir num">
          <I.IconFolderClosed aria-hidden="true" />
          {A.dir}
          {uploaded && <span className="cf-dir__file">{A.noticeFile}</span>}
        </p>
        <div className="cf-box__ops">
          <Button variant="secondary" icon={I.IconUpload} disabled={uploaded} onClick={onUpload}>
            上传中标通知书
          </Button>
          <Button variant="ghost" icon={I.IconFolderOpen}>
            打开目录
          </Button>
        </div>
      </div>
    </section>
  )
}

/* ---------------- 右栏：开标现场须知 ---------------- */
function SiteNotes() {
  const [mode, setMode] = useState<keyof typeof C.demo>('原型演示')
  const [all, setAll] = useState(false)
  const d = C.demo[mode]
  const rows = all ? [...d.core, ...d.more] : d.core
  return (
    <aside className="cf-side" aria-label="开标现场须知">
      <h3 className="cf-h">开标现场须知</h3>
      <dl className="cf-side__info">
        {C.opening.map((o) => (
          <div key={o.label}>
            <dt>{o.label}</dt>
            <dd className="num">{o.value}</dd>
          </div>
        ))}
      </dl>
      <div className="cf-side__sec">
        <h4 className="cf-side__title">所带资料清单</h4>
        <ul className="cf-carry">
          {C.carry.map((c) => (
            <li key={c.name}>
              <span>{c.name}</span>
              <span className="cf-src-ref num">{c.src}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="cf-side__sec">
        <h4 className="cf-side__title">演示要求</h4>
        <div className="segmented segmented--compact cf-seg" role="group" aria-label="演示方式">
          {(Object.keys(C.demo) as (keyof typeof C.demo)[]).map((k) => (
            <button key={k} type="button" aria-pressed={mode === k} onClick={() => setMode(k)}>
              {k}
            </button>
          ))}
        </div>
        <dl className="cf-demo">
          {rows.map((r) => (
            <div key={r.label} className="cf-demo__row">
              <dt>{r.label}</dt>
              <dd>
                {r.value}
                <span className="cf-src-ref num">{r.src}</span>
              </dd>
            </div>
          ))}
        </dl>
        {all && <p className="cf-demo__note">{d.note}</p>}
        <Button variant="link" icon={all ? I.IconChevronUp : I.IconChevronDown} aria-expanded={all} onClick={() => setAll((v) => !v)}>
          {all ? '收起' : '展开全部'}
        </Button>
        <dl className="cf-demo cf-demo--status">
          {C.demoStatus.map((s) => (
            <div key={s.label} className="cf-demo__row">
              <dt>{s.label}</dt>
              <dd>{s.tone ? <Status tone={s.tone}>{s.value}</Status> : s.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </aside>
  )
}

/* ---------------- 页面 ---------------- */
export function ConfirmationPage() {
  const toast = useToast()
  const [view, setView] = useState<StepKey>('opening')
  const [files, setFiles] = useState<string[]>([])
  const [openState, setOpenState] = useState<OpenState>('idle')
  const [result, setResult] = useState<ResultForm | null>(null)
  const [editing, setEditing] = useState(false)
  const [reviewSaved, setReviewSaved] = useState(false)
  const [noticeUploaded, setNoticeUploaded] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useEffect(() => {
    panel.current?.scrollTo({ top: 0 })
  }, [view])

  const won = result?.result === '中标'
  // 每次进入本页重置；之后同步给顶栏按钮
  useLayoutEffect(() => setGate({ won: false, uploaded: false }), [])
  useEffect(() => setGate({ won, uploaded: noticeUploaded }), [won, noticeUploaded])
  const addFiles = (names: string[]) => {
    setFiles((l) => [...l, ...names.filter((n) => !l.includes(n))])
    // 上传后识别：约 1.5s 后核算完成
    setOpenState('recognizing')
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setOpenState('done'), 1500)
  }
  const removeFile = (n: string) =>
    setFiles((l) => {
      const next = l.filter((x) => x !== n)
      if (!next.length) {
        window.clearTimeout(timer.current)
        setOpenState('idle')
      }
      return next
    })
  const saveResult = (f: ResultForm) => {
    const wasWon = won
    setResult(f)
    setEditing(false)
    if (f.result === '中标') toast(wasWon ? '已更新投标结果' : '已保存投标结果：中标，可进入「中标结果确认」')
    else {
      toast('已保存投标结果')
      if (view === 'award') setView('result')
    }
  }

  // 第一个未完成的步骤为「进行中」；①–③ 始终可点；④ 始终显示，仅中标后可进入
  // ② 投标结果与复盘：结果已保存且复盘已保存才算完成
  const flags = [openState === 'done', !!result && !editing && reviewSaved]
  const firstOpen = flags.findIndex((f) => !f)
  const st = (i: number): Step['state'] => (flags[i] ? 'done' : i === firstOpen ? 'active' : 'pending')
  const steps: Step[] = [
    { key: 'opening', name: '开标唱标', meta: openState === 'done' ? '已核算' : openState === 'recognizing' ? '识别中…' : '待上传现场文件', state: st(0) },
    {
      key: 'result',
      name: '投标结果与复盘',
      meta: editing ? '结果填写中' : !result ? '待填写' : reviewSaved ? '结果已填写 · 复盘已保存' : '结果已填写 · 待复盘',
      state: st(1),
    },
    {
      key: 'award',
      name: '中标结果确认',
      meta: !result ? '待投标结果' : !won ? '未中标 · 不进入' : noticeUploaded ? '通知书已上传' : '已公示',
      state: won ? (noticeUploaded ? 'done' : firstOpen === -1 ? 'active' : 'pending') : 'pending',
      disabled: !won,
    },
  ]

  return (
    <div className="cf">
      {C.warnings.length > 0 && (
        <div className="cf-warn" role="status">
          <I.IconWarning aria-hidden="true" />
          本阶段预警 <span className="num">{C.warnings.length}</span> 项
        </div>
      )}
      <div className="cf-body">
        <div className="cf-main" ref={panel}>
          <Track steps={steps} view={view} onView={setView} />
          <div id="cf-panel" role="tabpanel" className="cf-panel">
            <div hidden={view !== 'opening'}>
              <OpeningStep files={files} state={openState} onAdd={addFiles} onRemove={removeFile} />
            </div>
            <div hidden={view !== 'result'} className="cf-stack">
              <ResultStep saved={result} editing={editing} onEdit={() => setEditing(true)} onCancel={() => setEditing(false)} onSave={saveResult} />
              <ReviewStep saved={reviewSaved} onSave={() => (setReviewSaved(true), toast('已保存复盘'))} />
            </div>
            {won && (
              <div hidden={view !== 'award'}>
                <AwardStep uploaded={noticeUploaded} onUpload={() => (setNoticeUploaded(true), toast(`已上传 ${C.award.noticeFile}，已归档并置为只读`))} />
              </div>
            )}
          </div>
        </div>
        <SiteNotes />
      </div>
    </div>
  )
}
