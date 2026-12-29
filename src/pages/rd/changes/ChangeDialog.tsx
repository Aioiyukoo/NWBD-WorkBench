import { useEffect, useRef, useState } from 'react'
import { FormDialog, type OverlayCtl } from '../../../ds/components/Dialog'
import { DateInput } from '../../../ds/components/DatePicker'
import { Field, InlineForm, NumberInput, TextInput } from '../../../ds/components/Input'
import { Select } from '../../../ds/components/Select'
import { TextArea } from '../../../ds/components/Textarea'
import { rdProjects } from '../../../data/rdProjects'
import { CHANGE_SOURCES, CHANGE_TYPES, addChange, type Change, type ChangeSource, type ChangeType } from '../../../data/rdChanges'
import '../../tasks/new-project.css' // 内嵌标签表单行（.np-row / .np-form）
import './rd-changes.css'

/*
 * 发起变更：FormDialog（md）+ 内嵌标签表单。
 * 项目 → 类型｜来源 → 内容 → 原因 → 影响范围 → 预算｜变更后预算 → 交付日期｜材料位置 → 说明小字。
 */
type Form = { project: string; type: ChangeType; source: ChangeSource; content: string; reason: string; scope: string; budget: string; newBudget: string; deliver: string; path: string }
const firstProject = () => rdProjects[0]?.name ?? ''
const defaults = (): Form => ({ project: firstProject(), type: '经费变更', source: '内部', content: '', reason: '', scope: '', budget: '', newBudget: '', deliver: '', path: '' })
type Errors = Partial<Record<'project' | 'content' | 'reason' | 'scope' | 'budget' | 'newBudget', string>>
const NUM = /^\d+(\.\d{1,2})?$/

export function ChangeDialog({ ctl, onCreated }: { ctl: OverlayCtl; onCreated: (c: Change) => void }) {
  const [f, setF] = useState<Form>(defaults)
  const [err, setErr] = useState<Errors>({})
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ctl.open) (setF(defaults()), setErr({}))
  }, [ctl.open])
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }))
    if (k in err) setErr((x) => ({ ...x, [k]: undefined }))
  }
  const dirty = JSON.stringify(f) !== JSON.stringify(defaults())

  const submit = async () => {
    const e: Errors = {}
    if (!f.project) e.project = '请选择项目'
    if (!f.content.trim()) e.content = '请填写变更内容'
    if (!f.reason.trim()) e.reason = '请填写变更原因'
    if (!f.scope.trim()) e.scope = '请填写影响范围'
    if (f.budget.trim() && !NUM.test(f.budget.trim())) e.budget = '预算须为数字，最多两位小数'
    if (f.newBudget.trim() && !NUM.test(f.newBudget.trim())) e.newBudget = '预算须为数字，最多两位小数'
    setErr(e)
    if (Object.keys(e).length) {
      requestAnimationFrame(() => body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return false
    }
    onCreated(
      addChange({
        project: f.project,
        type: f.type,
        source: f.source,
        content: f.content.trim(),
        reason: f.reason.trim(),
        scope: f.scope.trim(),
        budget: f.budget.trim() || null,
        newBudget: f.newBudget.trim() || null,
        deliver: f.deliver || null,
        path: f.path.trim(),
      }),
    )
    return true
  }

  return (
    <FormDialog ctl={ctl} size="md" dirty={dirty} title="发起变更" submitText="提交变更" onSubmit={submit}>
      {() => (
        <div ref={body} className="chg-form">
          <InlineForm className="np-form">
            <Field labelPlacement="inline" label="项目" required htmlFor="chg-project" error={err.project}>
              <Select id="chg-project" options={rdProjects.map((p) => p.name)} value={f.project} error={!!err.project} aria-label="项目" onChange={(e) => set('project', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="变更类型" htmlFor="chg-type">
                <Select id="chg-type" options={[...CHANGE_TYPES]} value={f.type} aria-label="变更类型" onChange={(e) => set('type', e.target.value as ChangeType)} />
              </Field>
              <Field labelPlacement="inline" label="变更来源" htmlFor="chg-source">
                <Select id="chg-source" options={[...CHANGE_SOURCES]} value={f.source} aria-label="变更来源" onChange={(e) => set('source', e.target.value as ChangeSource)} />
              </Field>
            </div>
            <Field labelPlacement="inline" label="变更内容" required htmlFor="chg-content" error={err.content}>
              <TextArea id="chg-content" rows={2} placeholder="要变更什么" value={f.content} error={!!err.content} onChange={(e) => set('content', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="变更原因" required htmlFor="chg-reason" error={err.reason}>
              <TextArea id="chg-reason" rows={2} placeholder="为什么要变更" value={f.reason} error={!!err.reason} onChange={(e) => set('reason', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="影响范围" required htmlFor="chg-scope" error={err.scope}>
              <TextArea id="chg-scope" rows={2} placeholder="对进度、成本、范围的影响" value={f.scope} error={!!err.scope} onChange={(e) => set('scope', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="项目实施预算" htmlFor="chg-budget" error={err.budget}>
                <NumberInput id="chg-budget" unit="万元" step="any" value={f.budget} error={!!err.budget} onChange={(e) => set('budget', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="变更后预算" htmlFor="chg-new-budget" error={err.newBudget}>
                <NumberInput id="chg-new-budget" unit="万元" step="any" value={f.newBudget} error={!!err.newBudget} onChange={(e) => set('newBudget', e.target.value)} />
              </Field>
            </div>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="变更后交付日期" htmlFor="chg-deliver">
                <DateInput id="chg-deliver" placeholder="年 / 月 / 日" value={f.deliver} onChange={(e) => set('deliver', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="变更材料位置" htmlFor="chg-path">
                <TextInput id="chg-path" placeholder="服务器路径" value={f.path} onChange={(e) => set('path', e.target.value)} />
              </Field>
            </div>
          </InlineForm>
        </div>
      )}
    </FormDialog>
  )
}
