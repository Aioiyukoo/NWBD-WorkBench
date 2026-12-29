/* 详情页模板的区块件：标签页、区块、分组字段、关联列表、附件、时间线（只服务详情页模板，不属于 16 个核心组件） */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import * as I from '../../lib/icons'
import { SkeletonText } from '../../components/Skeleton'
import { EmptyState } from '../../components/EmptyState'

/* ================= 标签页（详情页） =================
 * 高 --detail-tab-h、--text-body / Medium、项间 --space-5；选中 primary + 底部 2px 品牌色下划线（scaleX，--duration-emphasized）；未选中 tertiary，hover secondary。 */
export function DetailTabs<T extends string>({ items, value, onChange }: { items: [T, string, number?][]; value: T; onChange: (v: T) => void }) {
  if (items.length < 2 || items.length > 5) console.error('DetailTabs：标签数应为 2–5')
  return (
    <div className="detail-tabs" role="tablist" aria-label="详情分区">
      {items.map(([k, label, count]) => (
        <button key={k} type="button" role="tab" aria-selected={value === k} onClick={() => onChange(k)}>
          {label}
          {count != null && <span className="num detail-tabs__count">{count}</span>}
        </button>
      ))}
    </div>
  )
}

/* ================= 区块外壳：标题 + 状态（加载 / 空 / 出错独立处理） ================= */
export type SectionStatus = 'ready' | 'loading' | 'empty' | 'error'
export function DetailSection({
  title,
  extra,
  status = 'ready',
  skeleton,
  emptyText = '暂无内容',
  onRetry,
  children,
}: {
  /** 省略时不渲染区块头（如概览：字段已有分组标题） */
  title?: string
  extra?: ReactNode
  status?: SectionStatus
  skeleton?: ReactNode
  emptyText?: string
  onRetry?: () => void
  children: ReactNode
}) {
  return (
    <section className="detail-section" aria-busy={status === 'loading' || undefined} aria-label={title}>
      {(title || extra) && (
        <header className="detail-section__head">
          {title && <h2>{title}</h2>}
          {status === 'ready' && extra}
        </header>
      )}
      {status === 'loading' ? skeleton ?? <SkeletonText lines={3} /> : status === 'empty' ? <EmptyState state="empty" emptyText={emptyText} /> : status === 'error' ? <EmptyState state="error" onRetry={onRetry} /> : children}
    </section>
  )
}

/* ================= 概览：字段网格 ================= */
export type FieldValue =
  | { type: 'text'; value?: string }
  | { type: 'longtext'; value?: string }
  | { type: 'amount'; value?: number; unit: string }
  | { type: 'datetime'; value?: string }
  | { type: 'status'; label?: string; tone: string }
  | { type: 'person'; name?: string }
  | { type: 'link'; label?: string; href: string }
  | { type: 'file'; name?: string; size: string }
export interface FieldDef {
  label: string
  v: FieldValue
  /** 敏感字段：字段级权限不足时隐藏 */
  sensitive?: boolean
  /** 占满两列 */
  wide?: boolean
}

const EMPTY = <span className="dv-empty">—</span>

function LongText({ text }: { text: string }) {
  const ref = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [over, setOver] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (el && !open) setOver(el.scrollHeight > el.clientHeight + 1)
  }, [text, open])
  return (
    <div className="dv-long">
      <p ref={ref} className={open ? '' : 'is-clamped'}>
        {text}
      </p>
      {(over || open) && (
        <button type="button" className="btn btn--link dv-long__toggle" onClick={() => setOpen(!open)} aria-expanded={open}>
          {open ? '收起' : '展开'}
        </button>
      )}
    </div>
  )
}

function Truncate({ text }: { text: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const [over, setOver] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (el) setOver(el.scrollWidth > el.clientWidth)
  }, [text])
  return (
    <span ref={ref} className="dv-text" data-tip={over ? text : undefined} tabIndex={over ? 0 : undefined}>
      {text}
    </span>
  )
}

function Value({ v }: { v: FieldValue }) {
  switch (v.type) {
    case 'text':
      return v.value ? <Truncate text={v.value} /> : EMPTY
    case 'longtext':
      return v.value ? <LongText text={v.value} /> : EMPTY
    case 'amount':
      return v.value == null ? (
        EMPTY
      ) : (
        <span className="dv-amount">
          <span className="num">{v.value.toLocaleString('zh-CN')}</span> <span className="dv-unit">{v.unit}</span>
        </span>
      )
    case 'datetime':
      return v.value ? <span className="dv-date num">{v.value}</span> : EMPTY
    case 'status':
      return v.label ? <span className={`badge st-${v.tone}`}>{v.label}</span> : EMPTY
    case 'person':
      return v.name ? (
        <span className="dv-person">
          <span className="avatar avatar--xs" aria-hidden="true">
            {v.name.slice(-1)}
          </span>
          {v.name}
        </span>
      ) : (
        EMPTY
      )
    case 'link':
      return v.label ? (
        <a className="dv-link" href={v.href}>
          {v.label}
        </a>
      ) : (
        EMPTY
      )
    case 'file':
      return v.name ? (
        <span className="dv-file">
          <I.IconFile />
          <span className="dv-file__name">{v.name}</span>
          <span className="dv-file__size num">{v.size}</span>
          <button type="button" className="btn btn--ghost icon-btn icon-btn--row" aria-label={`下载 ${v.name}`} data-tip="下载">
            <I.IconDownload />
          </button>
        </span>
      ) : (
        EMPTY
      )
  }
}

export function DetailMeta({ groups, maskSensitive }: { groups: [string, FieldDef[]][]; maskSensitive?: boolean }) {
  return (
    <div className="detail-meta">
      {groups.map(([title, fields]) => (
        <div key={title} className="detail-meta__group">
          <h3 className="detail-meta__title">{title}</h3>
          <dl className="detail-meta__grid">
            {fields.map((f) => (
                <div key={f.label} className={`detail-field ${f.wide ? 'is-wide' : ''}`}>
                  <dt>{f.label}</dt>
                  <dd>
                    {maskSensitive && f.sensitive ? <span className="dv-masked" aria-label="无权查看">***</span> : <Value v={f.v} />}
                  </dd>
                </div>
            ))}
          </dl>
        </div>
      ))}
      {maskSensitive && (
        <p className="detail-meta__hidden">
          <I.IconLock /> 部分敏感字段按你的权限已隐藏
        </p>
      )}
    </div>
  )
}

/** 字段网格骨架：两列占位 */
export function DetailMetaSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="detail-meta__grid" aria-hidden="true">
      {Array.from({ length: rows * 2 }, (_, i) => (
        <div key={i} className="detail-field">
          <span className="skeleton skeleton--text" style={{ width: '32%' }} />
          <span className="skeleton skeleton--text" style={{ width: `${[72, 56, 64, 48][i % 4]}%`, height: 'var(--space-4)' }} />
        </div>
      ))}
    </div>
  )
}

/* ================= 关联列表 ================= */
export interface ListItem {
  key: string
  title: string
  sub?: string
  href?: string
  right?: ReactNode
}
export const LIST_MAX = 5
export function ListSection({ items, total, onViewAll }: { items: ListItem[]; total?: number; onViewAll?: () => void }) {
  const n = total ?? items.length
  return (
    <>
      <ul className="detail-list">
        {items.slice(0, LIST_MAX).map((it) => (
          <li key={it.key}>
            <div className="detail-list__main">
              {it.href ? (
                <a className="detail-list__title" href={it.href}>
                  {it.title}
                </a>
              ) : (
                <span className="detail-list__title">{it.title}</span>
              )}
              {it.sub && <span className="detail-list__sub">{it.sub}</span>}
            </div>
            {it.right && <div className="detail-list__right">{it.right}</div>}
          </li>
        ))}
      </ul>
      {n > LIST_MAX && (
        <button type="button" className="btn btn--text btn--sm detail-more" onClick={onViewAll}>
          查看全部（共 <span className="num">{n}</span> 条）
        </button>
      )}
    </>
  )
}
export function ListSkeleton({ rows = LIST_MAX }: { rows?: number }) {
  return (
    <ul className="detail-list" aria-hidden="true">
      {Array.from({ length: rows }, (_, i) => (
        <li key={i}>
          <div className="detail-list__main" style={{ width: '60%' }}>
            <SkeletonText />
          </div>
          <span className="skeleton skeleton--text" style={{ width: 'var(--space-8)' }} />
        </li>
      ))}
    </ul>
  )
}

/* ================= 附件 ================= */
export interface Attachment {
  name: string
  size: string
  time: string
  kind: 'pdf' | 'doc' | 'sheet' | 'image'
}
const KIND_ICON = { pdf: I.IconFile, doc: I.IconFile, sheet: I.IconFile, image: I.IconFile }
export function AttachmentList({ files }: { files: Attachment[] }) {
  if (!files.length) return <p className="detail-empty">暂无附件</p>
  return (
    <ul className="attach-list">
      {files.map((f) => {
        const Ico = KIND_ICON[f.kind]
        return (
          <li key={f.name}>
            <span className={`attach-list__icon is-${f.kind}`}>
              <Ico />
            </span>
            <span className="attach-list__name" data-tip={f.name}>
              {f.name}
            </span>
            <span className="attach-list__size num">{f.size}</span>
            <span className="attach-list__time num">{f.time}</span>
            <span className="attach-list__ops">
              <button type="button" className="btn btn--ghost icon-btn icon-btn--row" aria-label={`预览 ${f.name}`} data-tip="预览">
                <I.IconFileSearch />
              </button>
              <button type="button" className="btn btn--ghost icon-btn icon-btn--row" aria-label={`下载 ${f.name}`} data-tip="下载">
                <I.IconDownload />
              </button>
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/* ================= 动态（时间线） ================= */
export interface TimelineItem {
  time: string
  who: string
  action: string
  result?: { label: string; tone: string }
}
export const TIMELINE_MAX = 10
export function Timeline({ items, onViewAll }: { items: TimelineItem[]; onViewAll?: () => void }) {
  return (
    <>
      <ol className="timeline">
        {items.slice(0, TIMELINE_MAX).map((t, i) => (
          <li key={i}>
            <span className="timeline__dot" aria-hidden="true" />
            <time className="timeline__time num">{t.time}</time>
            <p className="timeline__text">
              <b>{t.who}</b> {t.action}
              {t.result && <span className={`status st-${t.result.tone}`}>{t.result.label}</span>}
            </p>
          </li>
        ))}
      </ol>
      {items.length > TIMELINE_MAX && (
        <button type="button" className="btn btn--text btn--sm detail-more" onClick={onViewAll}>
          查看全部（共 <span className="num">{items.length}</span> 条）
        </button>
      )}
    </>
  )
}
