/**
 * 图标：唯一图标库 Lucide（lucide-react）。v2.5 起禁止手绘 SVG 与第二套图标库。
 * - 尺寸只有三档：--size-icon 16 / --size-icon-md 20 / --size-icon-lg 24（由 CSS 决定）。
 * - 线宽统一 --icon-stroke 1.5，不随尺寸变化（.icon 上 vector-effect: non-scaling-stroke）。
 * - 颜色 currentColor；默认 aria-hidden（装饰性）。功能性图标由外层按钮提供 aria-label。
 * 下列导出名沿用旧名，作为 Lucide 图标的语义别名；完整映射表见规范站「图标」章节（ICON_MAP）。
 */
import type { ComponentType, SVGProps } from 'react'
import * as L from 'lucide-react'

type P = SVGProps<SVGSVGElement>
type LucideIcon = ComponentType<P & { size?: number | string; strokeWidth?: number | string }>

const wrap = (Icon: LucideIcon) => {
  const C = ({ className = '', ...p }: P) => <Icon aria-hidden={true} {...p} className={`icon ${className}`.trim()} strokeWidth={1.5} />
  return C
}

/* 导航 */
export const IconHome = wrap(L.LayoutDashboard)
export const IconFolder = wrap(L.FileText)
export const IconUsers = wrap(L.Users)
export const IconChart = wrap(L.ChartColumn)
export const IconSettings = wrap(L.Settings)
export const IconLayers = wrap(L.Layers)
/* 规范站章节 */
export const IconOverview = wrap(L.LayoutGrid)
export const IconColor = wrap(L.Palette)
export const IconType = wrap(L.Type)
export const IconSpace = wrap(L.Space)
export const IconRadius = wrap(L.SquareRoundCorner)
export const IconShadow = wrap(L.Blend)
export const IconMotion = wrap(L.Activity)
export const IconButton = wrap(L.RectangleHorizontal)
export const IconForm = wrap(L.TextCursorInput)
export const IconCard = wrap(L.PanelTop)
export const IconNav = wrap(L.Compass)
export const IconGrid = wrap(L.Columns3)
export const IconCheckDoc = wrap(L.FileCheck)
export const IconShapes = wrap(L.Shapes)
export const IconGradient = wrap(L.SwatchBook)
export const IconOverlay = wrap(L.AppWindow)
export const IconSend = wrap(L.SendHorizontal)
export const IconDetail = wrap(L.PanelsTopLeft)
/* 操作 */
export const IconPlus = wrap(L.Plus)
export const IconEdit = wrap(L.SquarePen)
export const IconTrash = wrap(L.Trash2)
export const IconDownload = wrap(L.Download)
export const IconUpload = wrap(L.Upload)
export const IconFilter = wrap(L.Funnel)
export const IconSort = wrap(L.ArrowUpDown)
export const IconSearch = wrap(L.Search)
export const IconMore = wrap(L.Ellipsis)
export const IconX = wrap(L.X)
export const IconCopy = wrap(L.Copy)
export const IconList = wrap(L.List)
export const IconTiles = wrap(L.Grid2x2)
export const IconRefresh = wrap(L.RefreshCw)
/* 状态 */
export const IconSuccess = wrap(L.CircleCheck)
export const IconWarning = wrap(L.TriangleAlert)
export const IconDanger = wrap(L.CircleX)
export const IconInfo = wrap(L.Info)
export const IconLoading = wrap(L.LoaderCircle)
export const IconDone = wrap(L.CircleCheckBig)
export const IconAlert = wrap(L.CircleAlert)
export const IconLock = wrap(L.Lock)
export const IconInbox = wrap(L.Inbox)
/* 表单 */
export const IconCalendar = wrap(L.Calendar)
export const IconClear = wrap(L.CircleX)
export const IconChevronDown = wrap(L.ChevronDown)
export const IconChevronUp = wrap(L.ChevronUp)
export const IconChevronLeft = wrap(L.ChevronLeft)
export const IconChevronRight = wrap(L.ChevronRight)
export const IconCheck = wrap(L.Check)
export const IconMinus = wrap(L.Minus)
export const IconFile = wrap(L.File)
export const IconFolderOpen = wrap(L.FolderOpen)
export const IconFolderClosed = wrap(L.Folder)
export const IconClock = wrap(L.Clock)
/* 其他 */
export const IconBell = wrap(L.Bell)
export const IconHelp = wrap(L.CircleHelp)
export const IconBack = wrap(L.ArrowLeft)
export const IconExternal = wrap(L.ExternalLink)
export const IconSidebar = wrap(L.PanelLeft)
export const IconSidebarCollapse = wrap(L.PanelLeft)
export const IconSidebarExpand = wrap(L.PanelRight)
export const IconSpark = wrap(L.Sparkle)
/* Agent */
export const IconBot = wrap(L.Bot)
export const IconFileSearch = wrap(L.FileSearch)
export const IconScale = wrap(L.Scale)
export const IconLanguages = wrap(L.Languages)
/* v2.14 */
export const IconZoomIn = wrap(L.ZoomIn)
export const IconZoomOut = wrap(L.ZoomOut)
export const IconFullscreen = wrap(L.Maximize)
export const IconFullscreenExit = wrap(L.Minimize)
export const IconThumbs = wrap(L.PanelLeftOpen)
export const IconTable = wrap(L.Table)
export const IconReview = wrap(L.ClipboardCheck)
export const IconPreviewer = wrap(L.ScanEye)
export const IconFab = wrap(L.MessageCircle)
export const IconLayout = wrap(L.LayoutTemplate)
export const IconSlots = wrap(L.Frame)
export const IconDecision = wrap(L.ListChecks)
export const IconFileX = wrap(L.FileX)
/* 本项目追加（待回流 Kaolin，见 docs/DS-TODO.md 第 87 条）：任务日志导航 */
export const IconLog = wrap(L.ScrollText)
/* 本项目追加（待回流 Kaolin，见 docs/DS-TODO.md 第 99 条）：登录页密码显隐 */
export const IconEye = wrap(L.Eye)
export const IconEyeOff = wrap(L.EyeOff)
/* 本项目追加（待回流 Kaolin，见 docs/DS-TODO.md 第 100 条）：用户菜单退出登录 */
export const IconLogOut = wrap(L.LogOut)
