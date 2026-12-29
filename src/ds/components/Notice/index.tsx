/* 站内通知：别人或系统发生的事。右上角，次要通知自动消失，重要通知（important）需手动关闭；超出 3 条排队。
 * 需要应用根部的 <ToastProvider>。 */
export { useInAppNotice as useNotice, type InAppNoticeInput as NoticeInput } from '../../lib/feedback'
