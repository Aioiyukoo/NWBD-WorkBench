/* 投标确认阶段页 fixture（不接后端）。文案如实照抄需求。 */
export const confirmation = {
  code: '2026-JL05-F1022',
  name: '课程考核管理系统',
  company: '陕西诺维北斗信息科技股份有限公司',
  warnings: [] as { tag: string; text: string }[],
  opening: [
    { label: '开标时间', value: '11-18 09:30（需 09:10 前到场）' },
    { label: '开标地点', value: '西安·某部采购站 3 楼第 2 开标室' },
    { label: '投标商务专员', value: '孙倩 · 授权至 2026-12-31' },
  ],
  carry: [
    { name: '投标文件（密封完好）', src: 'P41 4.1' },
    { name: '法定代表人授权书原件', src: 'P12 3.4' },
    { name: '身份证原件', src: 'P12 3.4' },
    { name: '投标保证金凭证', src: 'P18 2.6' },
    { name: '演示设备（笔记本 + 备份）', src: 'P44 4.2.6' },
    { name: '密封条与封套备用', src: 'P43 4.2.4' },
  ],
  demo: {
    原型演示: {
      core: [
        { label: '演示方式', value: '原型系统现场演示（本机部署运行）', src: 'P44 4.2.6' },
        { label: '演示时长', value: '15 分钟 / 家（含答疑 5 分钟）', src: 'P44 4.2.6' },
        { label: '演示人数', value: '≤ 2 人（主讲 + 操作）', src: 'P44 4.2.6' },
        { label: '设备要求', value: '自备笔记本 + 备份机，禁止联网', src: 'P44 4.2.8' },
      ],
      more: [
        { label: '演示顺序', value: '现场抽签决定，本项目第 2 位', src: 'P44 4.2.9' },
        { label: '评分要点', value: '功能完整 6 分 / 性能 2 分（计入技术分 8 分）', src: 'P45 5.3' },
      ],
      note: '本项目招标文件要求原型演示：15 分钟、自备笔记本（禁联网）、抽签第 2 位；演示脚本 V1.3 与投标文件一致，无超范围承诺。',
    },
    案例演示: {
      core: [
        { label: '演示方式', value: '同类项目案例讲解（不演示原型系统）', src: 'P44 4.2.6' },
        { label: '演示时长', value: '10 分钟 / 家（含答疑 3 分钟）', src: 'P44 4.2.6' },
        { label: '演示人数', value: '≤ 2 人', src: 'P44 4.2.6' },
        { label: '材料要求', value: '案例手册 + 现场截图，≥ 2 个同类项目', src: 'P44 4.2.7' },
      ],
      more: [
        { label: '评分要点', value: '案例相似度 5 分 / 实施能力 3 分（计入技术分）', src: 'P45 5.3' },
        { label: '超范围约束', value: '超出案例范围的承诺视为无效响应', src: 'P45 5.4' },
      ],
      note: '招标文件同时接受案例演示：须提供 ≥ 2 个同类项目案例手册与截图，案例内容不得超出招标文件承诺范围；本项目按原型演示响应。',
    },
  },
  demoStatus: [
    { label: '设备调试', value: '已完成', tone: 'success' as const },
    { label: '演示脚本', value: 'V1.3（与投标文件一致）', tone: null },
    { label: '超范围检查', value: '无超范围承诺', tone: 'success' as const },
  ],
  priceRule: '价格评审规则（招标文件 P28 第三章 5.2）：价格分 15 分，评标基准价 = 有效报价最低价，得分 = 基准价 ÷ 报价 × 15',
  bids: [
    { supplier: 'B 公司', quote: '386.00', score: '15.00', rank: '第 1 名', self: false },
    { supplier: '本公司（陕西诺维北斗）', quote: '428.00', score: '13.53', rank: '第 2 名', self: true },
    { supplier: 'A 公司', quote: '452.60', score: '12.79', rank: '第 3 名', self: false },
    { supplier: 'C 公司', quote: '461.20', score: '12.55', rank: '第 4 名', self: false },
  ],
  conclusion: [
    { label: '基准价', value: '386.00 万' },
    { label: '投标文件 / 供应商', value: '4 份 / 4 家 ✓' },
    { label: '本公司报价', value: '428.00 万' },
    { label: '本公司价格分', value: '13.53 · 第 2 名' },
    { label: '与第 1 名差', value: '−1.56 分' },
  ],
  award: {
    source: '中国招标投标公共服务平台 · 中标结果公示（军队采购网同步）',
    fetched: '抓取 11-19 08:02 · 原文快照已存',
    banner: '中标候选人第 1 名：陕西诺维北斗信息科技股份有限公司 · 中标金额 428.00 万元 · 公示期 11-19 至 11-23',
    info: [
      { label: '项目名称', value: '课程考核管理系统' },
      { label: '项目编号', value: '2026-JL05-F1022' },
      { label: '中标人', value: '陕西诺维北斗信息科技股份有限公司' },
      { label: '中标金额', value: '428.00 万元' },
    ],
    track: [
      { label: '公示期剩余', value: '4 天' },
      { label: '质疑期截止', value: '11-23 17:00' },
      { label: '通知书领取', value: '11-24 起' },
      { label: '结果状态', value: '中标 · 已公示' },
    ],
    dir: '/data/bidding/files/2026-JL05-F1022/03_投标确认/',
    noticeFile: '中标通知书.pdf',
  },
  /** 「进入合同确认」跳转目标：现有合同数据中暂无本项目合同，先指向已有合同二级页（待接入后替换） */
  contractId: 'c001',
}
