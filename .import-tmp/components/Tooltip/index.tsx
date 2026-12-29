/* 信息气泡：只放文本、不可交互。两种用法：
 * 1. 任意元素加 data-tip="说明"（推荐；由 <ToastProvider> 内的 TooltipLayer 统一渲染）
 * 2. <Tooltip content="说明"><button>…</button></Tooltip> */
export { Tooltip, TooltipLayer } from '../../lib/feedback'
