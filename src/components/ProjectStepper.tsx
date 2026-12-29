import type { ReactNode } from 'react'
import './stepper.css'
import * as I from '../ds/lib/icons'
import { STATUS_LABEL, STATUS_TONE, md, type Project, type StageKey, type StageStatus } from '../data/tasks'

/*
 * Stepper：业务侧节点条（投标卡片 / 合同卡片共用）。
 * ds 目前的 Stepper 规格只有「序号 + 名称 + 连线」，没有「节点状态（五种 tone）」与「第二行文案」，
 * 本次先在业务侧实现，后续回补到 ds。颜色全部经 ds 的 st-{tone} 语义映射（见 src/components/stepper.css），不新增颜色值。
 * variant：dot = 状态点 + 名称同行；compact = 左圆右文紧凑式（卡片）。
 * 传 onNode 时节点为可点击按钮；不传时为静态节点（无 hover、无手型、不可聚焦）。
 */
export interface StepItem {
  key: string
  name: string
  status: StageStatus
  /** 第二行文案；缺省为状态词 */
  meta?: ReactNode
  current?: boolean
}

export function Stepper({ steps, onNode, variant = 'dot', label = '流程节点' }: { steps: StepItem[]; onNode?: (key: string) => void; variant?: 'dot' | 'compact'; label?: string }) {
  return (
    <ol className={`pstep pstep--${variant} ${onNode ? '' : 'is-static'}`} aria-label={label}>
      {steps.map((s, i) => {
        const tone = STATUS_TONE[s.status]
        const cls = `pstep__node pstep--${s.status} st-${tone} ${s.current ? 'is-current' : ''}`
        const inner = (
          <>
            {variant === 'compact' && (
              <span className="pstep__dot" aria-hidden="true">
                {s.status === 'done' ? <I.IconCheck /> : <span className="num">{i + 1}</span>}
              </span>
            )}
            <span className="pstep__text">
              <span className="pstep__name">
                {variant === 'dot' && <span className="pstep__dot" aria-hidden="true" />}
                {s.name}
              </span>
              <span className="pstep__meta">{s.meta ?? <span className="pstep__status">{STATUS_LABEL[s.status]}</span>}</span>
            </span>
          </>
        )
        return (
          <li key={s.key} className={`pstep__item ${s.status === 'done' ? 'is-passed' : ''}`}>
            {onNode ? (
              <button
                type="button"
                className={cls}
                aria-label={`${s.name}，${STATUS_LABEL[s.status]}，进入阶段工作台`}
                onClick={(e) => {
                  e.stopPropagation()
                  onNode(s.key)
                }}
                onKeyDown={(e) => e.stopPropagation()}
              >
                {inner}
              </button>
            ) : (
              <span className={cls}>{inner}</span>
            )}
            {i < steps.length - 1 && <span className="pstep__line" aria-hidden="true" />}
          </li>
        )
      })}
    </ol>
  )
}

/** 投标项目三阶段：当前阶段第二行带「计划 MM-DD」 */
export function ProjectStepper({ project, onNode, variant = 'dot' }: { project: Project; onNode: (key: StageKey) => void; variant?: 'dot' | 'compact' }) {
  const cur = project.stages.find((s) => s.status !== 'done')?.key
  const steps: StepItem[] = project.stages.map((s) => ({
    key: s.key,
    name: s.name,
    status: s.status,
    current: s.key === cur,
    meta: (
      <>
        <span className="pstep__status">{STATUS_LABEL[s.status]}</span>
        {s.key === cur && (
          <>
            {' · 计划 '}
            <span className="num">{md(s.end)}</span>
          </>
        )}
      </>
    ),
  }))
  return <Stepper steps={steps} variant={variant} onNode={(k) => onNode(k as StageKey)} />
}
