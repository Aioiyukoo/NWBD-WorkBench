import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as I from '../../lib/icons'

/* Agent 面板：位于主区右侧 span 8；HEAD 固定、BODY 独立滚动、FOOT 输入区固定。
 * 约束：面板不承载主流程必填操作（提交、确认等主流程操作都不在面板里）；宽度恒为 span 8，不随内容变化。 */

type Msg =
  | { id: number; kind: 'user'; text: string; mention?: string }
  | { id: number; kind: 'assistant'; text: string; streaming?: boolean }
  | { id: number; kind: 'tool'; name: string; status: 'running' | 'done' | 'failed'; ms?: number; args: string }
  | { id: number; kind: 'card'; title: string; summary: string; action: string }
  | { id: number; kind: 'error'; text: string; retry: string }

type NewMsg = Msg extends infer M ? (M extends Msg ? Omit<M, 'id'> : never) : never

/* 业务文案全部由 props 传入；respond 决定一次回复的内容（开场白 → 工具调用 → 正文 → 结果卡 / 出错）。 */
export interface AgentReply {
  /** 工具调用前的一句开场 */
  lead: string
  tool: { name: string; args: string }
  /** 工具调用后的正文（逐字流式输出） */
  answer: string
  /** 可选结果卡：按钮只做页面内定位，不做提交 */
  card?: { title: string; summary: string; action: string }
  /** 有值时工具调用失败，显示该出错文案 + 重试 */
  error?: string
}
const neutralReply = (q: string, ctx: string): AgentReply => ({
  lead: '好的，我先读取当前对象的信息。',
  tool: { name: '读取对象信息', args: `对象：${ctx}\n问题：${q}` },
  answer: '这是示例回复。请通过 respond 属性接入你的模型或服务，返回开场白、工具调用、正文与可选的结果卡。',
})

function IconTile({ icon: Ico }: { icon: typeof I.IconBot }) {
  return (
    <span className="icon-tile icon-tile--brand" aria-hidden="true">
      <Ico />
    </span>
  )
}

const STREAM_MS = 20 // 逐字输出，约 20ms / 字
const START_MS = 300 // 用户消息出现后 300ms 开始回复
const TOOL_MS = 1200

function ToolCall({ m }: { m: Extract<Msg, { kind: 'tool' }> }) {
  const [open, setOpen] = useState(false)
  const label = { running: '进行中', done: '完成', failed: '失败' }[m.status]
  return (
    <div className={`agent-tool is-${m.status}`}>
      <button type="button" className="agent-tool__head" onClick={() => setOpen(!open)} aria-expanded={open}>
        {m.status === 'running' ? <I.IconLoading className="spin" /> : m.status === 'done' ? <I.IconSuccess /> : <I.IconDanger />}
        <span className="agent-tool__name">{m.name}</span>
        <span className="agent-tool__status">{label}</span>
        {m.ms != null && <span className="agent-tool__ms num">{(m.ms / 1000).toFixed(1)}s</span>}
        {open ? <I.IconChevronUp /> : <I.IconChevronDown />}
      </button>
      {open && <pre className="agent-tool__args">{m.args}</pre>}
    </div>
  )
}

export function AgentPanel({
  context,
  objectName,
  suggestions,
  onCollapse,
  onAssistantReply,
  onLocate,
  intro = '我可以帮你理解当前对象：关键信息、时间节点与风险点。',
  placeholder = '输入问题…',
  respond,
  mentionQuestion = '介绍一下这个对象',
}: {
  /** 空态说明文案 */
  intro?: string
  /** 输入框占位 */
  placeholder?: string
  /** 生成一次回复；缺省为中性示例回复 */
  respond?: (question: string) => AgentReply
  /** 只发送 @ 引用、未输入文字时的默认问题 */
  mentionQuestion?: string
  /** 当前对象编号（上下文 chip） */
  context: string
  /** 当前对象名称（@ 引用） */
  objectName: string
  /** 结果卡「查看」：仅定位到页面内区块 */
  onLocate?: () => void
  suggestions: string[]
  onCollapse: () => void
  /** 收起状态下有新回复时用于累计未读 */
  onAssistantReply?: () => void
}) {
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [mention, setMention] = useState<string | null>(null)
  const [atOpen, setAtOpen] = useState(false)
  const seq = useRef(0)
  const stop = useRef(false)
  const timers = useRef<number[]>([])
  const body = useRef<HTMLDivElement>(null)
  const ta = useRef<HTMLTextAreaElement>(null)

  // 输入区自适应增高：最小 --agent-input-min，最大 --agent-input-max，超出后在输入框内滚动
  useLayoutEffect(() => {
    const el = ta.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight}px`
  }, [input])
  useEffect(() => {
    const el = body.current
    if (el) el.scrollTop = el.scrollHeight
  }, [msgs])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const push = (m: NewMsg) => {
    const id = ++seq.current
    setMsgs((l) => [...l, { ...m, id } as Msg])
    return id
  }
  const patch = (id: number, p: Partial<Msg>) => setMsgs((l) => l.map((x) => (x.id === id ? ({ ...x, ...p } as Msg) : x)))
  const later = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms))

  // 逐字流式：stop 置位后立即停止，已输出内容保留
  const stream = (full: string, done: () => void) => {
    const a = push({ kind: 'assistant', text: '', streaming: true })
    let i = 0
    const tick = () => {
      if (stop.current) return
      i += 1
      patch(a, { text: full.slice(0, i), streaming: i < full.length })
      if (i < full.length) later(STREAM_MS, tick)
      else done()
    }
    tick()
  }
  const reply = (q: string) => {
    setBusy(true)
    stop.current = false
    const r = respond ? respond(q) : neutralReply(q, `${context} ${objectName}`)
    later(START_MS, () =>
      stream(r.lead, () => {
        const tool = push({ kind: 'tool', name: r.tool.name, status: 'running', args: r.tool.args })
        later(TOOL_MS, () => {
          if (stop.current) return
          patch(tool, { status: r.error ? 'failed' : 'done', ms: TOOL_MS })
          if (r.error) {
            push({ kind: 'error', text: r.error, retry: q })
            setBusy(false)
            return
          }
          stream(r.answer, () => {
            if (r.card) push({ kind: 'card', ...r.card })
            setBusy(false)
            onAssistantReply?.()
          })
        })
      }),
    )
  }
  const send = (text?: string) => {
    const q = (text ?? input).trim()
    if ((!q && !mention) || busy) return
    push({ kind: 'user', text: q, mention: text ? undefined : (mention ?? undefined) })
    setInput('')
    setMention(null)
    setAtOpen(false)
    reply(q || mentionQuestion)
  }
  const pickMention = () => {
    setMention(objectName)
    setInput((v) => v.replace(/@$/, ''))
    setAtOpen(false)
    ta.current?.focus()
  }
  const halt = () => {
    stop.current = true
    timers.current.forEach(clearTimeout)
    setMsgs((l) => l.map((x) => (x.kind === 'assistant' && x.streaming ? { ...x, streaming: false } : x.kind === 'tool' && x.status === 'running' ? { ...x, status: 'failed' } : x)))
    setBusy(false)
  }

  return (
    <aside className="agent" aria-label="Agent 面板">
      <header className="agent__head">
        <IconTile icon={I.IconBot} />
        <b className="agent__title">Agent</b>
        <button type="button" className="btn btn--ghost icon-btn icon-btn--md" aria-label="收起 Agent 面板" data-tip="收起" onClick={onCollapse}>
          <I.IconSidebarExpand />
        </button>
      </header>

      <div ref={body} className="agent__body scroll-y" role="log" aria-live="polite" aria-label="对话">
        {msgs.length === 0 ? (
          <div className="agent-empty">
            <span className="agent-empty__tile">
              <I.IconBot />
            </span>
            <p>{intro}</p>
            <div className="agent-empty__chips">
              {suggestions.map((s) => (
                <button key={s} type="button" className="agent-chip" onClick={() => send(s)}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          msgs.map((m, i) => {
            const prev = msgs[i - 1]
            const gap = !prev ? '' : prev.kind === m.kind ? 'gap-same' : 'gap-cross'
            if (m.kind === 'user')
              return (
                <div key={m.id} className={`agent-msg agent-msg--user ${gap}`}>
                  {m.mention && <span className="agent-mention">@{m.mention}</span>}
                  {m.text}
                </div>
              )
            if (m.kind === 'assistant')
              return (
                <div key={m.id} className={`agent-msg agent-msg--assistant ${gap}`}>
                  {m.text}
                  {m.streaming && <span className="agent-cursor" aria-hidden="true" />}
                </div>
              )
            if (m.kind === 'tool')
              return (
                <div key={m.id} className={gap}>
                  <ToolCall m={m} />
                </div>
              )
            if (m.kind === 'card')
              return (
                <div key={m.id} className={`agent-card ${gap}`}>
                  <b>{m.title}</b>
                  <p>{m.summary}</p>
                  <button type="button" className="btn btn--secondary btn--sm" onClick={onLocate}>
                    <I.IconFileSearch />
                    {m.action}
                  </button>
                </div>
              )
            return (
              <div key={m.id} className={`agent-error ${gap}`} role="alert">
                <I.IconAlert />
                <span>{m.text}</span>
                <button type="button" className="btn btn--text btn--sm" onClick={() => reply(m.retry)} disabled={busy}>
                  <I.IconRefresh />
                  重试
                </button>
              </div>
            )
          })
        )}
      </div>

      <footer className="agent__foot">
        {atOpen && (
          <div className="agent-at" role="listbox" aria-label="引用对象">
            <button type="button" role="option" aria-selected="true" className="agent-at__item" onMouseDown={(e) => (e.preventDefault(), pickMention())}>
              <I.IconFile />
              <span>{objectName}</span>
              <span className="agent-at__code num">{context}</span>
            </button>
          </div>
        )}
        <div className="agent-input">
          {mention && (
            <span className="agent-mention">
              @{mention}
              <button type="button" aria-label="移除引用" onClick={() => setMention(null)}>
                <I.IconX />
              </button>
            </span>
          )}
          <textarea
            ref={ta}
            rows={1}
            value={input}
            placeholder={placeholder}
            aria-label="输入问题，Enter 发送，Shift+Enter 换行"
            onChange={(e) => {
              setInput(e.target.value)
              setAtOpen(!mention && e.target.value.endsWith('@'))
            }}
            onBlur={() => setAtOpen(false)}
            onKeyDown={(e) => {
              if (atOpen && e.key === 'Enter') {
                e.preventDefault()
                pickMention()
                return
              }
              if (atOpen && e.key === 'Escape') return setAtOpen(false)
              if (e.key === 'Backspace' && !input && mention) setMention(null)
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send()
              }
            }}
          />
          {busy ? (
            <button type="button" className="btn btn--ghost icon-btn icon-btn--md agent-stop" aria-label="停止生成" data-tip="停止生成" onClick={halt}>
              <span className="agent-stop__sq" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="btn icon-btn icon-btn--md agent-send" aria-label="发送" data-tip="发送" disabled={!input.trim() && !mention} onClick={() => send()}>
              <I.IconSend />
            </button>
          )}
        </div>
      </footer>
    </aside>
  )
}

/** 悬浮球：仅在面板收起时出现；点击原地展开面板 */
export function AgentFab({ unread, onOpen, inline }: { unread: number; onOpen: () => void; inline?: boolean }) {
  return (
    <button type="button" className={`agent-fab ${inline ? 'agent-fab--inline' : ''}`} aria-label={unread ? `展开 Agent 面板（${unread} 条未读）` : '展开 Agent 面板'} data-tip="展开 Agent" data-tip-pos="top" onClick={onOpen}>
      <I.IconBot />
      {unread > 0 && <span className="agent-fab__badge num">{unread}</span>}
    </button>
  )
}
