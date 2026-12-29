import { useLayoutEffect, useState } from 'react'

/** 浮层方向：默认在触发器下方、左对齐；下方放不下且上方放得下时向上展开；右侧放不下时改为右对齐 */
export function usePlacement(open: boolean, anchor: React.RefObject<HTMLElement | null>, panel: React.RefObject<HTMLElement | null>) {
  const [place, setPlace] = useState({ up: false, right: false })
  useLayoutEffect(() => {
    if (!open || !anchor.current || !panel.current) return
    const r = anchor.current.getBoundingClientRect()
    const need = panel.current.offsetHeight + r.height / 4
    const w = panel.current.offsetWidth
    setPlace({ up: window.innerHeight - r.bottom < need && r.top > need, right: r.left + w > document.documentElement.clientWidth && r.right - w >= 0 })
  }, [open, anchor, panel])
  return place
}
