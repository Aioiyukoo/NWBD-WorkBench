/* 统计报表 · 投标统计 fixture（不接后端）。数值照抄需求。 */
export const reports = {
  source: '钉钉「2026 年投标项目仪表盘」多维表 · 每小时同步',
  kpis: [
    { label: '投标数', value: '101', unit: '项' },
    { label: '已中标', value: '16', unit: '项' },
    { label: '中标金额', value: '23,405,350', unit: '元' },
    { label: '自研金额', value: '11,953,760', unit: '元' },
  ],
  monthlyWins: { range: '2026-01 ~ 2026-10', total: '合计 16 项', labels: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'], values: [1, 2, 3, 1, 3, 1, 1, 1, 2, 1] },
  monthlyBids: {
    range: '2026-01 ~ 2026-12 · 含空值',
    total: '合计 101 项',
    labels: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12', '空值'],
    values: [4, 7, 9, 10, 9, 11, 9, 11, 8, 10, 9, 1, 2],
  },
  monthlyAmount: { range: '单位：万元 · 2026-01 ~ 2026-10', total: '合计 2,340.54 万', labels: ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10'], values: [253, 206, 188, 13, 586, 275, 390, 168, 193, 46] },
  results: [
    { name: '未中标', count: 42, pct: 42 },
    { name: '废标', count: 21, pct: 21 },
    { name: '中标', count: 16, pct: 16 },
    { name: '待开标', count: 6, pct: 6 },
    { name: '流标', count: 6, pct: 6 },
    { name: '空值', count: 6, pct: 6 },
    { name: '暂不公布', count: 1, pct: 1 },
    { name: '项目终止', count: 1, pct: 1 },
    { name: '已添加其他代号', count: 1, pct: 1 },
    { name: '其他代号', count: 1, pct: 1 },
  ],
  conclusion: '中标率 15.8%（16 / 101）；废标 21 项占比 21%，为下阶段重点改进方向。',
  projects: [
    { name: '某部作战仿真推演系统二期', code: 'ZB-2026-0117', buyer: '陆军某部参谋部', budget: '486 万', stage: '编制决策', result: '进行中', deadline: '11-18 09:30' },
    { name: '某型无人机地面站显控软件', code: 'ZB-2026-0089', buyer: '空军某部装备处', budget: '218 万', stage: '编制决策', result: '进行中', deadline: '12-02 14:00' },
    { name: '某训练模拟器材及配套软件采购', code: 'ZB-2026-0061', buyer: '武警某总队', budget: '132 万', stage: '筛选报名', result: '进行中', deadline: '11-28 10:00' },
    { name: '卫星影像处理与服务中台（一期）', code: 'ZB-2026-0048', buyer: '战略支援某部', budget: '760 万', stage: '投标确认', result: '未中标', deadline: '10-28 09:00' },
    { name: '某合成旅指挥训练模拟系统', code: 'ZB-2026-0033', buyer: '陆军某合成旅', budget: '318 万', stage: '合同确认', result: '已中标', deadline: '09-25 09:00' },
  ],
}
