import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '../../ds/components/Button'
import { Table } from '../../ds/components/Table'
import { Status } from '../../ds/components/Tag'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { TbTabs } from '../../ds/pages/shell/TopBar'
import { reports as R } from '../../data/reports'
import { ContractStats } from './ContractStats'
import './reports.css'

/*
 * 统计报表（一级页 #/reports）：顶栏「投标统计 / 合同统计」选项卡 + 导出报表；
 * 投标统计 = KPI + 三张柱图（原生 SVG）+ 投标结果结构（环形图 + 图例）+ 投标项目明细。
 * 图表颜色只经 --chart-1..10 令牌（CSS 类），SVG 内只写几何数值。
 */
export type ReportTab = 'bid' | 'contract'
const TABS: [ReportTab, string][] = [
  ['bid', '投标统计'],
  ['contract', '合同统计'],
]
export function ReportActions({ value, onChange }: { value: ReportTab; onChange: (t: ReportTab) => void }) {
  return (
    // 复用「我的任务」顶栏选项卡外层样式；导出报表已移到页面数据源一行
    <div className="tasks-tabs">
      <TbTabs items={TABS} value={value} onChange={onChange} label="报表分区" />
    </div>
  )
}

/* ---------------- 纵向柱图（原生 SVG） ---------------- */
/* stretch：按容器实际像素宽度铺满，各柱水平均分（不缩放文字） */
export function BarChart({ labels, values, color, unit = '', stretch }: { labels: string[]; values: number[]; color: number; unit?: string; stretch?: boolean }) {
  const ref = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  useEffect(() => {
    if (!stretch || !ref.current) return
    const el = ref.current
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }))
    ro.observe(el)
    return () => ro.disconnect()
  }, [stretch])
  const H = stretch && size ? size.h : 200
  const top = 22
  const bottom = 24
  const band = stretch && size ? size.w / labels.length : 48
  const W = labels.length * band
  const max = Math.max(...values) || 1
  const ph = H - top - bottom
  return (
    <svg ref={ref} className="rp-bars" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={labels.map((l, i) => `${l} ${values[i]}${unit}`).join('，')}>
      <line className="rp-bars__base" x1={0} x2={W} y1={H - bottom} y2={H - bottom} />
      {values.map((v, i) => {
        const h = (v / max) * ph
        const x = i * band + band * 0.25
        const y = H - bottom - h
        return (
          <g key={i} className="rp-bars__item">
            <title>{`${labels[i]}：${v}${unit}`}</title>
            <rect className={`rp-fill-${color}`} x={x} y={y} width={band * 0.5} height={Math.max(h, 1)} rx={3} />
            <text className="rp-bars__val" x={x + band * 0.25} y={y - 6} textAnchor="middle">
              {v}
              {unit}
            </text>
            <text className="rp-bars__x" x={i * band + band / 2} y={H - 6} textAnchor="middle">
              {labels[i]}
            </text>
          </g>
        )
      })}
    </svg>
  )
}

export function ChartCard({ title, sub, total, tone, children, className = '' }: { title: string; sub: string; total: string; tone: number; children: React.ReactNode; className?: string }) {
  return (
    <section className={`rp-card ${className}`}>
      <header className="rp-card__head">
        <h3 className="rp-card__title">{title}</h3>
        <span className="rp-card__sub num">{sub}</span>
        <span className={`rp-total rp-tint-${tone} num`}>{total}</span>
      </header>
      {children}
    </section>
  )
}

/* ---------------- 环形图（SVG stroke-dasharray）；颜色按顺序取 --chart-1.. ---------------- */
export function Donut({ items, center, label, thin }: { items: { name: string; count: number; pct: number }[]; center?: string; label?: string; thin?: boolean }) {
  const r = 70
  const C = 2 * Math.PI * r
  const total = items.reduce((n, x) => n + x.count, 0) || 1
  let acc = 0
  return (
    <svg className="rp-donut" viewBox="0 0 200 200" role="img" aria-label={items.map((x) => `${x.name} ${x.count}`).join('，')}>
      <g transform="rotate(-90 100 100)">
        {items.map((x, i) => {
          const len = (x.count / total) * C
          const el = (
            <circle key={x.name} className={`rp-stroke-${i + 1}`} cx={100} cy={100} r={r} fill="none" strokeWidth={thin ? 24 : 28} strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc}>
              <title>{`${x.name}：${x.count} · ${x.pct}%`}</title>
            </circle>
          )
          acc += len
          return el
        })}
      </g>
      {center && (
        <text className="rp-donut__num" x={100} y={label ? 98 : 110} textAnchor="middle">
          {center}
        </text>
      )}
      {label && (
        <text className="rp-donut__label" x={100} y={120} textAnchor="middle">
          {label}
        </text>
      )}
    </svg>
  )
}
export function Legend({ items, cols = 2 }: { items: { name: string; count: number; pct: number }[]; cols?: 1 | 2 }) {
  return (
    <ul className={`rp-legend rp-legend--${cols}`}>
      {items.map((x, i) => (
        <li key={x.name}>
          <span className={`rp-legend__dot rp-bg-${i + 1}`} aria-hidden="true" />
          <span className="rp-legend__name">{x.name}</span>
          <span className="rp-legend__val num">
            {x.count} · {x.pct}%
          </span>
        </li>
      ))}
    </ul>
  )
}

/* 右上角结论：一行放得下显示文字，放不下收起为信息按钮，悬停 / 聚焦显示气泡（ds data-tip） */
function FitNote({ text }: { text: string }) {
  const box = useRef<HTMLSpanElement>(null)
  const probe = useRef<HTMLSpanElement>(null)
  const [fits, setFits] = useState(true)
  useEffect(() => {
    const el = box.current
    if (!el) return
    const check = () => setFits((probe.current?.offsetWidth ?? 0) <= el.clientWidth)
    const ro = new ResizeObserver(check)
    ro.observe(el)
    check()
    return () => ro.disconnect()
  }, [text])
  return (
    <span className="rp-fit" ref={box}>
      <span className="rp-struct__concl rp-fit__probe num" ref={probe} aria-hidden="true">
        {text}
      </span>
      {fits ? (
        <span className="rp-struct__concl num">{text}</span>
      ) : (
        // ds IconButton：label 同时作为读屏标签与 data-tip 气泡内容
        <IconButton icon={I.IconInfo} label={text} size="row" />
      )}
    </span>
  )
}

const RESULT_TONE: Record<string, 'info' | 'danger' | 'success'> = { 进行中: 'info', 未中标: 'danger', 已中标: 'success' }

/* ---------------- 页面 ---------------- */
export function ReportsPage({ tab }: { tab: ReportTab }) {
  const toast = useToast()
  if (tab === 'contract') return <ContractStats />
  return (
    <div className="rp">
      <div className="rp-intro">
        <p className="rp-intro__src">
          <I.IconRefresh aria-hidden="true" />
          数据源：{R.source}
        </p>
        <Button variant="secondary" icon={I.IconDownload} onClick={() => toast('已导出投标统计报表')}>
          导出报表
        </Button>
      </div>

      <div className="rp-kpis">
        {R.kpis.map((k) => (
          <div key={k.label} className="rp-kpi">
            <span className="rp-kpi__label">{k.label}</span>
            <span className="rp-kpi__value">
              <span className="rp-kpi__num">{k.value}</span>
              <span className="rp-kpi__unit">{k.unit}</span>
            </span>
          </div>
        ))}
      </div>

      <div className="rp-two">
        <ChartCard title="每月中标数" sub={R.monthlyWins.range} total={R.monthlyWins.total} tone={1}>
          <BarChart labels={R.monthlyWins.labels} values={R.monthlyWins.values} color={1} />
        </ChartCard>
        <ChartCard title="每月投标数量" sub={R.monthlyBids.range} total={R.monthlyBids.total} tone={4}>
          <BarChart labels={R.monthlyBids.labels} values={R.monthlyBids.values} color={4} />
        </ChartCard>
      </div>

      <ChartCard title="每月中标金额" sub={R.monthlyAmount.range} total={R.monthlyAmount.total} tone={3}>
        <BarChart labels={R.monthlyAmount.labels} values={R.monthlyAmount.values} color={3} unit=" 万" stretch />
      </ChartCard>

      <section className="rp-card rp-struct">
        <header className="rp-card__head">
          <h3 className="rp-card__title">投标结果结构</h3>
          {/* 结论缩小为说明文字，放在右上角；放不下时收起为提示按钮 */}
          <FitNote text={R.conclusion} />
        </header>
        <div className="rp-struct__body">
          <Donut items={R.results} center="101" label="样本（项）" />
          <Legend items={R.results} />
        </div>
      </section>

      <section className="rp-card">
        <header className="rp-card__head">
          <h3 className="rp-card__title">投标项目明细</h3>
          <span className="rp-card__src">数据源：钉钉多维表</span>
        </header>
        <Table
          rowKey={(r) => r.code}
          rows={R.projects}
          columns={[
            {
              key: 'name',
              title: '项目名称',
              width: 'fill',
              render: (r) => (
                <span className="rp-2l">
                  <span className="rp-2l__main">{r.name}</span>
                  <span className="rp-2l__sub num">
                    {r.code} · {r.buyer}
                  </span>
                </span>
              ),
            },
            { key: 'budget', title: '预算', width: 'sm', numeric: true },
            { key: 'stage', title: '当前阶段', width: 'md', render: (r) => <span className="rp-stage">{r.stage}</span> },
            { key: 'result', title: '投标结果', width: 'md', render: (r) => <Status tone={RESULT_TONE[r.result]}>{r.result}</Status> },
            { key: 'deadline', title: '投标截止', width: 'md', render: (r) => <span className="num">{r.deadline}</span> },
          ]}
        />
      </section>
    </div>
  )
}
