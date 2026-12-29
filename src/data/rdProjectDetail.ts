import { useSyncExternalStore } from 'react'
import { RD_PM_CANDIDATES, RD_STAGES, rdProjects, stageProgress, type RdProject, type RdStage } from './rdProjects'

/*
 * 研发部 · 项目详情数据（内存 store，刷新恢复初始）。
 * 详情页与顶栏操作区共用：任何修改后 emit，订阅方（useRdStore）重渲染。
 * 「课程考核管理系统」为完整 fixture；其他项目按阶段进度生成最小详情（无任务）。
 */
export type TaskStatus = '进行中' | '已完成' | '未下发' | '未开始'
export type StageStatus = '已完成' | '进行中' | '未开始'
export interface RdTask {
  id: string
  name: string
  owner: string
  start: string | null
  end: string | null
  est: number | null
  actual: number | null
  status: TaskStatus
}
export interface StageInfo {
  name: RdStage
  status: StageStatus
  /** 门禁：— / 并行 */
  gate: '—' | '并行'
  plan: string | null
  contract: string | null
  actual: string | null
  tasks: RdTask[]
}
export type MemberPost = '项目经理' | 'UI' | '研发' | '测试' | '质量'
export interface Member {
  name: string
  post: MemberPost
  primary: boolean
  duty: string
  status: '参与中'
  invest: number
}
export interface Risk {
  id: string
  title: string
  type: string
  level: '高' | '中' | '低'
  owner: string
  due: string | null
  impact: string
  plan: string
  resolved: boolean
}
export interface Change {
  id: string
  type: string
  content: string
  source: string
  date: string
  status: '审批中'
}
/** 待确认项（数组：最前一条为当前卡） */
export interface PendingItem {
  id: string
  /** 种类（Agent 回复里引用，如「采购审批（L2）」） */
  kind: string
  title: string
  desc: string
  items: { name: string; qty: number; price: number }[]
  /** 确认后的 Toast 文案 */
  doneToast: string
}
export interface RdDetail {
  stages: StageInfo[]
  unassigned: RdTask[]
  pending: PendingItem[]
  cost: number | null
  laborBudget: number | null
  laborRate: number | null
  planStart: string | null
  planEnd: string | null
  note: string
  members: Member[]
  risks: Risk[]
  changes: Change[]
  planDoc: string | null
  dir: string
  dirReady: boolean
  /** 下发任务后需展开的阶段（页面读取后清空） */
  focus?: RdStage
}

export const MEMBER_POSTS: MemberPost[] = ['项目经理', 'UI', '研发', '测试', '质量']
export const RISK_TYPES = ['资源', '进度', '经费', '客户', '技术', '其他']
export const CHANGE_TYPES = ['经费变更', '计划变更', '其他变更']
export const CHANGE_SOURCES = ['内部', '客户', '其他']
export const PRIORITIES = ['P0', 'P1', 'P2']
export const EXEC_MODES = ['自动执行', '人机协同']
export const SKILLS = ['project-plan-writer', 'requirements-analysis', 'requirements-review-zeroing']
/** 部门人员（项目人员弹窗「添加岗位」候选） */
export const DEPT_PEOPLE: { name: string; dept: string; title: string }[] = [
  ...RD_PM_CANDIDATES.map((n) => ({ name: n, dept: '研发部', title: '项目经理' })),
  { name: '朱凯亮', dept: '研发部', title: '项目经理' },
  { name: '孟凡', dept: '研发部', title: 'UI 设计师' },
  { name: '周宁', dept: '研发部', title: '前端工程师' },
  { name: '许博文', dept: '研发部', title: '后端工程师' },
  { name: '陈思远', dept: '研发部', title: '测试工程师' },
  { name: '郭婷', dept: '质量部', title: '质量工程师' },
]
export const TASK_TYPE_GROUPS: { label: string; options: string[] }[] = [
  { label: '日常任务', options: ['投标评估', '售前评估', '售后评估', '部门其他'] },
  {
    label: '项目任务',
    options: [
      '项目策划', '软件开发计划文档', '软件测试计划文档', '配置管理计划文档', '质量保证计划文档', '需求分析', '需求规格说明书文档', '需求规格说明书汇报PPT', '需求评审意见归零',
      '总体技术方案文档', '总体技术方案汇报PPT', '总体技术方案评审意见归零', '软件设计（含数据库设计）', '软件设计说明文档', '软件设计说明汇报PPT', '软件设计说明评审意见归零', '编码', '自测试',
      '软件测试用例文档', '软件测试大纲汇报PPT', '软件测试大纲评审意见归零', '出厂测试', '软件出厂测试报告文档', '软件出厂测试报告汇报PPT', '软件出厂评审意见归零', '驻场调试', '验收测试',
      '三方测试配合', '验收测试报告文档', '研制总结报告文档', '验收汇报PPT', '验收意见归零', '项目硬件采购清单',
    ],
  },
]

let seq = 0
const tid = () => `t${++seq}`
const todo = (name: string, owner = '研发'): RdTask => ({ id: tid(), name, owner, start: null, end: null, est: null, actual: null, status: '未下发' })

function stagesFor(p: RdProject, tasks: Partial<Record<RdStage, RdTask[]>> = {}): StageInfo[] {
  return RD_STAGES.map((name, i) => ({
    name,
    status: i < p.stageDone ? '已完成' : i === p.stageDone && p.status !== '未开始' ? '进行中' : '未开始',
    gate: name === '采购生产' ? '并行' : '—',
    plan: null,
    contract: null,
    actual: null,
    tasks: tasks[name] ?? [],
  }))
}

function build(p: RdProject): RdDetail {
  const members: Member[] = p.pms.map((n, i) => ({ name: n, post: '项目经理', primary: i === 0, duty: i === 0 ? '项目经理' : '开发', status: '参与中', invest: 100 }))
  const base: RdDetail = {
    stages: stagesFor(p),
    unassigned: [],
    pending: [],
    cost: null,
    laborBudget: null,
    laborRate: null,
    planStart: null,
    planEnd: null,
    note: '',
    members,
    risks: [],
    changes: [],
    planDoc: null,
    dir: `${p.code}-${p.name}`,
    dirReady: true,
  }
  if (p.code !== '26HT112') return base
  return {
    ...base,
    stages: stagesFor(p, {
      项目策划: [{ id: tid(), name: '项目策划', owner: '朱凯亮', start: '2026-12-22', end: '2026-12-29', est: 8, actual: 0, status: '进行中' }],
      需求分析: [todo('需求分析'), todo('需求规格说明书文档'), todo('需求评审意见归零')],
      系统设计: [todo('总体技术方案文档', '朱凯亮'), todo('软件设计说明文档'), todo('软件设计说明评审意见归零')],
      采购生产: [todo('项目硬件采购清单', '朱凯亮')],
      开发实现: [todo('编码')],
      测试出厂: [todo('软件测试用例文档', '测试')],
      合同验收: [todo('研制总结报告文档')],
      整改结项: [todo('验收意见归零', '质量')],
    }),
    unassigned: [{ id: tid(), name: '项目硬件采购清单', owner: '刘晓军', start: null, end: null, est: 0, actual: 0.25, status: '已完成' }],
    pending: [
      {
        id: 'pc-l2',
        kind: '采购审批（L2）',
        title: `为「${p.name}」发起采购审批 L2`,
        desc: '「项目硬件采购清单」已完成：共 0 项，硬件费用 0 元。批准后以你的钉钉身份发起采购审批。',
        items: [],
        doneToast: '已发起采购审批（L2）',
      },
    ],
  }
}

/* ---------------- store ---------------- */
const details = new Map<string, RdDetail>()
let version = 0
const subs = new Set<() => void>()
export function emit() {
  version++
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f))
/** 订阅 store：返回版本号，变化即重渲染 */
export const useRdStore = () => useSyncExternalStore(subscribe, () => version)

export const findRdProject = (id: string) => rdProjects.find((p) => p.id === id)
export function getDetail(p: RdProject) {
  let d = details.get(p.id)
  if (!d) details.set(p.id, (d = build(p)))
  return d
}

/** 已下发任务（不含「未下发」） */
export const issuedTasks = (d: RdDetail) => [...d.stages.flatMap((s) => s.tasks), ...d.unassigned].filter((t) => t.status !== '未下发')
/** 阶段完成数：x/y 完成（未下发也计入总数） */
export const stageDoneCount = (s: StageInfo) => `${s.tasks.filter((t) => t.status === '已完成').length}/${s.tasks.length}`

/** 同步列表卡片统计（在办 / 已完成 / 成员 / 未关闭风险 / 进度） */
function syncCard(p: RdProject, d: RdDetail) {
  const issued = issuedTasks(d)
  p.doing = issued.filter((t) => t.status !== '已完成').length
  p.done = issued.filter((t) => t.status === '已完成').length
  p.members = d.members.length
  p.openRisks = d.risks.filter((r) => !r.resolved).length
  p.stageDone = d.stages.filter((s) => s.status === '已完成').length
  p.progress = stageProgress(p.stageDone)
}
export function update(p: RdProject, fn: (d: RdDetail, p: RdProject) => void) {
  const d = getDetail(p)
  fn(d, p)
  syncCard(p, d)
  emit()
}
export const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${++seq}`
