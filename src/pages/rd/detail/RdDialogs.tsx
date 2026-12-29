import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../../ds/components/Button'
import { ConfirmDialog, Dialog, Drawer, FormDialog, type OverlayCtl } from '../../../ds/components/Dialog'
import { DateInput } from '../../../ds/components/DatePicker'
import { EmptyState } from '../../../ds/components/EmptyState'
import { Field, InlineForm, NumberInput, TextInput } from '../../../ds/components/Input'
import { MultiSelect, Select } from '../../../ds/components/Select'
import { Table } from '../../../ds/components/Table'
import { Tag } from '../../../ds/components/Tag'
import { TextArea } from '../../../ds/components/Textarea'
import { useToast } from '../../../ds/components/Toast'
import * as I from '../../../ds/lib/icons'
import { RD_MILESTONES, removeRdProject, type RdProject, type RdStage } from '../../../data/rdProjects'
import {
  CHANGE_SOURCES,
  CHANGE_TYPES,
  DEPT_PEOPLE,
  EXEC_MODES,
  MEMBER_POSTS,
  PRIORITIES,
  RISK_TYPES,
  SKILLS,
  TASK_TYPE_GROUPS,
  getDetail,
  newId,
  update,
  type Member,
  type MemberPost,
} from '../../../data/rdProjectDetail'
import '../../tasks/new-project.css'

/*
 * 研发部 · 项目详情的弹窗 / 抽屉集合。表单沿用研发部「新建项目」的内嵌标签表单（InlineForm + np-row）；
 * FormDialog：必填就地报错并聚焦第一处；成功关闭 + Toast。每次打开重置为当前数据。
 */
type Errs = Record<string, string | undefined>
const focusFirstError = (root: HTMLElement | null) => requestAnimationFrame(() => root?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
const num = (s: string) => (s.trim() === '' ? null : Number(s))
const badNum = (s: string) => s.trim() !== '' && (!/^\d+(\.\d{1,2})?$/.test(s.trim()) || Number(s) < 0)
const str = (n: number | null) => (n == null ? '' : String(n))

/** 每次打开时用 init() 重置表单 */
function useForm<T>(open: boolean, init: () => T) {
  const [f, setF] = useState<T>(init)
  const [err, setErr] = useState<Errs>({})
  useEffect(() => {
    if (open) (setF(init()), setErr({}))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const set = <K extends keyof T>(k: K, v: T[K]) => {
    setF((x) => ({ ...x, [k]: v }))
    if (err[k as string]) setErr((x) => ({ ...x, [k as string]: undefined }))
  }
  return { f, set, err, setErr }
}

/* ================= 1. 下发任务 ================= */
const TASK_TYPES = TASK_TYPE_GROUPS.flatMap((g) => g.options) // ds Select 不支持分组标题：按「日常任务 → 项目任务」顺序平铺

export function IssueTaskDialog({ ctl, p }: { ctl: OverlayCtl; p: RdProject }) {
  const toast = useToast()
  const d = getDetail(p)
  const owners = d.members.filter((m) => m.status === '参与中').map((m) => m.name)
  const body = useRef<HTMLDivElement>(null)
  const { f, set, err, setErr } = useForm(ctl.open, () => ({
    type: '',
    name: '',
    desc: '',
    priority: 'P1',
    mode: '自动执行',
    stage: RD_MILESTONES[0] as string,
    owner: '',
    start: '',
    end: '',
    est: '',
    skills: [] as string[],
  }))
  const submit = async () => {
    const e: Errs = {}
    if (!f.type) e.type = '请选择任务类型'
    if (!f.name.trim()) e.name = '请填写任务名称'
    if (!f.owner) e.owner = '请选择负责人'
    if (f.start && f.end && f.end < f.start) e.end = '计划完成不能早于计划开始，请重新选择'
    if (badNum(f.est)) e.est = '预估工时须为非负数，最多两位小数'
    setErr(e)
    if (Object.values(e).some(Boolean)) return focusFirstError(body.current), false
    update(p, (dd) => {
      const s = dd.stages.find((x) => x.name === f.stage)!
      s.tasks.push({ id: newId('t'), name: f.name.trim(), owner: f.owner, start: f.start || null, end: f.end || null, est: num(f.est), actual: null, status: '未开始' })
      dd.focus = s.name
    })
    toast('已下发任务')
    return true
  }
  return (
    <FormDialog ctl={ctl} size="md" dirty={false} title="下发任务" submitText="下发任务" onSubmit={submit}>
      {() => (
        <div className="rdd-form" ref={body}>
          <InlineForm className="np-form">
            <Field labelPlacement="inline" label="任务类型" required htmlFor="it-type" error={err.type}>
              <Select
                id="it-type"
                options={TASK_TYPES}
                value={f.type}
                placeholder="请选择任务类型"
                error={!!err.type}
                aria-label="任务类型"
                onChange={(e) => {
                  set('type', e.target.value)
                  if (!f.name.trim()) set('name', e.target.value)
                }}
              />
            </Field>
            <Field labelPlacement="inline" label="任务名称" required htmlFor="it-name" error={err.name}>
              <TextInput id="it-name" placeholder="如 后端接口联调" value={f.name} error={!!err.name} onChange={(e) => set('name', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="任务描述" htmlFor="it-desc">
              <TextArea id="it-desc" rows={3} placeholder="背景、输入材料、期望产出" value={f.desc} onChange={(e) => set('desc', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="优先级" htmlFor="it-pri">
                <Select id="it-pri" options={PRIORITIES} value={f.priority} aria-label="优先级" onChange={(e) => set('priority', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="执行方式" htmlFor="it-mode">
                <Select id="it-mode" options={EXEC_MODES} value={f.mode} aria-label="执行方式" onChange={(e) => set('mode', e.target.value)} />
              </Field>
            </div>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="所属阶段" htmlFor="it-stage">
                <Select id="it-stage" options={RD_MILESTONES} value={f.stage} aria-label="所属阶段" onChange={(e) => set('stage', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="负责人" required htmlFor="it-owner" error={err.owner}>
                <Select id="it-owner" options={owners} value={f.owner} placeholder="请选择" error={!!err.owner} aria-label="负责人" onChange={(e) => set('owner', e.target.value)} />
              </Field>
            </div>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="计划开始" htmlFor="it-start">
                <DateInput id="it-start" value={f.start} aria-label="计划开始" onChange={(e) => set('start', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="计划完成" htmlFor="it-end" error={err.end}>
                <DateInput id="it-end" value={f.end} min={f.start || undefined} error={!!err.end} aria-label="计划完成" onChange={(e) => set('end', e.target.value)} />
              </Field>
            </div>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="预估工时" htmlFor="it-est" error={err.est}>
                <NumberInput id="it-est" unit="小时" step="any" value={f.est} error={!!err.est} onChange={(e) => set('est', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="绑定技能" htmlFor="it-skills">
                <MultiSelect id="it-skills" options={SKILLS} value={f.skills} placeholder="不绑定（可多选）" aria-label="绑定技能" onChange={(v) => set('skills', v)} />
              </Field>
            </div>
          </InlineForm>
        </div>
      )}
    </FormDialog>
  )
}

/* ================= 2. 编辑项目信息 ================= */
export function EditInfoDialog({ ctl, p }: { ctl: OverlayCtl; p: RdProject }) {
  const toast = useToast()
  const body = useRef<HTMLDivElement>(null)
  const { f, set, err, setErr } = useForm(ctl.open, () => {
    const d = getDetail(p)
    return { name: p.name, customer: p.customer, amount: str(p.amount), start: d.planStart ?? '', end: d.planEnd ?? '', budget: str(p.budget), labor: str(d.laborBudget), rate: str(d.laborRate), note: d.note }
  })
  const submit = async () => {
    const e: Errs = {}
    if (!f.name.trim()) e.name = '请填写项目名称'
    for (const k of ['amount', 'budget', 'labor', 'rate'] as const) if (badNum(f[k])) e[k] = '须为非负数，最多两位小数'
    if (f.start && f.end && f.end < f.start) e.end = '计划结束不能早于计划开始，请重新选择'
    setErr(e)
    if (Object.values(e).some(Boolean)) return focusFirstError(body.current), false
    update(p, (d, pp) => {
      pp.name = f.name.trim()
      pp.customer = f.customer.trim()
      pp.amount = num(f.amount)
      pp.budget = num(f.budget)
      d.planStart = f.start || null
      d.planEnd = f.end || null
      d.laborBudget = num(f.labor)
      d.laborRate = num(f.rate)
      d.note = f.note.trim()
    })
    toast('已保存项目信息')
    return true
  }
  return (
    <FormDialog ctl={ctl} size="md" dirty={false} title="编辑项目信息" submitText="保存" onSubmit={submit}>
      {() => (
        <div className="rdd-form" ref={body}>
          <InlineForm className="np-form">
            <Field labelPlacement="inline" label="项目名称" required htmlFor="ei-name" error={err.name}>
              <TextInput id="ei-name" value={f.name} error={!!err.name} onChange={(e) => set('name', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="客户" htmlFor="ei-customer">
              <TextInput id="ei-customer" placeholder="选填" value={f.customer} onChange={(e) => set('customer', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="计划开始" htmlFor="ei-start">
                <DateInput id="ei-start" value={f.start} aria-label="计划开始" onChange={(e) => set('start', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="计划结束" htmlFor="ei-end" error={err.end}>
                <DateInput id="ei-end" value={f.end} min={f.start || undefined} error={!!err.end} aria-label="计划结束" onChange={(e) => set('end', e.target.value)} />
              </Field>
            </div>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="合同金额" htmlFor="ei-amount" error={err.amount}>
                <NumberInput id="ei-amount" unit="万元" step="any" value={f.amount} error={!!err.amount} onChange={(e) => set('amount', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="预算" htmlFor="ei-budget" error={err.budget}>
                <NumberInput id="ei-budget" unit="万元" step="any" value={f.budget} error={!!err.budget} onChange={(e) => set('budget', e.target.value)} />
              </Field>
            </div>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="人力预算" htmlFor="ei-labor" error={err.labor}>
                <NumberInput id="ei-labor" unit="万元" step="any" value={f.labor} error={!!err.labor} onChange={(e) => set('labor', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="人力费率" htmlFor="ei-rate" error={err.rate}>
                <NumberInput id="ei-rate" unit="元/工时" step="any" value={f.rate} error={!!err.rate} onChange={(e) => set('rate', e.target.value)} />
              </Field>
            </div>
            <Field labelPlacement="inline" label="备注" htmlFor="ei-note">
              <TextArea id="ei-note" rows={3} value={f.note} onChange={(e) => set('note', e.target.value)} />
            </Field>
          </InlineForm>
        </div>
      )}
    </FormDialog>
  )
}

/* ================= 4. 填写节点计划 ================= */
export function NodePlanDialog({ ctl, p }: { ctl: OverlayCtl; p: RdProject }) {
  const toast = useToast()
  const { f, set } = useForm(ctl.open, () => Object.fromEntries(getDetail(p).stages.map((s) => [s.name, { plan: s.plan ?? '', contract: s.contract ?? '' }])) as Record<RdStage, { plan: string; contract: string }>)
  const rows = getDetail(p).stages
  const submit = async () => {
    update(p, (d) => {
      for (const s of d.stages) {
        if (s.status === '已完成') continue // 已锁定：改动走变更单
        s.plan = f[s.name].plan || null
        s.contract = f[s.name].contract || null
      }
    })
    toast('已保存节点计划')
    return true
  }
  const cell = (s: (typeof rows)[number], k: 'plan' | 'contract', label: string) => (
    <DateInput value={f[s.name]?.[k] ?? ''} disabled={s.status === '已完成'} aria-label={`${s.name} ${label}`} onChange={(e) => set(s.name, { ...f[s.name], [k]: e.target.value })} />
  )
  return (
    <FormDialog ctl={ctl} size="lg" dirty={false} title="填写节点计划" submitText="保存计划" onSubmit={submit}>
      {() => (
        <div className="rdd-plan">
          <p className="rdd-hint">按阶段一次性填计划完成日和合同要求完成日；已锁定的阶段置灰，改动要走变更单。</p>
          <div className="rdd-plan__table">
            <Table
              columns={[
                {
                  key: 'name',
                  title: '阶段',
                  width: 'fill',
                  render: (s) => (
                    <span className={`rdd-plan__stage ${s.status === '已完成' ? 'is-locked' : ''}`}>
                      {s.status === '已完成' && <I.IconLock aria-hidden="true" />}
                      {s.name}
                    </span>
                  ),
                },
                { key: 'plan', title: '计划完成', width: 'lg', render: (s) => cell(s, 'plan', '计划完成') },
                { key: 'contract', title: '合同要求完成日', width: 'lg', render: (s) => cell(s, 'contract', '合同要求完成日') },
              ]}
              rows={rows}
              rowKey={(s) => s.name}
            />
          </div>
        </div>
      )}
    </FormDialog>
  )
}

/* ================= 5. 项目配置（抽屉 860） ================= */
type CfgTask = { code: string; name: string; skill: string | null; post: MemberPost; deps: string[]; skipped: boolean; mode: string; owner: string }
const SKILL_OF: Record<string, string> = { 项目策划: 'project-plan-writer', 需求分析: 'requirements-analysis', 需求评审意见归零: 'requirements-review-zeroing' }
function postOf(name: string): MemberPost {
  if (/采购|策划|计划文档/.test(name)) return '项目经理'
  if (/测试|用例/.test(name)) return '测试'
  if (/归零|质量/.test(name)) return '质量'
  return '研发'
}
function cfgTasks(p: RdProject): CfgTask[] {
  const d = getDetail(p)
  const used = new Set(d.stages.flatMap((s) => s.tasks.map((t) => t.name)))
  let prev: string | null = null
  return TASK_TYPE_GROUPS[1].options.map((name, i) => {
    const skipped = !used.has(name)
    const t: CfgTask = { code: `T${String(i + 1).padStart(2, '0')}`, name, skill: SKILL_OF[name] ?? null, post: postOf(name), deps: !skipped && prev ? [prev] : [], skipped, mode: '自动执行', owner: '按岗位自动' }
    if (!skipped) prev = name
    return t
  })
}

export function ConfigDrawer({ ctl, p }: { ctl: OverlayCtl; p: RdProject }) {
  const toast = useToast()
  const [rows, setRows] = useState<CfgTask[]>([])
  const [showSkipped, setShowSkipped] = useState(false)
  useEffect(() => {
    if (ctl.open) (setRows(cfgTasks(p)), setShowSkipped(false))
  }, [ctl.open, p])
  const members = getDetail(p).members
  const byPost = (post: MemberPost) => members.filter((m) => m.post === post)
  const skippedN = rows.filter((r) => r.skipped).length
  const list = showSkipped ? rows : rows.filter((r) => !r.skipped)
  const patch = (code: string, v: Partial<CfgTask>) => setRows((rs) => rs.map((r) => (r.code === code ? { ...r, ...v } : r)))
  return (
    <Drawer
      ctl={ctl}
      size="lg"
      title="项目配置"
      footer={
        <>
          <Button onClick={() => ctl.hide()}>取消</Button>
          <Button variant="primary" onClick={() => (ctl.hide(), toast('已保存项目配置'))}>
            保存配置
          </Button>
        </>
      }
    >
      <div className="rdcfg">
        <p className="rdd-hint">按合同约定的交付物配置任务：跳过不涉及的任务，为每个任务指定执行方式与负责人。</p>
        <div className="rdcfg__contract">
          <span className="rdcfg__label">项目配置依据的合同文件</span>
          <Button variant="link" icon={I.IconDownload} onClick={() => toast('已开始下载合同')}>
            下载合同
          </Button>
        </div>
        <p className="rdcfg__warn" role="note">
          <I.IconWarning aria-hidden="true" />
          项目已启动，任务跳过配置已锁定，后续不再允许修改；执行方式与负责人仍可调整。
        </p>
        <div className="rdcfg__bar">
          <span className="rdcfg__count">
            已跳过 <span className="num">{skippedN}</span> 个任务
          </span>
          <label className="check">
            <input type="checkbox" checked={showSkipped} onChange={(e) => setShowSkipped(e.target.checked)} />
            <span>显示已跳过的任务</span>
          </label>
        </div>
        <ul className="rdcfg__list">
          {list.map((r) => {
            const people = byPost(r.post)
            return (
              <li key={r.code} className={`rdcfg__row ${r.skipped ? 'is-skipped' : ''}`}>
                <div className="rdcfg__main">
                  <div className="rdcfg__name">
                    {r.name}
                    <span className="rdcfg__code num">{r.code}</span>
                  </div>
                  <div className="rdcfg__meta">
                    <span>{r.skill ? `技能 ${r.skill}` : '未绑定技能，按岗位人工执行'}</span>
                    <span>
                      岗位 {r.post} · 自动负责人 {people[0]?.name ?? '—'}
                    </span>
                    {!people.length && (
                      <span className="rdcfg__lack">
                        {r.post}岗位暂无人员 ·{' '}
                        <Button variant="link" onClick={() => toast('请在「项目人员」中添加')}>
                          去添加
                        </Button>
                      </span>
                    )}
                  </div>
                  {r.deps.length > 0 && (
                    <div className="rdcfg__deps">
                      <span className="rdcfg__label">前置</span>
                      {r.deps.map((x) => (
                        <Tag key={x}>{x}</Tag>
                      ))}
                    </div>
                  )}
                </div>
                <label className="check rdcfg__skip" data-tip="项目已启动，跳过配置已锁定">
                  <input type="checkbox" checked={r.skipped} disabled />
                  <span>跳过</span>
                </label>
                <div className="rdcfg__ctl">
                  <Select options={EXEC_MODES} value={r.mode} size="compact" aria-label={`${r.name} 执行方式`} onChange={(e) => patch(r.code, { mode: e.target.value })} />
                </div>
                <div className="rdcfg__ctl">
                  <Select options={['按岗位自动', ...members.map((m) => m.name)]} value={r.owner} size="compact" aria-label={`${r.name} 负责人`} onChange={(e) => patch(r.code, { owner: e.target.value })} />
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </Drawer>
  )
}

/* ================= 6. 项目人员 ================= */
export function MembersDialog({ ctl, p }: { ctl: OverlayCtl; p: RdProject }) {
  const toast = useToast()
  const [list, setList] = useState<Member[]>([])
  const [q, setQ] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    if (ctl.open) (setList(getDetail(p).members.map((m) => ({ ...m }))), setQ(''), setError(''))
  }, [ctl.open, p])
  const kw = q.trim()
  const candidates = useMemo(() => DEPT_PEOPLE.filter((x) => !kw || [x.name, x.dept, x.title].some((s) => s.includes(kw))), [kw])
  const add = (post: MemberPost, name: string) => {
    setError('')
    setList((l) => [...l, { name, post, primary: false, duty: post === '项目经理' ? '项目经理' : post, status: '参与中', invest: 100 }])
  }
  const remove = (m: Member) => (setError(''), setList((l) => l.filter((x) => !(x.name === m.name && x.post === m.post))))
  const setPrimary = (name: string) => setList((l) => l.map((x) => ({ ...x, primary: x.post === '项目经理' && x.name === name })))
  const submit = async () => {
    const d = getDetail(p)
    // 移除有未完成任务的成员：拒绝保存
    const all = [...d.stages.flatMap((s) => s.tasks), ...d.unassigned]
    const blocked = d.members.filter((m) => !list.some((x) => x.name === m.name)).filter((m) => all.some((t) => t.owner === m.name && (t.status === '进行中' || t.status === '未开始')))
    if (blocked.length) {
      setError(`${blocked.map((m) => m.name).join('、')} 还有未完成的任务，不能移除；请先把任务转交他人`)
      return false
    }
    if (!list.some((m) => m.post === '项目经理' && m.primary)) {
      setError('请指定一位主项目经理')
      return false
    }
    update(p, (dd, pp) => {
      dd.members = list
      pp.pms = list
        .filter((m) => m.post === '项目经理')
        .sort((a, b) => Number(b.primary) - Number(a.primary))
        .map((m) => m.name)
    })
    toast('已保存项目人员')
    return true
  }
  return (
    <FormDialog ctl={ctl} size="md" dirty={false} title="项目人员" submitText="保存人员" onSubmit={submit}>
      {() => (
        <div className="rdmem">
          <ul className="rdd-tips">
            <li>按岗位分配成员，任务按岗位自动派给对应成员</li>
            <li>主项目经理唯一，负责项目整体推进与审批</li>
            <li>移除仍有未完成任务的成员时，保存会被拒绝</li>
          </ul>
          <TextInput icon={<I.IconSearch />} placeholder="姓名 / 部门 / 职位" aria-label="搜索人员" value={q} onChange={(e) => setQ(e.target.value)} />
          {error && (
            <p className="rdd-error" role="alert">
              <I.IconAlert aria-hidden="true" /> {error}
            </p>
          )}
          <div className="rdmem__cards">
            {MEMBER_POSTS.map((post) => {
              const ms = list.filter((m) => m.post === post)
              const opts = candidates.filter((x) => !ms.some((m) => m.name === x.name)).map((x) => x.name)
              return (
                <section key={post} className="rdmem__card">
                  <header className="rdmem__head">
                    <span className="rdmem__post">{post}</span>
                    <span className="rdmem__n num">{ms.length} 人</span>
                  </header>
                  {ms.length ? (
                    <ul className="rdmem__list">
                      {ms.map((m) => (
                        <li key={m.name} className="rdmem__item">
                          <span className="rdmem__name">{m.name}</span>
                          {post === '项目经理' && (
                            <label className="rdmem__primary">
                              <input type="radio" name="rd-primary-pm" checked={m.primary} onChange={() => setPrimary(m.name)} />
                              <span>主</span>
                            </label>
                          )}
                          <Button variant="text" className="rdmem__remove" onClick={() => remove(m)} aria-label={`移除 ${m.name}`}>
                            移除
                          </Button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="rdmem__empty">暂无成员</p>
                  )}
                  <div className="rdmem__add">
                    <Select options={opts} value="" placeholder="+ 添加岗位" size="compact" aria-label={`添加${post}`} onChange={(e) => add(post, e.target.value)} />
                  </div>
                </section>
              )
            })}
          </div>
        </div>
      )}
    </FormDialog>
  )
}

/* ================= 8. 删除项目 ================= */
export function DeleteProjectDialog({ ctl, p }: { ctl: OverlayCtl; p: RdProject }) {
  const toast = useToast()
  return (
    <ConfirmDialog
      ctl={ctl}
      danger
      title="删除项目"
      confirmText="删除项目"
      onConfirm={() => {
        ctl.hide()
        removeRdProject(p.id)
        toast('已删除项目')
        // 等弹窗退出动效结束再离开本页
        window.setTimeout(() => (window.location.hash = '/rd/projects'), 200)
      }}
    >
      <span className="rdd-danger">删除后项目不再出现在列表里，任务、工时、风险等数据会保留但无法访问。确定删除「{p.name}」吗？</span>
    </ConfirmDialog>
  )
}

/* ================= 9. 登记风险 ================= */
export function RiskDialog({ ctl, p }: { ctl: OverlayCtl; p: RdProject }) {
  const toast = useToast()
  const body = useRef<HTMLDivElement>(null)
  const owners = ['未指定', ...getDetail(p).members.map((m) => m.name)]
  const { f, set, err, setErr } = useForm(ctl.open, () => ({ title: '', type: '其他', level: '中', impact: '', plan: '', owner: '未指定', due: '' }))
  const submit = async () => {
    if (!f.title.trim()) return setErr({ title: '请填写风险标题' }), focusFirstError(body.current), false
    update(p, (d) => {
      d.risks.unshift({ id: newId('r'), title: f.title.trim(), type: f.type, level: f.level as '高' | '中' | '低', owner: f.owner, due: f.due || null, impact: f.impact.trim(), plan: f.plan.trim(), resolved: false })
    })
    toast('已登记风险')
    return true
  }
  return (
    <FormDialog ctl={ctl} size="md" dirty={false} title="登记风险" submitText="登记" onSubmit={submit}>
      {() => (
        <div className="rdd-form" ref={body}>
          <InlineForm className="np-form">
            <Field labelPlacement="inline" label="标题" required htmlFor="rk-title" error={err.title}>
              <TextInput id="rk-title" placeholder="如 第三方接口交付延期" value={f.title} error={!!err.title} onChange={(e) => set('title', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="类型" htmlFor="rk-type">
                <Select id="rk-type" options={RISK_TYPES} value={f.type} aria-label="类型" onChange={(e) => set('type', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="等级" htmlFor="rk-level">
                <Select id="rk-level" options={['高', '中', '低']} value={f.level} aria-label="等级" onChange={(e) => set('level', e.target.value)} />
              </Field>
            </div>
            <Field labelPlacement="inline" label="影响描述" htmlFor="rk-impact">
              <TextArea id="rk-impact" rows={2} placeholder="会发生什么后果" value={f.impact} onChange={(e) => set('impact', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="应对措施" htmlFor="rk-plan">
              <TextArea id="rk-plan" rows={2} placeholder="打算怎么处理" value={f.plan} onChange={(e) => set('plan', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="责任人" htmlFor="rk-owner">
                <Select id="rk-owner" options={owners} value={f.owner} aria-label="责任人" onChange={(e) => set('owner', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="目标解决日" htmlFor="rk-due">
                <DateInput id="rk-due" value={f.due} aria-label="目标解决日" onChange={(e) => set('due', e.target.value)} />
              </Field>
            </div>
          </InlineForm>
          <p className="rdd-hint">风险只做登记与跟踪，不删除；解决后保留记录。已解决的风险只有部门经理可以重开。</p>
        </div>
      )}
    </FormDialog>
  )
}

/* ================= 10. 发起变更 ================= */
export function ChangeDialog({ ctl, p }: { ctl: OverlayCtl; p: RdProject }) {
  const toast = useToast()
  const body = useRef<HTMLDivElement>(null)
  const { f, set, err, setErr } = useForm(ctl.open, () => ({ type: '经费变更', source: '内部', content: '', reason: '', scope: '', budget: '', after: '', date: '', path: '' }))
  const submit = async () => {
    const e: Errs = {}
    if (!f.content.trim()) e.content = '请填写变更内容'
    if (!f.reason.trim()) e.reason = '请填写变更原因'
    if (!f.scope.trim()) e.scope = '请填写影响范围'
    if (badNum(f.budget)) e.budget = '须为非负数，最多两位小数'
    if (badNum(f.after)) e.after = '须为非负数，最多两位小数'
    setErr(e)
    if (Object.values(e).some(Boolean)) return focusFirstError(body.current), false
    const today = new Date().toISOString().slice(0, 10)
    update(p, (d) => {
      d.changes.unshift({ id: newId('c'), type: f.type, content: f.content.trim(), source: f.source, date: today, status: '审批中' })
    })
    toast('已提交变更申请')
    return true
  }
  return (
    <FormDialog ctl={ctl} size="md" dirty={false} title="发起变更" submitText="提交变更" onSubmit={submit}>
      {() => (
        <div className="rdd-form" ref={body}>
          <InlineForm className="np-form">
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="变更类型" htmlFor="cg-type">
                <Select id="cg-type" options={CHANGE_TYPES} value={f.type} aria-label="变更类型" onChange={(e) => set('type', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="变更来源" htmlFor="cg-source">
                <Select id="cg-source" options={CHANGE_SOURCES} value={f.source} aria-label="变更来源" onChange={(e) => set('source', e.target.value)} />
              </Field>
            </div>
            <Field labelPlacement="inline" label="变更内容" required htmlFor="cg-content" error={err.content}>
              <TextArea id="cg-content" rows={2} placeholder="要变更什么" value={f.content} error={!!err.content} onChange={(e) => set('content', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="变更原因" required htmlFor="cg-reason" error={err.reason}>
              <TextArea id="cg-reason" rows={2} placeholder="为什么要变更" value={f.reason} error={!!err.reason} onChange={(e) => set('reason', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="影响范围" required htmlFor="cg-scope" error={err.scope}>
              <TextArea id="cg-scope" rows={2} placeholder="对进度、成本、范围的影响" value={f.scope} error={!!err.scope} onChange={(e) => set('scope', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="项目实施预算" htmlFor="cg-budget" error={err.budget}>
                <NumberInput id="cg-budget" unit="万元" step="any" value={f.budget} error={!!err.budget} onChange={(e) => set('budget', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="变更后预算" htmlFor="cg-after" error={err.after}>
                <NumberInput id="cg-after" unit="万元" step="any" value={f.after} error={!!err.after} onChange={(e) => set('after', e.target.value)} />
              </Field>
            </div>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="变更后交付日期" htmlFor="cg-date">
                <DateInput id="cg-date" value={f.date} aria-label="变更后交付日期" onChange={(e) => set('date', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="变更材料位置" htmlFor="cg-path">
                <TextInput id="cg-path" placeholder="服务器路径" value={f.path} onChange={(e) => set('path', e.target.value)} />
              </Field>
            </div>
          </InlineForm>
          <p className="rdd-hint">提交后会在钉钉发起「05 项目变更申请」，审批通过后系统自动把「变更后预算 / 交付日期」写回项目。</p>
        </div>
      )}
    </FormDialog>
  )
}

/* ================= 采购清单（只读） ================= */
export function PurchaseListDialog({ ctl, items }: { ctl: OverlayCtl; items: { name: string; qty: number; price: number }[] }) {
  return (
    <Dialog ctl={ctl} title="采购清单">
      {items.length ? (
        <Table
          columns={[
            { key: 'name', title: '物品', width: 'fill' },
            { key: 'qty', title: '数量', numeric: true, width: 'sm' },
            { key: 'price', title: '金额（元）', numeric: true, width: 'md' },
          ]}
          rows={items}
          rowKey={(r) => r.name}
        />
      ) : (
        <EmptyState state="empty" emptyText="暂无清单条目" />
      )}
    </Dialog>
  )
}
