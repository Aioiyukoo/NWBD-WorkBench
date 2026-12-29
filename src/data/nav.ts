import type { ComponentType, SVGProps } from 'react'
import * as I from '../ds/lib/icons'
import { skillIcon } from '../shell/SkillIcon'

/* 导航数据：按 id 被角色引用（roles.ts 的 navGroupIds）。新增分组只需在此登记并在角色中引用。 */
export interface NavItem {
  id: string
  path: string // 不含 #，如 /tasks
  label: string
  icon: ComponentType<SVGProps<SVGSVGElement>>
  count?: number
}
export interface NavGroup {
  id: string
  title: string
  items: NavItem[]
}

export const navGroups: Record<string, NavGroup> = {
  workspace: {
    id: 'workspace',
    title: '工作区',
    items: [
      { id: 'tasks', path: '/tasks', label: '我的任务', icon: I.IconReview },
      { id: 'logs', path: '/logs', label: '任务日志', icon: I.IconLog },
      { id: 'reports', path: '/reports', label: '统计报表', icon: I.IconChart },
      { id: 'help', path: '/help', label: '我要帮助', icon: I.IconHelp },
    ],
  },
  // Skill 分组：只放 Skill 类入口（彩色 Skill 标识，见 DS-TODO 第 85–87 条）
  skill: {
    id: 'skill',
    title: 'Skill',
    items: [
      { id: 'bidding', path: '/bidding', label: '招投标智能检索', icon: skillIcon('/icons/smart_search.svg', I.IconFileSearch) } // Skill 标识：彩色图标例外，仅限 Skill 类入口,
    ],
  },
  // 研发部工作台：路由统一在 /rd/ 下，与市场部同名页面互不影响；页面暂为占位，后续逐页实现
  rdWorkspace: {
    id: 'rdWorkspace',
    title: '工作区',
    items: [
      { id: 'rd-projects', path: '/rd/projects', label: '我的项目', icon: I.IconFolderClosed },
      { id: 'rd-todos', path: '/rd/todos', label: '我的待办', icon: I.IconDecision },
      { id: 'rd-tasks', path: '/rd/tasks', label: '我的任务', icon: I.IconReview },
      { id: 'rd-resources', path: '/rd/resources', label: '资源视图', icon: I.IconUsers },
      { id: 'rd-risks', path: '/rd/risks', label: '风险管理', icon: I.IconWarning },
      { id: 'rd-changes', path: '/rd/changes', label: '变更管理', icon: I.IconRefresh },
      { id: 'rd-help', path: '/rd/help', label: '我要帮助', icon: I.IconHelp },
    ],
  },
  rdPlatform: {
    id: 'rdPlatform',
    title: '平台',
    items: [
      { id: 'rd-agents', path: '/rd/agents', label: '智能体中心', icon: I.IconBot },
      { id: 'rd-admin', path: '/rd/admin', label: '系统管理', icon: I.IconSettings },
    ],
  },
  // 扩展位：管理员「系统」分组后续在此登记，并仅在 admin 角色的 navGroupIds 中引用。
}

export const allNavItems = (): NavItem[] => Object.values(navGroups).flatMap((g) => g.items)
