/* 研发部 · 我的任务 fixture（只读） */
export const TASK_TABS = ['全部', '待办', '进行中', '已逾期', '已完成'] as const
export type TaskTab = (typeof TASK_TABS)[number]
export type TaskStatus = Exclude<TaskTab, '全部'>

export interface RdTask {
  id: string
  status: TaskStatus
  priority: string
  project: string
  stage: string
  title: string
  /** 计划完成日 YYYY-MM-DD；null = — */
  plan: string | null
  /** 预估 / 已记工时（h） */
  est: number
  logged: number
  /** 最后活动；null = 无 */
  last: string | null
  /** 附加标签 */
  tags: string[]
}

export const rdTasks: RdTask[] = [
  { id: 'rt1', status: '进行中', priority: 'P1', project: '课程考核管理系统', stage: '项目策划', title: '项目策划', plan: '2026-12-29', est: 8, logged: 0, last: '2 天前', tags: [] },
  { id: 'rt2', status: '进行中', priority: 'P1', project: '电路板加工', stage: '采购与外包', title: '项目硬件采购清单', plan: null, est: 0, logged: 0, last: '2 小时前', tags: [] },
  { id: 'rt3', status: '进行中', priority: 'P1', project: '电子对弈', stage: '采购与外包', title: '项目硬件采购清单', plan: null, est: 0, logged: 0, last: '21 小时前', tags: [] },
  { id: 'rt4', status: '已完成', priority: 'P1', project: '课程考核管理系统', stage: '采购与外包', title: '项目硬件采购清单', plan: null, est: 0, logged: 0.25, last: null, tags: ['已提交结果'] },
]

export const findRdTask = (id: string) => rdTasks.find((t) => t.id === id)
export const countOf = (tab: TaskTab) => (tab === '全部' ? rdTasks.length : rdTasks.filter((t) => t.status === tab).length)
/** 搜索：标题 / 项目 / 标签（含优先级、状态、附加标签） */
export const taskMatches = (t: RdTask, kw: string) => {
  const k = kw.trim().toLowerCase()
  return !k || [t.title, t.project, t.priority, t.status, ...t.tags].some((s) => s.toLowerCase().includes(k))
}
