/* 应用根组件空壳。
 * - 只负责引入样式并用 ToastProvider 包住应用（全局提醒 / 站内通知 / 信息气泡依赖它）。
 * - pages/ 中的 ListPage、DetailPage 是参考模板：不参与运行、不注册路由，复制到业务目录后使用。 */
import './tokens.css'
import './styles/base.css'
import './styles/components.css'
import './styles/pages.css'
import { ToastProvider } from './components/Toast'

export default function App() {
  // 业务页面放在 ToastProvider 内；空壳阶段不渲染任何页面
  return <ToastProvider>{null}</ToastProvider>
}
