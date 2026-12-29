import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import * as I from '../../lib/icons'

/*
 * Upload 四变体（本项目追加，待回流 Kaolin，见 docs/DS-TODO.md 第 93 条）。
 * variant：image-single / image-multiple / file-single / file-multiple；数量上限、accept、maxSize 由 props 传入。
 * 状态：idle / uploading（0–100）/ done / error / disabled。取消或删除立即中止并移除，不确认、不留「已取消」态；
 * 不做「更换」（先删除再上传）；文件类不做预览，图标用 public/icons/filetype-*。不套 FormField inline 标签。
 */
export type UploadVariant = 'image-single' | 'image-multiple' | 'file-single' | 'file-multiple'
export type UploadStatus = 'uploading' | 'done' | 'error'
export interface UploadItem {
  id: string
  name: string
  size: number
  url?: string // 图片预览（objectURL）
  progress: number
  status: UploadStatus
  message?: string // 失败原因（默认「上传失败，重试」）
  file?: File
}
/** 上传函数：调用 report(0–100) 汇报进度；signal 中止时应停止；reject 视为失败 */
export type Uploader = (file: File, report: (p: number) => void, signal: AbortSignal) => Promise<void>

/** 演示上传：约 1.5s 完成；文件名含 fail 时在 60% 处模拟失败（未传 uploader 时使用） */
const demoUploader: Uploader = (file, report, signal) =>
  new Promise((resolve, reject) => {
    let p = 0
    const t = window.setInterval(() => {
      if (signal.aborted) return (window.clearInterval(t), reject(new DOMException('aborted', 'AbortError')))
      p = Math.min(100, p + 8 + Math.random() * 10)
      if (/fail/i.test(file.name) && p >= 60) return (window.clearInterval(t), reject(new Error('demo fail')))
      report(Math.round(p))
      if (p >= 100) (window.clearInterval(t), resolve())
    }, 120)
  })

export const formatSize = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
const EXT_ICON: [RegExp, string][] = [
  [/\.(pdf)$/i, 'pdf'],
  [/\.(docx?|wps|rtf)$/i, 'word'],
  [/\.(xlsx?|csv|et)$/i, 'excel'],
  [/\.(pptx?|dps)$/i, 'ppt'],
  [/\.(zip|rar|7z|tar|gz)$/i, 'zip'],
  [/\.(png|jpe?g|gif|webp|bmp|svg)$/i, 'image'],
  [/\.(mp3|wav|aac|flac|m4a)$/i, 'audio'],
  [/\.(mp4|mov|avi|mkv|webm)$/i, 'video'],
  [/\.(html?)$/i, 'html'],
]
export const fileIcon = (name: string) => `/icons/filetype-${EXT_ICON.find(([r]) => r.test(name))?.[1] ?? 'other'}.svg`

let seq = 0
function useUploads({ uploader = demoUploader, maxSize, max, onChange }: { uploader?: Uploader; maxSize?: number; max: number; onChange?: (items: UploadItem[]) => void }) {
  const [items, setItems] = useState<UploadItem[]>([])
  const ctrls = useRef(new Map<string, AbortController>())
  const patch = useCallback((id: string, f: Partial<UploadItem>) => setItems((l) => l.map((x) => (x.id === id ? { ...x, ...f } : x))), [])
  useEffect(() => onChange?.(items), [items]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => ctrls.current.forEach((c) => c.abort()), [])
  const run = (it: UploadItem) => {
    if (!it.file) return
    const ctrl = new AbortController()
    ctrls.current.set(it.id, ctrl)
    patch(it.id, { status: 'uploading', progress: 0, message: undefined })
    uploader(it.file, (p) => !ctrl.signal.aborted && patch(it.id, { progress: p }), ctrl.signal)
      .then(() => !ctrl.signal.aborted && patch(it.id, { status: 'done', progress: 100 }))
      .catch(() => !ctrl.signal.aborted && patch(it.id, { status: 'error' }))
      .finally(() => ctrls.current.get(it.id) === ctrl && ctrls.current.delete(it.id))
  }
  // 更新函数保持纯净（StrictMode 会重复调用）：先基于当前列表算出新项，再写入并启动上传
  const latest = useRef(items)
  latest.current = items
  const add = (files: File[], image: boolean) => {
    const cur = latest.current
    const room = max === 1 ? 1 : Math.max(0, max - cur.length)
    const next = files.slice(0, room).map((file): UploadItem => {
      const over = maxSize !== undefined && file.size > maxSize
      return {
        id: `up-${++seq}`,
        name: file.name,
        size: file.size,
        url: image ? URL.createObjectURL(file) : undefined,
        progress: 0,
        status: over ? 'error' : 'uploading',
        message: over ? `超过 ${formatSize(maxSize!)}，请删除后重新选择` : undefined,
        file: over ? undefined : file,
      }
    })
    if (!next.length) return
    latest.current = max === 1 ? next : [...cur, ...next]
    setItems(latest.current)
    next.filter((x) => x.file).forEach(run)
  }
  const remove = (id: string) => {
    ctrls.current.get(id)?.abort()
    ctrls.current.delete(id)
    setItems((l) => {
      const it = l.find((x) => x.id === id)
      if (it?.url) URL.revokeObjectURL(it.url)
      return l.filter((x) => x.id !== id)
    })
  }
  const retry = (id: string) => {
    const it = items.find((x) => x.id === id)
    if (it?.file) run(it)
  }
  return { items, add, remove, retry }
}

/* ---------------- 子部件 ---------------- */
function RemoveBtn({ name, uploading, onClick }: { name: string; uploading: boolean; onClick: () => void }) {
  const label = uploading ? `取消上传 ${name}` : `删除 ${name}`
  return (
    <button
      type="button"
      className="upload__remove"
      aria-label={label}
      data-tip={uploading ? '取消上传' : '删除'}
      onClick={(e) => {
        e.stopPropagation()
        onClick()
      }}
    >
      <I.IconX />
    </button>
  )
}
function Progress({ value }: { value: number }) {
  return (
    <span className="upload__progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      <span style={{ width: `${value}%` }} />
    </span>
  )
}
function Retry({ item, onRetry }: { item: UploadItem; onRetry: () => void }) {
  return item.file ? (
    <button
      type="button"
      className="upload__retry"
      onClick={(e) => {
        e.stopPropagation()
        onRetry()
      }}
    >
      <I.IconRefresh aria-hidden="true" />
      上传失败，重试
    </button>
  ) : (
    <span className="upload__retry is-static">{item.message}</span>
  )
}

/* ---------------- 图片放大（独立层，叠在弹窗之上；遮罩 / Esc / ✕ 关闭；多图 ←/→ 切换） ---------------- */
function Lightbox({ items, index, onIndex, onClose }: { items: UploadItem[]; index: number; onIndex: (i: number) => void; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null)
  const multi = items.length > 1
  const go = (d: number) => onIndex((index + d + items.length) % items.length)
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    close.current?.focus()
    // window 捕获阶段拦截：Esc 只关闭放大层，不连带关闭下层弹窗
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') (e.preventDefault(), e.stopImmediatePropagation(), onClose())
      else if (multi && e.key === 'ArrowRight') (e.preventDefault(), e.stopImmediatePropagation(), go(1))
      else if (multi && e.key === 'ArrowLeft') (e.preventDefault(), e.stopImmediatePropagation(), go(-1))
    }
    window.addEventListener('keydown', onKey, true)
    return () => (window.removeEventListener('keydown', onKey, true), prev?.focus?.())
  })
  const it = items[index]
  if (!it) return null
  return createPortal(
    <div className="lightbox" role="dialog" aria-modal="true" aria-label={`图片预览：${it.name}`} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <button ref={close} type="button" className="lightbox__close" aria-label="关闭预览" onClick={onClose}>
        <I.IconX />
      </button>
      {multi && (
        <button type="button" className="lightbox__nav lightbox__nav--prev" aria-label="上一张" onClick={() => go(-1)}>
          <I.IconChevronLeft />
        </button>
      )}
      <figure className="lightbox__figure">
        <img src={it.url} alt={it.name} />
        <figcaption className="lightbox__cap">
          {it.name}
          {multi && (
            <span className="num">
              {' '}
              · {index + 1} / {items.length}
            </span>
          )}
        </figcaption>
      </figure>
      {multi && (
        <button type="button" className="lightbox__nav lightbox__nav--next" aria-label="下一张" onClick={() => go(1)}>
          <I.IconChevronRight />
        </button>
      )}
    </div>,
    document.body,
  )
}

/* ---------------- 组件 ---------------- */
export function Upload({
  variant,
  accept,
  maxSize,
  max,
  disabled,
  title,
  hint,
  uploader,
  onChange,
}: {
  variant: UploadVariant
  /** 原生 accept，如 "image/*" 或 ".pdf,.docx" */
  accept?: string
  /** 单个文件上限（字节） */
  maxSize?: number
  /** 多选上限；single 变体固定为 1 */
  max?: number
  disabled?: boolean
  /** 上传框标题，默认「点击或拖拽上传」 */
  title?: string
  /** 格式与大小说明，默认按 accept / maxSize 生成 */
  hint?: string
  uploader?: Uploader
  onChange?: (items: UploadItem[]) => void
}) {
  const image = variant.startsWith('image')
  const multiple = variant.endsWith('multiple')
  const cap = multiple ? max ?? 9 : 1
  const { items, add, remove, retry } = useUploads({ uploader, maxSize, max: cap, onChange })
  const input = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  const [lb, setLb] = useState<number | null>(null)
  const full = items.length >= cap
  const off = disabled || (multiple && full)
  const fmt = hint ?? [accept ? accept.replace(/image\/\*/g, '图片').replace(/,/g, ' / ').toUpperCase() : '', maxSize ? `单个 ≤ ${formatSize(maxSize)}` : '', multiple ? `最多 ${cap} 个` : ''].filter(Boolean).join(' · ')
  const pick = () => !off && input.current?.click()
  const onFiles = (list: FileList | null) => list && list.length && add([...list], image)
  const drop = {
    onDragOver: (e: React.DragEvent) => (e.preventDefault(), !off && setDrag(true)),
    onDragLeave: () => setDrag(false),
    onDrop: (e: React.DragEvent) => (e.preventDefault(), setDrag(false), !off && onFiles(e.dataTransfer.files)),
  }
  const fileInput = <input ref={input} type="file" hidden accept={accept} multiple={multiple} disabled={off} onChange={(e) => (onFiles(e.target.files), (e.target.value = ''))} />
  const zone = (compact?: boolean) => (
    <div
      className={`upload__zone ${compact ? 'upload__zone--bar' : ''} ${drag ? 'is-drag' : ''} ${off ? 'is-disabled' : ''}`}
      role="button"
      tabIndex={off ? -1 : 0}
      aria-disabled={off || undefined}
      onClick={pick}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pick())}
      {...drop}
    >
      <span className="upload__icon" aria-hidden="true">
        <I.IconUpload />
      </span>
      <span className="upload__title">{title ?? '点击或拖拽上传'}</span>
      {fmt && <span className="upload__hint num">{fmt}</span>}
    </div>
  )
  const images = items.filter((x) => x.url && x.status === 'done')
  const openLb = (it: UploadItem) => it.status === 'done' && setLb(images.findIndex((x) => x.id === it.id))

  /* ---- 单图 / 单文件 ---- */
  if (!multiple) {
    const it = items[0]
    return (
      <div className={`upload upload--${variant} ${disabled ? 'is-disabled' : ''}`}>
        {fileInput}
        {!it ? (
          <div className="upload__single">{zone()}</div>
        ) : (
          <div className={`upload__single upload__card is-${it.status}`}>
            {image ? (
              <button type="button" className="upload__preview" aria-label={`放大查看 ${it.name}`} onClick={() => openLb(it)} disabled={it.status !== 'done'}>
                <img src={it.url} alt="" />
              </button>
            ) : (
              <span className="upload__fileface">
                <img src={fileIcon(it.name)} alt="" width={40} height={40} />
              </span>
            )}
            {it.status === 'uploading' && (
              <span className="upload__mask">
                <span className="upload__pct num">{it.progress}%</span>
                <Progress value={it.progress} />
              </span>
            )}
            {it.status === 'error' && (
              <span className="upload__mask is-error">
                <Retry item={it} onRetry={() => retry(it.id)} />
              </span>
            )}
            <span className="upload__meta">
              <span className="upload__name" title={it.name}>
                {it.name}
              </span>
              <span className="upload__size num">{formatSize(it.size)}</span>
            </span>
            {!disabled && <RemoveBtn name={it.name} uploading={it.status === 'uploading'} onClick={() => remove(it.id)} />}
          </div>
        )}
        {lb !== null && <Lightbox items={images} index={lb} onIndex={setLb} onClose={() => setLb(null)} />}
      </div>
    )
  }

  /* ---- 多图：上传方格始终第一位 ---- */
  if (image)
    return (
      <div className={`upload upload--image-multiple ${disabled ? 'is-disabled' : ''}`}>
        {fileInput}
        <ul className="upload__grid">
          <li>
            <button type="button" className={`upload__add ${drag ? 'is-drag' : ''}`} disabled={off} aria-label={`上传图片（已上传 ${items.length} / ${cap}）`} onClick={pick} {...drop}>
              <I.IconPlus aria-hidden="true" />
              <span className="num">
                {items.length}/{cap}
              </span>
            </button>
          </li>
          {items.map((it) => (
            <li key={it.id} className={`upload__thumb is-${it.status}`}>
              <button type="button" className="upload__thumb-hit" aria-label={`放大查看 ${it.name}`} disabled={it.status !== 'done'} onClick={() => openLb(it)}>
                <img src={it.url} alt="" />
              </button>
              {it.status === 'uploading' && (
                <span className="upload__mask">
                  <span className="upload__pct num">{it.progress}%</span>
                  <Progress value={it.progress} />
                </span>
              )}
              {it.status === 'error' && (
                <span className="upload__mask is-error">
                  <Retry item={it} onRetry={() => retry(it.id)} />
                </span>
              )}
              {!disabled && <RemoveBtn name={it.name} uploading={it.status === 'uploading'} onClick={() => remove(it.id)} />}
            </li>
          ))}
        </ul>
        {fmt && <p className="upload__hint num">{fmt}</p>}
        {lb !== null && <Lightbox items={images} index={lb} onIndex={setLb} onClose={() => setLb(null)} />}
      </div>
    )

  /* ---- 多文件：上传框在顶，列表追加在尾；背景填充表示进度 ---- */
  return (
    <div className={`upload upload--file-multiple ${disabled ? 'is-disabled' : ''}`}>
      {fileInput}
      {zone(true)}
      {items.length > 0 && (
        <ul className="upload__list">
          {items.map((it) => (
            <li key={it.id} className={`upload__file is-${it.status}`}>
              <span className="upload__fill" style={{ width: `${it.status === 'done' ? 0 : it.progress}%` }} aria-hidden="true" />
              <img className="upload__ficon" src={fileIcon(it.name)} alt="" width={32} height={32} />
              <span className="upload__ftext">
                <span className="upload__name" title={it.name}>
                  {it.name}
                </span>
                <span className="upload__fmeta">
                  <span className="num">{formatSize(it.size)}</span>
                  {it.status === 'uploading' && <span className="num">上传中 {it.progress}%</span>}
                  {it.status === 'done' && <span className="upload__ok">已完成</span>}
                  {it.status === 'error' && <Retry item={it} onRetry={() => retry(it.id)} />}
                </span>
              </span>
              {!disabled && <RemoveBtn name={it.name} uploading={it.status === 'uploading'} onClick={() => remove(it.id)} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
