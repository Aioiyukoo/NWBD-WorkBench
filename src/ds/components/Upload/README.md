# Upload（本项目追加，待回流 Kaolin）

四个变体，统一 `variant`；数量上限、`accept`、`maxSize` 由 props 传入，不写死。不套 `Field` 的 inline 标签：上传框内「图标 + 标题 + 操作指引 + 格式要求」自解释。

| props | 类型 | 说明 |
|---|---|---|
| variant | `'image-single' \| 'image-multiple' \| 'file-single' \| 'file-multiple'` | 必填 |
| accept | `string` | 原生 accept，如 `"image/*"`、`".pdf,.docx"` |
| maxSize | `number`（字节） | 单个上限；超出直接进入失败态并提示「超过 N MB，请删除后重新选择」 |
| max | `number` | 多选上限（single 固定 1；默认 9） |
| disabled | `boolean` | 禁用：上传区置灰，不显示删除 |
| title / hint | `string` | 上传框标题（默认「点击或拖拽上传」）/ 格式说明（默认按 accept、maxSize、max 生成） |
| uploader | `(file, report, signal) => Promise<void>` | 实际上传；`report(0–100)` 汇报进度，`signal` 中止，reject 为失败。不传时为演示上传（约 1.5s；文件名含 `fail` 模拟失败） |
| onChange | `(items: UploadItem[]) => void` | 列表变化回调 |

## 状态矩阵

| 状态 | image-single | image-multiple | file-single | file-multiple |
|---|---|---|---|---|
| idle | 虚线上传框 | 首格虚线方格（＋ + n/max） | 虚线上传框 | 顶部上传框 |
| uploading | 预览区遮罩 + 百分比 + 进度条 | 格内遮罩 + 百分比 + 进度条 | 文件图标区遮罩 + 百分比 + 进度条 | 卡片背景从左到右填充 + 「上传中 n%」 |
| done | 图片 contain 居中、留白 canvas；名称 + 大小 | cover 缩略图 | 文件图标 + 名称 + 大小 | 「已完成」 |
| error | 预览区「上传失败，重试」（danger） | 格内「上传失败，重试」 | 同 image-single | 「上传失败，重试」 |
| disabled | 上传框置灰 | 方格置灰；到上限显示 n/n 并禁用 | 上传框置灰 | 上传框置灰 |

## 交互
- 删除 / 取消：hover 或 focus 时右上角（多文件为行尾）出现 ×，触屏常显；点击立即中止并移除，不确认、不留「已取消」态。
- 不做「更换」：更换 = 先删除再上传。
- 图片：单图点击预览其他位置、多图点击缩略图 → 图片放大层（遮罩 / Esc / 右上 ✕ 关闭；多图左右描边圆箭头与 ←/→ 键切换）。放大层叠在弹窗之上，Esc 只关闭放大层。
- 文件类不做预览；图标取 `public/icons/filetype-*.svg`（按扩展名）。
- 多图一次可选多张；多文件新文件追加到列表尾，容器够宽时多列（最小列宽 `--upload-col-min`）。

```tsx
import { Upload } from './components/Upload'

<Upload variant="image-single" accept="image/*" maxSize={5 * 1024 * 1024} />
<Upload variant="image-multiple" accept="image/*" max={6} />
<Upload variant="file-single" accept=".pdf,.doc,.docx" maxSize={50 * 1024 * 1024} />
<Upload variant="file-multiple" accept=".pdf,.doc,.docx,.zip" max={20} uploader={myUploader} />
```
