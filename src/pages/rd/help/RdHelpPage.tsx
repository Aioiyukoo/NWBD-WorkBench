import { useMemo, useRef, useState } from 'react'
import { Button } from '../../../ds/components/Button'
import { FormDialog, useOverlay } from '../../../ds/components/Dialog'
import { EmptyState } from '../../../ds/components/EmptyState'
import { Field, InlineForm, TextInput } from '../../../ds/components/Input'
import { Select } from '../../../ds/components/Select'
import { Tag } from '../../../ds/components/Tag'
import { TextArea } from '../../../ds/components/Textarea'
import { useToast } from '../../../ds/components/Toast'
import { TbTabs } from '../../../ds/pages/shell/TopBar'
import * as I from '../../../ds/lib/icons'
import { rdProjects } from '../../../data/rdProjects'
import { rdTasks } from '../../../data/rdTasks'
import '../../tasks/tasks.css'
import '../../help/help.css'
import './rd-help.css'

/* 研发部 · 我要帮助（一级页 #/rd/help）：顶栏选项卡 + 操作区 + 工单卡片列表 + 上报困难弹窗 */
export type RdHelpTab = 'report' | 'mine' | 'archived'
const TABS: [RdHelpTab, string][] = [
  ['report', '我要上报'],
  ['mine', '我处理的'],
  ['archived', '已归档'],
]
export function RdHelpTabs({ value, onChange }: { value: RdHelpTab; onChange: (t: RdHelpTab) => void }) {
  return (
    <div className="tasks-tabs">
      <TbTabs items={TABS} value={value} onChange={onChange} label="帮助分区" />
    </div>
  )
}

type Level = '高' | '中' | '低'
type Ticket = {
  id: string
  tab: RdHelpTab
  project: string
  task?: string
  title: string
  level?: Level
  detail?: string
  reply?: { who: string; at: string; text: string }
}
const LEVELS: Level[] = ['高', '中', '低']
const LEVEL_TONE = { 高: 'danger', 中: 'warning', 低: 'neutral' } as const
const projectNames = rdProjects.map((p) => p.name)

const SEED: Ticket[] = [
  { id: 't1', tab: 'report', project: projectNames[0], task: rdTasks[0]?.title, title: '硬件采购周期超出计划', level: '高', detail: '核心板供应商交期延长至 8 周，影响联调节点，需协调替代料或调整里程碑。', reply: { who: '周敏', at: '2026-11-09 10:02', text: '已联系采购部确认替代料，预计两日内给出结论，请先按原计划准备测试环境。' } },
  { id: 't2', tab: 'report', project: projectNames[1] ?? projectNames[0], title: '需求评审意见未闭环', level: '中', detail: '客户对接口文档提出 6 条意见，其中 2 条涉及范围变更，需要项目经理确认。' },
  { id: 't3', tab: 'mine', project: projectNames[2] ?? projectNames[0], task: rdTasks[1]?.title, title: '测试环境账号申请', level: '低', detail: '新成员需要测试服务器只读权限。' },
  { id: 't4', tab: 'archived', project: projectNames[0], title: '开发板驱动兼容问题', level: '中', detail: '已更换驱动版本并通过回归验证。', reply: { who: '陈静', at: '2026-10-28 16:20', text: '驱动已升级，问题关闭。' } },
]

type Form = { project: string; task: string; title: string; level: string; detail: string }
const EMPTY: Form = { project: '', task: '', title: '', level: '', detail: '' }

export function RdHelpPage({ tab }: { tab: RdHelpTab }) {
  const toast = useToast()
  const [list, setList] = useState<Ticket[]>(SEED)
  const [q, setQ] = useState('')
  const dlg = useOverlay()
  const [f, setF] = useState<Form>(EMPTY)
  const [err, setErr] = useState<Partial<Record<'project' | 'title', string>>>({})
  const body = useRef<HTMLDivElement>(null)
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }))
    if (k === 'project' || k === 'title') setErr((x) => ({ ...x, [k]: undefined }))
  }
  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase()
    return list.filter((t) => t.tab === tab && (!kw || [t.project, t.title, t.task ?? '', t.detail ?? ''].some((s) => s.toLowerCase().includes(kw))))
  }, [list, tab, q])
  const taskOptions = useMemo(() => {
    const names = rdTasks.filter((t) => !f.project || t.project === f.project).map((t) => t.title)
    return ['', ...Array.from(new Set(names))]
  }, [f.project])

  const open = () => {
    setF(EMPTY)
    setErr({})
    dlg.show()
  }
  const submit = async () => {
    const e: typeof err = {}
    if (!f.project) e.project = '请选择项目'
    if (!f.title.trim()) e.title = '请填写标题'
    setErr(e)
    if (Object.keys(e).length) {
      requestAnimationFrame(() => body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return false
    }
    setList((l) => [{ id: `t${Date.now()}`, tab: 'report', project: f.project, task: f.task || undefined, title: f.title.trim(), level: (f.level || undefined) as Level | undefined, detail: f.detail.trim() || undefined }, ...l])
    toast('已上报困难')
    return true
  }

  return (
    <div className="rdh">
      <div className="bidding__bar">
        <div className="bidding__search">
          <TextInput icon={<I.IconSearch />} placeholder="搜索项目 / 标题" aria-label="搜索项目 / 标题" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Button variant="primary" icon={I.IconPlus} onClick={open} className="rdh-report-btn">
          上报困难
        </Button>
      </div>

      {rows.length === 0 ? (
        <div className="filter-empty">
          <EmptyState state="empty" emptyText="暂无工单" />
        </div>
      ) : (
        <ul className="hp-list">
          {rows.map((t) => (
            <li key={t.id} className="hp-card rdh-card">
              <div className="rdh-card__top">
                <span className="rdh-card__project">{t.project}</span>
                {t.task && <span className="rdh-card__task">关联任务：{t.task}</span>}
                {t.level && <span className="rdh-card__level"><Tag>{t.level}级</Tag></span>}
              </div>
              <div className="rdh-card__body">
                <p className="rdh-card__title">{t.title}</p>
                {t.detail && <p className="rdh-card__detail">{t.detail}</p>}
              </div>
              {t.reply && (
                <div className="hp-reply">
                  <span className="hp-reply__who">
                    {t.reply.who} · {t.reply.at}
                  </span>
                  <p className="hp-reply__text">{t.reply.text}</p>
                </div>
              )}
              <div className="hp-req__ops">
                <Button variant="link" onClick={() => toast('详情待建设')}>
                  查看详情
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <FormDialog ctl={dlg} size="md" dirty={!!(f.project || f.task || f.title || f.level || f.detail)} title="上报困难" submitText="上报" onSubmit={submit}>
        {() => (
          <div ref={body}>
            <InlineForm>
              <Field labelPlacement="inline" label="项目" required htmlFor="rdh-project" error={err.project}>
                <Select
                  id="rdh-project"
                  options={['', ...projectNames]}
                  value={f.project}
                  error={!!err.project}
                  aria-label="项目"
                  placeholder="请选择项目"
                  onChange={(e) => setF((x) => ({ ...x, project: e.target.value, task: '' }))}
                />
              </Field>
              <Field labelPlacement="inline" label="关联任务" htmlFor="rdh-task">
                <Select id="rdh-task" options={taskOptions} value={f.task} aria-label="关联任务" placeholder="请选择任务" onChange={(e) => set('task', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="标题" required htmlFor="rdh-title" error={err.title}>
                <TextInput id="rdh-title" value={f.title} error={!!err.title} placeholder="请输入标题" onChange={(e) => set('title', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="级别" htmlFor="rdh-level">
                <Select id="rdh-level" options={['', ...LEVELS]} value={f.level} aria-label="级别" placeholder="请选择级别" onChange={(e) => set('level', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="详细情况" htmlFor="rdh-detail">
                <TextArea id="rdh-detail" rows={4} value={f.detail} placeholder="请描述遇到的困难" onChange={(e) => set('detail', e.target.value)} />
              </Field>
            </InlineForm>
          </div>
        )}
      </FormDialog>
    </div>
  )
}
