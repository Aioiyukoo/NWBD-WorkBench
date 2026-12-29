import { Button } from '../../ds/components/Button'
import { Table } from '../../ds/components/Table'
import { Badge, Status } from '../../ds/components/Tag'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { contractStats as C } from '../../data/contractStats'
import { Donut, Legend } from './ReportsPage'

/*
 * 统计报表 · 合同统计：说明 / 数据源 + 8 张 KPI + 方向金额横条 + 6 张分析卡（5 饼 + 1 数字）
 * + 合同管理台账（17 列横向滚动，首列冻结由 ds Table 自动处理）+ 未签订明细 + 前十大客户。
 */
const RETURN_TONE: Record<string, 'success' | 'danger' | 'neutral'> = { 是: 'success', 否: 'danger', 不涉及: 'neutral' }
// 台账列：数值列右对齐；列宽只用档位
const NUM_COLS = new Set(['合同金额', '已支付金额', '待支付金额', '待开票金额', '第一次金额', '第二次金额'])
const COL_W: Record<string, 'sm' | 'md' | 'lg' | 'xl'> = { 项目代号: 'md', 合同名称: 'xl', 客户名称: 'lg', 支付说明: 'sm', 项目标志: 'sm', 项目经理: 'sm', 商务经理: 'sm', 第一次回单: 'sm' }

export function ContractStats() {
  const toast = useToast()
  const maxDir = Math.max(...C.directions.rows.map((r) => r.value))
  const maxTop = Math.max(...C.top10.map((r) => r[3]))
  return (
    <div className="rp">
      <div className="rp-intro">
        <div className="rp-intro__texts">
          <p className="rp-intro__src">
            <I.IconRefresh aria-hidden="true" />
            数据源：{C.source}
          </p>
        </div>
        <Button variant="secondary" icon={I.IconDownload} onClick={() => toast('已导出合同统计报表')}>
          导出报表
        </Button>
      </div>

      <div className="rp-kpis">
        {C.kpis.map((k) => (
          <div key={k.label} className="rp-kpi">
            <span className="rp-kpi__label">{k.label}</span>
            <span className="rp-kpi__value">
              <span className="rp-kpi__num">{k.value}</span>
              <span className="rp-kpi__unit">{k.unit}</span>
            </span>
          </div>
        ))}
      </div>

      <section className="rp-card">
        <header className="rp-card__head">
          <h3 className="rp-card__title">26 年项目按方向统计金额</h3>
          <span className="rp-card__sub">单位：元</span>
          <span className="rp-total rp-tint-1 num">{C.directions.total}</span>
        </header>
        <ul className="rp-hbars">
          {C.directions.rows.map((r, i) => (
            <li key={r.name} className="rp-hbar">
              <span className="rp-hbar__name">{r.name}</span>
              <span className="rp-hbar__track" aria-hidden="true">
                <span className={`rp-bg-${i + 1}`} style={{ width: `${(r.value / maxDir) * 100}%` }} />
              </span>
              <span className="rp-hbar__val num">{r.text}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="rp-three">
        {C.pies.slice(0, 3).map((p) => (
          <PieCard key={p.title} title={p.title} items={p.items} />
        ))}
        <section className="rp-card rp-numcard">
          <header className="rp-card__head">
            <h3 className="rp-card__title">{C.unsigned.title}</h3>
            <span className="rp-card__sub">{C.unsigned.unit}</span>
          </header>
          <div className="rp-numcard__body">
            <span className="rp-numcard__num">{C.unsigned.value}</span>
            <span className="rp-numcard__note">{C.unsigned.note}</span>
          </div>
        </section>
        {C.pies.slice(3).map((p) => (
          <PieCard key={p.title} title={p.title} items={p.items} />
        ))}
      </div>

      <section className="rp-card">
        <header className="rp-card__head rp-card__head--center">
          <h3 className="rp-card__title">合同管理台账</h3>
          <span className="rp-card__end">
            <Button variant="secondary" icon={I.IconDownload} onClick={() => toast(`已导出合同管理台账（${C.ledger.length} 条）`)}>
              导出台账
            </Button>
          </span>
        </header>
        <div className="rp-ledger">
          <Table<string[]>
            rowKey={(r) => r[0]}
            rows={C.ledger}
            columns={C.ledgerCols.map((t, i) => ({
              key: t,
              title: t,
              numeric: NUM_COLS.has(t),
              width: COL_W[t] ?? 'md',
              render: (r: string[]) => (i === 0 ? <span className="num rp-strong">{r[i]}</span> : r[i]),
            }))}
          />
        </div>
      </section>

      <section className="rp-card">
        <header className="rp-card__head">
          <h3 className="rp-card__title">2026 年合同未签订情况明细</h3>
        </header>
        <Table<string[]>
          rowKey={(r) => r[0]}
          rows={C.unsignedRows}
          columns={[
            { key: 'no', title: '销售合同编号', width: 'md', render: (r) => <span className="num">{r[0]}</span> },
            { key: 'code', title: '项目代号', width: 'md', render: (r) => <span className="num">{r[1]}</span> },
            { key: 'amt', title: '合同金额', width: 'md', numeric: true, render: (r) => r[2] },
            { key: 'name', title: '合同名称', width: 'fill', render: (r) => r[3] },
            { key: 'cust', title: '客户名称', width: 'md', render: (r) => r[4] },
            { key: 'ret', title: '履约金是否退回', width: 'md', render: (r) => <Status tone={RETURN_TONE[r[5]]}>{r[5]}</Status> },
            { key: 'at', title: '履约金退回时间', width: 'md', render: (r) => <span className="num">{r[6]}</span> },
          ]}
        />
      </section>

      <section className="rp-card">
        <header className="rp-card__head rp-card__head--center">
          <h3 className="rp-card__title">前十大客户</h3>
          <span className="rp-card__sub">按合同金额排序</span>
          <span className="rp-total rp-tint-1 num">{C.topTotal}</span>
        </header>
        <Table<[string, string, string, number]>
          rowKey={(r) => r[0]}
          rows={C.top10}
          columns={[
            { key: 'rank', title: '排名', width: 'sm', render: (r) => <span className="num rp-strong">{r[0]}</span> },
            { key: 'cust', title: '客户名称', width: 'fill', render: (r) => r[1] },
            { key: 'amt', title: '合同金额', width: 'md', numeric: true, render: (r) => r[2] },
            {
              key: 'pct',
              title: '占前十合计',
              width: 'lg',
              render: (r) => (
                <span className="rp-mini">
                  <span className="rp-mini__track" aria-hidden="true">
                    <span style={{ width: `${(r[3] / maxTop) * 100}%` }} />
                  </span>
                  <span className="num">{r[3]}%</span>
                </span>
              ),
            },
          ]}
        />
      </section>
    </div>
  )
}

function PieCard({ title, items }: { title: string; items: [string, number, number][] }) {
  const list = items.map(([name, count, pct]) => ({ name, count, pct }))
  return (
    <section className="rp-card">
      <header className="rp-card__head">
        <h3 className="rp-card__title">{title}</h3>
      </header>
      <div className="rp-pie">
        <Donut items={list} thin />
        <Legend items={list} cols={1} />
      </div>
    </section>
  )
}
