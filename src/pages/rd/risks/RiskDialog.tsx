import { useEffect, useRef, useState } from 'react'
import { FormDialog, type OverlayCtl } from '../../../ds/components/Dialog'
import { DateInput } from '../../../ds/components/DatePicker'
import { Field, InlineForm, TextInput } from '../../../ds/components/Input'
import { Select } from '../../../ds/components/Select'
import { TextArea } from '../../../ds/components/Textarea'
import { RD_PM_CANDIDATES, rdProjects } from '../../../data/rdProjects'
import { RISK_LEVELS, RISK_TYPES, UNASSIGNED, addRisk, type Risk, type RiskLevel, type RiskType } from '../../../data/rdRisks'
import '../../tasks/new-project.css' // 内嵌标签表单行（.np-row / .np-form）

/*
 * 登记风险：FormDialog（md）+ 内嵌标签表单。
 * 项目 → 标题 → 类型｜等级 → 影响描述 → 应对措施 → 责任人｜目标解决日。项目与标题必填。
 */
type Form = { project: string; title: string; type: RiskType; level: RiskLevel; impact: string; measure: string; owner: string; due: string }
const DEFAULTS: Form = { project: '', title: '', type: '其他', level: '中', impact: '', measure: '', owner: UNASSIGNED, due: '' }
type Errors = Partial<Record<'project' | 'title', string>>

export function RiskDialog({ ctl, onCreated }: { ctl: OverlayCtl; onCreated: (r: Risk) => void }) {
  const [f, setF] = useState<Form>(DEFAULTS)
  const [err, setErr] = useState<Errors>({})
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ctl.open) (setF(DEFAULTS), setErr({}))
  }, [ctl.open])
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }))
    if (k in err) setErr((x) => ({ ...x, [k]: undefined }))
  }
  const projects = rdProjects.map((p) => p.name)
  const dirty = JSON.stringify(f) !== JSON.stringify(DEFAULTS)

  const submit = async () => {
    const e: Errors = {}
    if (!f.project) e.project = '请选择项目'
    if (!f.title.trim()) e.title = '请填写风险标题'
    setErr(e)
    if (Object.keys(e).length) {
      requestAnimationFrame(() => body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return false
    }
    onCreated(addRisk({ project: f.project, title: f.title.trim(), type: f.type, level: f.level, impact: f.impact.trim(), measure: f.measure.trim(), owner: f.owner, due: f.due || null }))
    return true
  }

  return (
    <FormDialog ctl={ctl} size="md" dirty={dirty} title="登记风险" submitText="登记" onSubmit={submit}>
      {() => (
        <div ref={body}>
          <InlineForm className="np-form">
            <Field labelPlacement="inline" label="项目" required htmlFor="rk-project" error={err.project}>
              <Select id="rk-project" searchable options={projects} value={f.project} error={!!err.project} placeholder="输入项目名称搜索" aria-label="项目" onChange={(e) => set('project', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="标题" required htmlFor="rk-title" error={err.title}>
              <TextInput id="rk-title" placeholder="一句话概括风险" value={f.title} error={!!err.title} onChange={(e) => set('title', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="类型" htmlFor="rk-type">
                <Select id="rk-type" options={[...RISK_TYPES]} value={f.type} aria-label="类型" onChange={(e) => set('type', e.target.value as RiskType)} />
              </Field>
              <Field labelPlacement="inline" label="等级" htmlFor="rk-level">
                <Select id="rk-level" options={[...RISK_LEVELS]} value={f.level} aria-label="等级" onChange={(e) => set('level', e.target.value as RiskLevel)} />
              </Field>
            </div>
            <Field labelPlacement="inline" label="影响描述" htmlFor="rk-impact">
              <TextArea id="rk-impact" rows={3} placeholder="风险发生后对进度 / 成本 / 质量的影响" value={f.impact} onChange={(e) => set('impact', e.target.value)} />
            </Field>
            <Field labelPlacement="inline" label="应对措施" htmlFor="rk-measure">
              <TextArea id="rk-measure" rows={3} placeholder="计划如何规避或减轻" value={f.measure} onChange={(e) => set('measure', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="责任人" htmlFor="rk-owner">
                <Select id="rk-owner" options={[UNASSIGNED, ...RD_PM_CANDIDATES]} value={f.owner} aria-label="责任人" onChange={(e) => set('owner', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="目标解决日" htmlFor="rk-due">
                <DateInput id="rk-due" value={f.due} onChange={(e) => set('due', e.target.value)} />
              </Field>
            </div>
          </InlineForm>
        </div>
      )}
    </FormDialog>
  )
}
