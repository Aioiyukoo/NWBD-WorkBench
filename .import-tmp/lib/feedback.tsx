import { createContext, useCallback, useContext, useEffect, useRef, useState, type ComponentType, type ReactElement, type ReactNode, type SVGProps } from 'react'
import { cloneElement } from 'react'
import { createPortal } from 'react-dom'
import * as I from './icons'

/* 分工（v2.11）：全局提醒 = 回执（你刚做的事）；站内通知 = 消息（别人或系统发生的事）；信息气泡 = 注释（控件是什么）。 */

/* JS 侧数值与 tokens.css 同值登记 */
/* 时长以组件常量为准（tokens.css 不再登记对应时长令牌） */
const TIP_DELAY = 400 // 信息气泡延迟出现
const EXIT_MS = 150 // 与 --duration-exit 一致
const GN_MAX = 2
const GN_MS = 3000 // 全局提醒停留
const GN_MS_ACTION = 5000 // 带「撤销」的全局提醒停留
const IN_MAX = 3
const IN_MS = 5000 // 次要站内通知停留


/* 站内通知的图标色块（原 atoms.IconTile，仅此处使用） */
type TileTone = 'brand' | 'success' | 'warning' | 'danger' | 'processing' | 'pending'
function IconTile({ icon: Ico, tone, solid }: { icon: ComponentType<SVGProps<SVGSVGElement>>; tone: TileTone; solid?: boolean }) {
  return (
    <span className={`icon-tile icon-tile--${tone} ${solid ? 'is-solid' : ''}`} aria-hidden="true">
      <Ico />
    </span>
  )
}

/* ================= 信息气泡 =================
 * 全站唯一实现：任何带 data-tip 的元素自动获得气泡（委托在 document 上）。
 * hover / focus 后延迟 TIP_DELAY（400ms）出现，移出或失焦立即消失；只放文本，不可交互（pointer-events: none）。
 * 位置优先下方，空间不足翻转到上方；水平居中；data-tip-pos="right" 时放右侧（侧栏折叠态）。
 * 触屏设备（hover: none）不启用。气泡与触发元素通过 aria-describedby 关联。 */
export function TooltipLayer() {
  const [tip, setTip] = useState<{ text: string; x: number; y: number; place: 'top' | 'bottom' | 'right' } | null>(null)
  const timer = useRef(0)
  const target = useRef<HTMLElement | null>(null)
  const bubble = useRef<HTMLDivElement>(null)
  const id = 'app-tooltip'

  useEffect(() => {
    // 触屏设备不启用：pointerType 为 touch 的悬停事件直接忽略（见 over）
    const hide = () => {
      window.clearTimeout(timer.current)
      const t = target.current
      if (t && t.getAttribute('aria-describedby') === id) t.removeAttribute('aria-describedby')
      target.current = null
      setTip(null)
    }
    const show = (el: HTMLElement) => {
      if (target.current === el) return
      hide()
      target.current = el
      timer.current = window.setTimeout(() => {
        if (target.current !== el || !el.isConnected || (el as HTMLButtonElement).disabled) return
        const text = el.dataset.tip
        if (!text) return
        el.setAttribute('aria-describedby', id)
        const r = el.getBoundingClientRect()
        const pref = el.dataset.tipPos === 'right' ? 'right' : el.dataset.tipPos === 'top' ? 'top' : 'bottom'
        setTip({ text, x: pref === 'right' ? r.right : r.left + r.width / 2, y: pref === 'right' ? r.top + r.height / 2 : pref === 'top' ? r.top : r.bottom, place: pref })
      }, TIP_DELAY)
    }
    const over = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-tip]')
      if (el) show(el)
      else if (target.current) hide()
    }
    const out = (e: PointerEvent) => {
      const el = target.current
      if (el && !el.contains(e.relatedTarget as Node | null)) hide()
    }
    const focusIn = (e: FocusEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>('[data-tip]')
      if (el && (e.target as HTMLElement).matches(':focus-visible')) show(el)
    }
    const focusOut = (e: FocusEvent) => {
      if (target.current && target.current.contains(e.target as Node)) hide()
    }
    const key = (e: KeyboardEvent) => e.key === 'Escape' && hide()
    document.addEventListener('pointerover', over)
    document.addEventListener('pointerout', out)
    document.addEventListener('focusin', focusIn)
    document.addEventListener('focusout', focusOut)
    document.addEventListener('pointerdown', hide, true)
    document.addEventListener('keydown', key)
    window.addEventListener('scroll', hide, true)
    return () => {
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerout', out)
      document.removeEventListener('focusin', focusIn)
      document.removeEventListener('focusout', focusOut)
      document.removeEventListener('pointerdown', hide, true)
      document.removeEventListener('keydown', key)
      window.removeEventListener('scroll', hide, true)
    }
  }, [])

  // 放置：下方放不下翻转到上方；水平居中并夹在视口内
  useEffect(() => {
    const b = bubble.current
    if (!tip || !b) return
    const gap = parseFloat(getComputedStyle(b).getPropertyValue('--tooltip-gap')) || 6
    const w = b.offsetWidth
    const h = b.offsetHeight
    let place = tip.place
    if (place === 'bottom' && tip.y + gap + h > window.innerHeight) place = 'top'
    if (place === 'top' && tip.y - gap - h < 0) place = 'bottom'
    let left: number
    let top: number
    if (place === 'right') {
      left = tip.x + gap
      top = tip.y - h / 2
    } else {
      const t = target.current?.getBoundingClientRect()
      left = Math.min(Math.max(gap, tip.x - w / 2), window.innerWidth - w - gap)
      top = place === 'bottom' ? (t?.bottom ?? tip.y) + gap : (t?.top ?? tip.y) - gap - h
    }
    b.style.left = `${left}px`
    b.style.top = `${top}px`
    b.dataset.place = place
    b.classList.add('is-on')
  }, [tip])

  if (!tip) return null
  return createPortal(
    <div ref={bubble} id={id} role="tooltip" className="tooltip">
      {tip.text}
    </div>,
    document.body,
  )
}

/** 声明式写法：给子元素加上 data-tip（实际渲染由 TooltipLayer 统一完成） */
export function Tooltip({ content, children, placement }: { content: string; children: ReactElement<Record<string, unknown>>; placement?: 'top' | 'right' }) {
  return cloneElement(children, { 'data-tip': content, 'data-tip-pos': placement })
}

/* ================= 计时器（悬停暂停） ================= */
function useDismissTimer(ms: number | null, onDone: () => void) {
  const left = useRef(ms ?? 0)
  const start = useRef(0)
  const t = useRef(0)
  const done = useRef(onDone)
  done.current = onDone
  const resume = useCallback(() => {
    if (ms == null) return
    start.current = Date.now()
    t.current = window.setTimeout(() => done.current(), left.current)
  }, [ms])
  const pause = useCallback(() => {
    if (ms == null) return
    window.clearTimeout(t.current)
    left.current -= Date.now() - start.current
  }, [ms])
  useEffect(() => {
    resume()
    return () => window.clearTimeout(t.current)
  }, [resume])
  return { pause, resume }
}

/* ================= 全局提醒 ================= */
export type NoticeTone = 'success' | 'danger' | 'warning' | 'info'
const TONE_ICON: Record<NoticeTone, ComponentType<SVGProps<SVGSVGElement>>> = { success: I.IconSuccess, danger: I.IconDanger, warning: I.IconWarning, info: I.IconInfo }
export interface GlobalNoticeInput {
  tone?: NoticeTone
  text: string
  /** 仅「撤销」类单个操作 */
  action?: { label: string; onClick: () => void }
  closable?: boolean
}
type GN = GlobalNoticeInput & { id: number; leaving?: boolean }

function GlobalNoticeItem({ n, onClose }: { n: GN; onClose: () => void }) {
  const tone = n.tone ?? 'success'
  const Ico = TONE_ICON[tone]
  const { pause, resume } = useDismissTimer(n.leaving ? null : n.action ? GN_MS_ACTION : GN_MS, onClose)
  return (
    <div
      className={`gnotice st-${tone} ${n.leaving ? 'is-exit' : ''} ${n.text.length > 30 ? 'is-two-line' : ''}`}
      role="status"
      aria-live={tone === 'danger' ? 'assertive' : 'polite'}
      onMouseEnter={pause}
      onMouseLeave={resume}
    >
      <Ico />
      <span className="gnotice__text">{n.text}</span>
      {n.action && (
        <button
          type="button"
          className="btn btn--link gnotice__action"
          onClick={() => {
            n.action!.onClick()
            onClose()
          }}
        >
          {n.action.label}
        </button>
      )}
      {n.closable && (
        <button type="button" className="btn btn--ghost icon-btn icon-btn--row" aria-label="关闭提醒" onClick={onClose}>
          <I.IconX />
        </button>
      )}
    </div>
  )
}

/* ================= 站内通知 ================= */
export interface InAppNoticeInput {
  /** important：不自动消失；minor：无操作，IN_MS 后消失 */
  level?: 'minor' | 'important'
  title: string
  body?: string
  time?: string
  icon?: ComponentType<SVGProps<SVGSVGElement>>
  tone?: TileTone
  /** 最多 1 个按钮或文字链接；仅 important 可带 */
  action?: { label: string; onClick: () => void; link?: boolean }
}
type IN = InAppNoticeInput & { id: number; leaving?: boolean }

function InAppNoticeItem({ n, onClose }: { n: IN; onClose: () => void }) {
  const important = n.level === 'important'
  const { pause, resume } = useDismissTimer(n.leaving || important ? null : IN_MS, onClose)
  return (
    <div className={`inotice ${n.leaving ? 'is-exit' : ''}`} role={important ? 'alert' : 'status'} onMouseEnter={pause} onMouseLeave={resume}>
      {n.icon && <IconTile icon={n.icon} tone={n.tone ?? 'brand'} />}
      <div className="inotice__main">
        <b className="inotice__title">{n.title}</b>
        {n.body && <p className="inotice__body">{n.body}</p>}
        {n.time && <span className="inotice__time">{n.time}</span>}
        {important && n.action && (
          <div className="inotice__action">
            <button
              type="button"
              className={n.action.link ? 'btn btn--link' : 'btn btn--secondary btn--sm'}
              onClick={() => {
                n.action!.onClick()
                onClose()
              }}
            >
              {n.action.label}
            </button>
          </div>
        )}
      </div>
      <button type="button" className="btn btn--ghost icon-btn icon-btn--row inotice__close" aria-label="关闭通知" onClick={onClose}>
        <I.IconX />
      </button>
    </div>
  )
}

/* ================= Provider ================= */
const GlobalCtx = createContext<(n: GlobalNoticeInput) => void>(() => {})
const InAppCtx = createContext<(n: InAppNoticeInput) => void>(() => {})
export const useGlobalNotice = () => useContext(GlobalCtx)
export const useInAppNotice = () => useContext(InAppCtx)

function FeedbackProvider({ children }: { children: ReactNode }) {
  const seq = useRef(0)
  const [gns, setGns] = useState<GN[]>([])
  const [ins, setIns] = useState<IN[]>([])
  const [queue, setQueue] = useState<IN[]>([])

  const leave = <T extends { id: number; leaving?: boolean }>(set: React.Dispatch<React.SetStateAction<T[]>>, id: number) => {
    set((l) => l.map((x) => (x.id === id ? { ...x, leaving: true } : x)))
    window.setTimeout(() => set((l) => l.filter((x) => x.id !== id)), EXIT_MS)
  }
  const pushGlobal = useCallback((n: GlobalNoticeInput) => {
    const id = ++seq.current
    setGns((l) => {
      const live = l.filter((x) => !x.leaving)
      // 同时最多 2 条：超出时最早的立即退场
      const drop = live.length >= GN_MAX ? live.slice(0, live.length - GN_MAX + 1).map((x) => x.id) : []
      drop.forEach((d) => window.setTimeout(() => setGns((m) => m.filter((x) => x.id !== d)), EXIT_MS))
      return [...l.map((x) => (drop.includes(x.id) ? { ...x, leaving: true } : x)), { ...n, id }]
    })
  }, [])
  const pushInApp = useCallback((n: InAppNoticeInput) => setQueue((q) => [...q, { ...n, id: ++seq.current }]), [])
  // 同时最多 3 条，超出排队；有空位时依次补上
  useEffect(() => {
    const live = ins.filter((x) => !x.leaving).length
    if (live < IN_MAX && queue.length) {
      const take = queue.slice(0, IN_MAX - live)
      setQueue((q) => q.slice(take.length))
      setIns((l) => [...l, ...take])
    }
  }, [ins, queue])

  return (
    <GlobalCtx.Provider value={pushGlobal}>
      <InAppCtx.Provider value={pushInApp}>
        {children}
        {createPortal(
          <>
            <div className="gnotice-stack" aria-label="全局提醒">
              {gns.map((n) => (
                <GlobalNoticeItem key={n.id} n={n} onClose={() => leave(setGns, n.id)} />
              ))}
            </div>
            <div className="inotice-stack" aria-label="站内通知">
              {ins.map((n) => (
                <InAppNoticeItem key={n.id} n={n} onClose={() => leave(setIns, n.id)} />
              ))}
              {queue.length > 0 && <span className="inotice-queue">还有 {queue.length} 条通知排队中</span>}
            </div>
            <TooltipLayer />
          </>,
          document.body,
        )}
      </InAppCtx.Provider>
    </GlobalCtx.Provider>
  )
}

/* FeedbackProvider 与 ToastProvider 是同一个组件：内部实现名为 FeedbackProvider，对外只以 ToastProvider 导出。
 * 应用代码一律从 components/Toast 导入 ToastProvider。 */
export { FeedbackProvider as ToastProvider }
