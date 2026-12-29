/* 角色数据：通过 navGroupIds 关联 nav.ts，通过 homePath 指定默认首页。 */
export interface Role {
  id: string
  dept: string
  post: string
  available: boolean
  navGroupIds: string[]
  homePath: string
  user: { name: string; initial: string }
}

const demoUser = { name: '王思远', initial: '思' }
const pending = (id: string, dept: string, post: string): Role => ({ id, dept, post, available: false, navGroupIds: [], homePath: '/tasks', user: demoUser })

export const roles: Role[] = [
  { id: 'marketing', dept: '市场部', post: '投标商务专员', available: true, navGroupIds: ['workspace', 'skill'], homePath: '/tasks', user: demoUser },
  pending('quality', '质量部', '检验员'),
  { id: 'rd', dept: '研发部', post: '项目经理', available: true, navGroupIds: ['rdWorkspace', 'rdPlatform'], homePath: '/rd/projects', user: demoUser },
  pending('gm', '总经办', '总经理'),
  pending('admin', '管理员', ''),
]

export const defaultRoleId = 'marketing'
export const roleLabel = (r: Role) => (r.post ? `${r.dept} · ${r.post}` : r.dept)
