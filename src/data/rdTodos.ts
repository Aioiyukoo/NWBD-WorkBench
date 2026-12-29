import { useSyncExternalStore } from 'react'

/* 研发部 · 我的待办 fixture（内存数据，刷新后恢复初始）。待办 / 最近执行 / 运行中共用一个 store，侧栏徽标随之同步。 */
export const TODO_TYPES = ['待确认提议', '执行失败', '待补充输入', '复核升级', '门禁驳回', '任务重启', '产出待确认', '产出已上传', '任务缺少负责人', '外部入驻事项', '逾期'] as const
export type TodoType = (typeof TODO_TYPES)[number]
export type Tone = 'warning' | 'info' | 'danger' | 'neutral'
/** 类型标签色：待补充输入 warning / 待确认提议 info / 执行失败 danger，其余按状态 */
export const TYPE_TONE: Record<TodoType, Tone> = {
  待确认提议: 'info',
  执行失败: 'danger',
  待补充输入: 'warning',
  复核升级: 'warning',
  门禁驳回: 'danger',
  任务重启: 'warning',
  产出待确认: 'info',
  产出已上传: 'neutral',
  任务缺少负责人: 'warning',
  外部入驻事项: 'neutral',
  逾期: 'danger',
}

export interface Todo {
  id: string
  type: TodoType
  /** 属性小标签（如 L2） */
  level?: string
  title: string
  project: string
  /** 普通内容（超 2 行截断 + 展开全文） */
  content?: string
  /** 结构化内容：缺 / 已提供 / 提示 三行 */
  lines?: { missing: string; provided: string; hint: string }
  /** 创建日期 YYYY-MM-DD */
  created: string
}

export interface Run {
  id: string
  title: string
  project: string
  status: '等待输入'
  executor: string
  model: string
  attempt: number
  start: string
  end: string
  note: string
}

const todos: Todo[] = [
  {
    id: 'td-1',
    type: '待补充输入',
    title: '项目硬件采购清单',
    project: '电子对弈',
    content: '编制硬件采购清单所需的技术方案与设备清单（设备品类、规格型号、数量或对弈台数/安装点位）、预算上限、客户端指定品牌型号及要求到货时间；当前项目数据中无任何硬件配置或BOM信息，无法据此列出具体条目。',
    created: '2026-12-24',
  },
  {
    id: 'td-2',
    type: '待确认提议',
    level: 'L2',
    title: '为「课程考核管理系统」发起采购审批',
    project: '课程考核管理系统',
    content: '「项目硬件采购清单」已完成：共 0 项，硬件费用 0 元。批准后以你的钉钉身份发起采购审批。',
    created: '2026-12-23',
  },
  {
    id: 'td-3',
    type: '待补充输入',
    title: '项目策划',
    project: '课程考核管理系统',
    lines: {
      missing: '项目成本评估表（xlsx，待上传）',
      provided: '合同初稿 / 技术协议 — 00-合同初稿-课程考核管理系统-采购合同（修订版V1.1）.docx',
      hint: '上传「待上传」文件后点「保存并继续执行」。',
    },
    created: '2026-12-22',
  },
]

const running: Run[] = []
const recent: Run[] = [
  {
    id: 'run-1',
    title: '项目硬件采购清单',
    project: '电子对弈',
    status: '等待输入',
    executor: '项目策划执行者',
    model: 'deepseek-v4.1-flash-1017',
    attempt: 1,
    start: '12/24 14:47',
    end: '12/24 14:47',
    note: '等待补充输入：编制硬件采购清单所需的技术方案与设备清单（设备品类、规格型号、数量或对弈台数/安装点位）、预算上限、客户端指定品牌型号及要求到货时间；当前项目数据中无任何硬件配置或BOM信息，无法据此列出具体条目。',
  },
  {
    id: 'run-2',
    title: '项目硬件采购清单',
    project: '课程考核管理系统',
    status: '等待输入',
    executor: '项目策划执行者',
    model: 'deepseek-v4.1-flash-1017',
    attempt: 1,
    start: '12/23 16:12',
    end: '12/23 16:12',
    note: '等待补充输入：请补充本项目硬件采购清单的编制依据与采购口径，包括需求分析/硬件设计输出的设备种类、规格型号、数量、技术参数、预算或合同硬件分项金额、交付地点与到货时间，是否含安装调试及维保要求。',
  },
]

/* ---------------- store ---------------- */
let snapshot = { todos, running, recent }
const subs = new Set<() => void>()
const emit = () => {
  snapshot = { todos: [...todos], running: [...running], recent: [...recent] }
  subs.forEach((f) => f())
}
const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f))
export const useRdTodos = () => useSyncExternalStore(subscribe, () => snapshot)

/** 确认提议：待办移除 */
export function confirmTodo(id: string) {
  const i = todos.findIndex((t) => t.id === id)
  if (i >= 0) todos.splice(i, 1)
  emit()
}

/** 待办全文（搜索用）：标题 + 内容 + 结构化三行 + 所属项目 */
export const todoText = (t: Todo) => [t.title, t.project, t.content ?? '', t.lines?.missing ?? '', t.lines?.provided ?? '', t.lines?.hint ?? ''].join('\n')
