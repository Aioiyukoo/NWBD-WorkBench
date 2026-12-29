import { EmptyState } from '../../ds/components/EmptyState'
import { TbTabs } from '../../ds/pages/shell/TopBar'
import { BiddingPanel } from './BiddingPanel'
import { ContractsPanel } from './ContractsPanel'
import './tasks.css'

export type TasksTab = 'bidding' | 'contract' | 'customer' | 'promo'
const TABS: [TasksTab, string][] = [
  ['bidding', '投标管理'],
  ['contract', '合同管理'],
  ['customer', '客户管理'],
  ['promo', '宣传推广'],
]

/** 顶栏右侧的分区切换（下划线选项卡） */
export function TasksTabs({ value, onChange }: { value: TasksTab; onChange: (t: TasksTab) => void }) {
  return (
    <div className="tasks-tabs">
      <TbTabs items={TABS} value={value} onChange={onChange} label="任务分区" />
    </div>
  )
}

export function TasksPage({ tab }: { tab: TasksTab }) {
  return (
    <div className="tasks">
      {tab === 'bidding' ? <BiddingPanel /> : tab === 'contract' ? <ContractsPanel /> : <EmptyState state="empty" emptyText="该模块待建设" />}
    </div>
  )
}
