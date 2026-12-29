/* 合同台账完整 83 列（基础顺序）。角标来源：扫 / 钉 / 式 / 项 / 约。
 * 行数据由 ledger fixture（前 15 列真实字段）+ 按行派生的演示值组成；日期 YYYY-MM-DD，金额整数千分位。 */
import { daysTo, ledger, money, ymd, type LedgerRow } from './contracts'

export type Src = '扫' | '钉' | '式' | '项' | '约'
export const SRC_TIP: Record<Src, string> = {
  扫: '合同扫描件 OCR',
  钉: '钉钉合同管理多维表',
  项: '项目进行状态',
  式: '按 Excel 公式派生',
  约: '约定回款日',
}
export type Kind = 'text' | 'money' | 'int' | 'date' | 'flag' | 'pct'
export interface LedgerCol {
  key: string
  label: string
  src?: Src
  kind: Kind
  wide?: boolean // 长文本列
}

const RAW: [string, Src | '', Kind?][] = [
  ['序号', '', 'int'], ['合同名称', '钉'], ['销售合同编号', '钉'], ['项目代号', '钉'], ['合同金额', '钉', 'money'], ['客户名称', '钉'], ['项目标志', '钉'],
  ['已支付金额', '钉', 'money'], ['待支付金额', '式', 'money'], ['签订日期', '扫', 'date'], ['应付日期', '扫', 'date'], ['距离交付到期日', '式', 'int'],
  ['实际验收日期', '扫', 'date'], ['支付说明', '钉'], ['待开票金额', '式', 'money'], ['项目经理', '钉'], ['商务经理', '钉'],
  ['第一次金额', '钉', 'money'], ['第一次时间', '钉', 'date'], ['第一次回单', '钉', 'flag'], ['第二次金额', '钉', 'money'], ['第二次时间', '钉', 'date'], ['第二次回单', '钉', 'flag'],
  ['第三次金额', '钉', 'money'], ['第三次时间', '钉', 'date'], ['第三次回单', '钉', 'flag'],
  ['第一次约定回款日', '约', 'date'], ['第二次约定回款日', '约', 'date'], ['第三次约定回款日', '约', 'date'],
  ['合同原件', '钉', 'flag'], ['中标通知书', '钉', 'flag'], ['中标通知书扫描件', '钉', 'flag'], ['验收报告', '钉', 'flag'], ['验收报告扫描件', '钉', 'flag'],
  ['签约次数', '式', 'int'], ['相同客户出现次数', '式', 'int'], ['项目状态', '项'],
  ['软件金额', '钉', 'money'], ['硬件金额', '钉', 'money'], ['软件税率', '钉', 'pct'], ['硬件税率', '钉', 'pct'],
  ['不含税软件金额', '式', 'money'], ['不含税硬件金额', '式', 'money'], ['软件税额', '式', 'money'], ['硬件税额', '式', 'money'],
  ['已开票软件金额', '式', 'money'], ['已开票硬件金额', '式', 'money'], ['已开软件不含税金额', '式', 'money'], ['已开硬件不含税金额', '式', 'money'],
  ['已开不含税金额', '式', 'money'], ['已开票金额', '式', 'money'], ['待开不含税金额', '式', 'money'],
  ['第一次开票', '钉', 'money'], ['第一次开票时间', '钉', 'date'], ['第二次开票', '钉', 'money'], ['第二次开票时间', '钉', 'date'], ['第三次开票', '钉', 'money'], ['第三次开票时间', '钉', 'date'],
  ['是否有履约保证金', '钉', 'flag'], ['履约保证金金额', '钉', 'money'], ['履约金到期时间', '钉', 'date'], ['履约金是否退回', '钉', 'flag'], ['履约金退回时间', '钉', 'date'],
  ['是否有质保金', '钉', 'flag'], ['质保金', '钉', 'money'], ['质保期', '钉'], ['质保金到期时间', '钉', 'date'], ['质保金是否退回', '钉', 'flag'], ['质保金退回时间', '钉', 'date'],
  ['签约主体', '钉'], ['类型', '钉'], ['销售合同评审表', '钉', 'flag'], ['是否有备案表', '钉', 'flag'], ['是否立项', '钉', 'flag'],
  ['项目状态验收', '扫'], ['验收时间', '扫', 'date'], ['是否有变更协议', '钉', 'flag'], ['项目/合同是否密', '钉', 'flag'],
  ['与客户沟通记录', '钉'], ['物流单号', '钉'], ['出库单', '钉', 'flag'], ['交付物', '钉', 'flag'], ['交货清单', '钉', 'flag'],
]

const FIXED_KEYS: Record<number, string> = { 0: 'no', 1: 'name', 2: 'contractNo' }
export const LEDGER_COLS: LedgerCol[] = RAW.map(([label, src, kind], i) => ({
  key: FIXED_KEYS[i] ?? `c${String(i + 1).padStart(2, '0')}`,
  label,
  src: src || undefined,
  kind: kind ?? 'text',
  wide: ['合同名称', '客户名称', '支付说明', '与客户沟通记录', '签约主体'].includes(label),
}))

/** 单元格显示值（字符串；flag 列为 是 / 否 / 有 / 无 / 不涉及） */
export type Cell = string
const DAY = 86400000
const shift = (iso: string, d: number) => new Date(new Date(iso).getTime() + d * DAY).toISOString()

function rowValues(r: LedgerRow, i: number, now: number): Cell[] {
  const sw = Math.round(r.amount * (0.35 + (i % 3) * 0.1))
  const hw = r.amount - sw
  const exSw = Math.round(sw / 1.06)
  const exHw = Math.round(hw / 1.13)
  const invoiced = r.amount - r.uninvoiced
  const invSw = Math.round(invoiced * (sw / r.amount))
  const invHw = invoiced - invSw
  const invExSw = Math.round(invSw / 1.06)
  const invExHw = Math.round(invHw / 1.13)
  const p1 = Math.round(r.amount * 0.3)
  const p2 = r.paid > p1 ? r.paid - p1 : 0
  const yn = (b: boolean) => (b ? '是' : '否')
  const has = (b: boolean) => (b ? '有' : '无')
  const accepted = daysTo(r.acceptDate, now) < 0
  const bond = i % 3 !== 2
  return [
    String(r.no), r.name, r.contractNo, r.projectCode, money(r.amount), r.customer, r.flag,
    money(r.paid), money(r.unpaid), ymd(r.signDate), ymd(r.dueDate), String(daysTo(r.deliveryDue, now)),
    accepted ? ymd(r.acceptDate) : '—', r.payNote, money(r.uninvoiced), ['李晓', '陈默', '王思远'][i % 3], ['赵敏', '周宁'][i % 2],
    money(p1), r.paid >= p1 && r.paid ? ymd(shift(r.signDate, 15)) : '—', has(r.paid >= p1 && r.paid > 0),
    money(p2), p2 ? ymd(shift(r.signDate, 120)) : '—', has(p2 > 0),
    money(0), '—', '不涉及',
    ymd(shift(r.signDate, 15)), ymd(shift(r.signDate, 120)), ymd(shift(r.signDate, 400)),
    has(true), has(i % 4 !== 3), has(i % 4 !== 3), has(accepted), has(accepted),
    String(1 + (i % 2)), String(1 + (i % 3)), i === 2 ? '已结项' : accepted ? '已交付' : r.paid ? '执行中' : '未启动',
    money(sw), money(hw), '6%', '13%',
    money(exSw), money(exHw), money(sw - exSw), money(hw - exHw),
    money(invSw), money(invHw), money(invExSw), money(invExHw),
    money(invExSw + invExHw), money(invoiced), money(exSw + exHw - invExSw - invExHw),
    money(Math.min(invoiced, p1)), invoiced ? ymd(shift(r.signDate, 10)) : '—', money(Math.max(0, invoiced - p1)), invoiced > p1 ? ymd(shift(r.signDate, 110)) : '—', money(0), '—',
    yn(bond), bond ? money(r.amount * 0.05) : '—', bond ? ymd(shift(r.signDate, 365)) : '—', bond ? yn(false) : '不涉及', '—',
    yn(true), money(r.amount * 0.1), '12 个月', ymd(shift(r.acceptDate, 365)), yn(false), '—',
    ['诺维', '维星'][i % 2], '销售合同', has(true), has(i % 2 === 0), yn(true),
    accepted ? '已验收' : '未验收', accepted ? ymd(r.acceptDate) : '—', has(i === 1), yn(false),
    ['已确认验收计划', '催收验收款中', '质保金待退回', '待签订后启动', '到货安排中', '待预付款到账'][i % 6], r.paid ? `SF${String(1384620019 + i * 7731)}` : '—', has(r.paid > 0), has(accepted), has(r.paid > 0),
  ]
}

/* ---------------- 行内编辑（仅 16 个字段） ---------------- */
export const PEOPLE = ['李晓', '陈默', '王思远', '赵敏', '周宁', '孙磊']
const YN = ['是', '否']
const HAS = ['有', '无']
/** 可编辑字段 → 控件；其余 67 列只读 */
export const EDITABLE: Record<string, { control: 'text' } | { control: 'select'; options: string[] }> = {
  客户名称: { control: 'text' },
  项目标志: { control: 'select', options: ['重点项目', '一般'] },
  项目经理: { control: 'select', options: PEOPLE },
  合同原件: { control: 'select', options: HAS },
  验收报告: { control: 'select', options: HAS },
  项目状态: { control: 'select', options: ['执行中', '未启动', '已结项', '已交付'] },
  是否有履约保证金: { control: 'select', options: YN },
  履约金是否退回: { control: 'select', options: [...YN, '不涉及'] },
  是否有质保金: { control: 'select', options: YN },
  质保金是否退回: { control: 'select', options: YN },
  签约主体: { control: 'select', options: ['诺维', '维星'] },
  类型: { control: 'select', options: ['销售合同'] },
  销售合同评审表: { control: 'select', options: HAS },
  是否有备案表: { control: 'select', options: HAS },
  是否有变更协议: { control: 'select', options: HAS },
  '项目/合同是否密': { control: 'select', options: YN },
}

/** 编辑覆盖层（与 83 列台账共用同一 fixture；模块级存储，页面间保持） */
const edits = new Map<string, string>()
const listeners = new Set<() => void>()
export const subscribeEdits = (fn: () => void) => (listeners.add(fn), () => void listeners.delete(fn))
/** 保存：校验失败返回错误文案（「哪里错 + 怎么改」），成功返回 null */
export function saveEdit(rowId: string, label: string, colKey: string, value: string): string | null {
  if (label === '客户名称' && !value.trim()) return '客户名称不能为空，请填写后保存'
  edits.set(`${rowId}|${colKey}`, value.trim())
  listeners.forEach((f) => f())
  return null
}

/** 仅这 27 个金额 / 税率 / 百分比列右对齐（等宽数字，表头同样右对齐）；其余全部左对齐 */
export const NUMERIC_LABELS = new Set([
  '合同金额', '已支付金额', '待支付金额', '待开票金额', '第一次金额', '第二次金额', '第三次金额',
  '软件金额', '硬件金额', '软件税率', '硬件税率', '不含税软件金额', '不含税硬件金额', '软件税额', '硬件税额',
  '已开票软件金额', '已开票硬件金额', '已开软件不含税金额', '已开硬件不含税金额', '已开不含税金额',
  '已开票金额', '待开不含税金额', '第一次开票', '第二次开票', '第三次开票', '履约保证金金额', '质保金',
])

/** 紧急度（按距离交付到期日）：已逾期 danger；15 天内到期 warning；其余 null。也是页面「紧急 / 不紧急」chips 的维度 */
export type Urgency = 'danger' | 'warning' | null
export function urgencyOf(r: LedgerRow, now = Date.now()): Urgency {
  const d = daysTo(r.deliveryDue, now)
  return d < 0 ? 'danger' : d <= 15 ? 'warning' : null
}

export interface LedgerFullRow {
  id: string
  flag: string
  urgency: Urgency
  cells: Record<string, Cell>
}
export function ledgerFull(rows: LedgerRow[], now = Date.now()): LedgerFullRow[] {
  return rows.map((r) => {
    const v = rowValues(r, ledger.indexOf(r), now)
    const cells = Object.fromEntries(LEDGER_COLS.map((c, i) => [c.key, edits.get(`${r.contractNo}|${c.key}`) ?? v[i]]))
    const flagKey = LEDGER_COLS.find((c) => c.label === '项目标志')!.key
    return { id: r.contractNo, flag: cells[flagKey], urgency: urgencyOf(r, now), cells }
  })
}
