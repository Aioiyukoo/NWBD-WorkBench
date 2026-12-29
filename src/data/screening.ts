/* 01 筛选报名阶段页 fixture（不接后端）。数值照抄需求。 */
export type DueTone = 'danger' | 'warning' | 'info'
export type ListTab = 'keep' | 'pending' | 'drop' | 'excluded'
export interface ScreenItem {
  code: string
  name: string
  due: string
  tone: DueTone
  budget: string // 万元
  deadline: string
  buyer: string
  platform: string
  progress: string
  hit: string
  hits?: string[] // 命中关键词（须在技能包关键词配置内）
  scope: string
  open: string // 报名开始
}

export const screening = {
  projectCode: 'ZB-2026-0117',
  name: '某部作战仿真推演系统二期',
  owner: '李明',
  search: {
    skill: '招投标智能检索技能包',
    schedule: '4 个平台 · 每 2 小时自动检索',
    stats: '命中 7 · 保留 4 · 去重 2 · 耗时 42s',
    rerunStats: '命中 5 · 保留 3 · 去重 1 · 耗时 36s',
    deadline: '截止 11-10 18:30 · 剩 29 小时',
  },
  rerunDropCode: 'ZB-2026-0089',
  rerunReply: '已按临时条件重跑检索：命中 5 · 保留 3 · 去重 1 · 耗时 36s；本轮生效，离开页面即失效，不改技能包配置。',
  chatExamples: ['预算降到 100 万', '加词：数字孪生', '多看 2 个时段', '只看 <3 天'],
  lists: {
    keep: [
      { code: 'ZB-2026-0117', name: '某部作战仿真推演系统二期', due: '<3 天', tone: 'danger', budget: '486', deadline: '11-11 17:00', buyer: '陆军某部参谋部', platform: '军队采购网', progress: '报名', hit: '仿真推演 · 态势可视化', hits: ['仿真', '推演', '态势', '可视化'], scope: '仿真推演引擎、兵棋规则库、态势可视化、多人协同推演', open: '2026-11-04 09:00' },
      { code: 'ZB-2026-0125', name: '某学院虚拟仿真教学平台', due: '<7 天', tone: 'warning', budget: '168', deadline: '11-14 17:00', buyer: '陆军某学院', platform: '全军武器装备采购信息网', progress: '报名', hit: '虚拟仿真 · 教学平台', scope: '虚拟仿真实验课程、教学管理平台、实验数据分析', open: '2026-11-07 09:00' },
      { code: 'ZB-2026-0130', name: '某部雷达信号仿真训练系统', due: '报名中', tone: 'info', budget: '245', deadline: '11-16 17:00', buyer: '海军某部', platform: '航空工业电子采购平台', progress: '报名', hit: '信号仿真 · 训练系统', scope: '雷达信号建模、训练想定编辑、成绩评估', open: '2026-11-09 09:00' },
      { code: 'ZB-2026-0089', name: '某型无人机地面站显控软件', due: '报名中', tone: 'info', budget: '218', deadline: '11-20 17:00', buyer: '空军某部装备处', platform: '全军武器装备采购信息网', progress: '报名', hit: '显控软件 · 态势可视化', scope: '地面站显控界面、链路监视、任务规划显示', open: '2026-11-13 09:00' },
    ],
    pending: [
      { code: 'ZB-2026-0133', name: '某部数字沙盘演示系统', due: '报名中', tone: 'info', budget: '96', deadline: '11-21 17:00', buyer: '武警某总队', platform: '军队采购网', progress: '预算低于阈值', hit: '数字沙盘', scope: '电子沙盘、演示脚本、大屏联动', open: '2026-11-14 09:00' },
      { code: 'ZB-2026-0136', name: '某基地训练评估软件升级', due: '<7 天', tone: 'warning', budget: '132', deadline: '11-15 17:00', buyer: '火箭军某基地', platform: '全军武器装备采购信息网', progress: '资质待核', hit: '训练评估', scope: '评估模型升级、报表与数据接口', open: '2026-11-08 09:00' },
    ],
    drop: [
      { code: 'ZB-2026-0128', name: '某营区安防监控改造', due: '报名中', tone: 'info', budget: '310', deadline: '11-19 17:00', buyer: '联勤保障某部', platform: '军队采购网', progress: '非主营方向', hit: '—', scope: '安防监控设备与布线', open: '2026-11-12 09:00' },
    ],
    excluded: [],
  } as Record<ListTab, ScreenItem[]>,
  /** 默认项（ZB-2026-0117）的来源置信度；其他项用通用置信度 */
  detail: {
    snapshot: '原文快照 2026-11-09 08:41 · 哈希与截图已存',
    qual: '武器装备科研生产单位三级保密资格；GJB9001C 质量管理体系认证',
    conf: { code: '公告首页 99%', buyer: '公告首页 99%', budget: '公告正文 98%', time: '公告正文 99%', qual: '公告正文 96%', scope: '公告正文 94%' },
  },
  gen: {
    skill: '投标报名资料生成技能包',
    mode: '自动生成 · 资料审核',
    count: '已生成 8 件',
    sources: [
      '招标公告「投标人须知 3.1 报名」P8–P9 · 3 条',
      '平台附件《报名资料清单》DOCX · 5 项',
      '附件《报名表（格式 V2）》原样套用',
    ],
    diffs: ['报名表加盖骑缝章', '授权书法人与被授权人双签', '电子件命名「项目编号+公司全称」'],
    common: [
      { name: '营业执照（副本）', desc: '有效期至 2027-05-31 · 自动套用模板', ok: true },
      { name: '法定代表人授权书', desc: '已自动重新出具 · 覆盖开标日 11-18', ok: true },
      { name: '报名表（平台附件 V2）', desc: '按附件原样填充 · 缺骑缝章', ok: false },
      { name: '投标承诺书', desc: '按招标文件格式自动生成', ok: true },
    ],
    special: [
      { name: '武器装备科研生产单位三级保密资格', desc: '有效期至 2026-12-30 · 本项目专项', ok: true },
      { name: 'GJB9001C 质量管理体系认证', desc: '有效期至 2027-03-15 · 本项目专项', ok: true },
      { name: '近三年同类项目业绩 2 份', desc: '已匹配库内 3 份 · 超要求 1 份', ok: true },
      { name: '驻场服务承诺函', desc: '公告第 5.2 条要求 · 待盖章', ok: false },
    ],
  },
  bar: {
    title: '免人工报名 · 8 件已生成',
    hint: '2 项待补（报名表骑缝章 / 驻场承诺函盖章），提交前请完成审核导出',
  },
  review: {
    info: '逐份核对：证照有效期须覆盖开标日 2026-11-18 · 抬头与项目一致 · 需盖章页齐全 · 格式符合招标公告。一票否决项未清零不得提交报名（G05 / G10）。审核完成后可一键导出：8 件资料合成 PDF 资料包 + 资料清单 Excel，命名「项目编号+公司全称」。',
    note: '审核人：李明；审核结论与修改痕迹写入项目档案；退回项由报名生成Agent 重新生成；导出件与审核版本哈希绑定，改后须重新导出。',
  },
  warnings: [] as string[],
}

/** 已提交报名的项目（模块级，刷新页面重置）：再进本页只读 */
export const submittedScreening = new Set<string>()
