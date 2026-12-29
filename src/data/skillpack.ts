/* 招投标智能检索 · 技能包 fixture（不接后端） */
export const skillpack = {
  level: 'L3',
  meta: '招投标智能检索技能包 · SP-POOL-2026Q4 · v3.2 · N1-01',
  kwVersion: 'KW-2026Q4',
  minKeywords: 20,
  minPlatforms: 3,
  keywords: ['仿真', '推演', '兵棋', '数据', '中台', '评估', '无线电', '高度表', 'VR/MR', '多人协同', '认知', '飞行', '飞控', '无人机', '态势', '可视化', '卫星影像处理', '二次开发', '目标识别', '教学', '测控', '信息化', '验证'],
  dateRanges: ['近 7 天', '近 30 天', '近 90 天（上限）'],
  regions: ['全国（军队采购网）', '华北', '东北', '华东', '华中', '华南', '西南', '西北'],
  platforms: [
    { name: '军队采购网', loggedIn: true },
    { name: '全军武器装备采购信息网', loggedIn: true },
    { name: '公共资源交易中心', loggedIn: false },
    { name: '装备网', loggedIn: false },
    { name: '政府采购网', loggedIn: false },
  ],
}
