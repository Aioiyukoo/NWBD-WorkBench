import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

export function useHashRoute(fallback: string) {
  const read = () => location.hash.replace(/^#\/?/, '') || fallback
  const [route, setRoute] = useState(read)
  useEffect(() => {
    const on = () => setRoute(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  })
  return route
}

export function useClickOutside(ref: RefObject<HTMLElement | null>, onOutside: () => void) {
  useEffect(() => {
    const on = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onOutside()
    }
    document.addEventListener('mousedown', on)
    return () => document.removeEventListener('mousedown', on)
  }, [ref, onOutside])
}

function readMs(name: string, fallback: number) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name)
  return parseFloat(v) || fallback
}

/**
 * 滚动条显隐时序：移入 200ms 后显示；滚动时立即显示；
 * 移出且停止滚动 800ms 后隐藏。时长读取 --scrollbar-delay-in / --scrollbar-delay-out。
 */
export function useScrollbarReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const delayIn = readMs('--scrollbar-delay-in', 200)
    const delayOut = readMs('--scrollbar-delay-out', 800)
    let inside = false
    let tIn = 0
    let tOut = 0
    const show = () => el.setAttribute('data-scrollbar', 'visible')
    const scheduleHide = () => {
      clearTimeout(tOut)
      tOut = window.setTimeout(() => {
        if (!inside) el.removeAttribute('data-scrollbar')
      }, delayOut)
    }
    const enter = () => {
      inside = true
      clearTimeout(tOut)
      tIn = window.setTimeout(show, delayIn)
    }
    const leave = () => {
      inside = false
      clearTimeout(tIn)
      scheduleHide()
    }
    const scroll = () => {
      show()
      if (!inside) scheduleHide()
    }
    el.addEventListener('mouseenter', enter)
    el.addEventListener('mouseleave', leave)
    el.addEventListener('scroll', scroll, { passive: true })
    return () => {
      clearTimeout(tIn)
      clearTimeout(tOut)
      el.removeEventListener('mouseenter', enter)
      el.removeEventListener('mouseleave', leave)
      el.removeEventListener('scroll', scroll)
    }
  }, [])
  return ref
}

/** 主滚动容器是否已滚动：用于顶栏浮出毛玻璃 */
export function useScrolled(threshold = 0) {
  const [scrolled, setScrolled] = useState(false)
  const onScroll = useCallback(
    (e: React.UIEvent<HTMLElement>) => {
      setScrolled(e.currentTarget.scrollTop > threshold)
    },
    [threshold],
  )
  return [scrolled, onScroll] as const
}
