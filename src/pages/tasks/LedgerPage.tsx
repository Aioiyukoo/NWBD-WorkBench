import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Button, IconButton } from '../../ds/components/Button'
import { EmptyState } from '../../ds/components/EmptyState'
import { TextInput } from '../../ds/components/Input'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { useClickOutside } from '../../ds/lib/hooks'
import { ledger, searchLedger, type LedgerRow } from '../../data/contracts'
import { urgencyOf } from '../../data/ledgerColumns'
import { LedgerFiles } from './LedgerFiles'
import { LedgerTable } from './LedgerTable'
import '../../components/filter-menu.css'
import './contracts.css'
import './ledger.css'

/*
 * 合同台账二级页（#/tasks/contracts/ledger）。
 * 默认态 = 全部台账：搜索框 + chips（全部 / 紧急 / 不紧急）+ 导出台账；
 * 搜索态：150ms 防抖实时过滤，建议下拉（↑↓ / Enter / Esc）；chips 隐藏、显示「找到 N 条 · 清除搜索」；
 * 仅当结果为 1 条时表格下方显示项目文件区。
 */
type Flag = '全部' | '紧急' | '不紧急'

function useDebounced<T>(v: T, ms: number) {
  const [d, setD] = useState(v)
  useEffect(() => {
    const t = window.setTimeout(() => setD(v), ms)
    return () => window.clearTimeout(t)
  }, [v, ms])
  return d
}

function Highlight({ text, q }: { text: string; q: string }) {
  const k = q.trim()
  const i = k ? text.toLowerCase().indexOf(k.toLowerCase()) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="ledger-hl">{text.slice(i, i + k.length)}</mark>
      {text.slice(i + k.length)}
    </>
  )
}

/*
 * 单选筛选（紧急度）：ds TbDropdown 不支持每项数量与「筛选 · 值」触发器文案，这里沿用 .tb-btn / .tb-menu / .check（radio）样式。
 * 点一项立即应用并关闭；Esc / 点外部关闭，焦点回到按钮。
 */
function FlagFilter({ value, counts, onChange }: { value: Flag; counts: Record<Flag, number>; onChange: (f: Flag) => void }) {
  const [open, setOpen] = useState(false)
  const wrap = useRef<HTMLSpanElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  const close = useCallback((refocus = true) => {
    setOpen(false)
    if (refocus) btn.current?.focus()
  }, [])
  useClickOutside(
    wrap,
    useCallback(() => open && close(!!wrap.current?.contains(document.activeElement)), [open, close]),
  )
  useEffect(() => {
    if (!open) return
    const on = (e: KeyboardEvent) => e.key === 'Escape' && (e.preventDefault(), close())
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [open, close])
  const on = value !== '全部'
  return (
    <span className="tb-pop-anchor" ref={wrap}>
      <button ref={btn} type="button" className={`tb-btn fm-trigger ${on ? 'is-on' : ''}`} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <I.IconFilter />
        {on ? `筛选 · ${value}` : '筛选'}
      </button>
      <div className={`tb-menu tb-menu--left ledger-radio ${open ? 'is-open' : ''}`} role="radiogroup" aria-label="紧急度筛选">
        {(['全部', '紧急', '不紧急'] as Flag[]).map((f) => (
          <label key={f} className="check ledger-radio__item">
            <input
              type="radio"
              name="ledger-flag"
              checked={value === f}
              onChange={() => {
                onChange(f)
                close()
              }}
            />
            <span>{f}</span>
            <span className="ledger-radio__count num">{counts[f]}</span>
          </label>
        ))}
      </div>
    </span>
  )
}

export function LedgerPage() {
  const toast = useToast()
  const [flag, setFlag] = useState<Flag>('全部')
  const [q, setQ] = useState('')
  const [suggestOpen, setSuggestOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [exporting, setExporting] = useState(false)
  const dq = useDebounced(q, 150)
  const box = useRef<HTMLDivElement>(null)

  // chips 维度 = 紧急度（按距离交付到期日：已逾期或 15 天内到期为紧急），不是「项目标志」列的值
  const fl = (r: LedgerRow): Flag => (urgencyOf(r) ? '紧急' : '不紧急')

  const searching = dq.trim().length > 0
  const suggestions = useMemo(() => searchLedger(q).slice(0, 8), [q])
  const rows: LedgerRow[] = searching ? searchLedger(dq) : flag === '全部' ? ledger : ledger.filter((r) => fl(r) === flag)
  const count = (f: Flag) => (f === '全部' ? ledger.length : ledger.filter((r) => fl(r) === f).length)

  useEffect(() => setActive(-1), [q])
  useEffect(() => {
    const on = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setSuggestOpen(false)
    }
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [])

  const clear = () => {
    setQ('')
    setSuggestOpen(false)
  }
  const pick = (r: LedgerRow) => {
    setQ(r.name)
    setSuggestOpen(false)
  }
  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') return void setSuggestOpen(false)
    if (!suggestOpen || !suggestions.length) return
    if (e.key === 'ArrowDown') (e.preventDefault(), setActive((a) => Math.min(a + 1, suggestions.length - 1)))
    if (e.key === 'ArrowUp') (e.preventDefault(), setActive((a) => Math.max(a - 1, -1)))
    if (e.key === 'Enter') {
      e.preventDefault()
      if (active >= 0) pick(suggestions[active])
      else setSuggestOpen(false)
    }
  }
  const exportRows = () => {
    setExporting(true)
    window.setTimeout(() => {
      setExporting(false)
      toast(`已导出当前 ${rows.length} 条台账`)
    }, 300)
  }

  return (
    <div className="ledger-page">
      <div className="ledger-bar">
        <div className="ledger-q" ref={box}>
          <TextInput
            icon={<I.IconSearch />}
            placeholder="搜索合同名称 / 项目代号 / 客户 / 销售合同编号"
            aria-label="搜索合同台账"
            role="combobox"
            aria-expanded={suggestOpen && suggestions.length > 0}
            aria-controls="ledger-suggest"
            aria-activedescendant={active >= 0 ? `ledger-opt-${active}` : undefined}
            value={q}
            onChange={(e) => {
              setQ(e.target.value)
              setSuggestOpen(!!e.target.value)
            }}
            onFocus={() => q && setSuggestOpen(true)}
            onKeyDown={onKeyDown}
          />
          {q && <IconButton className="ledger-q__clear" icon={I.IconX} label="清除搜索" size="row" onClick={clear} />}
          {suggestOpen && suggestions.length > 0 && (
            <ul className="ledger-suggest" id="ledger-suggest" role="listbox">
              {suggestions.map((r, i) => (
                <li
                  key={r.contractNo}
                  id={`ledger-opt-${i}`}
                  role="option"
                  aria-selected={i === active}
                  className={`ledger-suggest__item ${i === active ? 'is-active' : ''}`}
                  onMouseEnter={() => setActive(i)}
                  onMouseDown={(e) => (e.preventDefault(), pick(r))}
                >
                  <span className="ledger-suggest__name">
                    <Highlight text={r.name} q={q} />
                  </span>
                  <span className="ledger-suggest__sub">
                    <Highlight text={r.contractNo} q={q} /> · <Highlight text={r.customer} q={q} />
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
        {!searching && <FlagFilter value={flag} counts={{ 全部: count('全部'), 紧急: count('紧急'), 不紧急: count('不紧急') }} onChange={setFlag} />}
        <span className="ledger-export" data-tip={rows.length ? undefined : '没有可导出的结果'}>
          <Button variant="secondary" icon={I.IconDownload} loading={exporting} disabled={!rows.length} onClick={exportRows}>
            导出台账
          </Button>
        </span>
      </div>


      {rows.length ? (
        <LedgerTable rows={searching ? rows : [...rows].sort((a, b) => (fl(a) === fl(b) ? a.no - b.no : fl(a) === '紧急' ? -1 : 1))} />
      ) : (
        <div className="filter-empty">
          <EmptyState state="empty" emptyText="没有符合条件的台账" />
          <Button variant="link" onClick={clear}>
            清除搜索
          </Button>
        </div>
      )}

      {searching && rows.length === 1 && <LedgerFiles />}
    </div>
  )
}
