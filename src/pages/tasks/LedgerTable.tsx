import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { TextInput } from '../../ds/components/Input'
import { Select } from '../../ds/components/Select'
import { Table, type Column } from '../../ds/components/Table'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { IconPin } from '../../icons'
import { ledger as ledgerAll, type LedgerRow } from '../../data/contracts'
import { EDITABLE, LEDGER_COLS, NUMERIC_LABELS, SRC_TIP, ledgerFull, saveEdit, subscribeEdits, type LedgerCol, type LedgerFullRow } from '../../data/ledgerColumns'

/*
 * 合同台账 83 列表格（弹窗 C 态与二级页共用，只读，无操作列）。
 * 冻结使用 ds Table 追加变体 frozenKeys + headerAccessory（见 docs/DS-TODO.md）：
 * - 展示顺序 = 冻结列（基础顺序）+ 未冻结列（基础顺序），切换只改变列是否进入冻结区；
 * - 序号固定冻结（无图标、不可取消）；表头 pin 单击切换，状态存 localStorage。
 * 列宽只用档位，但按内容自动选择：测量表头与全部单元格所需宽度，取能完整容纳的最小档位（xs 96 / sm 128 / md 176 / lg 240 / xl 320），保证内容显示完整。
 */
const STORE = 'ledger-frozen'
const DEFAULT_FROZEN = ['no', 'name', 'contractNo']
const LOCKED = 'no'
// 来源角标：钉 / 扫 不显示（只保留 式 / 项 / 约）
const HIDDEN_SRC = new Set(['钉', '扫'])
const TIERS: [NonNullable<Column<LedgerFullRow>['width']>, string][] = [
  ['xs', '--table-col-xs'],
  ['sm', '--table-col-sm'],
  ['md', '--table-col-md'],
  ['lg', '--table-col-lg'],
  ['xl', '--table-col-xl'],
]

/** 按内容选择列宽档位：测量表头（含角标与 pin 预留）与每个单元格所需宽度，取能完整容纳的最小档位 */
function pickWidths(cols: LedgerCol[], data: LedgerFullRow[]) {
  const root = getComputedStyle(document.documentElement)
  const px = (v: string) => parseFloat(root.getPropertyValue(v)) || 0
  const ctx = document.createElement('canvas').getContext('2d')!
  const family = root.getPropertyValue('--font-sans')
  const size = px('--text-body-s')
  const measure = (t: string, weight = 400) => {
    ctx.font = `${weight} ${size}px ${family}`
    return ctx.measureText(t).width
  }
  const padX = px('--space-4') * 2
  const headExtra = px('--size-icon-md') + px('--space-1') // pin 预留 + 余量
  const tagExtra = px('--space-1') * 3 // 小标签内边距
  const tiers = TIERS.map(([w, v]) => [w, px(v)] as const)
  return Object.fromEntries(
    cols.map((c) => {
      const badge = c.src && !HIDDEN_SRC.has(c.src) ? measure(c.src) + px('--space-1') : 0
      const head = measure(c.label, 500) + badge + padX + headExtra
      const cells = Math.max(0, ...data.map((r) => measure(r.cells[c.key] ?? '') + (c.kind === 'flag' ? tagExtra : 0))) + padX
      const need = Math.ceil(Math.max(head, cells)) + px('--space-1')
      // 序号固定用 xs（台账内 xs 局部指向 48，见 ledger.css）；其余列从 sm 起按内容选档
      if (c.key === LOCKED) return [c.key, 'xs' as const]
      const pool = tiers.slice(1)
      return [c.key, (pool.find(([, w]) => w >= need) ?? pool[pool.length - 1])[0]]
    }),
  )
}

function loadFrozen(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(STORE) ?? 'null')
    if (Array.isArray(v)) return [LOCKED, ...v.filter((k) => k !== LOCKED && LEDGER_COLS.some((c) => c.key === k))]
  } catch {
    /* 忽略损坏的存储 */
  }
  return DEFAULT_FROZEN
}

function useFrozen() {
  const [frozen, setFrozen] = useState<string[]>(loadFrozen)
  // 弹窗与二级页共用：其他实例改动后同步
  useEffect(() => {
    const on = () => setFrozen(loadFrozen())
    window.addEventListener('ledger-frozen-change', on)
    return () => window.removeEventListener('ledger-frozen-change', on)
  }, [])
  const toggle = useCallback((key: string) => {
    if (key === LOCKED) return false
    const cur = loadFrozen()
    const next = cur.includes(key) ? cur.filter((k) => k !== key) : [...cur, key]
    localStorage.setItem(STORE, JSON.stringify(next))
    setFrozen(next)
    window.dispatchEvent(new Event('ledger-frozen-change'))
    return !cur.includes(key)
  }, [])
  return { frozen, toggle }
}

const FLAG_DONE = new Set(['是', '有'])
function renderCell(c: LedgerCol, v: string) {
  if (c.kind === 'flag' && v !== '—') return <span className={`ct-mini ${FLAG_DONE.has(v) ? 'is-done' : ''}`}>{v}</span>
  return (
    <span className="lg-cell" title={v}>
      {v}
    </span>
  )
}

/*
 * 可编辑单元格（仅 EDITABLE 中的 16 个字段）：hover 浅底 + 右侧 12px 铅笔；点击原地变控件（宽 100%，列宽不变）。
 * 文本：Enter / 失焦保存，Esc 取消；下拉（ds Select）：选中即保存，Esc 关闭不保存。
 * 成功：150ms success 淡底闪烁（不弹 Toast）；失败：红边 + tooltip（哪里错 + 怎么改）并恢复原值。
 * 下拉浮层改为 position: fixed 并按触发器视口位置定位（JS），不被表格 overflow 裁切；滚动时退出编辑。
 */
function EditableCell({ row, col, value }: { row: LedgerFullRow; col: LedgerCol; value: string }) {
  const spec = EDITABLE[col.label]
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(value)
  const [flash, setFlash] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const cancelled = useRef(false)
  const wrap = useRef<HTMLDivElement>(null)

  const finish = (v: string) => {
    setEditing(false)
    if (v === value) return
    const err = saveEdit(row.id, col.label, col.key, v)
    if (err) {
      setError(err)
      setDraft(value) // 恢复原值
      window.setTimeout(() => setError(null), 2400)
      return
    }
    setFlash(true)
    window.setTimeout(() => setFlash(false), 150)
  }
  // 下拉：Esc 关闭不保存
  useEffect(() => {
    if (!editing || spec.control !== 'select') return
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape') (e.stopPropagation(), setEditing(false))
    }
    window.addEventListener('keydown', on, true)
    return () => window.removeEventListener('keydown', on, true)
  }, [editing, spec.control])
  // 下拉：自动展开；点到外部且未选择时退出编辑
  useEffect(() => {
    if (!editing || spec.control !== 'select') return
    const trigger = wrap.current?.querySelector<HTMLButtonElement>('.select-trigger')
    trigger?.click()
    // 浮层改为 fixed，并按触发器的视口位置定位（下方空间不足时向上），不被表格 overflow 裁切
    const gap = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--space-1')) || 0
    let raf = 0
    const place = () => {
      const list = wrap.current?.querySelector<HTMLElement>('.combo__list')
      if (trigger && list) {
        const r = trigger.getBoundingClientRect()
        const below = window.innerHeight - r.bottom > list.offsetHeight + gap
        list.style.left = `${r.left}px`
        list.style.width = `${r.width}px`
        list.style.top = below ? `${r.bottom + gap}px` : `${r.top - gap - list.offsetHeight}px`
      }
      raf = requestAnimationFrame(place) // 编辑期间逐帧跟随触发器
    }
    place()
    const on = (e: MouseEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setEditing(false)
    }
    // 滚动（页面或表格）时退出编辑，避免浮层与单元格错位
    const onScroll = (e: Event) => {
      if (!wrap.current?.querySelector('.combo__list')?.contains(e.target as Node)) setEditing(false)
    }
    document.addEventListener('mousedown', on)
    window.addEventListener('scroll', onScroll, true)
    return () => {
      cancelAnimationFrame(raf)
      document.removeEventListener('mousedown', on)
      window.removeEventListener('scroll', onScroll, true)
    }
  }, [editing, spec.control])

  if (editing)
    return (
      <div className="lg-edit" ref={wrap}>
        {spec.control === 'text' ? (
          <TextInput
            size="compact"
            autoFocus
            aria-label={col.label}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') (e.preventDefault(), finish(draft))
              if (e.key === 'Escape') {
                e.preventDefault()
                cancelled.current = true
                setDraft(value)
                setEditing(false)
              }
            }}
            onBlur={() => {
              if (cancelled.current) return void (cancelled.current = false)
              finish(draft)
            }}
          />
        ) : (
          <Select size="compact" aria-label={col.label} options={spec.options} value={value} onChange={(e) => finish(e.target.value)} />
        )}
      </div>
    )
  return (
    <button
      type="button"
      className={`lg-editable ${flash ? 'is-saved' : ''} ${error ? 'is-error' : ''}`}
      data-tip={error ?? undefined}
      aria-label={`编辑${col.label}：${value}`}
      onClick={() => {
        setDraft(value)
        setEditing(true)
      }}
    >
      {renderCell(col, value)}
      <I.IconEdit className="lg-editable__pen" aria-hidden="true" />
    </button>
  )
}

export function LedgerTable({ rows }: { rows: LedgerRow[] }) {
  // 编辑保存后重新取数（共用 fixture 覆盖层）
  const [, bump] = useState(0)
  useEffect(() => subscribeEdits(() => bump((n) => n + 1)), [])
  const toast = useToast()
  const { frozen, toggle } = useFrozen()
  const [flash, setFlash] = useState<string | null>(null)
  const data = ledgerFull(rows)
  // 以全量台账计算列宽，筛选 / 搜索时列宽保持稳定
  const widths = useMemo(() => pickWidths(LEDGER_COLS, ledgerFull(ledgerAll)), [])

  // 展示顺序：冻结列（基础顺序）+ 未冻结列（基础顺序）
  const ordered = useMemo(() => [...LEDGER_COLS.filter((c) => frozen.includes(c.key)), ...LEDGER_COLS.filter((c) => !frozen.includes(c.key))], [frozen])
  const frozenKeys = ordered.filter((c) => frozen.includes(c.key)).map((c) => c.key)

  const columns: Column<LedgerFullRow>[] = ordered.map((c) => ({
    key: c.key,
    numeric: NUMERIC_LABELS.has(c.label), // 仅 27 个金额 / 税率 / 百分比列右对齐
    width: widths[c.key],
    title: (
      <span className={`lg-th ${flash === c.key ? 'is-flash' : ''}`} title={c.label}>
        <span className="lg-th__text">{c.label}</span>
        {c.src && !HIDDEN_SRC.has(c.src) && (
          <sup className="lg-src" data-tip={SRC_TIP[c.src]}>
            {c.src}
          </sup>
        )}
      </span>
    ),
    render: (r) =>
      c.key === 'no' ? (
        // 序号 = 当前排序下的行号（1…N 连续，不取数据字段）；紧急竖条绝对定位，不占序号空间
        <span className="lg-no">
          {r.urgency && <span className={`lg-urgent is-${r.urgency}`} aria-label={r.urgency === 'danger' ? '已逾期' : '15 天内到期'} role="img" />}
          {data.indexOf(r) + 1}
        </span>
      ) : EDITABLE[c.label] ? <EditableCell row={r} col={c} value={r.cells[c.key]} /> : renderCell(c, r.cells[c.key]),
  }))

  const onPin = (c: LedgerCol) => {
    const on = toggle(c.key)
    setFlash(c.key)
    window.setTimeout(() => setFlash((k) => (k === c.key ? null : k)), 150)
    toast(on ? `已冻结「${c.label}」` : `已取消冻结「${c.label}」`)
  }

  return (
    <div className="lg-table">
      <Table
        columns={columns}
        rows={data}
        rowKey={(r) => r.id}
        frozenKeys={frozenKeys}
        headerAccessory={(col, isFrozen) => {
          const c = LEDGER_COLS.find((x) => x.key === col.key)!
          // 序号固定冻结：不显示 lock / pin，也不可取消
          if (c.key === LOCKED) return null
          const tip = isFrozen ? '取消冻结此列' : '冻结此列'
          return (
            <button
              type="button"
              className={`lg-pin ${isFrozen ? 'is-on' : ''}`}
              aria-label={`${tip}：${c.label}`}
              aria-pressed={isFrozen}
              data-tip={tip}
              onClick={(e) => {
                e.stopPropagation()
                onPin(c)
              }}
            >
              <IconPin />
            </button>
          )
        }}
      />
    </div>
  )
}
