import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import * as I from '../../lib/icons'
import { Button } from '../Button'

/* ================= 阻塞浮层管理 =================
 * 同一时刻只允许一层阻塞浮层（Dialog / Confirm / Drawer 互斥），遮罩只有一层。
 * 唯一例外（v2.10）：超大弹窗（mega）已是页面级容器，其上允许再开一个右侧抽屉；抽屉内仍不允许开弹窗。
 * show() 被拒绝时返回 false，调用方据此改为行内确认等。只有栈顶浮层响应 Esc / Tab。 */
export type OverlayKind = 'dialog' | 'mega' | 'drawer'
const stack: { id: string; kind: OverlayKind }[] = []
const claim = (id: string, kind: OverlayKind) => {
  if (stack.some((e) => e.id === id)) return true
  const top = stack[stack.length - 1]
  if (top && !(top.kind === 'mega' && kind === 'drawer')) return false
  stack.push({ id, kind })
  return true
}
const release = (id: string) => {
  const i = stack.findIndex((e) => e.id === id)
  if (i >= 0) stack.splice(i, 1)
}
const isTop = (id: string) => stack[stack.length - 1]?.id === id
const isStacked = (id: string) => stack.findIndex((e) => e.id === id) > 0
let locks = 0
const EXIT_MS = 150 // 与 --duration-exit 一致

export interface OverlayCtl {
  id: string
  kind: OverlayKind
  open: boolean
  show: () => boolean
  hide: () => void
  trigger: React.MutableRefObject<HTMLElement | null>
}

export function useOverlay(kind: OverlayKind = 'dialog'): OverlayCtl {
  const id = useId()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLElement | null>(null)
  const show = useCallback(() => {
    if (!claim(id, kind)) return false
    trigger.current = document.activeElement as HTMLElement
    setOpen(true)
    return true
  }, [id, kind])
  const hide = useCallback(() => setOpen(false), [])
  return { id, kind, open, show, hide, trigger }
}

export const overlayOpen = () => stack.length > 0

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/* ================= 基础浮层 ================= */
function Overlay({
  ctl,
  kind,
  placement = 'center',
  maskClosable,
  onEsc,
  labelledBy,
  panelClass,
  children,
}: {
  ctl: OverlayCtl
  kind: 'dialog' | 'drawer'
  placement?: 'center' | 'right' | 'bottom'
  maskClosable: boolean
  onEsc: () => void
  labelledBy: string
  panelClass: string
  children: ReactNode
}) {
  const [mounted, setMounted] = useState(ctl.open)
  const [exiting, setExiting] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const escRef = useRef(onEsc)
  escRef.current = onEsc

  // 打开 / 关闭：关闭时保留到退出动效结束，再释放占位并把焦点还给触发元素
  useEffect(() => {
    if (ctl.open) {
      setMounted(true)
      setExiting(false)
      return
    }
    if (!mounted) return
    setExiting(true)
    const t = setTimeout(() => {
      setMounted(false)
      setExiting(false)
      release(ctl.id)
      ctl.trigger.current?.focus?.()
    }, EXIT_MS)
    return () => clearTimeout(t)
  }, [ctl.open]) // eslint-disable-line react-hooks/exhaustive-deps

  // 锁定底层滚动：主滚动容器保留 scrollbar-gutter，不跳动
  useEffect(() => {
    if (!mounted) return
    locks += 1
    document.documentElement.classList.add('is-overlay-open')
    return () => {
      locks -= 1
      if (locks === 0) document.documentElement.classList.remove('is-overlay-open')
    }
  }, [mounted])
  const stacked = mounted && isStacked(ctl.id)

  // 焦点移入第一个可操作元素（无则标题）
  useEffect(() => {
    if (!mounted || exiting) return
    const p = panel.current
    if (!p) return
    const body = p.querySelector<HTMLElement>('[data-autofocus]') ?? p.querySelector<HTMLElement>(`.ov-body ${FOCUSABLE}, .ov-foot ${FOCUSABLE}`) ?? p.querySelector<HTMLElement>(FOCUSABLE)
    ;(body ?? p.querySelector<HTMLElement>(`#${CSS.escape(labelledBy)}`))?.focus()
  }, [mounted]) // eslint-disable-line react-hooks/exhaustive-deps

  // 键盘：监听在 document 上，焦点意外落到浮层外时也能 Esc / Tab 回到浮层内
  useEffect(() => {
    if (!mounted || exiting) return
    const onKey = (e: KeyboardEvent) => {
      if (!isTop(ctl.id)) return
      if (e.key === 'Escape') {
        e.preventDefault()
        escRef.current()
        return
      }
      if (e.key !== 'Tab') return
      // 焦点陷阱：Tab 在浮层内循环
      const p = panel.current
      const list = [...(p?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])].filter((el) => el.offsetParent !== null)
      if (!list.length) return e.preventDefault()
      const first = list[0]
      const last = list[list.length - 1]
      const inside = p?.contains(document.activeElement)
      if (!inside) (e.preventDefault(), (e.shiftKey ? last : first).focus())
      else if (e.shiftKey && document.activeElement === first) (e.preventDefault(), last.focus())
      else if (!e.shiftKey && document.activeElement === last) (e.preventDefault(), first.focus())
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [mounted, exiting])

  if (!mounted) return null

  return createPortal(
    <div
      className={`ov-mask ov-mask--${placement} ${kind === 'drawer' ? 'is-drawer' : ''} ${stacked ? 'is-stacked' : ''} ${exiting ? 'is-exit' : ''}`}
      onMouseDown={(e) => {
        if (e.target !== e.currentTarget) return
        e.preventDefault() // 点遮罩不夺走浮层内焦点
        if (maskClosable) escRef.current()
      }}
    >
      <div ref={panel} className={`ov-panel ${panelClass}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        {children}
      </div>
    </div>,
    document.body,
  )
}

function Head({ id, title, onClose, closeLabel = '关闭' }: { id: string; title: ReactNode; onClose?: () => void; closeLabel?: string }) {
  return (
    <div className="ov-head">
      <h2 id={id} className="ov-title" tabIndex={-1}>
        {title}
      </h2>
      {onClose && (
        <button type="button" className="btn btn--ghost icon-btn icon-btn--md" aria-label={closeLabel} data-tip={closeLabel} onClick={onClose}>
          <I.IconX />
        </button>
      )}
    </div>
  )
}

/* ================= 信息展示 ================= */
const DIALOG_W = { simple: 'sm', long: 'md', doc: 'lg', media: 'lg' } as const
export function Dialog({
  ctl,
  title,
  variant = 'simple',
  meta,
  children,
  footerExtra,
}: {
  ctl: OverlayCtl
  title: ReactNode
  variant?: 'simple' | 'long' | 'doc' | 'media'
  meta?: ReactNode
  children: ReactNode
  /** 追加变体（本项目新增，待回流 Kaolin，见 docs/DS-TODO.md）：渲染在内置「关闭」按钮之后的额外操作；不传时行为不变 */
  footerExtra?: ReactNode
}) {
  const tid = useId()
  return (
    <Overlay ctl={ctl} kind="dialog" maskClosable onEsc={ctl.hide} labelledBy={tid} panelClass={`dialog dialog--${DIALOG_W[variant]} dialog--${variant}`}>
      <Head id={tid} title={title} />
      {meta && <div className="dialog__meta">{meta}</div>}
      <div className="ov-body">{children}</div>
      <div className="ov-foot">
        {/* 信息展示只有一个按钮 */}
        <Button onClick={ctl.hide}>关闭</Button>
        {footerExtra}
      </div>
    </Overlay>
  )
}

/* ================= 信息确认 ================= */
export function ConfirmDialog({
  ctl,
  title,
  children,
  confirmText,
  danger,
  onConfirm,
}: {
  ctl: OverlayCtl
  /** 写“要做什么”，不写问句 */
  title: ReactNode
  /** 写后果或操作摘要；危险操作必须写清后果 */
  children: ReactNode
  /** 动词：删除 / 导出 / 发布；禁止“确定”“是” */
  confirmText: string
  danger?: boolean
  onConfirm: () => void | Promise<void>
}) {
  const tid = useId()
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    if (!ctl.open) setBusy(false)
  }, [ctl.open])
  const confirm = async () => {
    setBusy(true)
    await onConfirm()
    setBusy(false)
    ctl.hide()
  }
  return (
    <Overlay
      ctl={ctl}
      kind="dialog"
      maskClosable // 本项目修改（DS-TODO 第 91 条）：危险确认点遮罩 = 取消，同样关闭
      onEsc={() => !busy && ctl.hide()}
      labelledBy={tid}
      panelClass={`dialog dialog--sm dialog--confirm ${danger ? 'is-danger' : ''}`}
    >
      <Head id={tid} title={title} />
      <div className="ov-body">{children}</div>
      <div className="ov-foot">
        <Button onClick={ctl.hide} disabled={busy} data-autofocus={danger ? true : undefined}>
          取消
        </Button>
        <Button variant={danger ? 'danger-solid' : 'primary'} loading={busy} onClick={confirm}>
          {confirmText}
        </Button>
      </div>
    </Overlay>
  )
}

/* ================= 表单操作 ================= */
export function FormDialog({
  ctl,
  title,
  size = 'md',
  dirty,
  submitText,
  onSubmit,
  onDiscard,
  children,
}: {
  ctl: OverlayCtl
  title: ReactNode
  size?: 'sm' | 'md' | 'lg'
  dirty: boolean
  submitText: string
  /** 返回 true 表示成功（关闭）；false 表示失败（保持打开，错误由调用方显示在字段下） */
  onSubmit: () => Promise<boolean>
  onDiscard?: () => void
  children: (busy: boolean) => ReactNode
}) {
  const tid = useId()
  const [busy, setBusy] = useState(false)
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!ctl.open) (setBusy(false), setAsking(false))
  }, [ctl.open])
  // 有修改：Esc / 关闭先确认（在同一浮层内替换为确认内容，不叠第二层）
  const requestClose = () => {
    if (busy) return
    if (dirty && !asking) return setAsking(true)
    if (asking) return setAsking(false)
    ctl.hide()
  }
  const submit = async () => {
    setBusy(true)
    const ok = await onSubmit()
    setBusy(false)
    if (ok) ctl.hide()
  }
  // 本项目修改（DS-TODO 第 91 条）：点遮罩与 Esc 同样关闭；有修改时仍先在同一浮层内确认放弃
  return (
    <Overlay ctl={ctl} kind="dialog" maskClosable onEsc={requestClose} labelledBy={tid} panelClass={`dialog dialog--${size} dialog--form`}>
      <Head id={tid} title={title} onClose={requestClose} />
      {asking ? (
        <div className="ov-body ov-discard" role="alertdialog" aria-label="放弃未保存的修改">
          <I.IconWarning />
          <div>
            <b>放弃未保存的修改</b>
            <p>关闭后，本次填写的内容不会保留。</p>
          </div>
        </div>
      ) : (
        <form
          className="ov-body"
          id={`${tid}-form`}
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <fieldset disabled={busy} className="ov-fieldset">
            {children(busy)}
          </fieldset>
        </form>
      )}
      <div className="ov-foot">
        {asking ? (
          <>
            <Button onClick={() => setAsking(false)} data-autofocus>
              继续编辑
            </Button>
            <Button variant="danger-solid" onClick={() => (onDiscard?.(), ctl.hide())}>
              放弃修改
            </Button>
          </>
        ) : (
          <>
            <Button onClick={requestClose} disabled={busy}>
              取消
            </Button>
            <Button variant="primary" type="submit" form={`${tid}-form`} loading={busy}>
              {submitText}
            </Button>
          </>
        )}
      </div>
    </Overlay>
  )
}

/* ================= 抽屉 ================= */
export function Drawer({
  ctl,
  title,
  placement = 'right',
  size = 'sm',
  footer,
  children,
}: {
  ctl: OverlayCtl
  title: ReactNode
  placement?: 'right' | 'bottom'
  /** 右：sm 480 / md 640 / lg 720；底：auto / md 60% / lg 80% */
  size?: 'auto' | 'sm' | 'md' | 'lg'
  footer?: ReactNode
  children: ReactNode
}) {
  const tid = useId()
  return (
    <Overlay ctl={ctl} kind="drawer" placement={placement} maskClosable onEsc={ctl.hide} labelledBy={tid} panelClass={`drawer drawer--${placement} drawer--${size}`}>
      <Head id={tid} title={title} onClose={ctl.hide} />
      <div className="ov-body">{children}</div>
      {footer && <div className="ov-foot">{footer}</div>}
    </Overlay>
  )
}

/* ================= v2.10 · 未保存确认（在同一浮层内替换内容，不叠第二层） ================= */
function DiscardPane() {
  return (
    <div className="ov-body ov-discard" role="alertdialog" aria-label="放弃未保存的修改">
      <I.IconWarning />
      <div>
        <b>放弃未保存的修改</b>
        <p>关闭后，本次填写的内容不会保留。</p>
      </div>
    </div>
  )
}
function useDiscard(ctl: OverlayCtl, dirty: boolean, busy: boolean, onDiscard?: () => void) {
  const [asking, setAsking] = useState(false)
  useEffect(() => {
    if (!ctl.open) setAsking(false)
  }, [ctl.open])
  const requestClose = () => {
    if (busy) return
    if (asking) return setAsking(false)
    if (dirty) return setAsking(true)
    ctl.hide()
  }
  const discardFoot = (
    <>
      <Button onClick={() => setAsking(false)} data-autofocus>
        继续编辑
      </Button>
      <Button variant="danger-solid" onClick={() => (onDiscard?.(), ctl.hide())}>
        放弃修改
      </Button>
    </>
  )
  return { asking, requestClose, discardFoot }
}
