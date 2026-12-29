import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { AgentFab } from '../../ds/components/AgentPanel'
import { Button, IconButton } from '../../ds/components/Button'
import { ConfirmDialog, Dialog, Drawer, useOverlay } from '../../ds/components/Dialog'
import { Badge, Status, Tag } from '../../ds/components/Tag'
import { SkeletonText, showsLoading, useLoadingPhase } from '../../ds/components/Skeleton'
import { TextArea } from '../../ds/components/Textarea'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { TbButton } from '../../ds/pages/shell/TopBar'
import { DOWNLOADABLE, approval, chatAllDone, chatPresets, decision as D, impact, parseDetail, sealing, writing as W, type DraftKind, type PlatformState } from '../../data/decision'
import { PricingSection } from './PricingSection'
import './decision.css'

/*
 * 编制决策阶段页（#/tasks/bidding/:id/stage/decision）。
 * 页面不滚动：预警固定，左内容区与右对话各自滚动；工序轨在左区顶部 sticky。
 * 解析阶段（未上传 / 解析中 / 已解析）由模块级小 store 共享：顶栏的「封标要求」与页面内容需同步。
 */

/* ---------------- 共享状态：招标文件解析阶段 ---------------- */
type Phase = 'empty' | 'parsing' | 'parsed'
let phase: Phase = 'empty'
let covered = W.done
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const setPhase = (p: Phase) => ((phase = p), emit())
const setCovered = (n: number) => ((covered = n), emit())
const usePhase = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => phase,
  )
const useCovered = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => covered,
  )

/* ---------------- 顶栏当前段：阶段名 + 「 · 项目名」后缀（三个阶段页共用） ---------------- */
export function StageCurrent({ stage, project }: { stage: string; project: string }) {
  return (
    <span className="stage-cur">
      <span className="stage-cur__name">{stage}</span>
      <span className="stage-cur__proj" data-tip={project}>
        · {project}
      </span>
    </span>
  )
}

/* ---------------- 文件编写步骤底部固定操作栏：定稿 ---------------- */
function FinalizeBar() {
  const p = usePhase()
  const done = useCovered()
  const toast = useToast()
  const coverage = `${Math.round((done / W.total) * 100)}%（${done}/${W.total}）`
  // 门禁：解析完成且评审项覆盖率 100% 才可定稿；定稿后进入 03 投标确认
  const ready = p === 'parsed' && done >= W.total
  const finalize = () => {
    toast('已定稿，进入投标确认')
    window.location.hash = window.location.hash.replace(/\/stage\/decision$/, '/stage/confirmation')
  }
  return (
    <div className="dec-actionbar">
      <span className="dec-actionbar__text num">评审项覆盖率 {coverage}{ready ? ' · 可定稿' : ' · 未达 100%'}</span>
      {ready ? (
        <Button variant="primary" onClick={finalize}>
          定稿
        </Button>
      ) : (
        // 门禁未过：置灰；禁用按钮不触发 hover，tooltip 挂在外层
        <span className="dec-gate" data-tip={p === 'parsed' ? `评审项覆盖率 ${coverage}，未达 100%` : '解析招标文件后才能定稿'} tabIndex={0}>
          <Button variant="primary" disabled>
            定稿
          </Button>
        </span>
      )}
    </div>
  )
}

/* ---------------- 顶栏操作：封标要求（解析后才出现） ---------------- */
export function DecisionActions() {
  const p = usePhase()
  const dlg = useOverlay()
  return (
    <>
      {p === 'parsed' && (
        <TbButton icon={<I.IconCheckDoc />} onClick={() => dlg.show()}>
          封标要求
        </TbButton>
      )}
      <Dialog
        ctl={dlg}
        variant="long"
        title={
          // ds 信息弹窗不带右上角关闭；放在标题行内补齐 ✕（不改 ds）
          <span className="seal-head">
            <span>封标要求</span>
            <IconButton icon={I.IconX} label="关闭" onClick={() => dlg.hide()} />
          </span>
        }
        meta={<span className="num">来自招标文件解析 · {sealing.length} 项</span>}
      >
        <ul className="seal-list">
          {sealing.map((s) => (
            <li key={s.title} className="seal-item">
              <div className="seal-item__head">
                <span className="seal-item__title">{s.title}</span>
                <span className="seal-item__src">{s.source}</span>
              </div>
              <p className="seal-item__text">{s.text}</p>
            </li>
          ))}
        </ul>
      </Dialog>
    </>
  )
}

/* ---------------- 评估决策：状态标签 + hover / focus 审批气泡 ---------------- */
function ApprovalChip() {
  const [open, setOpen] = useState(false)
  const t = useRef(0)
  const show = () => (window.clearTimeout(t.current), setOpen(true))
  const hide = () => (window.clearTimeout(t.current), (t.current = window.setTimeout(() => setOpen(false), 150)))
  return (
    <span className="appr" onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && hide()}>
      <button type="button" className="appr__chip" aria-expanded={open} aria-describedby="appr-pop">
        <img className="appr__icon" src="/icons/DigDing.svg" alt="" aria-hidden="true" width={16} height={16} />
        <Status tone="success">
          {approval.state} · {approval.result}
        </Status>
      </button>
      {open && (
        <div id="appr-pop" className="appr__pop" role="dialog" aria-label="评估决策 · 钉钉审批" onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}>
          <div className="appr__head">
            <span className="appr__title">评估决策 · 钉钉审批</span>
            <Tag>{approval.result}</Tag>
          </div>
          <ol className="appr__steps">
            {approval.steps.map((s) => (
              <li key={s.name} className="appr__step">
                <span className="appr__dot" aria-hidden="true">
                  <I.IconCheck />
                </span>
                <span className="appr__name">{s.name}</span>
                <span className="appr__meta num">
                  {s.who} · {s.at}
                </span>
              </li>
            ))}
          </ol>
          <p className="appr__note">本平台不提供评估操作，结论只从钉钉同步。</p>
          <div className="appr__foot">
            <Button variant="link" icon={I.IconRefresh}>
              补查
            </Button>
            <Button variant="link" icon={I.IconExternal}>
              在钉钉打开
            </Button>
            <span className="appr__sync num">同步于 {approval.syncedAt}</span>
          </div>
        </div>
      )}
    </span>
  )
}

/* ---------------- 动效偏好 ---------------- */
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const wait = (ms: number) => new Promise((r) => window.setTimeout(r, ms))

/* ---------------- 编写进度：5 张评审表 → 3 个部分 ---------------- */
type TableKey = 'qual' | 'comp' | 'biz' | 'tech' | 'price'
type Counts = Record<TableKey, number>
const TABLES: { key: TableKey; name: string; total: number; part: number }[] = [
  { key: 'qual', name: '资格性审查表', total: 10, part: 0 },
  { key: 'comp', name: '符合性审查表', total: 5, part: 1 },
  { key: 'biz', name: '商务评审标准表', total: 10, part: 1 },
  { key: 'tech', name: '技术评审标准表', total: 31, part: 1 },
  { key: 'price', name: '价格评审标准表', total: 1, part: 2 },
]
const PARTS = [
  { name: '资格文件部分', short: '资格文件', total: 10 },
  { name: '商务技术文件部分', short: '商务技术文件', total: 46 },
  { name: '价格文件部分', short: '价格文件', total: 1 },
]
const ZERO: Counts = { qual: 0, comp: 0, biz: 0, tech: 0, price: 0 }
const INITIAL: Counts = { qual: 6, comp: 5, biz: 0, tech: 15, price: 1 } // 合计 27/57
const partDone = (c: Counts, i: number) => TABLES.filter((t) => t.part === i).reduce((n, t) => n + c[t.key], 0)
const sum = (c: Counts) => TABLES.reduce((n, t) => n + c[t.key], 0)

/** 逐项递增到目标（约 8s 走完一次初次编写；小幅变化按每项 ~400ms）；返回当前值与正在编写的部分 */
function useWriting(target: Counts | null) {
  const [shown, setShown] = useState<Counts>(ZERO)
  const [current, setCurrent] = useState<number | null>(null)
  useEffect(() => {
    if (!target) return
    if (reducedMotion()) {
      setShown(target)
      setCurrent(null)
      return
    }
    let cur = { ...shown }
    const steps = TABLES.reduce((n, t) => n + Math.abs(target[t.key] - cur[t.key]), 0)
    if (!steps) return
    const first = TABLES.find((x) => cur[x.key] !== target[x.key])
    if (first) setCurrent(first.part)
    const interval = Math.min(400, 8000 / steps)
    const id = window.setInterval(() => {
      const t = TABLES.find((x) => cur[x.key] !== target[x.key])
      if (!t) {
        window.clearInterval(id)
        setCurrent(null)
        return
      }
      cur = { ...cur, [t.key]: cur[t.key] + (target[t.key] > cur[t.key] ? 1 : -1) }
      setShown(cur)
      setCurrent(t.part)
    }, interval)
    return () => window.clearInterval(id)
    // 只在目标变化时启动；shown 取启动时刻的值
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target])
  return { shown, current }
}

/* ---------------- 工序轨（Agent 工作流） ---------------- */
type StepKey = 'file' | 'parse' | 'write'
type StepState = 'done' | 'active' | 'pending'
type Step = { key: StepKey; name: string; state: StepState; meta: string; progress?: number }
const STEP_TONE: Record<StepState, string> = { done: 'st-success', active: 'st-info', pending: 'st-neutral' }

export function AgentMark({ size }: { size?: 'sm' | 'lg' }) {
  return (
    <span className={`agent-mark ${size ? `agent-mark--${size}` : ''}`} aria-hidden="true">
      <I.IconSpark />
    </span>
  )
}

function Rail({ steps, view, onView, agent, running }: { steps: Step[]; view: StepKey; onView: (k: StepKey) => void; agent: { text: string; tone: 'neutral' | 'info' | 'success' }; running: boolean }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([])
  const enabled = steps.filter((s) => s.state !== 'pending')
  const onKey = (e: KeyboardEvent, i: number) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const cur = enabled.findIndex((s) => s.key === steps[i].key)
    const next = enabled[(cur + (e.key === 'ArrowRight' ? 1 : -1) + enabled.length) % enabled.length]
    const idx = steps.findIndex((s) => s.key === next.key)
    refs.current[idx]?.focus()
    onView(next.key)
  }
  return (
    <div className={`dec-rail dec-rail--equal ${running ? 'is-running' : ''}`}>
      <div className="dec-rail__head">
        <span className="dec-agent">
          <AgentMark />
          <span className="dec-agent__name">编制决策 Agent</span>
          <span className="dec-agent__seq num">02</span>
          <Status tone={agent.tone}>{agent.text}</Status>
        </span>
        <ApprovalChip />
      </div>
      <div className="dec-rail__steps" role="tablist" aria-label="工序">
        {steps.map((s, i) => (
          <div key={s.key} className="dec-rail__item">
            <button
              ref={(el) => {
                refs.current[i] = el
              }}
              type="button"
              role="tab"
              aria-selected={view === s.key}
              aria-controls="dec-panel"
              tabIndex={view === s.key ? 0 : -1}
              disabled={s.state === 'pending'}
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
                  <span className="dec-step__meta num">
                    {s.state === 'active' && <span className="dec-step__live" aria-hidden="true" />}
                    {s.meta}
                  </span>
                </span>
              </span>
              {s.progress !== undefined && (
                <span className="dec-step__bar" role="progressbar" aria-valuenow={s.progress} aria-valuemin={0} aria-valuemax={100} aria-label={`${s.name}进度`}>
                  <span style={{ width: `${s.progress}%` }} />
                </span>
              )}
            </button>
            {i < steps.length - 1 && (
              // 已走过段：下一节点已完成；通向进行中节点的段在运行时叠加流动光带
              // 三个无尾宽箭头，水平不透明度渐变；已走过 success，未走 border；运行中通向进行中节点的一段依次闪动
              <span className={`dec-rail__link ${steps[i + 1].state === 'done' ? 'is-passed' : ''} ${steps[i + 1].state === 'active' ? 'is-flow' : ''}`} aria-hidden="true">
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

/* ---------------- ① 招标文件：来源 + 文件列表 ---------------- */
type FileState = '上传中' | '待解析' | '解析中' | '已解析'
type UFile = { id: number; name: string; size: string; source: string; state: FileState; progress: number }
const FILE_TONE: Record<FileState, 'info' | 'warning' | 'success'> = { 上传中: 'info', 待解析: 'warning', 解析中: 'info', 已解析: 'success' }
const PLATFORM_TONE: Record<PlatformState, 'success' | 'warning' | 'danger' | 'neutral'> = { 登录失败: 'danger', 已锁定: 'warning', 未配置: 'neutral', 已登录: 'success', 可下载: 'success' }
const kb = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${(n / 1024).toFixed(1)} KB`)

function FileStep({ files, onAdd, onRemove, onParse, parsed }: { files: UFile[]; onAdd: (name: string, size: string, source: string) => void; onRemove: (id: number) => void; onParse: () => void; parsed: boolean }) {
  const toast = useToast()
  const input = useRef<HTMLInputElement>(null)
  const [downloading, setDownloading] = useState<string | null>(null)
  const pick = (list: FileList | null) => {
    const f = list?.[0]
    if (f) onAdd(f.name, kb(f.size), '本地上传')
  }
  const download = async (platform: string) => {
    setDownloading(platform)
    await wait(800)
    setDownloading(null)
    toast(`已从「${platform}」下载招标文件`)
    onAdd(D.file.name, D.file.size, platform)
  }
  const busy = files.some((f) => f.state === '上传中' || f.state === '解析中')
  // 按钮常驻：无文件或上传 / 解析中置灰；首次解析前为「开始解析」，解析过后（增删更换文件）为「重新解析」
  const canParse = files.length > 0 && !busy

  return (
    <div className="dec-section">
      <div className="dec-card">
        <div className="dec-files__head">
          <h3 className="dec-h">
            已上传文件 · <span className="num">{files.length}</span>
          </h3>
        </div>
        {files.length === 0 ? (
          <p className="dec-files__empty">暂无文件，从下方上传或从平台下载</p>
        ) : (
          <ul className="dec-files">
            {files.map((f) => (
              <li key={f.id} className="dec-files__row">
                <img src={/\.pdf$/i.test(f.name) ? '/icons/filetype-pdf.svg' : /\.zip$/i.test(f.name) ? '/icons/filetype-zip.svg' : '/icons/filetype-word.svg'} alt="" aria-hidden="true" width={24} height={24} />
                <span className="dec-files__name" data-tip={f.name}>
                  {f.name}
                </span>
                <Tag>{f.source}</Tag>
                <span className="dec-files__state">
                  <Status tone={FILE_TONE[f.state]}>{f.state === '上传中' ? `上传中… ${f.progress}%` : f.state === '解析中' ? '解析中…' : f.state}</Status>
                  {f.state === '上传中' && (
                    <span className="dec-files__bar" aria-hidden="true">
                      <span style={{ width: `${f.progress}%` }} />
                    </span>
                  )}
                </span>
                <span className="dec-files__del">
                  <IconButton icon={I.IconTrash} label="删除文件" size="row" disabled={f.state === '解析中'} onClick={() => onRemove(f.id)} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="dec-entry">
        <div className="dec-card dec-entry__card">
          <h3 className="dec-h">上传文件</h3>
          <button
            type="button"
            className="dec-drop"
            onClick={() => input.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              pick(e.dataTransfer.files)
            }}
          >
            <I.IconUpload className="dec-drop__icon" />
            <span className="dec-drop__title">点击选择文件上传</span>
            <span className="dec-drop__hint">支持 PDF / DOCX / ZIP，单件不超过 200 MB</span>
          </button>
          <input
            ref={input}
            type="file"
            accept=".pdf,.docx,.zip"
            hidden
            onChange={(e) => {
              pick(e.target.files)
              e.target.value = ''
            }}
          />
        </div>
        <div className="dec-card dec-entry__card">
          <h3 className="dec-h">从平台下载</h3>
          <ul className="dec-platforms">
            {/* 可下载（已登录 / 可下载）排在前面，组内保持原顺序（sort 为稳定排序） */}
            {[...D.platforms].sort((a, b) => Number(DOWNLOADABLE.includes(b.state)) - Number(DOWNLOADABLE.includes(a.state))).map((p) => (
              <li key={p.name} className="dec-platform">
                <span className="dec-platform__tag">{downloading === p.name ? <Badge tone="info">下载中…</Badge> : <Badge tone={PLATFORM_TONE[p.state]}>{p.state}</Badge>}</span>
                <span className="dec-platform__name" title={p.name}>
                  {p.name}
                </span>
                {/* 每行都有下载按钮；只有「已登录 / 可下载」可点，其余置灰 */}
                <Button variant="link" icon={I.IconDownload} disabled={!DOWNLOADABLE.includes(p.state) || !!downloading} onClick={() => download(p.name)}>
                  下载
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {parsed && <ImpactSlot />}
      {/* 固定操作栏：吸附在内容区底部；按钮常驻，无文件或上传 / 解析中置灰；主按钮（按用户要求，与顶栏「定稿」并存） */}
      <div className="dec-actionbar">
        <span className="dec-actionbar__text num">
          {busy ? '文件上传 / 解析中…' : files.length ? `已上传 ${files.length} 个文件${parsed ? ' · 已解析' : ' · 待解析'}` : '暂无文件，请先上传或从平台下载'}
        </span>
        <Button variant="primary" icon={parsed ? I.IconRefresh : I.IconFileSearch} disabled={!canParse} onClick={onParse}>
          {parsed ? '重新解析' : '开始解析'}
        </Button>
      </div>
    </div>
  )
}

/* 影响评估卡：重新解析完成后出现（状态挂在模块变量上，由 FileStep 渲染） */
let impactState: 'none' | 'open' | 'accepted' | 'deferred' = 'none'
const impactSubs = new Set<() => void>()
const setImpact = (s: typeof impactState) => {
  impactState = s
  impactSubs.forEach((f) => f())
}
function ImpactSlot() {
  const toast = useToast()
  const assess = useSyncExternalStore(
    (f) => (impactSubs.add(f), () => impactSubs.delete(f)),
    () => impactState,
  )
  if (assess === 'open')
    return (
      <div className="dec-card dec-impact">
        <div className="dec-impact__head">
          <AgentMark size="sm" />
          <h3 className="dec-impact__title">Agent 影响评估</h3>
          <Tag>{impact.verdict}</Tag>
        </div>
        <dl className="dec-impact__list">
          <div>
            <dt>变更</dt>
            <dd>{impact.change}</dd>
          </div>
          <div>
            <dt>影响</dt>
            <dd>{impact.affects.map((a) => `${a.part}（${a.action}）`).join('；')}</dd>
          </div>
        </dl>
        <div className="dec-impact__actions">
          <Button
            variant="secondary"
            onClick={() => {
              toast('已按建议重新生成')
              setImpact('accepted')
            }}
          >
            按建议执行
          </Button>
          <Button variant="ghost" onClick={() => setImpact('deferred')}>
            暂不执行
          </Button>
        </div>
      </div>
    )
  if (assess === 'accepted')
    return (
      <div className="dec-card dec-impact is-done">
        <I.IconSuccess className="dec-impact__icon" aria-hidden="true" />
        <span>Agent 影响评估：已确认 · 等待重新生成（下一轮接入）</span>
      </div>
    )
  if (assess === 'deferred')
    return (
      <div className="dec-card dec-impact is-line">
        <span>
          Agent 影响评估：建议{impact.verdict} ·{' '}
          <Button variant="link" onClick={() => setImpact('open')}>
            查看
          </Button>
        </span>
      </div>
    )
  return null
}

/* ---------------- ② 解析结果（详情单列；解析中为贴合结构的骨架屏） ---------------- */
/* ds Skeleton 的 Bone 未导出、三种预设（text / card / chart）与解析结果结构不符：
 * 文本行用 SkeletonText，色块复用 ds 的 .skeleton 样式类按真实结构拼装；遵循 ds 300ms 阈值（useLoadingPhase）。 */
const bone = (cls: string) => <span className={`skeleton skeleton--card ${cls}`} aria-hidden="true" />
function ParseSkeleton() {
  return (
    <div className="dec-card dec-skel" role="status" aria-label="解析中">
      <div className="dec-parse__head">
        {bone('dec-skel__title')}
        {bone('dec-skel__time')}
      </div>
      <div className="dec-metrics">
        {D.parse.metrics.map((m) => (
          <div key={m.label} className="dec-metric">
            {bone('dec-skel__value')}
            {bone('dec-skel__label')}
          </div>
        ))}
      </div>
      {bone('dec-skel__method')}
      <div className="dec-detail">
        {parseDetail.map((s) => (
          <section key={s.title} className="dec-detail__card">
            <header className="dec-detail__head">
              {bone('dec-skel__title')}
              {bone('dec-skel__count')}
            </header>
            <SkeletonText lines={Math.min(s.items.length, 4)} />
          </section>
        ))}
      </div>
    </div>
  )
}
function ParseStep({ loading }: { loading: boolean }) {
  const phase = useLoadingPhase(loading)
  if (loading) return <div className="dec-section">{showsLoading(phase) ? <ParseSkeleton /> : null}</div>
  return (
    <div className="dec-section">
      <div className="dec-card">
        <div className="dec-parse__head">
          <h3 className="dec-h">解析结果</h3>
          <span className="dec-parse__time num">
            {D.parse.finishedAt} · 耗时 {D.parse.duration}
          </span>
        </div>
        <div className="dec-metrics">
          {D.parse.metrics.map((m) => (
            <div key={m.label} className="dec-metric">
              <span className="dec-metric__value num">{m.value}</span>
              <span className="dec-metric__label">{m.label}</span>
            </div>
          ))}
        </div>
        <div className="dec-parse__method">{D.parse.method}</div>
        <div className="dec-detail">
          {parseDetail.map((s) => (
            <section key={s.title} className="dec-detail__card">
              <header className="dec-detail__head">
                <h4 className="dec-detail__title">{s.title}</h4>
                <span className="dec-detail__count num">{s.count}</span>
              </header>
              {s.source && <p className="dec-detail__source">{s.source}</p>}
              <ul className="dec-detail__list">
                {s.items.map((it, i) => (
                  <li key={i}>{it}</li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ---------------- ③ 文件编写 ---------------- */
type Version = { v: string; at: string; note: string }
function WriteStep({ shown, current, version, versions, formal }: { shown: Counts; current: number | null; version: string; versions: Version[]; formal: number }) {
  const drawer = useOverlay('drawer')
  const toast = useToast()
  const [openV, setOpenV] = useState<string | null>(null)
  const writingNow = current !== null
  const total = sum(shown)
  return (
    <div className="dec-section">
      <div className={`dec-card ${writingNow ? 'is-writing' : ''}`}>
        <div className="dec-write__head">
          <h3 className="dec-h">文件编写</h3>
          {writingNow && (
            <span className="dec-write__live" role="status">
              <span className="dec-write__pulse" aria-hidden="true" />
              生成中 · 正在编写 {PARTS[current].short}
            </span>
          )}
          {!writingNow &&
            (total >= W.total ? (
              <span className="dec-write__verdict dec-write__end is-pass">
                <I.IconSuccess aria-hidden="true" />
                校验结论：评审项全部覆盖，可以定稿
              </span>
            ) : (
              <span className="dec-write__verdict dec-write__end">
                <I.IconWarning aria-hidden="true" />
                校验结论：评审项覆盖率未达 100%
              </span>
            ))}
        </div>
        <div className="dec-parts">
          {PARTS.map((pt, i) => {
            const done = partDone(shown, i)
            const full = done === pt.total
            const active = current === i
            return (
              <section key={pt.name} className={`dec-part ${writingNow ? 'is-progress' : full ? 'st-success' : 'st-warning'} ${active ? 'is-active' : ''}`}>
                <header className="dec-part__head">
                  <h4 className="dec-part__title">{pt.name}</h4>
                  {active && (
                    <span className="dec-part__tag">
                      <Tag>编写中</Tag>
                    </span>
                  )}
                  <span className="dec-part__count num">
                    {done} / {pt.total}
                  </span>
                </header>
                <span className="dec-part__bar" role="progressbar" aria-valuenow={Math.round((done / pt.total) * 100)} aria-valuemin={0} aria-valuemax={100} aria-label={`${pt.name}进度`}>
                  <span style={{ width: `${(done / pt.total) * 100}%` }} />
                </span>
                <ul className="dec-part__tables">
                  {TABLES.filter((t) => t.part === i).map((t) => (
                    <li key={t.key}>
                      <span className="num">
                        {t.name} {shown[t.key]}/{t.total}
                      </span>
                      {!writingNow && <Status tone={shown[t.key] === t.total ? 'success' : 'warning'}>{shown[t.key] === t.total ? '通过' : '待补'}</Status>}
                    </li>
                  ))}
                </ul>
                {i === 2 && (
                  <Button variant="link" className="dec-part__jump" onClick={() => document.getElementById('pricing')?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })}>
                    价格测算 ↓
                  </Button>
                )}
                <div className="dec-part__file">
                  <img src="/icons/filetype-word.svg" alt="" aria-hidden="true" width={24} height={24} />
                  <span className="dec-part__fname" data-tip={`${D.code}_${pt.short}_${version}.docx`}>
                    {D.code}_{pt.short}_{version}.docx
                  </span>
                  <span className="dec-part__ver num">{version}</span>
                </div>
                <div className="dec-part__ops">
                  {/* 按钮保留，功能下一轮接入 */}
                  <Button variant="link" icon={I.IconExternal}>
                    打开
                  </Button>
                  <Button variant="link" icon={I.IconFolderOpen}>
                    文件夹
                  </Button>
                  <Button variant="link" icon={I.IconPreviewer}>
                    预览
                  </Button>
                </div>
              </section>
            )
          })}
        </div>
        <div className="dec-write__foot">
          <Button variant="link" className="num" onClick={() => drawer.show()}>
            版本 {version}（当前）· 共 {versions.length} 个版本
          </Button>
        </div>
      </div>
      <PricingSection formal={formal} />
      <Drawer ctl={drawer} size="sm" title="版本记录">
        <ol className="dec-versions">
          {versions.map((v) => (
            <li key={v.v} className="dec-version">
              <button type="button" className="dec-version__row" aria-expanded={openV === v.v} onClick={() => setOpenV((o) => (o === v.v ? null : v.v))}>
                <span className="dec-version__v num">{v.v}</span>
                <span className="dec-version__note">
                  {v.note}
                  {v.v === version && '（当前）'}
                </span>
                <span className="dec-version__at num">{v.at}</span>
                {openV === v.v ? <I.IconChevronUp /> : <I.IconChevronDown />}
              </button>
              {openV === v.v && (
                <ul className="dec-version__files">
                  {PARTS.map((pt) => (
                    <li key={pt.short}>
                      <img src="/icons/filetype-word.svg" alt="" aria-hidden="true" width={20} height={20} />
                      <span className="num">
                        {D.code}_{pt.short}_{v.v}.docx
                      </span>
                      <Button variant="link" icon={I.IconPreviewer}>
                        预览
                      </Button>
                      <Button variant="link" icon={I.IconDownload} onClick={() => toast(`已开始下载 ${D.code}_${pt.short}_${v.v}.docx`)}>
                        下载
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ol>
      </Drawer>
    </div>
  )
}

/* ---------------- Agent 对话（mock） ---------------- */
const EXAMPLES = ['补齐资格性审查表缺失的证明材料', '补充商务评审标准表的业绩与信誉', '把技术方案扩写到覆盖全部技术评分点']
const MODELS = ['deepseek-v4-pro', 'deepseek-v4.1-flash', 'qwen3-max', 'kimi-k2', 'doubao-seed-1.6', 'glm-4.6', 'ernie-4.5-turbo', 'hunyuan-t1', 'minimax-m1']
type DraftState = 'pending' | 'accepted' | 'dropped'
type AgentMsg = { id: number; role: 'agent'; text: string; shown: number; thinking?: string[]; kind?: DraftKind; draft?: DraftState; version?: string; coverage?: string }
type Msg = { id: number; role: 'user'; text: string } | AgentMsg

export function ModelPill() {
  const [model, setModel] = useState(MODELS[0])
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (!open) return
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', off)
    document.addEventListener('keydown', esc)
    return () => (document.removeEventListener('mousedown', off), document.removeEventListener('keydown', esc))
  }, [open])
  return (
    <span className="model" ref={ref}>
      <button type="button" className="model__pill" aria-label={`模型：${model}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {model}
      </button>
      <div className={`tb-menu model__menu ${open ? 'is-open' : ''}`} role="menu">
        {MODELS.map((m) => (
          <button key={m} type="button" className="tb-menu__item" role="menuitemradio" aria-checked={m === model} onClick={() => (setModel(m), setOpen(false))}>
            {m}
            {m === model && <I.IconCheck />}
          </button>
        ))}
      </div>
    </span>
  )
}

function Thinking({ steps }: { steps: string[] }) {
  const [open, setOpen] = useState(false)
  return (
    <div className="think">
      <button type="button" className="think__toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? <I.IconChevronDown /> : <I.IconChevronRight />}
        思考过程
      </button>
      {open && (
        <ol className="think__steps">
          {steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
    </div>
  )
}

function DraftCard({ msg, onAccept, onDrop, onPreview }: { msg: AgentMsg; onAccept: () => void; onDrop: () => void; onPreview: () => void }) {
  const toast = useToast()
  const preset = chatPresets[msg.kind!]
  const state = msg.draft!
  return (
    <div className={`draft ${state === 'dropped' ? 'is-dropped' : ''}`}>
      <div className="draft__file">
        <img src="/icons/filetype-word.svg" alt="" aria-hidden="true" width={24} height={24} />
        <span className="draft__name">{preset.draft.name}</span>
        <Tag>草案</Tag>
      </div>
      <p className="draft__meta">{preset.draft.scope}</p>
      <div className="draft__ops">
        {/* 纳入后仍保留预览 / 下载；放弃后不再提供 */}
        {state !== 'dropped' && (
          <>
            <Button variant="link" onClick={onPreview}>
              预览
            </Button>
            <Button variant="link" onClick={() => toast(`已开始下载${preset.draft.name}`)}>
              下载
            </Button>
          </>
        )}
        <span className="draft__spacer" />
        {state === 'pending' ? (
          // 两个决定按钮成组、始终同一行
          <span className="draft__decide">
            <Button variant="ghost" onClick={onDrop}>
              不纳入
            </Button>
            <span className="dec-brand-btn">
              <Button variant="secondary" onClick={onAccept}>
                纳入正式稿
              </Button>
            </span>
          </span>
        ) : state === 'accepted' ? (
          <Status tone="success">已纳入 · {msg.version}</Status>
        ) : (
          <Status tone="neutral">已放弃</Status>
        )}
      </div>
    </div>
  )
}

/** 根据输入与当前缺口选择预置回答：点名的表优先，否则取第一个未补齐的表 */
function pickKind(text: string, gaps: DraftKind[]): DraftKind | null {
  if (/资格/.test(text) && gaps.includes('qual')) return 'qual'
  if (/技术(方案|评审|评分)/.test(text) && gaps.includes('tech')) return 'tech'
  if (/商务|业绩|信誉/.test(text) && gaps.includes('biz')) return 'biz'
  return gaps[0] ?? null
}

function Chat({ gaps, counts, onAccept, formal, onPrice, collapsed, onCollapse }: { gaps: DraftKind[]; counts: Counts; onAccept: (k: DraftKind) => string; formal: number; onPrice: (q: number) => void; collapsed: boolean; onCollapse: (v: boolean) => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [previewKind, setPreviewKind] = useState<DraftKind>('tech')
  const preview = useOverlay('drawer')
  const body = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const seq = useRef(0)
  const streaming = msgs.some((m) => m.role === 'agent' && m.shown < m.text.length)
  // 收起态：面板隐藏但保留会话；收起期间新增的 Agent 消息计为未读，显示在悬浮球上
  const agentCount = msgs.filter((m) => m.role === 'agent').length
  const seen = useRef(0)
  if (!collapsed) seen.current = agentCount
  const unread = collapsed ? agentCount - seen.current : 0
  const collapseBtn = useRef<HTMLDivElement>(null)
  const wasCollapsed = useRef(collapsed)
  useEffect(() => {
    // 焦点跟随：收起 → 悬浮球；展开 → 输入框
    if (wasCollapsed.current === collapsed) return
    wasCollapsed.current = collapsed
    if (collapsed) document.querySelector<HTMLButtonElement>('.agent-fab')?.focus()
    else box.current?.querySelector('textarea')?.focus()
  }, [collapsed])

  useEffect(() => {
    body.current?.scrollTo({ top: body.current.scrollHeight, behavior: 'auto' })
  }, [msgs, busy])

  // 逐字输出：每 30ms 追加 2–4 个字符；标点处稍作停顿；减少动态效果时直接显示全文
  useEffect(() => {
    const m = msgs.find((x): x is AgentMsg => x.role === 'agent' && x.shown < x.text.length)
    if (!m) return
    if (reducedMotion()) {
      setMsgs((l) => l.map((x) => (x.id === m.id ? { ...x, shown: m.text.length } : x)))
      return
    }
    const prev = m.text[m.shown - 1] ?? ''
    const delay = /[，。；：、]/.test(prev) ? 120 : 30
    const t = window.setTimeout(() => {
      setMsgs((l) => l.map((x) => (x.id === m.id && x.role === 'agent' ? { ...x, shown: Math.min(x.text.length, x.shown + 2 + Math.floor(Math.random() * 3)) } : x)))
    }, delay)
    return () => window.clearTimeout(t)
  }, [msgs])

  // 输入器随内容增高：2 行起，最多 5.5 行（上限由 CSS max-height 控制，超出内部滚动）
  const fit = () => {
    const ta = box.current?.querySelector('textarea')
    if (!ta) return
    ta.style.height = 'auto'
    ta.style.height = `${ta.scrollHeight}px`
  }
  useEffect(fit, [text])

  const push = (m: Omit<AgentMsg, 'id' | 'role' | 'shown'>) => setMsgs((l) => [...l, { id: ++seq.current, role: 'agent', shown: 0, ...m }])

  const send = async (raw: string) => {
    const t = raw.trim()
    if (!t || busy || streaming) return
    setText('')
    setMsgs((m) => [...m, { id: ++seq.current, role: 'user', text: t }])
    setBusy(true)
    await wait(1200)
    setBusy(false)
    // 改报价：只改正式稿报价（价格文件），不影响建议价、档位表与曲线
    const pm = /报价|价格/.test(t) && t.match(/(\d+(?:\.\d+)?)\s*万/)
    if (pm) {
      const q = Math.round(Number(pm[1]) * 100) / 100
      if (q <= 0 || q > 110) return push({ text: `报价需在 0–110 万（最高限价）之间，当前正式稿报价仍为 ${formal} 万。` })
      onPrice(q)
      return push({ text: `已将价格文件中的投标报价由 ${formal} 万改为 ${q} 万，写入正式稿；模型建议价仍为 109.00 万，档位表与曲线不变。${q < 103.02 ? '注意：该报价低于成本红线 103.02 万，须升级评审。' : ''}` })
    }
    const kind = pickKind(t, gaps)
    if (!kind) return push({ text: chatAllDone })
    const p = chatPresets[kind]
    const key: TableKey = kind
    const total = TABLES.find((x) => x.key === key)!.total
    const now = sum(counts)
    push({ text: p.reply, thinking: p.thinking, kind, draft: 'pending', coverage: `评审项 ${now}/${W.total} → ${now + total - counts[key]}/${W.total}（预期）` })
  }
  const patch = (id: number, f: Partial<AgentMsg>) => setMsgs((m) => m.map((x) => (x.id === id && x.role === 'agent' ? { ...x, ...f } : x)))

  return (
    <>
    {collapsed && (
      <>
        {/* 悬浮球机器人图标的炫彩流光描边：渐变色取自状态 / 品牌令牌，SMIL 平移形成流光；减少动态效果时静止 */}
        <svg className="fab-grad" aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="fab-grad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="24" y2="24" spreadMethod="reflect">
              <stop offset="0" className="fab-grad__s1" />
              <stop offset="0.35" className="fab-grad__s2" />
              <stop offset="0.7" className="fab-grad__s3" />
              <stop offset="1" className="fab-grad__s4" />
              {!reducedMotion() && <animateTransform attributeName="gradientTransform" type="translate" values="-24 -24; 24 24" dur="3s" repeatCount="indefinite" />}
            </linearGradient>
          </defs>
        </svg>
        <AgentFab unread={unread} onOpen={() => onCollapse(false)} />
      </>
    )}
    <aside className="dec-chat" aria-label="Agent 对话" hidden={collapsed}>
      <div className="dec-chat__head" ref={collapseBtn}>
        <AgentMark />
        <h3 className="dec-chat__title">Agent 对话</h3>
        <IconButton icon={I.IconSidebarCollapse} label="收起对话" size="row" onClick={() => onCollapse(true)} />
      </div>
      <div className="dec-chat__body" ref={body} aria-live="polite">
        {!msgs.length && !busy ? (
          <>
            <div className="dec-chat__empty">
              <AgentMark size="lg" />
              <h4 className="dec-chat__lead">有什么要改的，直接告诉我</h4>
              <p className="dec-chat__hint">复核生成内容后，用自然语言说明要改哪里；我会先出草案，你确认后才写入正式稿</p>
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
            {msgs.map((m) => {
              if (m.role === 'user')
                return (
                  <div key={m.id} className="msg msg--user">
                    {m.text}
                  </div>
                )
              const done = m.shown >= m.text.length
              return (
                <div key={m.id} className="msg msg--agent">
                  <AgentMark size="sm" />
                  <div className="msg__content">
                    {m.thinking && <Thinking steps={m.thinking} />}
                    <p className="msg__text">
                      {m.text.slice(0, m.shown)}
                      {!done && <span className="msg__caret" aria-hidden="true" />}
                    </p>
                    {/* 正文输出完毕后再出现草案卡（逐块） */}
                    {done && m.draft && (
                      <div className="msg__block">
                        <DraftCard
                          msg={m}
                          onPreview={() => (setPreviewKind(m.kind!), preview.show())}
                          onDrop={() => patch(m.id, { draft: 'dropped' })}
                          onAccept={() => {
                            const v = onAccept(m.kind!)
                            patch(m.id, { draft: 'accepted', version: v })
                            push({ text: chatPresets[m.kind!].accepted(v) })
                          }}
                        />
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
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
        <div className="dec-composer" ref={box}>
          <TextArea
            rows={2}
            placeholder="输入修改指令…"
            aria-label="输入修改指令"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              // Enter 发送；Shift+Enter 换行；输入法组字中不发送
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send(text)
              }
            }}
          />
          <div className="dec-composer__bar">
            <ModelPill />
            <button type="button" className="dec-send" aria-label="发送" disabled={!text.trim() || busy || streaming} onClick={() => send(text)}>
              <I.IconChevronUp />
            </button>
          </div>
        </div>
      </div>
      <Drawer ctl={preview} size="lg" title={chatPresets[previewKind].draft.name}>
        <article className="doc-preview">
          <h4 className="doc-preview__h">{chatPresets[previewKind].preview.title}</h4>
          <ul className="doc-preview__list">
            {chatPresets[previewKind].preview.body.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <p>{chatPresets[previewKind].reply}</p>
          <p className="doc-preview__note">预览为草案摘要；完整文件预览下一轮接入。</p>
        </article>
      </Drawer>
    </aside>
    </>
  )
}

/* ---------------- 页面 ---------------- */
export function DecisionPage() {
  const p = usePhase()
  const toast = useToast()
  const confirm = useOverlay()
  const [view, setView] = useState<StepKey>('file')
  const [files, setFiles] = useState<UFile[]>([])
  const [target, setTarget] = useState<Counts | null>(null)
  const [version, setVersion] = useState(W.version)
  const [versions, setVersions] = useState<Version[]>(W.versions)
  // 正式稿报价：写入价格文件的数，与模型建议价分开存；对话改报价只改这里
  const [formal, setFormal] = useState(109)
  // Agent 对话收起：主区占满整行，右下角出现悬浮球（ds AgentFab）
  const [chatCollapsed, setChatCollapsed] = useState(false)
  const { shown, current } = useWriting(target)
  const panel = useRef<HTMLDivElement>(null)
  const fid = useRef(0)

  // 每次进入本页：回到「未上传」默认态
  useLayoutEffect(() => {
    setPhase('empty')
    setCovered(W.done)
    setImpact('none')
  }, [])
  useEffect(() => {
    panel.current?.scrollTo({ top: 0 }) // scrollTo 可能返回 Promise，不能作为 effect 返回值
  }, [view])

  const patch = (id: number, f: Partial<UFile>) => setFiles((l) => l.map((x) => (x.id === id ? { ...x, ...f } : x)))
  // 新增文件：上传中 0→100%（约 1.2s）→ 待解析；不自动解析
  const addFile = (name: string, size: string, source: string) => {
    const id = ++fid.current
    setFiles((l) => [...l, { id, name, size, source, state: '上传中', progress: 0 }])
    const start = performance.now()
    const tick = window.setInterval(() => {
      const pr = Math.min(100, Math.round(((performance.now() - start) / 1200) * 100))
      patch(id, { progress: pr })
      if (pr >= 100) {
        window.clearInterval(tick)
        patch(id, { state: '待解析' })
      }
    }, 100)
  }
  // 解析：自动跳到 ② 解析结果（骨架屏），约 1.5s 后显示内容
  const runParse = async () => {
    const first = phase !== 'parsed'
    setFiles((l) => l.map((x) => ({ ...x, state: '解析中' })))
    if (first) setPhase('parsing')
    setImpact('none')
    setView('parse')
    await wait(3500) // 骨架屏展示约 3.5s（300ms 阈值后出现）
    setFiles((l) => l.map((x) => ({ ...x, state: '已解析' })))
    if (first) {
      setPhase('parsed')
      setTarget(INITIAL) // ③ 从 0 开始模拟编写
      // 解析结果完整显示后停留片刻，再自动转到 ③ 文件编写（用户已切走则不打扰）
      await wait(1500)
      setView((v) => (v === 'parse' ? 'write' : v))
    } else setImpact('open')
  }
  // 首次直接解析；已有解析结果时走更换确认（重新解析 / 新文件解析）
  const onParse = () => (phase === 'parsed' ? confirm.show() : runParse())

  // 对话纳入：对应评审表补齐为「通过」，版本 +1；全部补齐后覆盖率 100%，顶栏「定稿」可用
  const verRef = useRef(W.version)
  const onAccept = (k: DraftKind) => {
    const n = Number(verRef.current.slice(1)) + 0.1
    const v = `V${n.toFixed(1)}`
    verRef.current = v
    const full = TABLES.find((t) => t.key === k)!.total
    const next = { ...(target ?? INITIAL), [k]: full }
    setTarget(next)
    setCovered(sum(next))
    setVersion(v)
    const d = new Date()
    const at = `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    setVersions((l) => [{ v, at, note: `对话纳入 · ${chatPresets[k].table}` }, ...l])
    toast(`已纳入正式稿 · ${v}`)
    return v
  }

  const writingNow = current !== null
  const fileParsing = files.some((f) => f.state === '解析中')
  const parsingNow = p === 'parsing' || fileParsing
  const total = sum(shown)
  const anyPending = files.some((f) => f.state === '待解析')
  const latest = target ?? INITIAL
  const gaps = (['qual', 'biz', 'tech'] as DraftKind[]).filter((k) => latest[k] < TABLES.find((t) => t.key === k)!.total)
  const allCovered = sum(latest) === W.total
  const steps: Step[] =
    p === 'empty'
      ? [
          { key: 'file', name: '招标文件', state: 'active', meta: anyPending ? '待解析' : '待上传' },
          { key: 'parse', name: '解析结果', state: 'pending', meta: '未开始' },
          { key: 'write', name: '文件编写', state: 'pending', meta: '未开始' },
        ]
      : p === 'parsing'
        ? [
            { key: 'file', name: '招标文件', state: 'done', meta: `已上传 · ${files.length} 个文件` },
            { key: 'parse', name: '解析结果', state: 'active', meta: '解析中…' },
            { key: 'write', name: '文件编写', state: 'pending', meta: '未开始' },
          ]
        : [
            { key: 'file', name: '招标文件', state: 'done', meta: `已解析 · ${D.file.size}` },
            { key: 'parse', name: '解析结果', state: 'done', meta: fileParsing ? '重新解析中…' : `3 章 0 节 · ${W.total} 项` },
            {
              key: 'write',
              name: '文件编写',
              state: allCovered && !writingNow ? 'done' : 'active',
              meta: allCovered && !writingNow ? `已完成 · ${total}/${W.total}` : `${writingNow ? '编写中' : '进行中'} · ${total}/${W.total}`,
              progress: allCovered && !writingNow ? undefined : Math.round((total / W.total) * 100),
            },
          ]
  const running = parsingNow || writingNow
  const agent = p === 'empty' && !files.length ? { text: '待上传', tone: 'neutral' as const } : allCovered && !running ? { text: '已完成', tone: 'success' as const } : { text: '运行中', tone: 'info' as const }
  // 覆盖率达标后不再提示「评审项覆盖率未达 100%」
  const warnings = D.warnings.filter((w) => !(allCovered && w.text.includes('覆盖率')))

  return (
    <div className="dec">
      {p === 'parsed' && warnings.length > 0 && (
        <div className="dec-warn" role="status">
          <I.IconWarning className="dec-warn__icon" aria-hidden="true" />
          <span className="dec-warn__title">
            本阶段预警 <span className="num">{warnings.length}</span> 项
          </span>
          {warnings.map((w) => (
            <span key={w.text} className="dec-warn__item">
              <span className="pcard__tag is-warning">
                <Tag>{w.tag}</Tag>
              </span>
              {w.text}
            </span>
          ))}
        </div>
      )}
      <div className={`dec-body ${chatCollapsed ? 'is-chat-collapsed' : ''}`}>
        <div className="dec-main" ref={panel}>
          <Rail steps={steps} view={view} onView={setView} agent={agent} running={running} />
          {/* 三个面板都挂载、只隐藏未选中的：切换查看时保留状态 */}
          <div id="dec-panel" role="tabpanel" className="dec-panel">
            <div hidden={view !== 'file'}>
              <FileStep files={files} onAdd={addFile} onRemove={(id) => setFiles((l) => l.filter((x) => x.id !== id))} onParse={onParse} parsed={p === 'parsed'} />
            </div>
            {p !== 'empty' && (
              <div hidden={view !== 'parse'}>
                <ParseStep loading={parsingNow} />
              </div>
            )}
            {p === 'parsed' && (
              <div hidden={view !== 'write'}>
                <WriteStep shown={shown} current={current} version={version} versions={versions} formal={formal} />
                <FinalizeBar />
              </div>
            )}
          </div>
        </div>
        <Chat gaps={gaps} counts={latest} onAccept={onAccept} formal={formal} onPrice={(q) => (setFormal(q), toast(`正式稿报价已改为 ${q} 万`))} collapsed={chatCollapsed} onCollapse={setChatCollapsed} />
      </div>
      <ConfirmDialog ctl={confirm} title="重新解析招标文件" confirmText="确认重新解析" onConfirm={runParse}>
        重新解析后 Agent 将判断后续内容需要「重写 / 补充 / 仅修改」；当前 5 张评审表 · 57 项与已生成内容将基于新文件重新评估；旧版本保留。
      </ConfirmDialog>
    </div>
  )
}
