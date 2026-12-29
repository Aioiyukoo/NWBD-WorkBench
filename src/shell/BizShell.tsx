import { useEffect, useMemo, useState } from 'react'
import { Shell } from '../ds/pages/shell/Shell'
import { EmptyState } from '../ds/components/EmptyState'
import { navGroups, type NavGroup } from '../data/nav'
import { roles, defaultRoleId, type Role } from '../data/roles'
import { useHashRoute } from './useHashRoute'
import { UserCard } from './RoleMenu'
import { TasksPage, TasksTabs, type TasksTab } from '../pages/tasks/TasksPage'
import { LedgerPage } from '../pages/tasks/LedgerPage'
import { ContractPage } from '../pages/tasks/ContractPage'
import { findContract } from '../data/contracts'
import { StagePage } from '../pages/StagePage'
import { ScreeningPage } from '../pages/screening/ScreeningPage'
import { LogsPage } from '../pages/tasklog/LogsPage'
import { ReportActions, ReportsPage, type ReportTab } from '../pages/reports/ReportsPage'
import { SearchActions, SearchPage } from '../pages/search/SearchPage'
import { HelpPage, HelpTabs, type HelpTab } from '../pages/help/HelpPage'
import { ConfirmationActions, ConfirmationPage } from '../pages/confirmation/ConfirmationPage'
import { DecisionActions, DecisionPage } from '../pages/decision/DecisionPage'
import { STAGE_NAMES, findProject, type StageKey } from '../data/tasks'
import { RdProjectsPage } from '../pages/rd/projects/RdProjectsPage'
import { RdTodosPage } from '../pages/rd/todos/RdTodosPage'
import { RdResourcesPage } from '../pages/rd/resources/RdResourcesPage'
import { RdRisksPage } from '../pages/rd/risks/RdRisksPage'
import { RdHelpPage, RdHelpTabs, type RdHelpTab } from '../pages/rd/help/RdHelpPage'
import { RdChangesPage } from '../pages/rd/changes/RdChangesPage'
import { RdTasksPage } from '../pages/rd/tasks/RdTasksPage'
import { RdTaskActions, RdTaskDetail } from '../pages/rd/tasks/RdTaskDetail'
import { findRdTask } from '../data/rdTasks'
import { useRdTodos } from '../data/rdTodos'
import { RdProjectDetail } from '../pages/rd/detail/RdProjectDetail'
import { RdDetailActions } from '../pages/rd/detail/RdDetailActions'
import { findRdProject, useRdStore } from '../data/rdProjectDetail'

const STAGE_ORDER: StageKey[] = ['screening', 'decision', 'confirmation']

/** 阶段工作台：#/tasks/bidding/:id/stage/:stageKey */
function matchStage(path: string) {
  const m = path.match(/^\/tasks\/bidding\/([^/]+)\/stage\/(screening|decision|confirmation)$/)
  const project = m && findProject(m[1])
  return project ? { project, stage: m![2] as StageKey } : null
}

/* 业务外壳：复用 ds 的 Shell（侧栏折叠 / 浮层 / 顶栏行为），导航与角色由 data/ 驱动。 */
export function BizShell() {
  const { path, go } = useHashRoute()
  const [role, setRole] = useState<Role>(() => roles.find((r) => r.id === defaultRoleId)!)
  const [tasksTab, setTasksTab] = useState<TasksTab>('bidding')
  const [helpTab, setHelpTab] = useState<HelpTab>('report')
  const [rdHelpTab, setRdHelpTab] = useState<RdHelpTab>('report')
  const [reportTab, setReportTab] = useState<ReportTab>('bid')
  const groups = useMemo(() => role.navGroupIds.map((id) => navGroups[id]).filter(Boolean) as NavGroup[], [role])
  const items = groups.flatMap((g) => g.items)
  const stage = matchStage(path)
  // 合同管理子路由：#/tasks/contracts → 我的任务 · 合同管理；#/tasks/contracts/ledger → 全部台账二级页
  const isLedger = path === '/tasks/contracts/ledger'
  const isContracts = path === '/tasks/contracts'
  // 合同二级页：#/tasks/contracts/:id（ledger 优先匹配）
  const contractId = !isLedger ? path.match(/^\/tasks\/contracts\/([^/]+)$/)?.[1] : undefined
  const contract = contractId ? findContract(contractId) : undefined
  // 研发部项目详情：#/rd/projects/:id（订阅 store：改名后面包屑同步）
  useRdStore()
  const todoCount = useRdTodos().todos.length // 侧栏「我的待办」徽标
  const rdId = path.match(/^\/rd\/projects\/([^/]+)$/)?.[1]
  const rdProject = rdId ? findRdProject(rdId) : undefined
  // 研发部任务详情：#/rd/tasks/:id
  const rdTask = findRdTask(path.match(/^\/rd\/tasks\/([^/]+)$/)?.[1] ?? '')
  const current = items.find((it) => it.path === path || (rdTask && it.path === '/rd/tasks') || ((stage || isLedger || isContracts || contract) && it.path === '/tasks') || (rdProject && it.path === '/rd/projects'))

  // 台账 / 合同详情属于「合同管理」：返回「我的任务」时保持该 tab（刷新后直接进入也成立）
  useEffect(() => {
    if (isLedger || contract) setTasksTab('contract')
  }, [isLedger, contract])
  // 阶段页属于「投标管理」：返回「我的任务」时落在该 tab
  useEffect(() => {
    if (stage) setTasksTab('bidding')
  }, [!!stage])
  useEffect(() => {
    if (isContracts) {
      setTasksTab('contract')
      window.location.replace('#/tasks')
    }
  }, [isContracts])

  // 阶段工作台默认折叠侧栏（内容型二级页）。ds Shell 不对外暴露折叠状态，且本轮不改 src/ds，
  // 这里通过 Shell 自带的 ⌘B 切换：进入时若展开则折叠并记下「自动折叠」；离开时若仍折叠则恢复展开，
  // 不改变其他页面的原有行为。用户在本页手动展开后保持展开；再次进入仍默认折叠。
  const isStage = !!stage || !!contract || !!rdProject || !!rdTask // 合同确认 / 研发项目详情二级页同样自动折叠侧栏
  // 注意：开发态 StrictMode 会让 effect 连跑两次，若同步切换会被抵消（上一版未生效的原因）；
  // 改为下一拍执行并在清理时取消，保证只切换一次，且读到的是已提交的 DOM 状态。
  useEffect(() => {
    const t = window.setTimeout(() => {
      const AUTO = 'stage-auto-collapsed'
      const shell = document.querySelector('.shell')
      if (!shell || shell.getAttribute('data-bp') !== 'wide') return // < 1440 本就强制折叠
      const collapsed = shell.classList.contains('is-collapsed')
      const toggle = () => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'b', ctrlKey: true }))
      if (isStage) {
        if (!collapsed) {
          toggle()
          sessionStorage.setItem(AUTO, '1')
        }
      } else if (sessionStorage.getItem(AUTO)) {
        sessionStorage.removeItem(AUTO)
        if (collapsed) toggle()
      }
    }, 0)
    return () => window.clearTimeout(t)
  }, [isStage])

  // 默认与未知路由 → 当前角色默认首页（#/login 由 App 分流到登录页，退出登录时外壳卸载前不得改写）
  useEffect(() => {
    if (!current && window.location.hash !== '#/login') window.location.replace(`#${role.homePath}`)
  }, [current, role])

  const switchRole = (r: Role) => {
    setRole(r)
    go(r.homePath)
  }

  return (
    <Shell
      brand="工作台"
      contentKey={path}
      head={
        rdTask
          ? { crumbs: [{ label: '我的任务', href: '#/rd/tasks' }], title: rdTask.title, actions: <RdTaskActions key={rdTask.id} t={rdTask} /> }
          : rdProject
          ? {
              // 研发项目详情：我的项目 › 项目名；右侧项目操作区
              crumbs: [{ label: '我的项目', href: '#/rd/projects' }],
              title: rdProject.name,
              actions: <RdDetailActions key={rdProject.id} p={rdProject} />,
            }
          : contract
          ? {
              // 合同确认二级页：阶段路径面包屑 我的任务 › 合同管理 › 合同确认
              crumbs: [
                { label: '我的任务', href: '#/tasks' },
                { label: '合同管理', href: '#/tasks/contracts' },
              ],
              title: '合同确认',
            }
          : isLedger
          ? {
              // 面包屑只含页级层级（选项卡不入）：我的任务 › 合同台账；返回「我的任务」时保持进入前的 tab
              crumbs: [{ label: '我的任务', href: '#/tasks' }],
              title: '合同台账',
            }
          : stage
          ? {
              // 阶段页「流程路径面包屑」：我的任务 › 已走过的阶段 › 当前阶段 · 项目名（不显示后续阶段）
              crumbs: [
                { label: '我的任务', href: '#/tasks' },
                ...STAGE_ORDER.slice(0, STAGE_ORDER.indexOf(stage.stage)).map((k) => ({ label: STAGE_NAMES[k], href: `#/tasks/bidding/${stage.project.id}/stage/${k}` })),
              ],
              title: STAGE_NAMES[stage.stage],
              actions: stage.stage === 'decision' ? <DecisionActions /> : stage.stage === 'confirmation' ? <ConfirmationActions /> : undefined,
            }
          : current?.id === 'tasks'
            ? { title: current.label, actions: <TasksTabs value={tasksTab} onChange={setTasksTab} /> }
            : current?.id === 'reports'
            ? { title: current.label, actions: <ReportActions value={reportTab} onChange={setReportTab} /> }
            : current?.id === 'bidding'
            ? { title: current.label, actions: <SearchActions /> }
            : current?.id === 'rd-help'
            ? { title: current.label, actions: <RdHelpTabs value={rdHelpTab} onChange={setRdHelpTab} /> }
            : current?.id === 'help'
            ? { title: current.label, actions: <HelpTabs value={helpTab} onChange={setHelpTab} /> }
            : { title: current?.label ?? '' }
      }
      sideFoot={<UserCard role={role} onSwitch={switchRole} unread={3} />}
      nav={groups.map((g) => (
        <div key={g.id}>
          <div className="nav-group">{g.title}</div>
          {g.items.map((it) => (
            <a key={it.id} href={`#${it.path}`} className="nav-item" aria-current={it.path === current?.path ? 'page' : undefined} data-tip={it.label} data-tip-pos="right">
              <it.icon />
              <span>{it.label}</span>
              {(it.id === 'rd-todos' ? todoCount : it.count) ? <span className="nav-item__count">{it.id === 'rd-todos' ? todoCount : it.count}</span> : null}
            </a>
          ))}
        </div>
      ))}
    >
      {rdProject ? (
        <RdProjectDetail key={rdProject.id} p={rdProject} />
      ) : contract ? (
        <ContractPage key={contract.id} />
      ) : isLedger ? (
        <LedgerPage />
      ) : stage?.stage === 'decision' ? (
        <DecisionPage />
      ) : stage?.stage === 'confirmation' ? (
        <ConfirmationPage />
      ) : stage?.stage === 'screening' ? (
        <ScreeningPage key={stage.project.id} projectId={stage.project.id} />
      ) : stage ? (
        <StagePage />
      ) : current?.id === 'reports' ? (
        <ReportsPage tab={reportTab} />
      ) : current?.id === 'bidding' ? (
        <SearchPage />
      ) : current?.id === 'rd-help' ? (
        <RdHelpPage tab={rdHelpTab} />
      ) : current?.id === 'help' ? (
        <HelpPage tab={helpTab} onTab={setHelpTab} />
      ) : current?.id === 'logs' ? (
        <LogsPage />
      ) : current?.id === 'tasks' ? (
        <TasksPage tab={tasksTab} />
      ) : current?.id === 'rd-todos' ? (
        <RdTodosPage />
      ) : current?.id === 'rd-resources' ? (
        <RdResourcesPage />
      ) : current?.id === 'rd-risks' ? (
        <RdRisksPage />
      ) : rdTask ? (
        <RdTaskDetail key={rdTask.id} t={rdTask} />
      ) : current?.id === 'rd-tasks' ? (
        <RdTasksPage />
      ) : current?.id === 'rd-changes' ? (
        <RdChangesPage />
      ) : current?.id === 'rd-projects' ? (
        <RdProjectsPage />
      ) : current && (
        <div className="placeholder-page">
          <EmptyState state="empty" emptyText="页面待建设" />
          <p className="placeholder-page__sub">该模块将在后续步骤中完成</p>
        </div>
      )}
    </Shell>
  )
}
