/* 投标项目演示数据。日期按「今天」偏移生成，剩余时间在渲染时由 deadline 实时计算。 */
export type StageKey = "screening" | "decision" | "confirmation"
export type StageStatus = "done" | "active" | "warning" | "overdue" | "pending"

export interface Output {
  name: string
  done: boolean
}
export interface Stage {
  key: StageKey
  name: string
  status: StageStatus
  start: string // ISO 日期
  end: string
  owner: string
  outputs: Output[]
}
export interface Project {
  id: string
  name: string
  code: string
  deadline: string // ISO 时间
  budget: number // 万元
  buyer: string
  platform: string
  sourceUrl: string
  manager: string
  risk: "低" | "中" | "高"
  todo: number
  updatedAt: string
  stages: [Stage, Stage, Stage]
}

export const STAGE_NAMES: Record<StageKey, string> = {
  screening: "筛选报名",
  decision: "编制决策",
  confirmation: "投标确认",
}
export const STAGE_KEYS: StageKey[] = ["screening", "decision", "confirmation"]

const DAY = 86400000
const at = (days: number, hour = 17) => {
  const t = new Date(Date.now() + days * DAY)
  t.setHours(hour, 0, 0, 0)
  return t.toISOString()
}

/** 各阶段固定的任务产出成果清单（fixture）；完成状态由 make() 按阶段状态写入每个项目的 outputs */
export const STAGE_OUTPUTS: Record<StageKey, string[]> = {
  screening: ["报名资料", "初筛结果"],
  decision: [
    "资格文件",
    "商务技术文件",
    "价格文件",
    "五表评审项校验报告",
    "报价结论",
    "评估结论",
  ],
  confirmation: [
    "开标唱标记录与价格得分排名",
    "投标结果记录与现场备注",
    "所带资料核对清单",
    "结果结论",
  ],
}

/** s 为三阶段状态码：d 完成 / a 进行中 / w 预警 / o 逾期 / p 未开始；deadline 为截止距今天数 */
function make(
  i: number,
  name: string,
  buyer: string,
  platform: string,
  s: string,
  deadline: number,
  budget: number,
  risk: Project["risk"],
): Project {
  const map: Record<string, StageStatus> = {
    d: "done",
    a: "active",
    w: "warning",
    o: "overdue",
    p: "pending",
  }
  const owners = ["王思远", "李晓", "陈默"]
  const starts = [deadline - 18, deadline - 11, deadline - 4]
  const stages = STAGE_KEYS.map((key, k) => {
    const status = map[s[k]]
    const outs = STAGE_OUTPUTS[key]
    // 已完成：全部 ✓；未开始：全部 ○；进行中 / 预警 / 逾期：前若干项 ✓
    const doneCount =
      status === "done"
        ? outs.length
        : status === "pending"
          ? 0
          : Math.max(1, Math.floor(outs.length / 2) - (i % 2))
    return {
      key,
      name: STAGE_NAMES[key],
      status,
      start: at(starts[k], 9),
      end: at(k === 2 ? deadline : starts[k + 1], 18),
      owner: owners[(i + k) % 3],
      outputs: outs.map((n, j) => ({ name: n, done: j < doneCount })),
    }
  }) as Project["stages"]
  const todo = stages.reduce(
    (n, st) =>
      n +
      (st.status === "pending" || st.status === "done"
        ? 0
        : st.outputs.filter((o) => !o.done).length),
    0,
  )
  return {
    id: `p${String(i + 1).padStart(3, "0")}`,
    name,
    code: `ZB-2024-${String(1020 + i * 7).padStart(4, "0")}`,
    deadline: at(deadline, 9 + (i % 8)),
    budget,
    buyer,
    platform,
    sourceUrl: "#",
    manager: owners[i % 3],
    risk,
    todo,
    updatedAt: at(-(i % 6), 8 + (i % 10)),
    stages,
  }
}

export const projects: Project[] = [
  make(
    0,
    "市第一人民医院医疗设备采购项目",
    "市第一人民医院",
    "中国政府采购网",
    "wpp",
    8.8,
    860,
    "中",
  ),
  make(
    1,
    "高新区智慧园区综合管理平台建设及三年运维服务项目（二次招标）",
    "高新区管委会",
    "省公共资源交易中心",
    "dap",
    5.2,
    1280,
    "高",
  ),
  make(
    2,
    "轨道交通 3 号线车站通风空调系统设备采购",
    "市轨道交通集团",
    "中国招标投标公共服务平台",
    "dda",
    1.6,
    2350,
    "高",
  ),
  make(
    3,
    "县教育局中小学多媒体教室改造",
    "县教育局",
    "县公共资源交易中心",
    "app",
    14,
    420,
    "低",
  ),
  make(
    4,
    "水务集团智能水表采购框架协议",
    "市水务集团",
    "企业自有招采平台",
    "dwp",
    3.5,
    680,
    "中",
  ),
  make(
    5,
    "国网某省电力公司配网自动化终端集中采购（第三批次）及配套安装调试服务",
    "国网某省电力公司",
    "国家电网电子商务平台",
    "ddo",
    -1.2,
    5200,
    "高",
  ),
  make(
    6,
    "市档案馆数字化加工服务",
    "市档案馆",
    "中国政府采购网",
    "ddd",
    -6,
    190,
    "低",
  ),
  make(
    7,
    "大学图书馆智能书架系统",
    "某理工大学",
    "高校采购平台",
    "opp",
    9.5,
    310,
    "中",
  ),
  make(
    8,
    "港口集团岸桥远程操控改造",
    "港口集团",
    "企业自有招采平台",
    "dap",
    20,
    3900,
    "中",
  ),
  make(
    9,
    "市公安局视频监控扩容项目",
    "市公安局",
    "省公共资源交易中心",
    "dwp",
    6.3,
    1450,
    "高",
  ),
  make(
    10,
    "区卫健委基层医疗信息系统升级",
    "区卫健委",
    "中国政府采购网",
    "app",
    25,
    560,
    "低",
  ),
  make(
    11,
    "新能源汽车产业园 110kV 变电站设备采购",
    "产业园投资公司",
    "中国招标投标公共服务平台",
    "ddw",
    2.4,
    2780,
    "高",
  ),
  make(
    12,
    "市政道路照明节能改造 EPC",
    "市城管局",
    "市公共资源交易中心",
    "wpp",
    11,
    980,
    "中",
  ),
  make(
    13,
    "机场航站楼行李处理系统维保",
    "国际机场公司",
    "企业自有招采平台",
    "ddd",
    -12,
    760,
    "低",
  ),
  make(
    14,
    "烟草公司物流中心自动分拣线",
    "市烟草公司",
    "烟草行业采购平台",
    "dap",
    7.6,
    1620,
    "中",
  ),
  make(
    15,
    "省气象局雷达站配套设备",
    "省气象局",
    "中国政府采购网",
    "opp",
    4.1,
    830,
    "高",
  ),
  make(
    16,
    "文旅集团景区智慧票务系统",
    "文旅集团",
    "省公共资源交易中心",
    "app",
    17,
    240,
    "低",
  ),
  make(
    17,
    "钢铁集团高炉在线检测仪表采购",
    "钢铁集团",
    "企业自有招采平台",
    "ddp",
    12.5,
    1100,
    "中",
  ),
  make(
    18,
    "市中医院门急诊综合楼净化工程",
    "市中医院",
    "市公共资源交易中心",
    "dda",
    0.6,
    1890,
    "高",
  ),
  make(
    19,
    "开发区污水处理厂提标改造设备",
    "开发区建设局",
    "中国招标投标公共服务平台",
    "dop",
    10,
    2650,
    "中",
  ),
  make(
    20,
    "市第二中学实验室仪器采购",
    "市第二中学",
    "县公共资源交易中心",
    "app",
    30,
    150,
    "低",
  ),
  make(
    21,
    "燃气集团 SCADA 系统升级与网络安全等级保护三级测评整改服务项目",
    "燃气集团",
    "企业自有招采平台",
    "wpp",
    6.9,
    1340,
    "中",
  ),
]

export const findProject = (id: string) => projects.find((p) => p.id === id)

/** 当前阶段：第一个未完成阶段；全部完成时为最后一个 */
export const currentStage = (p: Project) =>
  p.stages.find((s) => s.status !== "done") ?? p.stages[2]
export const doneCount = (p: Project) =>
  p.stages.filter((s) => s.status === "done").length
export const isCompleted = (p: Project) => doneCount(p) === 3

export const STATUS_LABEL: Record<StageStatus, string> = {
  done: "已完成",
  active: "进行中",
  warning: "预警",
  overdue: "逾期",
  pending: "未开始",
}
export const STATUS_TONE = {
  done: "success",
  active: "info",
  warning: "warning",
  overdue: "danger",
  pending: "neutral",
} as const

/** 投标截止（实时计算）：返回标签文案与色调。> 7 天 neutral；3–7 天 warning；< 3 天或已逾期 danger */
export type RemainTone = "neutral" | "warning" | "danger"
export function remaining(
  p: Project,
  now: number,
): { text: string; tone: RemainTone } {
  const ms = new Date(p.deadline).getTime() - now
  if (isCompleted(p)) return { text: md(p.deadline), tone: "neutral" }
  if (ms <= 0) {
    const od = Math.floor(-ms / DAY)
    return {
      text:
        od >= 1
          ? `已逾期 ${od} 天`
          : `已逾期 ${Math.max(1, Math.floor(-ms / 3600000))} 小时`,
      tone: "danger",
    }
  }
  const d = Math.floor(ms / DAY)
  const h = Math.floor(ms / 3600000)
  const text =
    h < 1
      ? `剩 ${Math.max(1, Math.floor(ms / 60000))} 分钟`
      : h < 24
        ? `剩 ${h} 小时`
        : `剩 ${d} 天`
  return { text, tone: d > 7 ? "neutral" : d >= 3 ? "warning" : "danger" }
}

export const md = (iso: string) => {
  const t = new Date(iso)
  return `${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`
}
export const ymdhm = (iso: string) => {
  const t = new Date(iso)
  return `${t.getFullYear()}-${md(iso)} ${String(t.getHours()).padStart(2, "0")}:00`
}

/** 新建项目（非集采平台来源）：入库后落在 01 筛选报名阶段；返回新项目（列表与阶段页共用 projects） */
export function addProject(input: {
  name: string
  buyer: string
  code: string
  source: string
  budget: number
  branch: string
  manager: string
  deadline: string // ISO
  risk: Project["risk"]
  note: string
}): Project {
  const now = new Date().toISOString()
  const id = `p${String(projects.length + 1).padStart(3, "0")}-${Date.now().toString(36).slice(-4)}`
  const stages = STAGE_KEYS.map((key, k) => ({
    key,
    name: STAGE_NAMES[key],
    status: (k === 0 ? "active" : "pending") as StageStatus,
    start: k === 0 ? now : input.deadline,
    end: input.deadline,
    owner: input.manager,
    outputs: STAGE_OUTPUTS[key].map((n) => ({ name: n, done: false })),
  })) as Project["stages"]
  const p: Project = {
    id,
    name: input.name,
    code: input.code,
    deadline: input.deadline,
    budget: input.budget,
    buyer: input.buyer,
    platform: `${input.source} · ${input.branch}`,
    sourceUrl: "#",
    manager: input.manager,
    risk: input.risk,
    todo: STAGE_OUTPUTS.screening.length,
    updatedAt: now,
    stages,
  }
  projects.unshift(p)
  return p
}
