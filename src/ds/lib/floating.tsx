import { useEffect, useLayoutEffect, useState, type ReactNode, type RefObject } from 'react'
import { createPortal } from 'react-dom'

/*
 * 浮层定位（本项目追加，待回流 Kaolin，见 docs/DS-TODO.md 第 103 条）。
 * 下拉 / 日期浮层 portal 到 body + fixed 定位：在 Dialog / Drawer 的滚动内容区（overflow: auto）内
 * 不再被裁切，也不再撑出内容区滚动条。方向规则同 usePlacement：默认下方左对齐；
 * 下方放不下且上方放得下 → 向上；右侧放不下 → 右对齐。滚动 / 窗口变化时跟随触发器。
 */
const GAP = 4 // 浮层距触发器 --space-1（同 .combo > .popover）

export function useFloating(open: boolean, anchor: RefObject<HTMLElement | null>, panel: RefObject<HTMLElement | null>, { matchWidth = false } = {}) {
  const [style, setStyle] = useState<React.CSSProperties>({})
  const [up, setUp] = useState(false)
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const a = anchor.current?.getBoundingClientRect()
      const p = panel.current
      if (!a || !p) return
      const vw = document.documentElement.clientWidth
      const vh = window.innerHeight
      const ph = p.offsetHeight
      const pw = Math.max(p.offsetWidth, matchWidth ? a.width : 0)
      const isUp = vh - a.bottom < ph + GAP && a.top > ph + GAP
      const alignRight = a.left + pw > vw && a.right - pw >= 0
      setUp(isUp)
      setStyle({
        top: isUp ? undefined : a.bottom + GAP,
        bottom: isUp ? vh - a.top + GAP : undefined,
        left: alignRight ? undefined : a.left,
        right: alignRight ? vw - a.right : undefined,
        minWidth: matchWidth ? a.width : undefined,
      })
    }
    place()
    window.addEventListener('scroll', place, true)
    window.addEventListener('resize', place)
    return () => {
      window.removeEventListener('scroll', place, true)
      window.removeEventListener('resize', place)
    }
  }, [open, anchor, panel, matchWidth])
  return { style, up }
}

/** 点外部关闭：触发器容器与（portal 出去的）浮层都算内部 */
export function useDismiss(open: boolean, refs: RefObject<HTMLElement | null>[], close: () => void) {
  useEffect(() => {
    if (!open) return
    const on = (e: MouseEvent) => {
      const t = e.target as Node
      if (!refs.some((r) => r.current?.contains(t))) close()
    }
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
    // refs 为稳定的 ref 对象
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, close])
}

export function Floating({ children }: { children: ReactNode }) {
  return createPortal(children, document.body)
}
