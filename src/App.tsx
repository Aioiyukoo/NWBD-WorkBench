import './shell/shell.css'
import { BizShell } from './shell/BizShell'
import { useHashRoute } from './shell/useHashRoute'
import { LoginPage } from './pages/login/LoginPage'

/* 路由分流：#/login 与空路由（默认入口）为独立全屏登录页，不进入应用外壳；其余交给 BizShell */
export default function App() {
  const { path } = useHashRoute()
  if (path === '/' || path === '/login') return <LoginPage />
  return <BizShell />
}
