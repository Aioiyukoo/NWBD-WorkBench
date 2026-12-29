import { useCallback } from 'react'
import { useGlobalNotice, type GlobalNoticeInput } from '../../lib/feedback'

/* 全局提醒：你刚做的事的结果。居中靠上，自动消失（带「撤销」时停留更久），最多同时 2 条。
 * 应用根部包一层 <ToastProvider>（同时提供站内通知与信息气泡层）。 */
export { ToastProvider } from '../../lib/feedback'
export type { GlobalNoticeInput as ToastInput }
/** 完整参数：tone / text / action（仅「撤销」类）/ closable */
export const useToastNotice = useGlobalNotice
/** 简写：成功回执 toast('已保存') */
export function useToast() {
  const notify = useGlobalNotice()
  return useCallback((text: string) => notify({ tone: 'success', text }), [notify])
}
