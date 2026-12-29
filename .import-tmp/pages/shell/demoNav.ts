import * as I from '../../lib/icons'
import type { NavGroup } from './AppShell'

/* 示例导航：复制模板后替换为项目自己的导航 */
export const demoNav: NavGroup[] = [
  {
    title: '示例',
    items: [
      { href: '#/', label: '列表页', icon: I.IconFolder, count: 11 },
      { href: '#/detail', label: '详情页', icon: I.IconDetail },
    ],
  },
]
