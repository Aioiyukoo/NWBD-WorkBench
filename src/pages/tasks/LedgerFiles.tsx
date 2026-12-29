import { useState } from 'react'
import { Button, IconButton } from '../../ds/components/Button'
import { Drawer, useOverlay } from '../../ds/components/Dialog'
import { EmptyState } from '../../ds/components/EmptyState'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { KIND_LABEL, fileRoot, fmtSize, folderStats, fullDate, mmdd, sortNodes, type FileKind, type FileNode } from '../../data/ledgerFiles'

/*
 * 项目文件区：标题行 = 「项目文件」+ 路径面包屑（过长保留首尾）；卡片网格（不做目录树、不套外层容器）。
 * 点击文件夹进入，点击文件打开预览抽屉（Drawer 720）。文件类型图标使用 public/icons 下的 SVG（96×96，装饰性）；卡片为正方形，文字块贴底左对齐。
 */
const KIND_SVG: Record<FileKind, string> = {
  word: 'word',
  excel: 'excel',
  pdf: 'pdf',
  ppt: 'ppt',
  html: 'html',
  video: 'video',
  image: 'image',
  audio: 'audio',
  archive: 'zip',
  text: 'other',
  other: 'other',
}
const iconSrc = (n: FileNode) => `/icons/filetype-${n.type === 'folder' ? 'folder' : KIND_SVG[n.kind ?? 'other']}.svg`

/**
 * 文件更新时间（相对）：< 1 小时「更新于 N 分钟前」；< 24 小时「更新于 N 小时前」；< 7 天「更新于 N 天前」；
 * ≥ 7 天且同年「更新于 MM/DD」；≥ 7 天且跨年「YY/MM/DD」
 */
function updated(iso: string, now = Date.now()) {
  const t = new Date(iso)
  const ms = Math.max(0, now - t.getTime())
  const min = Math.floor(ms / 60000)
  const pad = (v: number) => String(v).padStart(2, '0')
  if (min < 60) return `更新于 ${Math.max(1, min)} 分钟前`
  const h = Math.floor(min / 60)
  if (h < 24) return `更新于 ${h} 小时前`
  const d = Math.floor(h / 24)
  if (d < 7) return `更新于 ${d} 天前`
  const md = `${pad(t.getMonth() + 1)}/${pad(t.getDate())}`
  return t.getFullYear() === new Date(now).getFullYear() ? `更新于 ${md}` : `${pad(t.getFullYear() % 100)}/${md}`
}
/** 副标题：文件夹只显示包含文件数；文件显示更新时间 */
function sub(n: FileNode) {
  return n.type === 'folder' ? `${folderStats(n).files} 个文件` : updated(n.mtime)
}
/** tooltip：名称 + 大小 + 完整修改时间 */
function tip(n: FileNode) {
  const size = n.type === 'folder' ? folderStats(n).size : (n.size ?? 0)
  return `${n.name}\n大小 ${fmtSize(size)}\n修改于 ${fullDate(n.mtime)}`
}

export function LedgerFiles() {
  const toast = useToast()
  const drawer = useOverlay('drawer')
  const [path, setPath] = useState<FileNode[]>([fileRoot])
  const [file, setFile] = useState<FileNode | null>(null)
  const cur = path[path.length - 1]
  const list = sortNodes(cur.children ?? [])
  // 路径过长保留首尾：全部文件 / … / 当前
  const crumbs: (FileNode | null)[] = path.length > 3 ? [path[0], null, path[path.length - 1]] : path
  const download = (n: FileNode) => toast(`已开始下载「${n.name}」`)

  const open = (n: FileNode) => {
    if (n.type === 'folder') setPath((p) => [...p, n])
    else {
      setFile(n)
      drawer.show()
    }
  }

  return (
    <section className="lf" aria-labelledby="lf-title">
      <div className="lf__head">
        <h2 id="lf-title" className="lf__title">
          项目文件
        </h2>
        <nav className="lf__crumbs" aria-label="文件路径">
          {crumbs.map((n, i) => (
            <span key={n ? n.id : 'ellipsis'} className="lf__crumb">
              {i > 0 && <span className="lf__sep">/</span>}
              {!n ? (
                <span className="lf__ellipsis" title={path.slice(1, -1).map((x) => x.name).join(' / ')}>
                  …
                </span>
              ) : n === cur ? (
                <span aria-current="page">{n.name}</span>
              ) : (
                <button type="button" className="lf__crumb-link" onClick={() => setPath((p) => p.slice(0, p.indexOf(n) + 1))}>
                  {n.name}
                </button>
              )}
            </span>
          ))}
        </nav>
      </div>
      {list.length ? (
        <div className="lf__grid">
          {list.map((n) => {
            return (
              <button key={n.id} type="button" className="lf-card" title={tip(n)} onClick={() => open(n)}>
                <span className="lf-card__art">
                  <img className="lf-card__icon" src={iconSrc(n)} alt="" aria-hidden="true" width={96} height={96} />
                </span>
                <span className="lf-card__name">{n.name}</span>
                <span className="lf-card__sub num">{sub(n)}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <EmptyState state="empty" emptyText={path.length > 1 ? '此文件夹为空' : '暂无文件'} />
      )}

      <Drawer
        ctl={drawer}
        size="lg"
        title={
          file && (
            <span className="lf-preview__head">
              <span className="lf-preview__name" title={file.name}>
                {file.name}
              </span>
              <span className="lf-preview__meta num">
                {KIND_LABEL[file.kind ?? 'other']} · {fmtSize(file.size ?? 0)}
              </span>
              <IconButton icon={I.IconDownload} label="下载" onClick={() => download(file)} />
            </span>
          )
        }
      >
        {file && <Preview file={file} onDownload={() => download(file)} />}
      </Drawer>
    </section>
  )
}

/** 预览：图片居中 contain、PDF 内嵌、文本正文；其他类型给空态 + 下载 */
function Preview({ file, onDownload }: { file: FileNode; onDownload: () => void }) {
  const missing = (
    <div className="lf-preview__empty">
      <EmptyState state="empty" emptyText="演示数据未附带该文件内容，暂无法预览" />
      <Button variant="link" icon={I.IconDownload} onClick={onDownload}>
        下载文件
      </Button>
    </div>
  )
  if (file.kind === 'image') return file.url ? <img className="lf-preview__img" src={file.url} alt={file.name} /> : missing
  if (file.kind === 'pdf') return file.url ? <iframe className="lf-preview__pdf" src={file.url} title={file.name} /> : missing
  if (file.kind === 'text') return <pre className="lf-preview__text">{file.content}</pre>
  return (
    <div className="lf-preview__empty">
      <EmptyState state="empty" emptyText="该类型暂不支持在线预览" />
      <Button variant="link" icon={I.IconDownload} onClick={onDownload}>
        下载文件
      </Button>
    </div>
  )
}
