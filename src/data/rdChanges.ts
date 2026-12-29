import { useSyncExternalStore } from 'react'

/* 研发部 · 变更管理 fixture（内存数据，含演示数据；发起后追加，刷新页面恢复） */
export const CHANGE_TYPES = ['经费变更', '计划变更', '其他变更'] as const
export const CHANGE_SOURCES = ['内部', '外部'] as const
export const CHANGE_STATUSES = ['审批中', '已通过', '已否决', '已撤销'] as const
export type ChangeType = (typeof CHANGE_TYPES)[number]
export type ChangeSource = (typeof CHANGE_SOURCES)[number]
export type ChangeStatus = (typeof CHANGE_STATUSES)[number]

export interface Change {
  id: string
  /** 编号 CHG-0001 */
  code: string
  project: string
  type: ChangeType
  source: ChangeSource
  content: string
  reason: string
  scope: string
  /** 项目实施预算 / 变更后预算（万元）；null = 未填 */
  budget: string | null
  newBudget: string | null
  /** 变更后交付日期 YYYY-MM-DD；null = 未填 */
  deliver: string | null
  /** 变更材料位置（服务器路径） */
  path: string
  status: ChangeStatus
}

/** 演示数据：覆盖各状态；最新在前 */
let changes: Change[] = ([
  { id: 'chg1', code: 'CHG-0001', project: '课程考核管理系统', type: '经费变更', source: '内部', content: '追加测试环境云资源预算', reason: '压测规模扩大，原预算不足', scope: '影响成本，不影响进度', budget: '120', newBudget: '138', deliver: '2027-01-15', path: '\\\\fs01\\变更\\kc-001', status: '审批中' },
  { id: 'chg2', code: 'CHG-0002', project: '装备保障数据中台', type: '计划变更', source: '外部', content: '数据接入范围增加两个业务系统', reason: '客户新增接入要求', scope: '进度顺延约 2 周', budget: '486', newBudget: '486', deliver: '2027-02-28', path: '\\\\fs01\\变更\\zb-002', status: '审批中' },
  { id: 'chg3', code: 'CHG-0003', project: '智慧营区安防平台', type: '经费变更', source: '外部', content: '增加现场实施人员 2 名', reason: '现场点位由 6 个增至 9 个', scope: '成本增加，进度不变', budget: '268.5', newBudget: '295', deliver: '2027-01-31', path: '\\\\fs01\\变更\\ys-003', status: '已通过' },
  { id: 'chg4', code: 'CHG-0004', project: '训练考评分析系统', type: '计划变更', source: '内部', content: '验收节点前移至 1 月底', reason: '客户年度考核要求', scope: '压缩测试周期', budget: '152', newBudget: '152', deliver: '2027-01-28', path: '', status: '审批中' },
  { id: 'chg5', code: 'CHG-0005', project: '训练考评分析系统', type: '其他变更', source: '内部', content: '变更项目负责人', reason: '原负责人调岗', scope: '无影响', budget: null, newBudget: null, deliver: null, path: '', status: '已通过' },
  { id: 'chg6', code: 'CHG-0006', project: '后勤物资管理系统', type: '经费变更', source: '内部', content: '硬件采购预算上调', reason: '设备涨价', scope: '成本增加 8%', budget: '98.6', newBudget: '106.5', deliver: '2027-03-10', path: '\\\\fs01\\变更\\hq-006', status: '已否决' },
  { id: 'chg7', code: 'CHG-0007', project: '后勤物资管理系统', type: '计划变更', source: '外部', content: '交付日期延后一个月', reason: '客户场地装修未完成', scope: '进度顺延，无成本影响', budget: '98.6', newBudget: '98.6', deliver: '2027-04-15', path: '', status: '已通过' },
  { id: 'chg8', code: 'CHG-0008', project: '电子档案管理平台', type: '其他变更', source: '外部', content: '验收范围缩减，文档类交付物后补', reason: '客户调整验收口径', scope: '范围缩小', budget: '210', newBudget: '210', deliver: null, path: '', status: '已撤销' },
  { id: 'chg9', code: 'CHG-0009', project: '课程考核管理系统', type: '计划变更', source: '内部', content: '拆分一期二期交付', reason: '降低上线风险', scope: '一期提前，二期顺延', budget: null, newBudget: null, deliver: '2027-01-20', path: '\\\\fs01\\变更\\kc-009', status: '审批中' },
  { id: 'chg10', code: 'CHG-0010', project: '智慧营区安防平台', type: '其他变更', source: '内部', content: '更换第三方解码库', reason: '原库授权到期', scope: '需额外 1 周适配', budget: null, newBudget: null, deliver: null, path: '', status: '已通过' },
  { id: 'chg11', code: 'CHG-0011', project: '装备保障数据中台', type: '经费变更', source: '内部', content: '压缩云资源规格', reason: '资源利用率偏低', scope: '节省成本，无进度影响', budget: '486', newBudget: '452', deliver: null, path: '', status: '已撤销' },
  { id: 'chg12', code: 'CHG-0012', project: '训练考评分析系统', type: '经费变更', source: '外部', content: '新增考评报表定制开发', reason: '客户追加需求', scope: '成本与进度均受影响', budget: '152', newBudget: '176', deliver: '2027-02-10', path: '\\\\fs01\\变更\\xl-012', status: '审批中' },
] as Change[]).reverse()
let seq = 12
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export const useRdChanges = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => changes,
  )

export function addChange(input: Omit<Change, 'id' | 'code' | 'status'>) {
  seq += 1
  const c: Change = { ...input, id: `chg${seq}`, code: `CHG-${String(seq).padStart(4, '0')}`, status: '审批中' }
  changes = [c, ...changes] // 最新发起在前
  emit()
  return c
}
