/* 合同项目文件（fixture）：台账搜索结果为 1 条时显示。只做路径面包屑导航，不做目录树。 */
export type FileKind = 'word' | 'excel' | 'pdf' | 'ppt' | 'html' | 'video' | 'image' | 'audio' | 'archive' | 'text' | 'other'
export interface FileNode {
  id: string
  name: string
  type: 'folder' | 'file'
  kind?: FileKind
  size?: number // 字节（文件）
  mtime: string // ISO
  children?: FileNode[]
  /** 可预览内容：text 正文；image / pdf 的地址（演示数据未附带二进制文件时为空） */
  content?: string
  url?: string
}

const DAY = 86400000
const at = (d: number) => new Date(Date.now() - d * DAY).toISOString()
let seq = 0
const f = (name: string, kind: FileKind, size: number, ago: number, extra: Partial<FileNode> = {}): FileNode => ({ id: `f${++seq}`, name, type: 'file', kind, size, mtime: at(ago), ...extra })
const dir = (name: string, ago: number, children: FileNode[]): FileNode => ({ id: `d${++seq}`, name, type: 'folder', mtime: at(ago), children })

export const fileRoot: FileNode = dir('全部文件', 1, [
  dir('01 投标', 30, [
    dir('01 筛选报名', 40, [f('报名资料.docx', 'word', 1_240_000, 42), f('初筛结果.xlsx', 'excel', 380_000, 41), f('招标公告.pdf', 'pdf', 2_460_000, 44)]),
    dir('02 编制决策', 32, [f('商务技术文件.docx', 'word', 4_820_000, 33), f('价格文件.xlsx', 'excel', 640_000, 33), f('投标决策会.pptx', 'ppt', 8_900_000, 34)]),
    dir('03 投标确认', 28, [f('开标唱标记录.pdf', 'pdf', 1_120_000, 28), f('现场照片.jpg', 'image', 3_200_000, 28)]),
  ]),
  dir('02 合同', 20, [f('销售合同（盖章版）.pdf', 'pdf', 5_600_000, 22), f('合同评审表.xlsx', 'excel', 210_000, 23), f('变更协议.docx', 'word', 360_000, 12)]),
  dir('03 实施与验收', 6, []),
  f('项目说明.txt', 'text', 2_100, 3, { content: '项目说明\n\n本合同为医疗设备采购及安装调试，交付范围含设备、安装、培训与一年质保。\n验收标准以招标文件技术参数为准；验收合格后 30 日内支付验收款。' }),
  f('交付演示.mp4', 'video', 48_000_000, 5),
  f('培训录音.m4a', 'audio', 12_400_000, 4),
  f('交付物清单.html', 'html', 46_000, 2),
  f('图纸资料.zip', 'archive', 26_800_000, 9),
  f('设备参数.dwg', 'other', 7_300_000, 15),
])

/** 文件夹统计：其下全部文件数与总大小（递归） */
export function folderStats(n: FileNode) {
  const files = countTree(n).files
  const size = (function sum(x: FileNode): number {
    return x.type === 'file' ? (x.size ?? 0) : (x.children ?? []).reduce((s, c) => s + sum(c), 0)
  })(n)
  return { files, size }
}
export function countTree(n: FileNode) {
  let files = 0
  let folders = 0
  ;(function walk(x: FileNode) {
    for (const c of x.children ?? []) {
      if (c.type === 'folder') (folders++, walk(c))
      else files++
    }
  })(n)
  return { files, folders }
}
/** 文件夹在前、文件在后；各自按名称升序 */
export const sortNodes = (list: FileNode[]) =>
  [...list].sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name, 'zh-CN', { numeric: true }) : a.type === 'folder' ? -1 : 1))

export function fmtSize(b: number) {
  if (b < 1024) return `${b} B`
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`
  if (b < 1024 * 1024 * 1024) return `${(b / 1024 / 1024).toFixed(1)} MB`
  return `${(b / 1024 / 1024 / 1024).toFixed(1)} GB`
}
const pad = (n: number) => String(n).padStart(2, '0')
export const mmdd = (iso: string) => {
  const t = new Date(iso)
  return `${pad(t.getMonth() + 1)}-${pad(t.getDate())}`
}
export const fullDate = (iso: string) => {
  const t = new Date(iso)
  return `${t.getFullYear()}-${pad(t.getMonth() + 1)}-${pad(t.getDate())} ${pad(t.getHours())}:${pad(t.getMinutes())}`
}
export const KIND_LABEL: Record<FileKind, string> = { word: 'Word', excel: 'Excel', pdf: 'PDF', ppt: 'PPT', html: 'HTML', video: '视频', image: '图片', audio: '音频', archive: '压缩包', text: '文本', other: '文件' }
