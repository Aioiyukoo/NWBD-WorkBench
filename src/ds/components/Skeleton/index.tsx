import { useEffect, useState } from 'react'
import * as I from '../../lib/icons'

/* ---------------- 延迟阈值 ----------------
 * 0–300ms：不显示任何加载态（idle → pending）
 * 300ms–3s：骨架（skeleton）
 * 3s–10s：骨架 + 进度说明（slow）
 * > 10s：转出错态，提供重试（timeout）
 * 时长以本文件常量为准（tokens.css 不登记对应令牌）。 */
export const LOADING_DELAY = 300

export const LOADING_SLOW = 3000

export const LOADING_TIMEOUT = 10000

export type LoadingPhase = 'idle' | 'pending' | 'skeleton' | 'slow' | 'timeout'

export function useLoadingPhase(loading: boolean): LoadingPhase {
  const [phase, setPhase] = useState<LoadingPhase>('idle')
  useEffect(() => {
    if (!loading) {
      setPhase('idle')
      return
    }
    setPhase('pending')
    const t = [
      setTimeout(() => setPhase('skeleton'), LOADING_DELAY),
      setTimeout(() => setPhase('slow'), LOADING_SLOW),
      setTimeout(() => setPhase('timeout'), LOADING_TIMEOUT),
    ]
    return () => t.forEach(clearTimeout)
  }, [loading])
  return phase
}

/** 是否应显示加载态（过了 300ms 且未超时） */
export const showsLoading = (p: LoadingPhase) => p === 'skeleton' || p === 'slow'

/* ---------------- 骨架 ---------------- */
function Bone({ shape = 'text', w, h, className = '' }: { shape?: 'text' | 'pill' | 'card' | 'circle'; w?: string; h?: string; className?: string }) {
  return <span className={`skeleton skeleton--${shape} ${className}`} style={{ width: w, height: h }} aria-hidden="true" />
}

/** 文本骨架：两行，宽 100% / 60% */
export function SkeletonText({ lines = 2 }: { lines?: number }) {
  return (
    <span className="skeleton-text" aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Bone key={i} w={i === lines - 1 && lines > 1 ? '60%' : '100%'} />
      ))}
    </span>
  )
}

/** 表格骨架：只生成数据行；表头由调用方保持真实表头。rows = 当前可见行数 */
export function SkeletonRows({ rows, cols, check }: { rows: number; cols: number; check?: boolean }) {
  return (
    <>
      {Array.from({ length: rows }, (_, r) => (
        <tr key={r} className="skeleton-row" aria-hidden="true">
          {check && (
            <td className="is-check">
              <Bone w="var(--size-icon)" h="var(--size-icon)" />
            </td>
          )}
          {Array.from({ length: cols }, (_, c) => (
            <td key={c}>{c === 0 ? <SkeletonText /> : <Bone w={`${[56, 40, 64, 72, 48][c % 5]}%`} />}</td>
          ))}
        </tr>
      ))}
    </>
  )
}

export function Skeleton({ variant, rows = 3, height = 220 }: { variant: 'text' | 'card' | 'chart'; rows?: number; height?: number }) {
  if (variant === 'text') return <SkeletonText lines={rows} />
  if (variant === 'card')
    return (
      <div className="skeleton-card" aria-hidden="true">
        <div className="skeleton-card__head">
          <Bone shape="circle" w="var(--avatar-md)" h="var(--avatar-md)" />
          <SkeletonText />
        </div>
        <SkeletonText lines={rows} />
        <div className="skeleton-card__foot">
          <Bone shape="pill" w="var(--space-8)" h="var(--size-control-sm)" />
        </div>
      </div>
    )
  // 图表：标题 + 坐标区柱形，与真实图表同高
  const bars = [0.55, 0.8, 0.45, 0.7, 0.9, 0.6, 0.75, 0.5]
  return (
    <div className="skeleton-chart" style={{ height }} aria-hidden="true">
      {bars.map((b, i) => (
        <Bone key={i} className="skeleton-chart__bar" h={`${b * 100}%`} />
      ))}
    </div>
  )
}

/* ---------------- 指示器 ---------------- */
export function Spinner({ label = '加载中' }: { label?: string }) {
  return (
    <span className="spinner" role="status" aria-label={label}>
      <I.IconLoading />
    </span>
  )
}

/** 进度条：有 value 为确定进度；无 value 为不确定（局部刷新顶部 2px 条） */
export function ProgressBar({ value, thin, label }: { value?: number; thin?: boolean; label?: string }) {
  const indet = value == null
  return (
    <div
      className={`progress ${thin ? 'progress--thin' : ''} ${indet ? 'is-indeterminate' : ''}`}
      role="progressbar"
      aria-label={label ?? '进度'}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={indet ? undefined : Math.round(value)}
    >
      <span className="progress__bar" style={indet ? undefined : { transform: `scaleX(${Math.max(0, Math.min(100, value)) / 100})` }} />
    </div>
  )
}
