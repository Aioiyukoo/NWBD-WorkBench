/**
 * 业务侧图标补充：ds 的 lib/icons.tsx 未导出的 Lucide 图标在此包装（不改 src/ds/）。
 * 包装方式与 ds 一致：.icon 类、线宽 1.5、默认 aria-hidden。待回补 ds 后删除。
 */
import type { SVGProps } from 'react'
import { Blocks } from 'lucide-react'

type P = SVGProps<SVGSVGElement>

export const IconBlocks = ({ className = '', ...p }: P) => <Blocks aria-hidden={true} {...p} className={`icon ${className}`.trim()} strokeWidth={1.5} />

import { Pin } from 'lucide-react'
/** 冻结列 pin（合同台账表头） */
export const IconPin = ({ className = '', ...p }: P) => <Pin aria-hidden={true} {...p} className={`icon ${className}`.trim()} strokeWidth={1.5} />


import { Activity } from 'lucide-react'
/** 执行监控（研发部 · 我的待办） */
export const IconActivity = ({ className = '', ...p }: P) => <Activity aria-hidden={true} {...p} className={`icon ${className}`.trim()} strokeWidth={1.5} />

import { AlarmClock, BatteryLow, CircleCheckBig, Gauge, ListChecks, Network, TriangleAlert } from 'lucide-react'
/** 资源视图 KPI 卡图标 */
const kpi = (C: typeof Gauge) => ({ className = '', ...p }: P) => <C aria-hidden={true} {...p} className={`icon ${className}`.trim()} strokeWidth={1.5} />
export const IconNetwork = kpi(Network)
export const IconListChecks = kpi(ListChecks)
export const IconAlarmClock = kpi(AlarmClock)
export const IconCircleCheckBig = kpi(CircleCheckBig)
export const IconGauge = kpi(Gauge)
export const IconTriangleAlert = kpi(TriangleAlert)
export const IconBatteryLow = kpi(BatteryLow)

import { CircleAlert } from 'lucide-react'
export const IconCircleAlert = kpi(CircleAlert)

import { Inbox, LayoutList, LoaderCircle } from 'lucide-react'
/** 我的任务 KPI 卡图标 */
export const IconLayoutList = kpi(LayoutList)
export const IconInbox = kpi(Inbox)
export const IconLoaderCircle = kpi(LoaderCircle)

import { ArrowRight } from 'lucide-react'
/** 看项目 → */
export const IconArrowRight = kpi(ArrowRight)
