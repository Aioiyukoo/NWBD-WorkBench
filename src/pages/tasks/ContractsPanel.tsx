import { useMemo, useState } from 'react'
import { Button } from '../../ds/components/Button'
import { EmptyState } from '../../ds/components/EmptyState'
import { TextInput } from '../../ds/components/Input'
import { Tag } from '../../ds/components/Tag'
import { useToastNotice } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { TbDropdown } from '../../ds/pages/shell/TopBar'
import { FilterMenu, matchFilters, type FilterValue } from '../../components/FilterMenu'
import { IconBlocks } from '../../icons'
import '../../components/stepper.css'
import { STATUS_TONE } from '../../data/tasks'
import { NODE_KEYS, NODE_NAMES, contractColumns, contractProgress, contracts, dueTag, mdOf, money, nodeSummary, reminders, type Contract, type DetailValue, type Reminder } from '../../data/contracts'
import { useNow } from './useNow'
import './contracts.css'

const FOLD = 3

/* 工具条：搜索 / 筛选 / 排序（两段式：上排序方式，下升序降序） */
// 两组（仅视觉分组）：组内 OR、组间 AND
const FILTER_GROUPS = [
  { key: 'due', options: ['已逾期', '15 天内到期'] },
  { key: 'archive', options: ['已建档', '未建档'] },
]
const SORT_BY = ['应付日期', '合同名称'] as const
const SORT_DIR = ['升序', '降序'] as const
type SortBy = (typeof SORT_BY)[number]
type SortDir = (typeof SORT_DIR)[number]

function matchOption(c: Contract, o: string, now: number) {
  const d = dueTag(c.dueDate, now).days
  if (o === '已逾期') return d < 0
  if (o === '15 天内到期') return d >= 0 && d <= 15
  return o === (c.archived ? '已建档' : '未建档')
}

/** 催款提醒点击：本轮不跳转，保留 contractId 占位 */
const onReminder = (_r: Reminder) => {}

function Reminders({ now }: { now: number }) {
  // 默认收起：只显示标题行
  const [open, setOpen] = useState(false)
  const [all, setAll] = useState(false)
  // 按逾期天数降序（逾期最久在前，其次为最近到期）
  const list = useMemo(() => [...reminders].map((r) => ({ r, tag: dueTag(r.dueDate, now) })).sort((a, b) => a.tag.days - b.tag.days), [now])
  if (!list.length) return null
  const shown = all ? list : list.slice(0, FOLD)
  return (
    <section className="ct-remind" aria-label="催款提醒">
      <div className="ct-remind__head">
        <I.IconWarning className="ct-remind__icon" aria-hidden="true" />
        <h2 className="ct-remind__title">催款提醒</h2>
        <span className="ct-remind__sub">
          <span className="num">{list.length}</span> 个项目待回款 · 按超期天数从长到短
        </span>
        <Button variant="link" className="ct-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {open ? '收起' : '展开'}
          {open ? <I.IconChevronUp /> : <I.IconChevronDown />}
        </Button>
      </div>
      {open && (
        <ul className="ct-remind__list">
          {shown.map(({ r, tag }) => (
            <li key={r.contractId + r.item} className="ct-remind__item" onClick={() => onReminder(r)}>
              <span className={`pcard__tag is-${tag.tone}`}>
                <Tag>{tag.text}</Tag>
              </span>
              <span className="ct-remind__text">
                <span className="num">{r.code}</span> · {r.customer} · {r.item} · <span className="num">{money(r.amount)}</span> 元 · 约定 <span className="num">{mdOf(r.dueDate)}</span>
              </span>
            </li>
          ))}
          {list.length > FOLD && !all && (
            <li>
              <Button variant="link" onClick={() => setAll(true)}>
                展开其余 {list.length - FOLD} 条
              </Button>
            </li>
          )}
        </ul>
      )}
    </section>
  )
}

/** 展开区一行的值：纯文本，或「金额 + 小状态标签 + 日期」同一行横排 */
function Value({ v }: { v: DetailValue }) {
  if (typeof v === 'string') return <span className="num">{v}</span>
  return (
    <span className="ct-amount">
      <span className="num">{v.amount}</span>
      {v.tag && <span className={`ct-mini ${v.tag.done ? 'is-done' : ''}`}>{v.tag.text}</span>}
      {v.date && <span className="ct-amount__date num">{v.date}</span>}
    </span>
  )
}

/*
 * 节点与展开详情共用一个 4 列栅格：第 i 列 = 第 i 个节点 + 展开时该节点的详情，列宽相等、左边缘一致。
 * 节点复用卡片步骤条样式（.pstep--compact），静态不可点击；连线从本列节点连到下一列圆点（最小 24）。
 */
function ContractGrid({ c, expanded }: { c: Contract; expanded: boolean }) {
  const cols = expanded ? contractColumns(c) : null
  return (
    <div className="ct-grid pstep pstep--compact is-static" role="group" aria-label="合同节点">
      {NODE_KEYS.map((k, i) => {
        const status = c.status![k]
        return (
          <div key={k} className={`pstep__item ct-grid__node ${status === 'done' ? 'is-passed' : ''}`}>
            <span className={`pstep__node pstep--${status} st-${STATUS_TONE[status]}`}>
              <span className="pstep__dot" aria-hidden="true">
                {status === 'done' ? <I.IconCheck /> : <span className="num">{i + 1}</span>}
              </span>
              <span className="pstep__text">
                <span className="pstep__name">{NODE_NAMES[k]}</span>
                <span className="pstep__meta">
                  <span className="pstep__status num">{nodeSummary(c, k)}</span>
                </span>
              </span>
            </span>
            {i < NODE_KEYS.length - 1 && <span className="pstep__line" aria-hidden="true" />}
          </div>
        )
      })}
      {cols &&
        NODE_KEYS.map((k) => (
          <dl key={k} className="ct-col" aria-label={`${NODE_NAMES[k]}明细`}>
            {cols[k].map(([label, v]) => (
              <div key={label} className="ct-kv">
                <dt>{label}</dt>
                <dd>
                  <Value v={v} />
                </dd>
              </div>
            ))}
          </dl>
        ))}
    </div>
  )
}

function ContractCard({ c, now, expanded, onToggle }: { c: Contract; now: number; expanded: boolean; onToggle: () => void }) {
  const tag = dueTag(c.dueDate, now)
  const canExpand = c.archived && !!c.detail
  // 卡片主体 → 合同二级页；展开按钮阻止冒泡，只切换明细
  const open = () => (window.location.hash = `/tasks/contracts/${c.id}`)
  return (
    <article
      className="pcard ct-card"
      role="link"
      tabIndex={0}
      aria-label={`${c.name}，查看合同详情`}
      onClick={open}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && e.key === 'Enter') (e.preventDefault(), open())
      }}
    >
      <div className="pcard__head">
        <div className="pcard__name">
          <span className="pcard__mark" aria-hidden="true">
            <IconBlocks />
          </span>
          <h3 className="pcard__title" title={c.name}>
            {c.name}
          </h3>
          <span className="pcard__code num">{c.code}</span>
        </div>
        <div className="pcard__info">
          <span className={`pcard__tag is-${tag.tone}`}>
            <Tag>应付 {tag.text}</Tag>
          </span>
          {canExpand && (
            <Button
              variant="ghost"
              className="ct-toggle ct-card__toggle"
              aria-expanded={expanded}
              onClick={(e) => {
                e.stopPropagation()
                onToggle()
              }}
              onKeyDown={(e) => e.stopPropagation()}
            >
              {expanded ? '收起明细' : '展开明细'}
              {expanded ? <I.IconChevronUp /> : <I.IconChevronDown />}
            </Button>
          )}
        </div>
      </div>
      {canExpand ? (
        <div className="pcard__steps gap-[208px_0px] gap-x-[0px]">
          <ContractGrid c={c} expanded={expanded} />
          {/* 总体进度：装饰性淡印，信息已由四个节点表达 */}
          <div className="pcard__progress" aria-hidden="true">
            <span className="pcard__progress-value">{contractProgress(c)}%</span>
          </div>
        </div>
      ) : (
        <div className="pcard__steps ct-card__note">该合同尚未在钉钉合同管理台账建档</div>
      )}
    </article>
  )
}

export function ContractsPanel() {
  const now = useNow()
  const notice = useToastNotice()
  // 手风琴：一次只展开一张
  const [openId, setOpenId] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState<FilterValue>({})
  const [sortBy, setSortBy] = useState<SortBy>('应付日期')
  const [sortDir, setSortDir] = useState<SortDir>('升序')
  const list = useMemo(() => {
    const kw = q.trim().toLowerCase()
    const rows = contracts.filter((c) => (!kw || c.name.toLowerCase().includes(kw) || c.code.toLowerCase().includes(kw)) && matchFilters(filter, (_g, o) => matchOption(c, o, now)))
    const sign = sortDir === '升序' ? 1 : -1
    return rows.sort((a, b) => sign * (sortBy === '应付日期' ? +new Date(a.dueDate) - +new Date(b.dueDate) : a.name.localeCompare(b.name, 'zh-CN')))
  }, [q, filter, sortBy, sortDir, now])
  return (
    <div className="contracts">
      <Reminders now={now} />
      <section className="ct-projects" aria-label="合同项目">
        <div className="bidding__bar">
          <div className="bidding__search">
            <TextInput icon={<I.IconSearch />} placeholder="搜索合同名称 / 编号" aria-label="搜索合同名称 / 编号" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className="bidding__filters">
            <FilterMenu groups={FILTER_GROUPS} value={filter} onChange={setFilter} />
            <TbDropdown label="排序" icon={<I.IconSort />} chevron={false} options={[...SORT_BY]} value={sortBy} onChange={setSortBy} options2={[...SORT_DIR]} value2={sortDir} onChange2={setSortDir} />
          </div>
          <div className="ct-projects__actions">
            <Button variant="ghost" icon={I.IconSearch} onClick={() => (window.location.hash = '/tasks/contracts/ledger')}>
              合同台账
            </Button>
            <Button variant="primary" icon={I.IconPlus} onClick={() => notice({ tone: 'info', text: '添加项目将在后续步骤中提供' })}>
              添加项目
            </Button>
          </div>
        </div>
        {list.length ? (
          <div className="bidding__list gap-[8px_16px] gap-y-[8px]">
            {list.map((c) => (
              <ContractCard key={c.id} c={c} now={now} expanded={openId === c.id} onToggle={() => setOpenId((id) => (id === c.id ? null : c.id))} />
            ))}
          </div>
        ) : (
          <div className="filter-empty">
            <EmptyState state="empty" emptyText="没有符合条件的项目" />
            <Button variant="link" onClick={() => setFilter({})}>
              清空筛选
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}
