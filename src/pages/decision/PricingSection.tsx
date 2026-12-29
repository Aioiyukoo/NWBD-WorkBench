import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button, IconButton } from '../../ds/components/Button'
import { Field, InlineForm, NumberInput } from '../../ds/components/Input'
import { Badge } from '../../ds/components/Tag'
import { Table } from '../../ds/components/Table'
import * as I from '../../ds/lib/icons'
import { computePricing, pricing as P, type PriceRow } from '../../data/decision'
import './pricing.css'

/*
 * ③ 文件编写 · 价格测算模块。
 * 「建议价」由模型（档位表）算出；「正式稿报价」是写入价格文件的数（formal），两者分开存：
 * 对话改报价只改 formal，不影响建议价、表格与曲线。
 */
const fmt = (n: number, d = 2) => n.toFixed(d)
const trim = (n: number, d = 2) => String(Number(n.toFixed(d))) // 去掉末尾 0：6.90 → 6.9
const signed = (n: number) => `${n >= 0 ? '+' : '−'}${trim(Math.abs(n))}`
const fixedSigned = (n: number, d: number) => `${n >= 0 ? '+' : '−'}${Math.abs(n).toFixed(d)}`

/* ---------------- 竞争对手编辑弹层 ---------------- */
function CompetitorEditor({ count, avg, onApply }: { count: number; avg: number; onApply: (n: number, a: number) => void }) {
  const [open, setOpen] = useState(false)
  const [n, setN] = useState(String(count))
  const [a, setA] = useState(String(avg))
  const ref = useRef<HTMLSpanElement>(null)
  const pop = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null)
  // 弹层挂到 body（fixed），基于按钮位置右侧展开，避免被滚动 / 溢出隐藏的容器裁切；
  // 右侧放不下时翻到按钮左侧，上下按视口收位；滚动、缩放时跟随
  useLayoutEffect(() => {
    if (!open) return setPos(null)
    const place = () => {
      const b = ref.current?.getBoundingClientRect()
      const el = pop.current
      if (!b || !el) return
      const gap = 8
      const w = el.offsetWidth
      const h = el.offsetHeight
      let left = b.right + gap
      if (left + w > window.innerWidth - gap) left = Math.max(gap, b.left - gap - w)
      const top = Math.min(Math.max(gap, b.top), window.innerHeight - gap - h)
      setPos({ left, top })
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => (window.removeEventListener('resize', place), window.removeEventListener('scroll', place, true))
  }, [open])
  useEffect(() => {
    if (!open) return
    setN(String(count))
    setA(String(avg))
    const off = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && !pop.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', off)
    document.addEventListener('keydown', esc)
    return () => (document.removeEventListener('mousedown', off), document.removeEventListener('keydown', esc))
  }, [open, count, avg])
  const nv = Number(n)
  const av = Number(a)
  const nErr = !Number.isInteger(nv) || nv < 1 || nv > 20
  const aErr = !(av > 0 && av <= P.limit * 1.5)
  return (
    <span className="pc-edit" ref={ref}>
      <IconButton icon={I.IconEdit} label="编辑预计竞争对手" size="row" aria-expanded={open} onClick={() => setOpen((o) => !o)} />
      {open &&
        createPortal(
        <div className="pc-pop" ref={pop} role="dialog" aria-label="预计竞争对手" style={pos ? { left: pos.left, top: pos.top } : { visibility: 'hidden' }}>
          {/* 内嵌标签表单：标签列宽由 InlineForm 统一 */}
          <InlineForm className="pc-pop__form">
            <Field labelPlacement="inline" label="数量" htmlFor="pc-comp-n" error={nErr && '请输入 1–20 的整数'}>
              <NumberInput id="pc-comp-n" unit="家" size="compact" value={n} min={1} max={20} step={1} error={nErr} onChange={(e) => setN(e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="均价" htmlFor="pc-comp-a" error={aErr && `请输入 0–${P.limit * 1.5} 之间的数`}>
              <NumberInput id="pc-comp-a" unit="万元" size="compact" value={a} step={0.1} error={aErr} onChange={(e) => setA(e.target.value)} />
            </Field>
          </InlineForm>
          <div className="pc-pop__foot">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              取消
            </Button>
            <Button
              variant="secondary"
              disabled={nErr || aErr}
              onClick={() => {
                onApply(nv, av)
                setOpen(false)
              }}
            >
              应用
            </Button>
          </div>
        </div>,
          document.body,
        )}
    </span>
  )
}

/* ---------------- 组合图：柱 = 毛利率（左轴），折线 = 中标概率（右轴）；原生 SVG ---------------- */
const VB = { w: 560, h: 248, l: 40, r: 40, t: 16, b: 32 }
function ComboChart({ rows, rec }: { rows: PriceRow[]; rec: number }) {
  const pw = VB.w - VB.l - VB.r
  const ph = VB.h - VB.t - VB.b
  const band = pw / rows.length
  const yL = (v: number) => VB.t + ph - (v / 9.5) * ph // 左轴 0–9.5%
  const yR = (v: number) => VB.t + ph - (v / 100) * ph // 右轴 0–100%
  const cx = (i: number) => VB.l + band * i + band / 2
  const ticksL = [0, 2.5, 5, 7.5, 9.5]
  const ticksR = [0, 25, 50, 75, 100]
  const line = rows.map((r, i) => `${i ? 'L' : 'M'}${cx(i).toFixed(1)},${yR(r.win).toFixed(1)}`).join(' ')
  return (
    <svg className="pc-chart" viewBox={`0 0 ${VB.w} ${VB.h}`} role="img" aria-label="报价与毛利率、中标概率组合图">
      {ticksL.map((t) => (
        <g key={t}>
          <line className="pc-chart__grid" x1={VB.l} x2={VB.w - VB.r} y1={yL(t)} y2={yL(t)} />
          <text className="pc-chart__tick" x={VB.l - 6} y={yL(t)} textAnchor="end" dominantBaseline="middle">
            {t}%
          </text>
        </g>
      ))}
      {ticksR.map((t) => (
        <text key={t} className="pc-chart__tick" x={VB.w - VB.r + 6} y={yR(t)} dominantBaseline="middle">
          {t}%
        </text>
      ))}
      {rows.map((r, i) => {
        const bw = band * 0.5
        const y = yL(Math.max(r.margin, 0))
        return (
          <g key={r.quote}>
            <rect className={`pc-chart__bar ${i === rec ? 'is-rec' : ''}`} x={cx(i) - bw / 2} y={y} width={bw} height={VB.t + ph - y} rx={2} />
            {i === rec && (
              <text className="pc-chart__val" x={cx(i)} y={y - 6} textAnchor="middle">
                {trim(r.margin, 1)}%
              </text>
            )}
            <text className="pc-chart__tick" x={cx(i)} y={VB.h - VB.b + 16} textAnchor="middle">
              {trim(r.quote)}
            </text>
          </g>
        )
      })}
      {rec >= 0 && (
        <g>
          <line className="pc-chart__rec" x1={cx(rec)} x2={cx(rec)} y1={VB.t} y2={VB.t + ph} />
          <text className="pc-chart__rec-label" x={cx(rec) + 4} y={VB.t + 10}>
            建议价
          </text>
        </g>
      )}
      <path className="pc-chart__line" d={line} />
      {rows.map((r, i) => (
        <circle key={r.quote} className="pc-chart__dot" cx={cx(i)} cy={yR(r.win)} r={3} />
      ))}
    </svg>
  )
}

/**
 * 概览 6 列 → 2 行 × 3 列：内容不换行；量出「最宽一项的自然宽度 × 6 + 间距」，
 * 容器不够宽时切成 3 列（CSS 容器查询只能写像素阈值，不符合令牌规范，故用 ResizeObserver）。
 */
function useOverviewCols(ref: React.RefObject<HTMLDListElement | null>, deps: unknown) {
  const [cols, setCols] = useState<6 | 3>(6)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const items = [...el.querySelectorAll<HTMLElement>('.pc-ov__item')]
      if (!items.length) return
      const cs = getComputedStyle(items[0])
      const pad = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight)
      // 内容自然宽度：临时按 max-content 排版测量（块级子元素的 scrollWidth 等于格宽，不可用）
      const natural = Math.max(
        ...items.flatMap((it) =>
          [...it.children].map((ch) => {
            const e = ch as HTMLElement
            const prev = e.style.width
            e.style.width = 'max-content'
            const w = e.getBoundingClientRect().width
            e.style.width = prev
            return w
          }),
        ),
      )
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0
      setCols(el.clientWidth >= (natural + pad) * 6 + gap * 5 ? 6 : 3)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref, deps])
  return cols
}

/* ---------------- 模块 ---------------- */
export function PricingSection({ formal }: { formal: number }) {
  const [comp, setComp] = useState(P.competitors)
  const ovRef = useRef<HTMLDListElement>(null)
  const cols = useOverviewCols(ovRef, `${comp.count}-${comp.avg}`)
  const { base, rows } = computePricing(comp.count, comp.avg)
  const rec = rows.findIndex((r) => r.verdict === '推荐')
  const R = rows[rec] ?? rows[rows.length - 2]
  const costTotal = P.costs.reduce((n, c) => n + c.value, 0)
  const maxCost = Math.max(...P.costs.map((c) => c.value))
  const overview = [
    { label: '最高限价', value: `${P.limit} 万` },
    { label: '价格分权重', value: `${P.weight} 分 / 100` },
    { label: '评标基准价', value: `均值 × ${Math.round(P.baseFactor * 100)}%` },
    { label: '预计竞争对手', value: `${comp.count} 家 · 均价 ${trim(comp.avg, 1)} 万`, edit: true },
    { label: '成本红线（含税保本）', value: `${fmt(P.redline)} 万` },
    { label: '目标毛利率', value: `≥ ${P.targetMargin}%` },
  ]
  return (
    <section className="dec-card pc" id="pricing" aria-labelledby="pricing-title">
      <header className="pc__head">
        <h3 className="dec-h" id="pricing-title">
          价格测算
        </h3>
        <span className="pc__method">{P.method}</span>
        <span className="pc__tag num">建议价 {fmt(R.quote)} 万</span>
      </header>

      <dl className={`pc-ov pc-ov--${cols}`} ref={ovRef}>
        {overview.map((o) => (
          <div key={o.label} className="pc-ov__item">
            <dt className="pc-ov__label">{o.label}</dt>
            <dd className="pc-ov__value num">
              {o.value}
              {o.edit && <CompetitorEditor count={comp.count} avg={comp.avg} onApply={(count, avg) => setComp({ count, avg })} />}
            </dd>
          </div>
        ))}
      </dl>

      <div className="pc-split">
        <div className="pc-box">
          <h4 className="pc-box__title">成本构成（项目经费评估表）</h4>
          <ul className="pc-costs">
            {P.costs.map((c) => (
              <li key={c.name} className="pc-cost">
                <span className="pc-cost__name">{c.name}</span>
                <span className="pc-cost__track" aria-hidden="true">
                  <span style={{ width: `${(c.value / maxCost) * 100}%` }} />
                </span>
                <span className="pc-cost__val num">{trim(c.value)}</span>
              </li>
            ))}
          </ul>
          <div className="pc-costs__total">
            <span>合计成本 / 红线</span>
            <span className="num">{fmt(Math.round(costTotal * 100) / 100)} 万</span>
          </div>
          <p className="pc-note">低于成本红线须升级评审；低于红线占限价比例的报价一律不建议。</p>
        </div>

        <div className="pc-box">
          <div className="pc-box__row">
            <h4 className="pc-box__title">报价 · 评分 · 毛利 · 中标概率</h4>
            <span className="pc-legend">
              <span className="pc-legend__bar" aria-hidden="true" />
              毛利率（左轴）
              <span className="pc-legend__line" aria-hidden="true" />
              中标概率（右轴）
            </span>
          </div>
          <ComboChart rows={rows} rec={rec} />
          <p className="pc-note num">
            成本红线 {fmt(P.redline)} 万 · 距红线余量 {fixedSigned(R.quote - P.redline, 1)} 万 · 距最高限价 {fixedSigned(R.quote - P.limit, 2)} 万 · 评标基准价 {trim(base)} 万
          </p>
        </div>
      </div>

      <div className="pc-table">
        <Table<PriceRow>
          rowKey={(r) => String(r.quote)}
          rows={rows}
          columns={[
            {
              key: 'quote',
              title: '报价（万）',
              numeric: true,
              render: (r) => (
                // 推荐档整行品牌 4% 底：表格不支持行样式，用标记 + :has() 着色
                <span className={r.verdict === '推荐' ? 'pc-rec-mark' : undefined}>{trim(r.quote)}</span>
              ),
            },
            { key: 'ofLimit', title: '占限价', numeric: true, render: (r) => `${trim(r.ofLimit, 1)}%` },
            { key: 'vsBase', title: '相对基准价', numeric: true, render: (r) => `${signed(r.vsBase)}%` },
            { key: 'score', title: '价格得分', numeric: true, render: (r) => `${fmt(r.score)} / ${P.weight}` },
            { key: 'profit', title: '预估毛利', numeric: true, render: (r) => `${r.profit} 万` },
            { key: 'margin', title: '毛利率', numeric: true, render: (r) => `${trim(r.margin, 1)}%` },
            { key: 'win', title: '中标概率', numeric: true, render: (r) => `${r.win}%` },
            {
              key: 'verdict',
              title: '判定',
              render: (r) =>
                r.verdict === '推荐' ? (
                  <span className="pc-verdict">
                    <Badge tone="success">推荐</Badge>
                    {Math.abs(formal - r.quote) < 0.005 && <Badge tone="neutral">已写入</Badge>}
                  </span>
                ) : r.verdict === '毛利不足' ? (
                  <Badge tone="danger">毛利不足</Badge>
                ) : null,
            },
          ]}
        />
      </div>

      <div className="pc-sum">
        <div className="pc-sum__main">
          <span className="pc-sum__label">建议报价</span>
          <span className="pc-sum__price">{fmt(R.quote)} 万</span>
          <span className="pc-sum__sub num">占限价 {trim(R.ofLimit, 1)}%</span>
        </div>
        <div className="pc-sum__stats num">
          <span>价格得分 {fmt(R.score)} / {P.weight}</span>
          <span>预估毛利 {fmt(R.quote - P.redline, 1)} 万</span>
          <span>毛利率 {trim(R.margin, 1)}%</span>
          <span>中标概率 约 {R.win}%</span>
        </div>
      </div>
      <p className="pc-written num">已写入正式稿 {trim(formal)} 万</p>
    </section>
  )
}
