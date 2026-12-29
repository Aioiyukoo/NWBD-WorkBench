/* 我要帮助 fixture（不接后端） */
export const helpProjects = [
  'ZB-2026-0117 · 某部作战仿真推演系统二期',
  'ZB-2026-0089 · 某型无人机地面站显控软件',
  'ZB-2026-0061 · 某训练模拟器材及配套软件采购',
  'ZB-2026-0048 · 卫星影像处理与服务中台（一期）',
  'ZB-2026-0033 · 某合成旅指挥训练模拟系统',
]
export const helpSteps = ['筛选报名 › 报名方式与资料要求识别', '编制决策 › 方案与评审表自动校验', '编制决策 › 价格文件智能编写', '投标确认 › 开标价格得分核算', '签订项目合同 › 合同条款比对']
export const supervisor = { name: '周敏', title: '市场部 · 部门主管' }

export type ReqStatus = '处理中' | '待我补充' | '已解决'
export type ReqImpact = '已阻断投标' | '影响今日进度' | '一般咨询'
export type ProgressItem = { at: string; who: string; what: string; text?: string }
export type HelpRequest = {
  id: string
  status: ReqStatus
  impact?: ReqImpact
  at: number // 提交时间（ms），用于排序
  time: string // 展示用
  title: string
  project: string
  step: string // 阶段 › 节点
  category?: string
  description: string
  attachments: string[]
  reply?: string
  progress: ProgressItem[]
}

const ms = (s: string) => new Date(s.replace(' ', 'T') + ':00+08:00').getTime()
const prog = (submit: string, accept: string, replyAt: string, reply: string): ProgressItem[] => [
  { at: submit, who: '李明', what: '提交上报' },
  { at: accept, who: '周敏', what: '受理' },
  { at: replyAt, who: '周敏', what: '回复', text: reply },
]

export const helpRequests: HelpRequest[] = [
  {
    id: 'RQ-2026-0042',
    status: '处理中',
    impact: '已阻断投标',
    at: ms('2026-11-09 09:12'),
    time: '11-09 09:12',
    title: '评审表「项目负责人业绩」该报哪位负责人?',
    project: '某部作战仿真推演系统二期',
    step: '编制决策 › 方案与评审表自动校验',
    category: '评审与合规',
    description:
      '① 在「编制决策 · 方案与评审表自动校验」页面；② 想补齐商务评审标准表的「项目负责人业绩」；③ 系统提示「业绩与项目负责人不一致，导出已阻断」；④ 已尝试分别填报两位负责人，均提示需人工确认。',
    attachments: ['校验报告截图.png'],
    reply: '优先报与采购单位同兵种、同标的的负责人；两人业绩接近时主报项目负责人、副报技术负责人，并在 3.2.5 附两人业绩清单。已同步商务复核，你可继续导出。',
    progress: [],
  },
  {
    id: 'RQ-2026-0041',
    status: '待我补充',
    impact: '影响今日进度',
    at: ms('2026-11-08 16:40'),
    time: '11-08 16:40',
    title: '招标文件包缺「投标文件格式」章节',
    project: '某型无人机地面站显控软件',
    step: '编制决策 › 招标文件格式要求解析',
    category: '资料不全',
    description: '① 在「编制决策 · 招标文件格式要求解析」页面；② 想解析投标文件格式要求；③ 系统提示「缺少第 4 章，解析阻断」；④ 已重新下载招标文件包，仍缺该章节。',
    attachments: ['招标文件目录截图.png', '解析报错.pdf'],
    reply: '已向采购单位对接人索取完整包。请把你手上的纸质版第 4 章扫描后补传到本条上报，我核对后再确认格式要求。',
    progress: [],
  },
  {
    id: 'RQ-2026-0039',
    status: '已解决',
    impact: '一般咨询',
    at: ms('2026-11-06 10:22'),
    time: '11-06 10:22',
    title: '资料包里「社保证明」一直显示待补',
    project: '某训练模拟器材及配套软件采购',
    step: '筛选报名 › 报名方式与资料要求识别',
    category: '资料不全',
    description: '① 在「筛选报名 · 报名资料包」页面；② 想生成报名资料包；③ 「社保证明」一直显示待补；④ 已重新上传最新月份社保证明，状态未变化。',
    attachments: [],
    reply: '社保证明已按最新月份重新同步到通用资料库，刷新资料包即可看到；无需重复上传。',
    progress: [],
  },
  {
    id: 'RQ-2026-0038',
    status: '已解决',
    impact: '一般咨询',
    at: ms('2026-11-04 09:15'),
    time: '11-04 09:15',
    title: '跨平台下载的招标文件打不开',
    project: '某部作战仿真推演系统二期',
    step: '筛选报名 › 招标文件下载',
    category: '工具使用',
    description: '① 在「筛选报名 · 招标文件下载」页面；② 想打开从平台下载的招标文件；③ 提示「文件已损坏或格式不支持」；④ 已换浏览器与 PDF 阅读器，仍无法打开。',
    attachments: ['打开报错截图.png'],
    reply: '该平台下载的是加密 PDF，请用平台提供的解密工具打开；解密工具已放到「招投标智能检索」技能包附件里。',
    progress: [],
  },
]
// 处理进展：提交 → 受理 → 回复（3 条）
/** "MM-DD HH:mm" + 分钟（同日内，演示数据不跨天） */
const plus = (t: string, min: number) => {
  const total = Number(t.slice(6, 8)) * 60 + Number(t.slice(9, 11)) + min
  const p = (n: number) => String(n).padStart(2, '0')
  return `${t.slice(0, 5)} ${p(Math.floor(total / 60))}:${p(total % 60)}`
}
helpRequests.forEach((r) => {
  r.progress = r.id === 'RQ-2026-0042' ? prog('11-09 09:12', '11-09 09:35', '11-09 10:02', r.reply!) : prog(r.time, plus(r.time, 18), plus(r.time, 52), r.reply!)
})
