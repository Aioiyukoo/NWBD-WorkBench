import { useEffect, useRef, useState } from 'react'
import * as I from '../../lib/icons'
import { AppShell, type NavGroup } from '../shell/AppShell'
import { TbButton } from '../shell/TopBar'
import { demoNav } from '../shell/demoNav'
import { DetailMeta, DetailMetaSkeleton, DetailSection, DetailTabs, ListSection, ListSkeleton, AttachmentList, Timeline, type SectionStatus } from './parts'
import { AgentFab, AgentPanel } from '../../components/AgentPanel'
import { Badge, Status } from '../../components/Tag'
import { showsLoading, useLoadingPhase } from '../../components/Skeleton'
import { useToast } from '../../components/Toast'
import { detailData, type DetailData } from '../../fixtures/detail'

/* 详情页模板：顶栏（父级面包屑 + 对象名 + 状态徽标 + 主行动「编辑」唯一）+ 标签页 + 分组字段 + 右侧 Agent 面板。
 * 布局 16 + 8：主区 span 16 直接铺在 canvas 上（不套整卡），面板 span 8 为唯一浮起的卡片；
 * 面板收起后主区变为 span 24，右下角出现悬浮球；无底部操作栏。
 * 区块级加载：遵守 300ms 延迟阈值，各区块独立骨架，不整页遮挡。 */

type Tab = 'overview' | 'related' | 'files' | 'activity'

export function DetailPage({
  data = detailData,
  crumbs = [{ label: '列表', href: '#/' }],
  nav = demoNav,
  current = '#/',
  maskSensitive = false,
}: {
  data?: DetailData
  /** 父级路径（不含当前页） */
  crumbs?: { label: string; href: string }[]
  nav?: NavGroup[]
  /** 侧栏高亮项：详情页高亮其所属列表 */
  current?: string
  /** 字段级权限不足时，敏感字段显示 *** */
  maskSensitive?: boolean
}) {
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('overview')
  const [panel, setPanel] = useState(true)
  const [unread, setUnread] = useState(0)
  const panelRef = useRef(panel)
  panelRef.current = panel
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 900) // 示例：模拟首次加载
    return () => clearTimeout(t)
  }, [])
  const phase = useLoadingPhase(loading)
  const status: SectionStatus = showsLoading(phase) ? 'loading' : phase === 'timeout' ? 'error' : 'ready'
  const pending = loading && phase === 'pending' // 300ms 内不显示加载态，也不显示内容

  return (
    <AppShell
      nav={nav}
      current={current}
      crumbs={crumbs}
      title={data.name}
      currentSlot={
        <span className="detail-title">
          <span className="detail-title__name">{data.name}</span>
          <Badge tone={data.status.tone}>{data.status.label}</Badge>
        </span>
      }
      actions={
        <>
          <TbButton primary icon={<I.IconEdit />} onClick={() => toast('进入编辑')}>
            编辑
          </TbButton>
          <TbButton icon={<I.IconMore />} onClick={() => toast('更多操作')}>
            更多
          </TbButton>
        </>
      }
    >
      <div className="g24 detail-page">
        <div className={`detail-main ${panel ? 'span-16' : 'span-24'}`}>
          <DetailTabs
            items={[
              ['overview', '概览'],
              ['related', '关联', data.related.total],
              ['files', '附件', data.files.length],
              ['activity', '动态'],
            ]}
            value={tab}
            onChange={setTab}
          />
          <div className="detail-panes" key={tab} hidden={pending}>
            {tab === 'overview' && (
              <DetailSection status={status} skeleton={<DetailMetaSkeleton />} emptyText="暂无字段信息" onRetry={() => setLoading(false)}>
                <DetailMeta groups={data.groups} maskSensitive={maskSensitive} />
              </DetailSection>
            )}
            {tab === 'related' && (
              <DetailSection title="关联记录" status={status} skeleton={<ListSkeleton />} emptyText="暂无关联记录">
                <ListSection
                  total={data.related.total}
                  onViewAll={() => toast('查看全部关联记录')}
                  items={data.related.items.map((it) => ({
                    key: it.no,
                    title: it.no,
                    sub: it.sub,
                    href: '#/detail',
                    right: (
                      <span className="detail-list__meta">
                        <Status tone={it.tone}>{it.status}</Status>
                        <span className="detail-list__time num">{it.date}</span>
                      </span>
                    ),
                  }))}
                />
              </DetailSection>
            )}
            {tab === 'files' && (
              <DetailSection
                title="附件"
                status={status}
                skeleton={<ListSkeleton rows={4} />}
                extra={
                  <button className="btn btn--text btn--sm" onClick={() => toast('选择文件')}>
                    <I.IconUpload />
                    上传
                  </button>
                }
              >
                <AttachmentList files={data.files} />
              </DetailSection>
            )}
            {tab === 'activity' && (
              <DetailSection title="动态" status={status} skeleton={<ListSkeleton />} emptyText="暂无动态">
                <Timeline items={data.timeline} />
              </DetailSection>
            )}
          </div>
        </div>
        <div className="detail-aside span-8" hidden={!panel}>
          <AgentPanel
            context={data.code}
            objectName={data.name}
            suggestions={data.agent.suggestions}
            intro={data.agent.intro}
            placeholder={data.agent.placeholder}
            respond={data.agent.respond}
            onLocate={() => setTab('related')}
            onCollapse={() => setPanel(false)}
            onAssistantReply={() => !panelRef.current && setUnread((n) => n + 1)}
          />
        </div>
      </div>
      {!panel && <AgentFab unread={unread} onOpen={() => (setPanel(true), setUnread(0))} />}
    </AppShell>
  )
}
