/* 合同管理演示数据（fixture）。日期按「今天」偏移生成，天数在渲染时实时计算。 */
import type { StageStatus } from './tasks'

const DAY = 86400000
const at = (days: number) => {
  const t = new Date(Date.now() + days * DAY)
  t.setHours(0, 0, 0, 0)
  return t.toISOString()
}
const pad = (n: number) => String(n).padStart(2, '0')
export const ymd = (iso: string) => {
  const t = new Date(iso)
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
}
export const mdOf = (iso: string) => {
  const t = new Date(iso)
  return `${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
}
/** 金额：千分位、整数；单位写在标签里 */
export const money = (n: number) => Math.round(n).toLocaleString('zh-CN')

/** 距某日的整天数：正 = 剩余，负 = 已逾期 */
export function daysTo(iso: string, now: number) {
  const a = new Date(iso)
  a.setHours(0, 0, 0, 0)
  const b = new Date(now)
  b.setHours(0, 0, 0, 0)
  return Math.round((a.getTime() - b.getTime()) / DAY)
}
/** 倒计时标签：已逾期 → danger；15 天内 → warning；其余 neutral */
export function dueTag(iso: string, now: number) {
  const d = daysTo(iso, now)
  if (d < 0) return { text: `已逾期 ${-d} 天`, tone: 'danger' as const, days: d }
  if (d === 0) return { text: '今天到期', tone: 'danger' as const, days: d }
  return { text: `还有 ${d} 天`, tone: d <= 15 ? ('warning' as const) : ('neutral' as const), days: d }
}

/* ---------------- 催款提醒 ---------------- */
export interface Reminder {
  contractId: string
  code: string // 项目代号
  customer: string
  item: '验收款' | '预付款'
  amount: number // 元
  dueDate: string // 约定日期
}
export const reminders: Reminder[] = [
  { contractId: 'c002', code: 'XM-2024-031', customer: '高新区管委会', item: '验收款', amount: 1280000, dueDate: at(-12) },
  { contractId: 'c001', code: 'XM-2024-018', customer: '市第一人民医院', item: '预付款', amount: 258000, dueDate: at(-3) },
  { contractId: 'c003', code: 'XM-2024-046', customer: '市水务集团', item: '验收款', amount: 476000, dueDate: at(9) },
]

/* ---------------- 合同项目 ---------------- */
export type NodeKey = 'sign' | 'invoice' | 'payment' | 'bond'
/** 四个节点名固定 */
export const NODE_NAMES: Record<NodeKey, string> = { sign: '签订', invoice: '开票', payment: '付款', bond: '质保' }
export const NODE_KEYS: NodeKey[] = ['sign', 'invoice', 'payment', 'bond']
export interface Part {
  amount: number
  done: boolean // 开票：已开 / 未开；付款：已付 / 待付
  date?: string // 开票日期 / 付款日期（已发生时）
}
export interface Contract {
  id: string
  name: string
  code: string
  archived: boolean // 是否已在钉钉合同管理台账建档
  dueDate: string // 应付日期
  /** 四节点状态（签订 / 开票 / 付款 / 质保） */
  status?: Record<NodeKey, StageStatus>
  detail?: {
    signed: boolean
    signDate: string
    period: [string, string]
    deliveryDue: string // 应交付日期
    invoice: { advance: Part; acceptance: Part; warranty: Part }
    payment: { advance: Part; acceptance: Part; warranty: Part }
    bond: { state: '未到期' | '待退回' | '已退回'; performance: number; expectedRefund: string; warrantyDue: string; warrantyRefund: number }
  }
}

export const contracts: Contract[] = [
  {
    id: 'c001',
    name: '市第一人民医院医疗设备采购合同',
    code: 'HT-2024-0118',
    archived: true,
    dueDate: at(6),
    status: { sign: 'done', invoice: 'active', payment: 'warning', bond: 'pending' },
    detail: {
      signed: true,
      signDate: at(-48),
      period: [at(-45), at(75)],
      deliveryDue: at(20),
      invoice: { advance: { amount: 258000, done: true, date: at(-40) }, acceptance: { amount: 344000, done: true, date: at(-6) }, warranty: { amount: 258000, done: false } },
      payment: { advance: { amount: 258000, done: true, date: at(-33) }, acceptance: { amount: 344000, done: false }, warranty: { amount: 258000, done: false } },
      bond: { state: '未到期', performance: 43000, expectedRefund: at(110), warrantyDue: at(440), warrantyRefund: 0 },
    },
  },
  {
    id: 'c002',
    name: '高新区智慧园区综合管理平台建设合同',
    code: 'HT-2024-0131',
    archived: true,
    dueDate: at(-12),
    status: { sign: 'done', invoice: 'done', payment: 'overdue', bond: 'pending' },
    detail: {
      signed: true,
      signDate: at(-160),
      period: [at(-150), at(-20)],
      deliveryDue: at(-20),
      invoice: { advance: { amount: 768000, done: true, date: at(-150) }, acceptance: { amount: 1280000, done: true, date: at(-14) }, warranty: { amount: 512000, done: true, date: at(-14) } },
      payment: { advance: { amount: 768000, done: true, date: at(-140) }, acceptance: { amount: 1280000, done: false }, warranty: { amount: 512000, done: false } },
      bond: { state: '未到期', performance: 128000, expectedRefund: at(30), warrantyDue: at(345), warrantyRefund: 0 },
    },
  },
  {
    id: 'c003',
    name: '水务集团智能水表采购框架合同',
    code: 'HT-2024-0146',
    archived: true,
    dueDate: at(9),
    status: { sign: 'done', invoice: 'done', payment: 'done', bond: 'active' },
    detail: {
      signed: true,
      signDate: at(-300),
      period: [at(-290), at(-40)],
      deliveryDue: at(-40),
      invoice: { advance: { amount: 204000, done: true, date: at(-285) }, acceptance: { amount: 408000, done: true, date: at(-38) }, warranty: { amount: 68000, done: true, date: at(-38) } },
      payment: { advance: { amount: 204000, done: true, date: at(-280) }, acceptance: { amount: 408000, done: true, date: at(-30) }, warranty: { amount: 68000, done: true, date: at(-30) } },
      bond: { state: '待退回', performance: 34000, expectedRefund: at(9), warrantyDue: at(9), warrantyRefund: 68000 },
    },
  },
  { id: 'c004', name: '燃气集团 SCADA 系统升级合同', code: 'HT-2024-0152', archived: false, dueDate: at(28) },
]

export const findContract = (id: string) => contracts.find((c) => c.id === id)

const PARTS = [
  ['预付款', 'advance'],
  ['验收款', 'acceptance'],
  ['质保金', 'warranty'],
] as const
const sumOf = (o: Record<string, Part>, done: boolean) => Object.values(o).reduce((n, p) => n + (p.done === done ? p.amount : 0), 0)

/** 收起态节点副标题：只放「状态 + 金额」，日期在展开区 */
export function nodeSummary(c: Contract, k: NodeKey): string {
  const d = c.detail!
  if (k === 'sign') return d.signed ? '已签' : '未签'
  if (k === 'invoice') {
    const s = sumOf(d.invoice, true)
    return s ? `已开 ${money(s)}` : '未开'
  }
  if (k === 'payment') {
    const s = sumOf(d.payment, true)
    return s ? `已付 ${money(s)}` : '未付'
  }
  return d.bond.state
}

/** 总体进度：已完成节点数 / 4，四舍五入到整数百分比 */
export const contractProgress = (c: Contract) => Math.round((NODE_KEYS.filter((k) => c.status?.[k] === 'done').length / NODE_KEYS.length) * 100)

/** 展开区一行：纯文本，或「金额 + 小状态标签 + 日期」 */
export type DetailValue = string | { amount: string; tag?: { text: string; done: boolean }; date?: string }
export type DetailRow = [label: string, value: DetailValue]

/** 展开区四列（与四节点一一对应；金额千分位、整数，单位为元） */
export function contractColumns(c: Contract): Record<NodeKey, DetailRow[]> {
  const d = c.detail!
  const payAll = Object.values(d.payment).reduce((n, p) => n + p.amount, 0)
  const part = (p: Part, yes: string, no: string, prefix = ''): DetailValue => ({
    amount: `${prefix}${money(p.amount)}`,
    tag: { text: p.done ? yes : no, done: p.done },
    date: p.date ? mdOf(p.date) : undefined,
  })
  return {
    sign: [
      ['签订状态', d.signed ? '已签订' : '未签订'],
      ['签订日期', ymd(d.signDate)],
      ['实施周期', `${mdOf(d.period[0])} 至 ${mdOf(d.period[1])}`],
      ['应交付', ymd(d.deliveryDue)],
    ],
    invoice: [
      ...PARTS.map(([l, k]): DetailRow => [l, part(d.invoice[k], '已开', '未开')]),
      ['已开合计', money(sumOf(d.invoice, true))],
      ['待开金额', money(sumOf(d.invoice, false))],
    ],
    payment: [
      // 比例并入字段名：预付款30% / 验收款40% / 质保金30%
      ...PARTS.map(([l, k]): DetailRow => [`${l}${Math.round((d.payment[k].amount / payAll) * 100)}%`, part(d.payment[k], '已付', '待付')]),
      ['已付合计', money(sumOf(d.payment, true))],
      ['待付金额', money(sumOf(d.payment, false))],
    ],
    bond: [
      ['履约保证金', money(d.bond.performance)],
      ['预计退回', ymd(d.bond.expectedRefund)],
      ['是否退回', d.bond.state === '已退回' ? '是' : '否'],
      ['质保金到期', ymd(d.bond.warrantyDue)],
      ['质保金退回', money(d.bond.warrantyRefund)],
    ],
  }
}

/* ---------------- 合同台账（弹窗与二级页共用） ---------------- */
export interface LedgerRow {
  no: number // 序号
  contractNo: string // 销售合同编号
  projectCode: string // 项目代号
  amount: number // 合同金额（元）
  name: string // 合同名称
  customer: string // 客户名称
  flag: '重点项目' | '一般' // 项目标志
  paid: number // 已支付金额
  unpaid: number // 待支付金额
  signDate: string
  dueDate: string // 应付日期
  deliveryDue: string // 交付到期日（用于计算距离交付到期日）
  acceptDate: string // 验收日期
  payNote: string // 支付说明
  uninvoiced: number // 待开票金额
}
export const ledger: LedgerRow[] = [
  { no: 1, contractNo: 'XS-2024-0118', projectCode: 'XM-2024-018', amount: 860000, name: '市第一人民医院医疗设备采购合同', customer: '市第一人民医院', flag: '重点项目', paid: 258000, unpaid: 602000, signDate: at(-48), dueDate: at(6), deliveryDue: at(20), acceptDate: at(30), payNote: '预付 30%，验收后付 40%，质保期满付 30%', uninvoiced: 258000 },
  { no: 2, contractNo: 'XS-2024-0131', projectCode: 'XM-2024-031', amount: 2560000, name: '高新区智慧园区综合管理平台建设合同', customer: '高新区管委会', flag: '重点项目', paid: 768000, unpaid: 1792000, signDate: at(-160), dueDate: at(-12), deliveryDue: at(-20), acceptDate: at(-15), payNote: '预付 30%，验收合格后 30 日内付 50%', uninvoiced: 0 },
  { no: 3, contractNo: 'XS-2024-0146', projectCode: 'XM-2024-046', amount: 680000, name: '水务集团智能水表采购框架合同', customer: '市水务集团', flag: '一般', paid: 680000, unpaid: 0, signDate: at(-300), dueDate: at(9), deliveryDue: at(-40), acceptDate: at(-35), payNote: '按批次结算，质保金到期退回', uninvoiced: 0 },
  { no: 4, contractNo: 'XS-2024-0152', projectCode: 'XM-2024-052', amount: 1340000, name: '燃气集团 SCADA 系统升级合同', customer: '燃气集团', flag: '一般', paid: 0, unpaid: 1340000, signDate: at(-5), dueDate: at(28), deliveryDue: at(120), acceptDate: at(135), payNote: '签订后 15 日内预付 20%', uninvoiced: 1340000 },
  { no: 5, contractNo: 'XS-2024-0163', projectCode: 'XM-2024-063', amount: 2350000, name: '轨道交通 3 号线车站通风空调设备合同', customer: '市轨道交通集团', flag: '重点项目', paid: 705000, unpaid: 1645000, signDate: at(-90), dueDate: at(3), deliveryDue: at(15), acceptDate: at(25), payNote: '到货付 50%，安装调试验收后付 40%', uninvoiced: 470000 },
  { no: 6, contractNo: 'XS-2024-0177', projectCode: 'XM-2024-077', amount: 420000, name: '县教育局多媒体教室改造合同', customer: '县教育局', flag: '一般', paid: 126000, unpaid: 294000, signDate: at(-30), dueDate: at(45), deliveryDue: at(60), acceptDate: at(70), payNote: '预付 30%，验收后付 70%', uninvoiced: 294000 },
]

/** 台账搜索：合同名称 / 项目代号 / 客户 / 销售合同编号，忽略大小写的子串匹配 */
export function searchLedger(q: string) {
  const k = q.trim().toLowerCase()
  if (!k) return []
  return ledger.filter((r) => [r.name, r.projectCode, r.customer, r.contractNo].some((v) => v.toLowerCase().includes(k)))
}
