/* 研发部 · 我的项目 fixture（内存数据，刷新后恢复初始） */
/** 11 个阶段（列表卡 / 详情 / 节点计划 / 所属阶段统一） */
export const RD_STAGES = ['项目策划', '需求分析', '系统设计', '硬件设计', '采购生产', '开发实现', '测试出厂', '现场调试', '交付试用', '合同验收', '整改结项'] as const
export type RdStage = (typeof RD_STAGES)[number]
/** 8 个里程碑（列表卡节点 / 详情「里程碑与任务」/ 下发任务所属阶段）：11 阶段的子集；节点计划仍按 11 阶段 */
export const RD_MILESTONES: RdStage[] = ['项目策划', '需求分析', '系统设计', '采购生产', '开发实现', '测试出厂', '合同验收', '整改结项']
/** 已完成的里程碑数：按里程碑在 11 阶段中的位置换算（stageDone 为 11 阶段口径） */
export const milestoneDone = (stageDone: number) => RD_MILESTONES.filter((m) => RD_STAGES.indexOf(m) < stageDone).length
/** 整体进度 = 已完成阶段数 / 11 */
export const stageProgress = (stageDone: number) => Math.round((stageDone / RD_STAGES.length) * 100)

export const RD_PROJECT_TYPES = ['合同实施项目', '售前项目', '自研项目', '售后项目'] as const
export type RdProjectType = (typeof RD_PROJECT_TYPES)[number]
export const RD_STATUSES = ['未开始', '进行中', '暂停中', '已结束', '已取消', '售后中'] as const
export const RD_RISKS = ['高风险', '低风险', '正常'] as const
/** 风险标识（含未标记；筛选只列 RD_RISKS） */
export type RdRiskFlag = (typeof RD_RISKS)[number] | '未标记'
export const RD_SOURCES = ['平台自建', '钉钉审批'] as const

/** 项目经理候选（职位含「项目经理」），按 fixture 顺序 */
export const RD_PM_CANDIDATES = ['杨盼盼', '冯占忠', '刘晓军', '张朗', '李颖欣', '王景峰', '王贝贝', '贺保平', '赵秋']

export type RdProject = {
  id: string
  code: string
  name: string
  type: RdProjectType
  status: (typeof RD_STATUSES)[number]
  /** 风险标识 */
  risk: RdRiskFlag
  /** 项目来源：平台自建（页面新建）/ 钉钉审批同步 */
  source: (typeof RD_SOURCES)[number]
  customer: string
  pms: string[]
  /** 合同金额（万元）；未填为 null */
  amount: number | null
  /** 预算：未编制为 null，显示「—」 */
  budget: number | null
  progress: number
  /** 已完成阶段数（前 n 段，共 11）；当前阶段 = RD_STAGES[stageDone] */
  stageDone: number
  doing: number
  done: number
  members: number
  openRisks: number
}

/* 紧凑定义：code, name, type, status, risk, source, customer, pms, budget(万元|null), stageDone, doing, done, members, openRisks
 * 进度 = 已完成阶段数 / 11（stageProgress）；已结束 / 售后中 = 全部阶段完成 */
type Row = [string, string, RdProjectType, RdProject['status'], RdRiskFlag, RdProject['source'], string, string[], number | null, number, number, number, number, number]
const ROWS: Row[] = [
  ['26HT112', '课程考核管理系统', '合同实施项目', '进行中', '未标记', '钉钉审批', '陆军工程大学', ['刘晓军', '朱凯亮'], null, 0, 1, 1, 2, 0],
  ['26HT108', '装备保障数据中台', '合同实施项目', '进行中', '高风险', '钉钉审批', '火箭军工程大学', ['杨盼盼'], 486, 3, 6, 4, 9, 3],
  ['26HT105', '智慧营区安防平台', '合同实施项目', '进行中', '低风险', '平台自建', '武警某支队', ['冯占忠', '王景峰'], 268.5, 5, 3, 9, 7, 1],
  ['26HT099', '训练考评分析系统', '合同实施项目', '暂停中', '高风险', '钉钉审批', '海军工程大学', ['张朗'], 152, 2, 2, 3, 4, 2],
  ['26HT094', '后勤物资管理系统', '合同实施项目', '未开始', '正常', '钉钉审批', '联勤保障中心', ['李颖欣'], 98.6, 0, 0, 0, 3, 0],
  ['25HT231', '电子档案管理平台', '合同实施项目', '已结束', '正常', '钉钉审批', '国防科技大学', ['王贝贝', '贺保平'], 210, 8, 0, 24, 6, 0],
  ['25HT218', '实验室预约管理系统', '合同实施项目', '售后中', '低风险', '钉钉审批', '空军工程大学', ['赵秋'], 76.8, 8, 2, 18, 3, 1],
  ['25HT204', '学员成长档案系统', '合同实施项目', '已取消', '正常', '平台自建', '陆军步兵学院', ['刘晓军'], null, 1, 0, 2, 2, 0],
  ['26SQ017', '指挥信息系统演示原型', '售前项目', '进行中', '正常', '平台自建', '战略支援部队某部', ['王景峰'], 18, 1, 2, 1, 3, 0],
  ['26SQ015', '远程教学平台方案', '售前项目', '进行中', '低风险', '钉钉审批', '陆军装甲兵学院', ['杨盼盼', '张朗'], 12.5, 2, 1, 3, 2, 1],
  ['26SQ012', '模拟训练系统技术交流', '售前项目', '未开始', '正常', '平台自建', '海军航空大学', ['冯占忠'], null, 0, 0, 0, 2, 0],
  ['26SQ009', '数字孪生营区方案', '售前项目', '暂停中', '低风险', '钉钉审批', '武警工程大学', ['李颖欣'], 8, 1, 1, 1, 2, 1],
  ['25SQ041', '智能问答助手 POC', '售前项目', '已结束', '正常', '平台自建', '信息工程大学', ['王贝贝'], 6.8, 8, 0, 5, 2, 0],
  ['25SQ036', '视频会商系统方案', '售前项目', '已取消', '正常', '钉钉审批', '东部战区某部', ['贺保平'], null, 2, 0, 2, 1, 0],
  ['26ZY006', '研发效能度量平台', '自研项目', '进行中', '低风险', '平台自建', '', ['赵秋', '刘晓军'], 60, 4, 5, 7, 6, 1],
  ['26ZY004', '低代码表单引擎', '自研项目', '进行中', '高风险', '平台自建', '', ['张朗'], 85, 3, 7, 3, 5, 4],
  ['26ZY002', '统一身份认证组件', '自研项目', '未开始', '正常', '平台自建', '', ['王景峰'], 40, 0, 0, 0, 2, 0],
  ['25ZY011', '前端组件库 Kaolin', '自研项目', '已结束', '正常', '平台自建', '', ['杨盼盼', '王贝贝'], 120, 8, 0, 32, 8, 0],
  ['25ZY009', '日志分析工具链', '自研项目', '暂停中', '正常', '平台自建', '', ['冯占忠'], 35, 2, 1, 2, 3, 0],
  ['26SH021', '教务管理系统运维', '售后项目', '售后中', '正常', '钉钉审批', '陆军工程大学', ['李颖欣'], 28, 8, 3, 15, 2, 0],
  ['26SH018', '考试系统升级维护', '售后项目', '售后中', '高风险', '钉钉审批', '海军工程大学', ['贺保平', '赵秋'], 45.6, 8, 4, 6, 3, 2],
  ['26SH014', '图书管理系统巡检', '售后项目', '进行中', '低风险', '平台自建', '空军预警学院', ['刘晓军'], 9.8, 6, 1, 4, 1, 1],
  ['25SH052', '门户网站维保', '售后项目', '已结束', '正常', '钉钉审批', '国防大学', ['王景峰'], 15, 8, 0, 12, 1, 0],
]

// 行内 stageDone 按原 8 段口径书写：换算到 11 段（已结束 / 售后中 = 全部完成）
const toStage11 = (status: RdProject['status'], old: number) => (status === '已结束' || status === '售后中' ? RD_STAGES.length : Math.round((old * RD_STAGES.length) / 8))

export const rdProjects: RdProject[] = ROWS.map(([code, name, type, status, risk, source, customer, pms, budget, old, doing, done, members, openRisks]) => {
  const stageDone = toStage11(status, old)
  return {
  id: `rd-${code.toLowerCase()}`,
  code,
  name,
  type,
  status,
  risk,
  source,
  customer,
  pms,
  amount: code === '26HT112' ? 996000 : null,
  budget,
  progress: stageProgress(stageDone),
  stageDone,
  doing,
  done,
  members,
  openRisks,
  }
})

/** 新建：插入列表前部；按类型生成 8 段阶段里程碑（全部未开始，当前第一阶段） */
export function addRdProject(input: { code: string; name: string; type: RdProjectType; customer: string; amount: number | null; pms: string[] }) {
  const p: RdProject = {
    id: `rd-${Date.now().toString(36)}`,
    ...input,
    status: '进行中',
    risk: '未标记',
    source: '平台自建',
    budget: null,
    progress: 0,
    stageDone: 0,
    doing: 0,
    done: 0,
    members: 0,
    openRisks: 0,
  }
  rdProjects.unshift(p)
  return p
}

/** 删除项目：从列表移除（详情数据保留但无法访问） */
export function removeRdProject(id: string) {
  const i = rdProjects.findIndex((p) => p.id === id)
  if (i >= 0) rdProjects.splice(i, 1)
}
