import { useSyncExternalStore } from 'react'
import { findRdTask, type RdTask } from './rdTasks'

/* 研发部 · 任务详情 fixture：以「项目策划」（rt1）为完整示例；其余任务只有列表字段，其余项显示 — / 无技能输入 */
export interface SkillInput {
  id: string
  name: string
  required: boolean
  formats: string
  state: '已提供' | '待上传'
  /** 已提供时的文件名 */
  file?: string
  note: string
}
export interface TaskDetail {
  type: string
  round: number | null
  owner: string
  assigner: string
  planStart: string | null
  updatedAt: string | null
  desc: string
  mode: string
  /** 执行方式当前状态 */
  runState: string
  skill: string | null
  inputs: SkillInput[]
  outputs: { id: string; name: string }[]
  env: { platform: string; model: string }
}

const FULL: Record<string, TaskDetail> = {
  rt1: {
    type: '项目策划',
    round: 2,
    owner: '朱凯亮',
    assigner: '杨盼盼',
    planStart: '2026-12-22',
    updatedAt: '12/22 16:44',
    desc: '',
    mode: '自动执行',
    runState: '待补充',
    skill: 'project-plan-writer',
    inputs: [
      {
        id: 'in1',
        name: '合同初稿/技术协议',
        required: true,
        formats: 'docx/pdf/md/txt',
        state: '已提供',
        file: '00-合同初稿-课程考核管理系统-采购合同（修订版V1.1）.docx',
        note: '合同初稿或技术协议，平台自动从项目「售前与合同签订」目录带入；未能自动带入时由任务负责人上传。',
      },
      {
        id: 'in2',
        name: '项目成本评估表',
        required: true,
        formats: 'xlsx',
        state: '待上传',
        note: '由项目负责人上传《项目成本评估表》xlsx；技能只取「总表一、实施成本」1-11 项金额与备注写入经费计划。',
      },
    ],
    outputs: [],
    env: { platform: '不限制', model: '不限制' },
  },
}

export function getTaskDetail(t: RdTask): TaskDetail {
  return (
    FULL[t.id] ?? {
      type: t.stage,
      round: null,
      owner: '—',
      assigner: '—',
      planStart: null,
      updatedAt: null,
      desc: '',
      mode: '—',
      runState: '—',
      skill: null,
      inputs: [],
      outputs: [],
      env: { platform: '不限制', model: '不限制' },
    }
  )
}

/* 编辑任务：就地改写 fixture（刷新页面恢复），并通知详情页 / 顶栏刷新 */
const subs = new Set<() => void>()
let rev = 0
export const useTaskRev = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => void subs.delete(f)),
    () => rev,
  )
export function updateTask(id: string, patch: { title: string; priority: string; planStart: string | null; plan: string | null; est: number; desc: string }) {
  const t = findRdTask(id)
  if (!t) return
  const d = getTaskDetail(t)
  t.title = patch.title
  t.priority = patch.priority
  t.plan = patch.plan
  t.est = patch.est
  d.planStart = patch.planStart
  d.desc = patch.desc
  FULL[id] = d
  rev += 1
  subs.forEach((f) => f())
}
