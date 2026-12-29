/* 详情页模板的示例数据（中性示例） */
import type { FieldDef, Attachment, TimelineItem } from '../pages/DetailPage/parts'
import type { AgentReply } from '../components/AgentPanel'
import type { StatusTone } from '../components/Tag'

export interface DetailData {
  code: string
  name: string
  status: { label: string; tone: StatusTone }
  groups: [string, FieldDef[]][]
  related: { total: number; items: { no: string; sub: string; status: string; tone: StatusTone; date: string }[] }
  files: Attachment[]
  timeline: TimelineItem[]
  agent: { suggestions: string[]; intro: string; placeholder: string; respond: (q: string) => AgentReply }
}

export const detailData: DetailData = {
  code: 'REC-2024-0381',
  name: '华东区季度巡检计划',
  status: { label: '进行中', tone: 'success' },
  groups: [
    [
      '基本信息',
      [
        { label: '编号', v: { type: 'text', value: 'REC-2024-0381' } },
        { label: '预算', v: { type: 'amount', value: 1286400, unit: '元' }, sensitive: true },
        { label: '创建日期', v: { type: 'datetime', value: '2023-12-20' } },
        { label: '周期', v: { type: 'text', value: '2024-01-01 至 2024-12-31' } },
        { label: '类型', v: { type: 'text', value: '季度计划' } },
        { label: '状态', v: { type: 'status', label: '进行中', tone: 'success' } },
      ],
    ],
    [
      '协作方',
      [
        { label: '协作单位', v: { type: 'link', label: '示例协作单位有限公司', href: '#/' } },
        { label: '登记编号', v: { type: 'text', value: '91310115MA1K4B7X2R' }, sensitive: true },
        { label: '联系人', v: { type: 'person', name: '陈雨桐' } },
        { label: '联系电话', v: { type: 'text', value: '021-6835 2190' }, sensitive: true },
        { label: '地址', v: { type: 'text', value: '上海市浦东新区张江高科技园区科苑路 399 号 7 号楼 1201 室' }, wide: true },
      ],
    ],
    [
      '执行',
      [
        { label: '负责人', v: { type: 'person', name: '王思远' } },
        { label: '执行部门', v: { type: 'text', value: '华东区运营部' } },
        { label: '执行方式', v: { type: 'text', value: '按季度分四期' } },
        { label: '已用预算', v: { type: 'amount', value: 964800, unit: '元' }, sensitive: true },
        { label: '剩余预算', v: { type: 'amount', value: 321600, unit: '元' }, sensitive: true },
        { label: '主文档', v: { type: 'file', name: '季度巡检计划-定稿.pdf', size: '2.4 MB' } },
        {
          label: '备注',
          wide: true,
          v: {
            type: 'longtext',
            value:
              '本计划覆盖华东区全部站点，按季度分四期执行，具体站点清单与检查项以附件为准。每期结束后 5 个工作日内完成复核并出具报告；发现的问题按等级分派责任人，限期整改并在下一期复查。整改逾期的事项计入季度评估。第四期执行计划已于 11 月确认，预计 12 月中旬完成全部复核。如遇不可抗力导致无法按期执行，执行部门应在 3 日内书面说明，并在 15 日内提交补充计划。',
          },
        },
        { label: '后续安排', v: { type: 'text' } },
      ],
    ],
  ],
  related: {
    total: 12,
    items: [
      { no: 'TASK-2024-1206', sub: '第四期 · 站点复核', status: '处理中', tone: 'info', date: '2024-12-06' },
      { no: 'TASK-2024-1118', sub: '第三期 · 问题整改', status: '已完成', tone: 'success', date: '2024-11-18' },
      { no: 'TASK-2024-1027', sub: '设备点检与登记', status: '已完成', tone: 'success', date: '2024-10-27' },
      { no: 'TASK-2024-0930', sub: '秋季专项检查', status: '已取消', tone: 'danger', date: '2024-09-30' },
      { no: 'TASK-2024-0912', sub: '第三期 · 站点巡检', status: '已完成', tone: 'success', date: '2024-09-12' },
    ],
  },
  files: [
    { name: '季度巡检计划-定稿.pdf', size: '2.4 MB', time: '2023-12-20 15:42', kind: 'pdf' },
    { name: '附件一 站点清单（2024 年度）.xlsx', size: '186 KB', time: '2023-12-18 09:12', kind: 'sheet' },
    { name: '附件二 检查标准.docx', size: '412 KB', time: '2023-12-18 09:14', kind: 'doc' },
  ],
  timeline: [
    { time: '2024-12-31 18:00', who: '系统', action: '归档了记录' },
    { time: '2023-12-20 15:42', who: '王思远', action: '完成定稿' },
    { time: '2023-12-19 10:05', who: '李安然', action: '确认通过', result: { label: '已通过', tone: 'success' } },
    { time: '2023-12-18 09:20', who: '王思远', action: '提交确认', result: { label: '待确认', tone: 'pending' } },
    { time: '2023-12-15 13:50', who: '王思远', action: '创建了记录' },
  ],
  agent: {
    suggestions: ['总结这条记录', '有哪些风险点？', '时间节点是怎样的？', '还剩多少预算？'],
    intro: '我可以帮你理解这条记录：关键信息、时间节点、预算与风险点。',
    placeholder: '问问这条记录…',
    respond: (q) => ({
      lead: '好的，我先读取这条记录的信息。',
      tool: { name: '读取记录信息', args: `对象：REC-2024-0381 华东区季度巡检计划\n范围：字段 + 3 个附件\n问题：${q}` },
      answer: q.includes('预算')
        ? '预算 1,286,400 元，已使用 964,800 元，剩余 321,600 元，按当前进度可覆盖第四期执行。'
        : q.includes('时间')
          ? '周期为 2024 年 1 月 1 日至 12 月 31 日，第四期复核预计 12 月中旬完成。'
          : '这是一份季度巡检计划，覆盖华东区全部站点，分四期执行，目前处于第四期复核阶段，负责人为王思远。',
      card: { title: '关联任务：5 / 12 条', summary: '本记录下共 12 条任务，最近一条 TASK-2024-1206 处理中；第四期复核预计 12 月中旬完成。', action: '查看' },
      error: q.includes('失败') ? '记录服务暂时不可用，未能完成读取。' : undefined,
    }),
  },
}
