/* 编制决策阶段页 fixture（不接后端）。文案如实照抄需求。 */
export type PlatformState = '登录失败' | '已锁定' | '未配置' | '已登录' | '可下载'
export const DOWNLOADABLE: PlatformState[] = ['已登录', '可下载']

export const decision = {
  code: '2026-JL05-F1022',
  name: '课程考核管理系统',
  owner: '李明',
  deadline: '2026-12-12T20:00:00+08:00',
  synced: '2026-12-17T14:58:00+08:00',
  warnings: [
    { tag: '门禁', text: '评审项覆盖率未达 100%' },
    { tag: '门禁', text: '编制成果已锁定' },
  ],
  file: {
    name: '序号357-26.12.1投标-110万元-课程考核管理系统招标文件（1104163056）.docx',
    size: '83.8 KB',
    source: '线下领取',
    path: '/data/bidding/files/2026-JL05-F1022/02_编制决策/',
  },
  platforms: [
    { name: '全军武器装备采购信息网', state: '登录失败' },
    { name: '军队采购网', state: '登录失败' },
    { name: '陕西省政府采购网', state: '已锁定' },
    { name: '航空工业电子采购平台', state: '登录失败' },
    { name: '中国兵器采购电子商务平台（阳光七采）', state: '未配置' },
    { name: '京东慧采', state: '可下载' },
    { name: '中国航发网上商城', state: '可下载' },
    { name: '航天科工集中采购平台', state: '未配置' },
    { name: '南方数字供应链平台', state: '可下载' },
    { name: '航天电子采购平台', state: '未配置' },
    { name: '中国船舶物资采购电子商务平台', state: '未配置' },
  ] as { name: string; state: PlatformState }[],
  parse: {
    finishedAt: '2026-12-01 15:06:20',
    duration: '4 分 56 秒',
    metrics: [
      { value: '3 章 0 节', label: '投标文件格式' },
      { value: '5 张 · 57 项', label: '评审表评审项' },
      { value: '5 项', label: '封标要求' },
      { value: '9 条', label: '资格条件' },
    ],
    method: '综合评分法 · 限价 110 万',
  },
  writing: { done: 27, total: 57, parts: [['资格', 6, 10], ['商务技术', 20, 46], ['价格', 1, 1]] as [string, number, number][] },
  parallel: [
    { name: '评估决策（钉钉）', tone: 'info' as const },
    { name: '投标', tone: 'neutral' as const },
  ],
}

/** 解析结果详情（内联 7 张卡）；count 为卡片右侧项数 */
export const parseDetail: { title: string; count: string; source?: string; items: string[] }[] = [
  {
    title: '投标文件格式', count: '3 章 0 节',
    items: ['资格文件部分 1章0节 · 资格证明文件（第三章 投标文件内容及格式）', '商务技术文件部分 1章0节 · 商务技术文件（第三章 投标文件内容及格式）', '价格文件部分 1章0节 · 价格文件（第三章 投标文件内容及格式）'],
  },
  {
    title: '资格性审查表', count: '10 项',
    items: [
      '营业执照或事业单位法人证书满足招标文件要求',
      '法定代表人资格证明书',
      '法定代表人授权书（含授权代表在投标前 4 个月内、不含投标当月、连续 3 个月由投标供应商缴纳社保证明材料）',
      '至申领招标文件截止时间，供应商成立时间不少于 3 年',
      '供应商承诺声明',
      '投标供应商近一年内（投标截止时间前）任意 6 个月纳税证明材料',
      '投标供应商近一年内（投标截止时间前）任意 6 个月缴纳社会保障金证明材料',
      '投标供应商提供会计师事务所出具的近 3 年审计报告',
      '投标保证金满足招标文件要求',
      '具有涉密信息系统集成乙级（含）以上资质或武器装备科研生产单位二级（含）以上保密资质',
    ],
  },
  {
    title: '符合性审查表', count: '5 项',
    items: [
      '投标文件签字、盖章齐全完整',
      '投标有效期满足招标文件要求',
      '商务要求中"★"号商务条款满足招标文件要求',
      '技术要求中"★"号技术条款满足招标文件要求',
      '其他实质性内容满足招标文件要求（无招标文件中明确的其他无效投标情形）',
    ],
  },
  { title: '商务评审标准表', count: '10 项', items: ['业绩1', '业绩2', '企业规模1', '企业规模2', '企业规模3', '财务状况1', '财务状况2', '财务状况3', '信誉1', '信誉2'] },
  {
    title: '技术评审标准表', count: '31 项',
    // 按组展示，合计 7 + 3 + 9 + 3 + 3 + 2 + 4 = 31 项
    items: ['技术力量 1–7', '案例系统演示 1–3', '技术方案 1–9', '项目管理与实施 1–3', '项目负责人 1–3', '开发项目团队和人员 1–2', '培训和售后服务 1–4'],
  },
  { title: '价格评审标准表', count: '1 项', items: ['投标价格得分'] },
  {
    title: '资格条件', count: '9 条',
    source: '出处：招标文件 第五章 招标公告 四、投标供应商资格条件',
    items: [
      '具有企（事）业法人资格（有行业特殊情况的银行、保险、电力、电信等法人分支机构，会计师、律师等非法人组织，行业协会等社会团体法人除外）',
      '国有企业、事业单位、军队单位，成立三年以上的非外资（含港澳台）独资或控股企业',
      '具有良好的商业信誉和健全的财务会计制度',
      '具有履行合同所必需的设施设备、专业技术能力、质量保证体系和固定的生产经营、服务场地',
      '有依法缴纳税收和社会保障资金的良好记录',
      '参加军队采购活动前 3 年内，在经营活动中没有受到刑事处罚或者责令停产停业、吊销许可证或者执照、较大数额罚款（200 万元以上）等重大违法记录',
      '未被中国政府采购网（www.ccgp.gov.cn）列入政府采购严重违法失信行为记录名单，未在军队采购网（www.plap.mil.cn）军队采购暂停名单处罚范围内或军队采购失信名单禁入处罚期和处罚范围内，以及未被"信用中国"（www.creditchina.gov.cn）列入严重失信主体名单或国家企业信用信息公示系统（www.gsxt.gov.cn）列入严重违法失信名单（处罚期内）',
      '本项目特定资格：详见招标文件第四章《资格性审查表》',
      '投标企业应当具备服务履约的能力',
    ],
  },
]

/** Agent 影响评估（更换招标文件后，fixture） */
export const impact = {
  verdict: '补充',
  change: '技术评审标准表新增 3 项',
  affects: [
    { part: '商务技术文件', action: '补充' },
    { part: '资格文件', action: '不受影响' },
    { part: '价格文件', action: '不受影响' },
  ],
}

/** ③ 文件编写（fixture） */
export const writing = {
  done: 27,
  total: 57,
  parts: [
    { name: '资格文件部分', done: 6, total: 10, tables: [{ name: '资格性审查表', done: 6, total: 10 }], file: '2026-JL05-F1022_资格文件_V1.3.docx' },
    {
      name: '商务技术文件部分',
      done: 20,
      total: 46,
      tables: [
        { name: '符合性审查表', done: 5, total: 5 },
        { name: '商务评审标准表', done: 0, total: 10 },
        { name: '技术评审标准表', done: 15, total: 31 },
      ],
      file: '2026-JL05-F1022_商务技术文件_V1.3.docx',
    },
    { name: '价格文件部分', done: 1, total: 1, tables: [{ name: '价格评审标准表', done: 1, total: 1 }], file: '2026-JL05-F1022_价格文件_V1.3.docx' },
  ],
  version: 'V1.3',
  versions: [
    { v: 'V1.3', at: '12-06 12:32', note: '生成三部分', current: true },
    { v: 'V1.2', at: '12-01 16:46', note: '写入报价' },
    { v: 'V1.1', at: '12-01 16:28', note: '确认纳入' },
    { v: 'V1.0', at: '12-01 15:17', note: '生成三部分' },
  ],
  lastExport: { name: '2026-JL05-F1022_课程考核管理系统_V1.2.zip', at: '12-01 16:47' },
}

/** 评估决策 · 钉钉审批（只读同步） */
export const approval = {
  result: '投标',
  state: '已通过',
  syncedAt: '2026-12-17 14:58:59',
  steps: [
    { name: '提交申请', who: '刘玉婷', at: '11-12 13:51' },
    { name: '02 市场部经理评估（市场部经理）', who: '生晓民', at: '11-12 13:57' },
    { name: '03 研发部经理评估-技术要求（研发部经理）', who: '杨盼盼', at: '11-12 15:15' },
    { name: '05 总经理最终审批（总经理）', who: '刘璐雅', at: '11-16 13:19' },
  ],
}

/** 封标要求（来自招标文件解析 · 5 项） */
export const sealing = [
  { title: '刻录光盘份数', source: '第一章 第 20.2 条 第（1）项', text: '投标供应商按每包提供 2 张刻录光盘，一张载有加密电子投标文件；另一张载有不加密电子投标文件以及 PDF 版投标文件作为备用投标文件。' },
  { title: '光盘封面标注', source: '第一章 第 20.2 条 第（2）项', text: '每张光盘封面均应标注“项目名称、项目编号、所投包号、投标供应商名称”（可用记号笔直接手写，也可用专用设备打印）。' },
  { title: '密封方式', source: '第一章 第 20.2 条 第（2）项', text: '载有不加密电子投标文件以及 PDF 版投标文件光盘，应当用密封袋单独密封，并在密封袋表面注明“项目名称、项目编号、所投包号、投标供应商名称”，并加盖投标供应商公章。' },
  { title: '光盘刻录格式', source: '第一章 第 20.2 条 第（3）项', text: '光盘刻录时，应采用通用的光盘文件格式（ISO-9660），确保任何类型电脑均能够读取。' },
  { title: '投标截止时间', source: '公告附件 六、投标受理时间及地点、方式（二）投标截止时间', text: '投标截止时间：2026年12月01日 09时00分00秒（北京时间）' },
]

/** Agent 对话 mock：按缺失的评审表预置三套补充回答；纳入后对应评审表补齐为「通过」 */
export type DraftKind = 'qual' | 'biz' | 'tech'
export const chatPresets: Record<
  DraftKind,
  { table: string; part: string; thinking: string[]; reply: string; draft: { name: string; scope: string }; preview: { title: string; body: string[] }; accepted: (v: string) => string }
> = {
  qual: {
    table: '资格性审查表',
    part: '资格文件',
    thinking: [
      '读取《资格文件》当前版本，对照「资格性审查表」10 项逐条核对',
      '发现缺失 4 项：近 3 年审计报告、6 个月纳税证明、6 个月社保缴纳证明、涉密信息系统集成资质证书',
      '从企业资料库调取对应证明材料，按招标文件第三章格式插入「资格证明文件」附件',
      '生成修改草案：新稿另存为「资格文件-草案.docx」；预估资格性审查表 6/10 → 10/10',
    ],
    reply:
      '本轮只补资格文件中的“资格证明文件”附件：按“资格性审查表”逐条补齐近 3 年会计师事务所审计报告、投标截止前任意 6 个月纳税证明与社会保障金缴纳证明、涉密信息系统集成乙级资质证书扫描件，并按招标文件第三章格式统一页眉、页码与盖章位；其余内容逐字未改，原文件未覆盖，新稿另存为“资格文件-草案.docx”。',
    draft: { name: '资格文件-草案.docx', scope: '补充 4 项资格证明材料 · 其余内容未改动' },
    preview: {
      title: '资格证明文件 · 附件补充（草案）',
      body: ['附件 7：会计师事务所出具的 2023–2025 年度审计报告（含资产负债表、利润表、现金流量表）', '附件 8：2026 年 5–10 月纳税证明', '附件 9：2026 年 5–10 月社会保障金缴纳证明', '附件 10：涉密信息系统集成乙级资质证书（有效期至 2028-06-30）'],
    },
    accepted: (v) => `已纳入正式稿：资格文件 ${v}，已重跑校验，资格性审查表 10/10 通过`,
  },
  biz: {
    table: '商务评审标准表',
    part: '商务技术文件',
    thinking: [
      '读取《商务技术文件》当前版本，定位「三、商务部分」',
      '对照「商务评审标准表」10 项：业绩 1–2、企业规模 1–3、财务状况 1–3、信誉 1–2，当前均未提供佐证',
      '从业绩库筛选近 3 年同类项目合同 2 份，并补充企业规模、财务指标与信誉证明材料',
      '生成修改草案：新稿另存为「商务技术文件-草案.docx」；预估商务评审标准表 0/10 → 10/10',
    ],
    reply:
      '本轮只改“三、商务部分”：按“商务评审标准表”补写业绩 1–2（近 3 年同类考核管理系统合同 2 份及验收证明）、企业规模 1–3（人员规模、研发投入、办公场地）、财务状况 1–3（营收、利润、资产负债率）、信誉 1–2（信用中国查询截图、无重大违法记录声明），每项对应评分点标注页码索引；其余章节逐字未改，原文件未覆盖，新稿另存为“商务技术文件-草案.docx”。',
    draft: { name: '商务技术文件-草案.docx', scope: '修改「三、商务部分」· 其余章节未改动' },
    preview: {
      title: '三、商务部分（草案）',
      body: ['3.1 类似项目业绩：××大学课程考核平台建设项目（2024）、××学院在线考试系统项目（2025）', '3.2 企业规模：在职员工 326 人，其中研发人员 212 人', '3.3 财务状况：近 3 年营业收入、净利润及资产负债率说明', '3.4 商业信誉：信用中国查询结果及无重大违法记录声明'],
    },
    accepted: (v) => `已纳入正式稿：商务技术文件 ${v}，已重跑校验，商务评审标准表 10/10 通过`,
  },
  tech: {
    table: '技术评审标准表',
    part: '商务技术文件',
    thinking: [
      '读取《商务技术文件》当前版本，定位「四、技术方案 · 4.3 各功能详细设计」',
      '对照招标文件第六章「二、技术要求 · （三）总体功能需求」逐条核对 8 个功能域、44 个子功能',
      '补写技术方案 1–9、项目管理与实施 1–3、培训和售后服务 1–4 中未覆盖的 16 个评分点',
      '生成修改草案：新稿另存为「商务技术文件-草案.docx」；预估技术评审标准表 15/31 → 31/31',
    ],
    reply:
      '本轮只改“四、技术方案”：4.3 各功能详细设计中 8 个功能域、44 个子功能逐项保留原有功能描述、处理过程与实现技术，按招标文件第六章“二、技术要求”之“（三）总体功能需求”逐条补写业务流程、业务规则、数据与接口、异常处理；同时补齐项目管理与实施、培训和售后服务的评分点响应；其余章节逐字未改，原文件未覆盖，新稿另存为“商务技术文件-草案.docx”。',
    draft: { name: '商务技术文件-草案.docx', scope: '修改「四、技术方案」· 其余章节未改动' },
    preview: {
      title: '四、技术方案 · 4.3 各功能详细设计（草案）',
      body: ['4.3.1 考核计划管理：业务流程 / 业务规则 / 数据与接口 / 异常处理', '4.3.2 题库与组卷：业务流程 / 业务规则 / 数据与接口 / 异常处理', '4.3.3 在线考试与监考：业务流程 / 业务规则 / 数据与接口 / 异常处理', '……共 8 个功能域、44 个子功能'],
    },
    accepted: (v) => `已纳入正式稿：商务技术文件 ${v}，已重跑校验，技术评审标准表 31/31 通过`,
  },
}
/** 全部评审项已覆盖后的回复（无草案） */
export const chatAllDone = '当前 5 张评审表 57 项已全部覆盖，校验通过。可以点击顶栏「定稿」进入下一步；如需调整措辞或格式，直接告诉我要改哪里。'

/** ③ 价格测算（fixture）：初始档位严格照抄需求表；修改竞争对手后由 computePricing 重算 */
export type PriceRow = { quote: number; ofLimit: number; vsBase: number; score: number; profit: number; margin: number; win: number; verdict: '毛利不足' | '推荐' | '' }
export const pricing = {
  method: '综合评分法 · 限价 110 万',
  limit: 110,
  weight: 23,
  baseFactor: 0.98,
  redline: 103.02,
  targetMargin: 5,
  competitors: { count: 3, avg: 105 },
  costSource: '序号357-26.12.1投标-110万元-课程考核管理系统-项目成本评估模板V1.1-研发补充(2).xlsx',
  costs: [
    { name: '直接人工', value: 56.18 },
    { name: '差旅费', value: 8.32 },
    { name: '专家咨询费', value: 2.4 },
    { name: '实施费用', value: 15 },
    { name: '检测测试费', value: 5.5 },
    { name: '智能体费用', value: 0.2 },
    { name: '售后费用', value: 2.63 },
    { name: '项目风险', value: 1.75 },
    { name: '管理费用', value: 11.04 },
  ],
  rows: [
    { quote: 103.02, ofLimit: 93.7, vsBase: 0.12, score: 22.97, profit: 0, margin: 0, win: 30, verdict: '毛利不足' },
    { quote: 104.02, ofLimit: 94.6, vsBase: 1.09, score: 22.75, profit: 1, margin: 1, win: 27, verdict: '毛利不足' },
    { quote: 105.01, ofLimit: 95.5, vsBase: 2.05, score: 22.53, profit: 2, margin: 1.9, win: 25, verdict: '毛利不足' },
    { quote: 106.01, ofLimit: 96.4, vsBase: 3.02, score: 22.31, profit: 3, margin: 2.8, win: 23, verdict: '毛利不足' },
    { quote: 107.01, ofLimit: 97.3, vsBase: 3.99, score: 22.08, profit: 4, margin: 3.7, win: 21, verdict: '毛利不足' },
    { quote: 108.01, ofLimit: 98.2, vsBase: 4.97, score: 21.86, profit: 5, margin: 4.6, win: 19, verdict: '毛利不足' },
    { quote: 109, ofLimit: 99.1, vsBase: 5.93, score: 21.64, profit: 6, margin: 5.5, win: 17, verdict: '推荐' },
    { quote: 110, ofLimit: 100, vsBase: 6.9, score: 21.41, profit: 7, margin: 6.3, win: 16, verdict: '' },
  ] as PriceRow[],
}

/**
 * mock 重算（可解释）：
 * - 评标基准价 = 竞争对手均价 × 98%；档位 = 成本红线到最高限价 8 等分
 * - 价格得分 = 权重 × (1 − |报价 − 基准价| / 基准价)；毛利 = 报价 − 红线；毛利率 = 毛利 / 报价
 * - 中标概率 = 初始概率 × 4/(对手数+1) × (1 + (对手均价 − 105) × 5%)，限 1–95%
 * - 建议价 = 毛利率 ≥ 目标毛利率、且低于最高限价的档位中报价最低者（中标概率最高）；等于限价的档位不给判定
 */
export function computePricing(count: number, avg: number) {
  const P = pricing
  const base = Math.round(avg * P.baseFactor * 100) / 100
  if (count === P.competitors.count && avg === P.competitors.avg) return { base, rows: P.rows }
  const step = (P.limit - P.redline) / 7
  const adj = (4 / (count + 1)) * Math.min(2, Math.max(0.3, 1 + (avg - P.competitors.avg) * 0.05))
  const r2 = (n: number) => Math.round(n * 100) / 100
  const r1 = (n: number) => Math.round(n * 10) / 10
  const rows: PriceRow[] = P.rows.map((init, i) => {
    const q = i === 7 ? P.limit : r2(P.redline + step * i)
    const dev = (q - base) / base
    const profit = q - P.redline
    return {
      quote: q,
      ofLimit: r1((q / P.limit) * 100),
      vsBase: r2(dev * 100),
      score: r2(P.weight * (1 - Math.abs(dev))),
      profit: Math.round(profit),
      margin: r1((profit / q) * 100),
      win: Math.round(Math.min(95, Math.max(1, init.win * adj))),
      verdict: '',
    }
  })
  const rec = rows.findIndex((r) => r.margin >= P.targetMargin && r.quote < P.limit)
  rows.forEach((r, i) => (r.verdict = i === rows.length - 1 ? '' : i === rec ? '推荐' : r.margin < P.targetMargin ? '毛利不足' : ''))
  return { base, rows }
}
