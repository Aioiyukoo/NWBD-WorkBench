import { useSyncExternalStore } from 'react'
import { TODAY } from './rdResources'

/* 研发部 · 风险管理 fixture（内存数据，含演示数据；登记后追加，刷新页面恢复） */
export const RISK_TYPES = ['资源', '进度', '经费', '客户', '技术', '其他'] as const
export const RISK_LEVELS = ['高', '中', '低'] as const
export const RISK_STATUSES = ['未解决', '监控中', '已发生', '已解决'] as const
export const UNASSIGNED = '未指定'
export type RiskType = (typeof RISK_TYPES)[number]
export type RiskLevel = (typeof RISK_LEVELS)[number]
export type RiskStatus = (typeof RISK_STATUSES)[number]

export interface Risk {
  id: string
  /** 编号 RSK-0001 */
  code: string
  title: string
  project: string
  type: RiskType
  level: RiskLevel
  status: RiskStatus
  impact: string
  measure: string
  owner: string
  /** 目标解决日 YYYY-MM-DD；null = 未设置 */
  due: string | null
}

/** 演示数据：覆盖各状态 / 等级，含已超期项（演示今天 2026-12-25）；最新在前 */
let risks: Risk[] = ([
  { id: 'rk1', code: 'RSK-0001', project: '课程考核管理系统', title: '接口联调进度滞后', type: '进度', level: '高', status: '未解决', impact: '对接方接口交付延后，联调窗口被压缩', measure: '增加联调人手，周会跟踪', owner: '刘晓军', due: '2026-12-18' },
  { id: 'rk2', code: 'RSK-0002', project: '装备保障数据中台', title: '核心开发人员可能离岗', type: '资源', level: '高', status: '监控中', impact: '关键模块仅 1 人熟悉，离岗将影响迭代', measure: '安排 AB 角并补齐文档', owner: '杨盼盼', due: '2027-01-15' },
  { id: 'rk3', code: 'RSK-0003', project: '装备保障数据中台', title: '数据中台算力经费不足', type: '经费', level: '中', status: '未解决', impact: '云资源预算已使用 85%', measure: '申请追加预算或缩减环境', owner: '杨盼盼', due: '2026-12-31' },
  { id: 'rk4', code: 'RSK-0004', project: '智慧营区安防平台', title: '客户现场网络条件未确认', type: '客户', level: '中', status: '监控中', impact: '现场部署可能受网络隔离限制', measure: '提前获取现场勘察报告', owner: '冯占忠', due: '2027-01-10' },
  { id: 'rk5', code: 'RSK-0005', project: '智慧营区安防平台', title: '视频解码库授权风险', type: '技术', level: '高', status: '已发生', impact: '第三方解码库授权到期，已影响联调', measure: '启动替代方案评估并续签授权', owner: '王景峰', due: '2026-12-20' },
  { id: 'rk6', code: 'RSK-0006', project: '训练考评分析系统', title: '需求变更频繁', type: '客户', level: '中', status: '未解决', impact: '客户连续 3 次调整考评指标', measure: '建立需求冻结点', owner: '张朗', due: '2026-12-22' },
  { id: 'rk7', code: 'RSK-0007', project: '训练考评分析系统', title: '测试环境资源冲突', type: '资源', level: '低', status: '已解决', impact: '与其他项目共用测试机', measure: '已申请独立测试环境', owner: '张朗', due: '2026-12-10' },
  { id: 'rk8', code: 'RSK-0008', project: '后勤物资管理系统', title: '硬件到货延期', type: '进度', level: '中', status: '监控中', impact: '服务器到货预计晚两周', measure: '并行准备软件侧部署脚本', owner: '李颖欣', due: '2027-01-20' },
  { id: 'rk9', code: 'RSK-0009', project: '后勤物资管理系统', title: '性能指标可能不达标', type: '技术', level: '高', status: '未解决', impact: '并发 500 时响应时间超出验收线', measure: '引入缓存并做压测优化', owner: '李颖欣', due: '2026-12-28' },
  { id: 'rk10', code: 'RSK-0010', project: '电子档案管理平台', title: '历史数据迁移质量风险', type: '技术', level: '中', status: '已解决', impact: '老系统数据存在脏数据', measure: '已完成清洗脚本与抽检', owner: '王贝贝', due: '2026-12-05' },
  { id: 'rk11', code: 'RSK-0011', project: '电子档案管理平台', title: '验收材料不齐', type: '其他', level: '低', status: '监控中', impact: '部分测试报告尚未归档', measure: '整理清单并指定专人', owner: '贺保平', due: '2027-01-05' },
  { id: 'rk12', code: 'RSK-0012', project: '课程考核管理系统', title: '国产化适配兼容问题', type: '技术', level: '中', status: '未解决', impact: '信创环境下个别组件不兼容', measure: '提前在适配环境中验证', owner: '刘晓军', due: null },
  { id: 'rk13', code: 'RSK-0013', project: '智慧营区安防平台', title: '项目预算超支预警', type: '经费', level: '高', status: '已发生', impact: '采购成本较预算上浮 12%', measure: '走变更流程并优化采购', owner: '冯占忠', due: '2026-12-15' },
] as Risk[]).reverse()
let seq = 13
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())

export const useRdRisks = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => risks,
  )

export function addRisk(input: Omit<Risk, 'id' | 'code' | 'status'>) {
  seq += 1
  const r: Risk = { ...input, id: `rk${seq}`, code: `RSK-${String(seq).padStart(4, '0')}`, status: '未解决' }
  risks = [r, ...risks] // 最新登记在前
  emit()
  return r
}

export const isOpen = (r: Risk) => r.status !== '已解决'
export const isOverdue = (r: Risk) => isOpen(r) && !!r.due && r.due < TODAY
