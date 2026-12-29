export interface Crumb {
  label: string
  href?: string
}
export type CrumbItem = (Crumb & { kind: 'link' | 'current'; level: number }) | { kind: 'ellipsis'; hidden: (Crumb & { level: number })[] }

export const CRUMB_MAX_CHARS = 12

/** 单段超过 12 字截断 */
export function clip(label: string) {
  return label.length > CRUMB_MAX_CHARS ? label.slice(0, CRUMB_MAX_CHARS) + '…' : label
}

/**
 * 面包屑折叠（v2.2）：最多完整显示三级；四级及以上为
 * [第一级] › [⋯] › [倒数第二级] › [当前]，⋯ 内为被隐藏的中间层（保留原层级序号）。
 */
export function buildCrumbs(parents: Crumb[], current: string): CrumbItem[] {
  const all: (Crumb & { kind: 'link' | 'current'; level: number })[] = parents.map((c, i) => ({ ...c, kind: 'link' as const, level: i + 1 }))
  all.push({ label: current, kind: 'current', level: all.length + 1 })
  if (all.length <= 3) return all
  return [all[0], { kind: 'ellipsis', hidden: all.slice(1, -2) }, all[all.length - 2], all[all.length - 1]]
}
