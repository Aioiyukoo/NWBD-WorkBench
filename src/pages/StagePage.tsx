import { Button } from '../ds/components/Button'
import { EmptyState } from '../ds/components/EmptyState'
import * as I from '../ds/lib/icons'

export function StagePage() {
  return (
    <div className="placeholder-page">
      <EmptyState state="empty" emptyText="阶段工作台待建设" />
      <Button variant="ghost" icon={I.IconBack} onClick={() => (window.location.hash = '/tasks')}>
        返回我的任务
      </Button>
    </div>
  )
}
