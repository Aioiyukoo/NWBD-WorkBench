/* 研发部 · 资源视图 fixture（内存数据，刷新后恢复初始） */
export const TODAY = '2026-12-25' // 演示「今天」
export const POSTS = ['开发', '项目经理', '测试', '其他'] as const
export type Post = (typeof POSTS)[number]
export const TITLES = ['软件工程师', '软件项目经理', '技术支持', '硬件项目经理', '集成工程师/投标代表', '测试工程师', '集成项目经理'] as const
export const ALL = '全部'

export const WORKDAYS = 23
export const STD_HOURS = 184

export type SortField = '项目任务' | '日常任务' | '当月完成率' | '当月饱和度' | '释放日期'
export const SORT_FIELDS: SortField[] = ['项目任务', '日常任务', '当月完成率', '当月饱和度', '释放日期']

export interface PTask {
  id: string
  name: string
  project: string
  type: string
  status: '进行中' | '已完成'
  /** YYYY-MM-DD */
  start: string | null
  end: string | null
}
export interface Person {
  id: string
  name: string
  post: Post
  title: (typeof TITLES)[number]
  project: number
  daily: number
  /** 当月完成率（%）；null = 暂无数据 */
  completion: number | null
  /** 当月饱和度（%） */
  saturation: number
  /** 截止释放日；null = — */
  release: string | null
  tasks: PTask[]
}

type Row = [string, Post, Person['title'], number?]
const ROWS: Row[] = [
  ['朱凯亮', '开发', '软件工程师', 1],
  ['杜林科', '开发', '软件工程师'],
  ['冯占忠', '项目经理', '软件项目经理'],
  ['高杰', '开发', '软件工程师'],
  ['管坤阳', '其他', '技术支持'],
  ['春喜宝', '开发', '软件工程师'],
  ['贺保平', '项目经理', '硬件项目经理', 1],
  ['贾梦云', '开发', '软件工程师'],
  ['康泰', '开发', '集成工程师/投标代表'],
  ['李鑫源', '开发', '软件工程师'],
  ['李颖欣', '项目经理', '软件项目经理'],
  ['刘晓军', '项目经理', '集成项目经理'],
  ['马海', '开发', '软件工程师'],
  ['马亚龙', '测试', '测试工程师'],
  ['马艳红', '开发', '软件工程师'],
  // 其余 23 人：同结构补足，只用现有岗位 / 头衔，数值全为 0 / — / 0%
  ['陈浩然', '开发', '软件工程师'],
  ['程雨桐', '测试', '测试工程师'],
  ['邓子轩', '开发', '软件工程师'],
  ['丁晓琳', '其他', '技术支持'],
  ['范伟', '开发', '集成工程师/投标代表'],
  ['方志远', '项目经理', '软件项目经理'],
  ['傅文博', '开发', '软件工程师'],
  ['郭婷', '测试', '测试工程师'],
  ['韩立', '开发', '软件工程师'],
  ['何佳怡', '开发', '软件工程师'],
  ['胡斌', '项目经理', '集成项目经理'],
  ['黄子涵', '开发', '软件工程师'],
  ['蒋明哲', '测试', '测试工程师'],
  ['金鑫', '开发', '软件工程师'],
  ['孔令辉', '其他', '技术支持'],
  ['雷鹏', '开发', '软件工程师'],
  ['梁静', '项目经理', '硬件项目经理'],
  ['林海涛', '开发', '软件工程师'],
  ['刘洋', '开发', '软件工程师'],
  ['罗浩', '开发', '集成工程师/投标代表'],
  ['吕萌', '开发', '软件工程师'],
  ['孟凡', '开发', '软件工程师'],
  ['彭宇', '测试', '测试工程师'],
]

/** 在办任务明细（按姓名）：朱凯亮按 fixture；贺保平的 1 个项目任务按表格计数补足 */
const TASKS: Record<string, PTask[]> = {
  朱凯亮: [{ id: 'pt-zkl-1', name: '项目策划', project: '课程考核管理系统', type: '项目策划', status: '进行中', start: '2026-12-22', end: '2026-12-29' }],
  贺保平: [{ id: 'pt-hbp-1', name: '项目硬件采购清单', project: '电子对弈', type: '项目硬件采购清单', status: '进行中', start: null, end: null }],
}

export const people: Person[] = ROWS.map(([name, post, title, project = 0], i) => ({
  id: `p${i + 1}`,
  name,
  post,
  title,
  project,
  daily: 0,
  completion: null,
  saturation: 0,
  release: name === '朱凯亮' ? '2026-12-29' : null,
  tasks: TASKS[name] ?? [],
}))

/* ---------------- 查询 ---------------- */
export interface Query {
  q: string
  /** 空数组 = 不限；多选为 OR */
  post: string[]
  title: string[]
  field: SortField
  desc: boolean
}

const VALUE: Record<SortField, (p: Person) => number | string | null> = {
  项目任务: (p) => p.project,
  日常任务: (p) => p.daily,
  当月完成率: (p) => p.completion,
  当月饱和度: (p) => p.saturation,
  释放日期: (p) => p.release,
}

/** 姓名包含 + 岗位匹配 + 头衔匹配（AND；同维度内多选为 OR，单选即相等）；排序：空值始终排最后，同值保持原顺序 */
export function queryPeople(all: Person[], { q, post, title, field, desc }: Query) {
  const kw = q.trim().toLowerCase()
  const rows = all
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => (!kw || p.name.toLowerCase().includes(kw)) && (!post.length || post.includes(p.post)) && (!title.length || title.includes(p.title)))
  const val = VALUE[field]
  rows.sort((a, b) => {
    const x = val(a.p)
    const y = val(b.p)
    if (x === null && y === null) return a.i - b.i
    if (x === null) return 1
    if (y === null) return -1
    const c = x < y ? -1 : x > y ? 1 : 0
    return c ? (desc ? -c : c) : a.i - b.i
  })
  return rows.map((r) => r.p)
}

/* ---------------- 日期工具（UTC，避免时区漂移） ---------------- */
const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}` // m: 0-11
export const parseMonth = (s: string) => ({ y: +s.slice(0, 4), m: +s.slice(5, 7) - 1 })

export interface Cell {
  date: string
  day: number
  other: boolean
  weekend: boolean
}
/** 月历：周一起始，7 列 × 6 行 */
export function monthGrid(y: number, m: number): Cell[] {
  const first = new Date(Date.UTC(y, m, 1))
  const lead = (first.getUTCDay() + 6) % 7 // 周一 = 0
  const cells: Cell[] = []
  for (let k = 0; k < 42; k++) {
    const d = new Date(Date.UTC(y, m, 1 - lead + k))
    cells.push({ date: iso(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()), day: d.getUTCDate(), other: d.getUTCMonth() !== m, weekend: d.getUTCDay() === 0 || d.getUTCDay() === 6 })
  }
  return cells
}
export const shiftMonth = (y: number, m: number, delta: number) => {
  const d = new Date(Date.UTC(y, m + delta, 1))
  return { y: d.getUTCFullYear(), m: d.getUTCMonth() }
}
/** 某天的任务（含起止当天）；逾期 = 截止早于今天且未完成 */
export function tasksOn(p: Person, date: string) {
  return p.tasks
    .filter((t) => t.start && t.end && t.start <= date && date <= t.end)
    .map((t) => ({ id: t.id, name: t.name, done: t.status === '已完成', overdue: t.status !== '已完成' && !!t.end && t.end < TODAY }))
}
