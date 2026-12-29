import { useMemo, useRef, useState } from 'react'
import { Button } from '../../ds/components/Button'
import { Drawer, useOverlay } from '../../ds/components/Dialog'
import { Field, TextInput } from '../../ds/components/Input'
import { EmptyState } from '../../ds/components/EmptyState'
import { Select } from '../../ds/components/Select'
import { Badge, Status } from '../../ds/components/Tag'
import { TextArea } from '../../ds/components/Textarea'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { TbDropdown, TbTabs } from '../../ds/pages/shell/TopBar'
import { helpProjects, helpRequests, helpSteps, supervisor, type HelpRequest, type ReqImpact, type ReqStatus } from '../../data/help'
import './help.css'

/*
 * 我要帮助（一级页 #/help）：顶栏右侧两个下划线选项卡（同「我的任务」）——上报问题 / 我的上报。
 * 上报提交后切到「我的上报」并置顶新记录；记录卡可查看处理进展（720 抽屉）与催办。
 */
export type HelpTab = 'report' | 'mine'
const TABS: [HelpTab, string][] = [
  ['report', '上报问题'],
  ['mine', '我的上报'],
]
export function HelpTabs({ value, onChange }: { value: HelpTab; onChange: (t: HelpTab) => void }) {
  return (
    // 复用「我的任务」顶栏选项卡外层样式（.tasks-tabs）
    <div className="tasks-tabs">
      <TbTabs items={TABS} value={value} onChange={onChange} label="帮助分区" />
    </div>
  )
}

const STATUS_TONE: Record<ReqStatus, 'info' | 'warning' | 'success'> = { 处理中: 'info', 待我补充: 'warning', 已解决: 'success' }
const IMPACT_TONE: Record<ReqImpact, 'danger' | 'warning' | 'neutral'> = { 已阻断投标: 'danger', 影响今日进度: 'warning', 一般咨询: 'neutral' }
// 两段式排序（同「我的任务」）：上排序方式，下升序 / 降序
const SORT_BY = ['提交时间', '最近进展'] as const
const SORT_DIR = ['升序', '降序'] as const

/* ---------------- 附件选择（虚线区 + chip） ---------------- */
function AttachPicker({ files, onChange, label }: { files: string[]; onChange: (f: string[]) => void; label: string }) {
  const input = useRef<HTMLInputElement>(null)
  const add = (list: FileList | null) => list && onChange([...files, ...[...list].map((f) => f.name).filter((n) => !files.includes(n))])
  return (
    <div className="hp-attach">
      <div
        className="hp-drop"
        role="button"
        tabIndex={0}
        onClick={() => input.current?.click()}
        onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), input.current?.click())}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          add(e.dataTransfer.files)
        }}
      >
        <span className="hp-drop__main">
          <I.IconPlus aria-hidden="true" />
          {label}
        </span>
        <span className="hp-drop__hint">JPG / PNG / PDF ≤ 20MB</span>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept=".jpg,.jpeg,.png,.pdf"
          onChange={(e) => {
            add(e.target.files)
            e.target.value = ''
          }}
        />
      </div>
      {files.length > 0 && (
        <ul className="hp-chips">
          {files.map((f) => (
            <li key={f} className="hp-chip">
              <span className="hp-chip__name" data-tip={f}>
                {f}
              </span>
              <button type="button" className="hp-chip__x" aria-label={`移除 ${f}`} onClick={() => onChange(files.filter((x) => x !== f))}>
                <I.IconX />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/* ---------------- 上报问题 ---------------- */
type Form = { project: string; step: string; desc: string; files: string[] }
const DEFAULTS: Form = { project: helpProjects[0], step: helpSteps[0], desc: '', files: [] }

function ReportForm({ onSubmit }: { onSubmit: (f: Form) => void }) {
  const [f, setF] = useState<Form>(DEFAULTS)
  const [err, setErr] = useState<Partial<Record<'project' | 'step' | 'desc', string>>>({})
  const box = useRef<HTMLDivElement>(null)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }))
    if (k in err) setErr((x) => ({ ...x, [k]: undefined }))
  }
  const submit = () => {
    const e: typeof err = {}
    if (!f.project) e.project = '请选择关联项目'
    if (!f.step) e.step = '请选择所在环节'
    if (!f.desc.trim()) e.desc = '请描述问题：在哪个页面、想做什么、系统提示什么、已试过什么'
    setErr(e)
    if (Object.keys(e).length) {
      requestAnimationFrame(() => box.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    onSubmit(f)
    setF(DEFAULTS)
  }
  return (
    <section className="hp-card" ref={box}>
      <header className="hp-card__head">
        <h3 className="hp-h">上报问题</h3>
      </header>
      <div className="hp-form">
        <Field label="关联项目" required htmlFor="hp-project" error={err.project}>
          <Select id="hp-project" options={helpProjects} value={f.project} error={!!err.project} aria-label="关联项目" onChange={(e) => set('project', e.target.value)} />
        </Field>
        <Field label="所在环节" required htmlFor="hp-step" error={err.step}>
          <Select id="hp-step" options={helpSteps} value={f.step} error={!!err.step} aria-label="所在环节" onChange={(e) => set('step', e.target.value)} />
        </Field>
        <Field label="问题描述" required htmlFor="hp-desc" error={err.desc} className="hp-form__full">
          <TextArea
            id="hp-desc"
            rows={5}
            value={f.desc}
            error={!!err.desc}
            aria-invalid={!!err.desc || undefined}
            placeholder="按四步写：① 在哪个页面 ② 想做什么 ③ 系统提示什么 ④ 你已经试过什么"
            onChange={(e) => set('desc', e.target.value)}
          />
        </Field>
        <Field label="截图 / 附件" className="hp-form__full">
          <AttachPicker files={f.files} onChange={(v) => set('files', v)} label="上传截图或文件" />
        </Field>
      </div>
      <footer className="hp-card__foot">
        <Button variant="primary" icon={I.IconSend} onClick={submit}>
          提交给部门主管
        </Button>
      </footer>
    </section>
  )
}

/* ---------------- 处理进展抽屉 ---------------- */
function ProgressDrawer({ ctl, req }: { ctl: ReturnType<typeof useOverlay>; req: HelpRequest | null }) {
  const toast = useToast()
  const [extra, setExtra] = useState<string[]>([])
  if (!req) return <Drawer ctl={ctl} size="lg" title="处理进展">{null}</Drawer>
  return (
    <Drawer
      ctl={ctl}
      size="lg"
      title={
        <span className="hp-dtitle">
          处理进展
          <Badge tone="neutral">{req.id}</Badge>
        </span>
      }
      footer={
        <Button variant="ghost" onClick={() => ctl.hide()}>
          关闭
        </Button>
      }
    >
      <div className="hp-detail">
        <div className="hp-detail__top">
          <h4 className="hp-detail__title">{req.title}</h4>
          <p className="hp-meta">
            {req.project} · {req.step}
          </p>
          <Status tone={STATUS_TONE[req.status]}>{req.status}</Status>
        </div>
        <section className="hp-sec">
          <h4 className="hp-sec__title">问题描述</h4>
          <p className="hp-desc">{req.description}</p>
          {req.attachments.length > 0 && (
            <ul className="hp-files">
              {req.attachments.map((a) => (
                <li key={a}>
                  <img src={/\.pdf$/i.test(a) ? '/icons/filetype-pdf.svg' : '/icons/filetype-image.svg'} alt="" aria-hidden="true" width={20} height={20} />
                  {a}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="hp-sec">
          <h4 className="hp-sec__title">处理进展</h4>
          <ol className="hp-timeline">
            {req.progress.map((p, i) => (
              <li key={i} className={`hp-tl ${i === req.progress.length - 1 ? 'is-last' : ''}`}>
                <span className="hp-tl__dot" aria-hidden="true" />
                <div className="hp-tl__body">
                  <p className="hp-tl__head">
                    <span className="num">{p.at}</span> · {p.who} · {p.what}
                  </p>
                  {p.text && <p className="hp-tl__text">{p.text}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
        {req.status === '待我补充' && (
          <section className="hp-sec">
            <h4 className="hp-sec__title">补充材料</h4>
            <AttachPicker files={extra} onChange={setExtra} label="上传补充材料" />
            <div className="hp-sec__foot">
              <Button
                variant="secondary"
                disabled={!extra.length}
                onClick={() => {
                  toast('已提交补充，等待主管确认')
                  setExtra([])
                }}
              >
                提交补充
              </Button>
            </div>
          </section>
        )}
      </div>
    </Drawer>
  )
}

/* ---------------- 我的上报 ---------------- */
function MyReports({ list, onOpen }: { list: HelpRequest[]; onOpen: (r: HelpRequest) => void }) {
  const toast = useToast()
  const [sortBy, setSortBy] = useState<(typeof SORT_BY)[number]>('提交时间')
  const [sortDir, setSortDir] = useState<(typeof SORT_DIR)[number]>('降序')
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return list
      .filter((r) => !kw || [r.title, r.id, r.project, r.step, r.category ?? ''].some((s) => s.toLowerCase().includes(kw)))
      .sort((a, b) => {
        const sign = sortDir === '升序' ? 1 : -1
        // 最近进展：取处理进展最后一条的时间（MM-DD HH:mm 可直接比较；新提交为当前时间）
        const last = (r: HelpRequest) => (r.time === '刚刚' ? '99' : r.progress[r.progress.length - 1]?.at ?? '')
        return sortBy === '提交时间' ? sign * (a.at - b.at) : sign * last(a).localeCompare(last(b))
      })
  }, [list, sortBy, sortDir, q])
  return (
    <section className="hp-mine">
      {/* 搜索 + 排序：复用「我的任务 · 投标管理」工具栏样式（bidding__bar / bidding__search + TbDropdown） */}
      <div className="bidding__bar hp-mine__bar">
        <div className="bidding__search">
          <TextInput icon={<I.IconSearch />} placeholder="搜索标题 / 编号 / 项目" aria-label="搜索标题 / 编号 / 项目" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <TbDropdown label="排序" icon={<I.IconSort />} chevron={false} options={[...SORT_BY]} value={sortBy} onChange={setSortBy} options2={[...SORT_DIR]} value2={sortDir} onChange2={setSortDir} />
      </div>
      {!rows.length && (
        <div className="filter-empty">
          <EmptyState state="empty" emptyText="没有符合条件的上报" />
          <Button variant="link" onClick={() => setQ('')}>
            清除搜索
          </Button>
        </div>
      )}
      <ul className="hp-list">
        {rows.map((r) => (
          <li key={r.id} className="hp-card hp-req">
            <div className="hp-req__top">
              <Status tone={STATUS_TONE[r.status]}>{r.status}</Status>
              <span className="hp-req__id num">{r.id}</span>
              {r.impact && <Badge tone={IMPACT_TONE[r.impact]}>{r.impact}</Badge>}
              <span className="hp-req__time num">{r.time}</span>
            </div>
            <h4 className="hp-req__title">{r.title}</h4>
            <p className="hp-meta">
              {r.project} · {r.step}
              {r.category && ` · ${r.category}`}
            </p>
            {r.reply && (
              <div className="hp-reply">
                <span className="hp-reply__who">{supervisor.name} 回复</span>
                <p className="hp-reply__text">{r.reply}</p>
              </div>
            )}
            <div className="hp-req__ops">
              <Button variant="link" onClick={() => onOpen(r)}>
                查看处理进展（{r.progress.length}）
              </Button>
              {r.status !== '已解决' && (
                <Button variant="link" onClick={() => toast(`已向${supervisor.name}发送催办`)}>
                  催办
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ---------------- 页面 ---------------- */
export function HelpPage({ tab, onTab }: { tab: HelpTab; onTab: (t: HelpTab) => void }) {
  const toast = useToast()
  const [list, setList] = useState<HelpRequest[]>(helpRequests)
  const drawer = useOverlay('drawer')
  const [active, setActive] = useState<HelpRequest | null>(null)
  const seq = useRef(43)

  const submit = (f: Form) => {
    const id = `RQ-2026-${String(seq.current++).padStart(4, '0')}`
    const first = f.desc.trim().split('\n')[0]
    const title = first.length > 28 ? `${first.slice(0, 28)}…` : first
    const [, projName] = f.project.split(' · ')
    const now = new Date()
    const p = (n: number) => String(n).padStart(2, '0')
    const at = `${p(now.getMonth() + 1)}-${p(now.getDate())} ${p(now.getHours())}:${p(now.getMinutes())}`
    const req: HelpRequest = {
      id,
      status: '处理中',
      at: now.getTime(),
      time: '刚刚',
      title,
      project: projName ?? f.project,
      step: f.step,
      description: f.desc.trim(),
      attachments: f.files,
      progress: [{ at, who: '李明', what: '提交上报' }],
    }
    setList((l) => [req, ...l])
    toast(`已提交给部门主管（${supervisor.name}）`)
    onTab('mine')
  }

  return (
    <div className="hp">
      {tab === 'report' ? <ReportForm onSubmit={submit} /> : <MyReports list={list} onOpen={(r) => (setActive(r), drawer.show())} />}
      <ProgressDrawer ctl={drawer} req={active} />
    </div>
  )
}
