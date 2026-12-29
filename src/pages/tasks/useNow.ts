import { useEffect, useState } from 'react'

/** 当前时间，每分钟刷新一次，用于实时计算剩余时间 */
export function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 60000)
    return () => window.clearInterval(t)
  }, [])
  return now
}
