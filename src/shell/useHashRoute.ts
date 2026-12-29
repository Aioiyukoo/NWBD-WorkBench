import { useEffect, useState } from 'react'

const read = () => window.location.hash.replace(/^#/, '') || '/'

/** hash 路由：返回当前路径（不含 #）与跳转函数 */
export function useHashRoute() {
  const [path, setPath] = useState(read)
  useEffect(() => {
    const on = () => setPath(read())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])
  const go = (p: string) => {
    if (read() === p) return
    window.location.hash = p
  }
  return { path, go }
}
