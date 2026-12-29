import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../ds/components/Button'
import { Card } from '../../../ds/components/Card'
import { useOverlay } from '../../../ds/components/Dialog'
import { EmptyState } from '../../../ds/components/EmptyState'
import { TextInput } from '../../../ds/components/Input'
import { Tag } from '../../../ds/components/Tag'
import { useToast } from '../../../ds/components/Toast'
import * as I from '../../../ds/lib/icons'
import { IconActivity } from '../../../icons'
import { rdProjects } from '../../../data/rdProjects'
import { TODO_TYPES, TYPE_TONE, confirmTodo, todoText, useRdTodos, type Todo, type TodoType } from '../../../data/rdTodos'
import { MonitorDialog } from './MonitorDialog'
import { TodoFilter } from './TodoFilter'
import '../../tasks/tasks.css' // 工具栏（.bidding__bar / __search / __filters）、卡片列表间距、小号标签 .pcard__tag
import './rd-todos.css'

/*
 * 研发部 · 我的待办（一级页面，标题由外壳顶栏显示）。
 * 工具栏：搜索 + 类型筛选 + 右侧「执行监控」。待办卡片用 ds Card（头 / 内容 / 脚四段），整卡不是点击热区。
 */
const projectOf = (name: string) => rdProjects.find((p) => p.name === name)

/** 内容：超过 2 行截断 + 尾部「… 展开全文」，展开后「收起」 */
function Clamp({ text }: { text: string }) {
  const [open, setOpen] = useState(false)
  const [over, setOver] = useState(false)
  const ref = useRef<HTMLParagraphElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || open) return
    const measure = () => setOver(el.scrollHeight > el.clientHeight + 1)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [text, open])
  return (
    <div className="td-clamp">
      <p ref={ref} className={`td-clamp__text ${open ? 'is-open' : ''}`}>
        {text}
        {open && over && (
          <>
            {' '}
            <Button variant="link" className="td-clamp__less" onClick={() => setOpen(false)}>
              收起
            </Button>
          </>
        )}
      </p>
      {!open && over && (
        <Button variant="link" className="td-clamp__more" onClick={() => setOpen(true)}>
          … 展开全文
        </Button>
      )}
    </div>
  )
}

function TodoCard({ t }: { t: Todo }) {
  const toast = useToast()
  const proj = projectOf(t.project)
  const gotoProject = () => (proj ? (window.location.hash = `/rd/projects/${proj.id}`) : toast(`「${t.project}」项目详情待建设`))
  const isProposal = t.type === '待确认提议'
  return (
    <li className="td-card">
      <Card
        leading={
          <span className="td-card__tags">
            <span className={`pcard__tag is-${TYPE_TONE[t.type]}`}>
              <Tag>{t.type}</Tag>
            </span>
            {t.level && (
              <span className="pcard__tag">
                <Tag>{t.level}</Tag>
              </span>
            )}
          </span>
        }
        title={t.title}
        actions={
          // 所属项目：标签样式（仍可点击进入项目；点击区为整枚标签）
          <button type="button" className="td-card__proj" aria-label={`所属项目：${t.project}`} onClick={gotoProject}>
            <span className="pcard__tag">
              <Tag>{t.project}</Tag>
            </span>
          </button>
        }
        footer={
          <span>
            创建 <span className="num">{t.created}</span>
          </span>
        }
        footerActions={
          isProposal ? (
            <Button
              variant="primary"
              onClick={() => {
                confirmTodo(t.id)
                toast('已确认提议')
              }}
            >
              确认
            </Button>
          ) : (
            // 处理页：所属项目存在则进入项目详情（任务在其中处理）；否则暂无路由，给 Toast
            <Button variant="link" onClick={() => (proj ? gotoProject() : toast(`「${t.title}」处理页待建设`))}>
              查看 →
            </Button>
          )
        }
      >
        {t.lines ? (
          <ul className="td-card__lines">
            <li>
              <span className="td-card__k">缺：</span>
              {t.lines.missing}
            </li>
            <li>
              <span className="td-card__k">已提供：</span>
              {t.lines.provided}
            </li>
            <li className="td-card__hint">{t.lines.hint}</li>
          </ul>
        ) : (
          <Clamp text={t.content ?? ''} />
        )}
      </Card>
    </li>
  )
}

export function RdTodosPage() {
  const { todos, running } = useRdTodos()
  const monitor = useOverlay()
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<Set<TodoType>>(() => new Set(TODO_TYPES))

  const counts = useMemo(() => Object.fromEntries(TODO_TYPES.map((tp) => [tp, todos.filter((t) => t.type === tp).length])) as Record<TodoType, number>, [todos])
  // 筛选与搜索为 AND；按创建时间倒序
  const list = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return todos
      .filter((t) => sel.has(t.type) && (!kw || todoText(t).toLowerCase().includes(kw)))
      .sort((a, b) => (a.created < b.created ? 1 : a.created > b.created ? -1 : 0))
  }, [todos, q, sel])
  const reset = () => (setQ(''), setSel(new Set(TODO_TYPES)))

  return (
    <div className="td">
      <div className="bidding__bar">
        <div className="bidding__search">
          <TextInput icon={<I.IconSearch />} placeholder="搜索事项 / 项目 / 任务" aria-label="搜索事项 / 项目 / 任务" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="bidding__filters">
          <TodoFilter counts={counts} value={sel} onChange={setSel} />
        </div>
        <Button variant="ghost" icon={IconActivity} onClick={() => monitor.show()}>
          执行监控
          {running.length > 0 && (
            <>
              {' '}
              · <span className="num">{running.length}</span>
            </>
          )}
        </Button>
      </div>

      {todos.length === 0 ? (
        <div className="filter-empty td-empty">
          <EmptyState state="empty" emptyText="待处理已清空" />
        </div>
      ) : list.length === 0 ? (
        <div className="filter-empty td-empty">
          <EmptyState state="empty" emptyText="没有符合条件的事项" />
          <Button variant="link" onClick={reset}>
            重置筛选
          </Button>
        </div>
      ) : (
        <ul className="bidding__list td-list">
          {list.map((t) => (
            <TodoCard key={t.id} t={t} />
          ))}
        </ul>
      )}
      <MonitorDialog ctl={monitor} />
    </div>
  )
}
