/* 列表页模板的示例数据（中性示例，复制模板后替换为真实数据） */
import type { StatusTone } from '../components/Tag'

export type RecordStatus = 'active' | 'pending' | 'processing' | 'overdue' | 'draft'

export interface RecordRow {
  id: string
  name: string
  code: string
  group: string
  owner: string
  status: RecordStatus
  amount: number
  updated: string
}

export const statusMeta: Record<RecordStatus, { label: string; tone: StatusTone }> = {
  active: { label: '进行中', tone: 'success' },
  pending: { label: '待确认', tone: 'warning' },
  processing: { label: '处理中', tone: 'info' },
  overdue: { label: '已逾期', tone: 'danger' },
  draft: { label: '草稿', tone: 'neutral' },
}

export const listRows: RecordRow[] = [
  { id: '1', name: '华东区季度巡检计划', code: 'REC-2024-0381', group: '运营部', owner: '王思远', status: 'active', amount: 1286400, updated: '2024-12-06 14:32' },
  { id: '2', name: '办公设备年度盘点', code: 'REC-2024-0377', group: '行政部', owner: '李安然', status: 'pending', amount: 248000, updated: '2024-12-06 11:08' },
  { id: '3', name: '云服务器扩容评估', code: 'REC-2024-0372', group: '技术部', owner: '陈一鸣', status: 'processing', amount: 562750, updated: '2024-12-05 18:46' },
  { id: '4', name: '品牌视觉更新方案', code: 'REC-2024-0369', group: '市场部', owner: '周晓', status: 'active', amount: 98000, updated: '2024-12-05 16:20' },
  { id: '5', name: '仓储空间优化项目', code: 'REC-2024-0365', group: '供应链', owner: '赵明哲', status: 'overdue', amount: 734200, updated: '2024-12-04 09:15' },
  { id: '6', name: '员工培训课程规划', code: 'REC-2024-0361', group: '人力资源', owner: '孙悦', status: 'draft', amount: 36500, updated: '2024-12-03 20:02' },
  { id: '7', name: '数据中心电力维护', code: 'REC-2024-0358', group: '技术部', owner: '吴航', status: 'active', amount: 415800, updated: '2024-12-03 13:37' },
  { id: '8', name: '年会场地与执行', code: 'REC-2024-0352', group: '行政部', owner: '郑可', status: 'pending', amount: 182300, updated: '2024-12-02 17:51' },
  { id: '9', name: '制度文件年度修订', code: 'REC-2024-0347', group: '综合部', owner: '冯博文', status: 'active', amount: 120000, updated: '2024-12-01 10:24' },
  { id: '10', name: '海外渠道拓展计划', code: 'REC-2024-0341', group: '国际业务', owner: '钱楚', status: 'processing', amount: 2045000, updated: '2024-11-30 15:09' },
  { id: '11', name: '园区安防系统升级', code: 'REC-2024-0338', group: '行政部', owner: '何亦', status: 'active', amount: 264000, updated: '2024-11-29 11:42' },
]
