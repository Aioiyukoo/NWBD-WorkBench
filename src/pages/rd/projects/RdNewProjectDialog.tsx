import { useEffect, useRef, useState } from 'react'
import { FormDialog, type OverlayCtl } from '../../../ds/components/Dialog'
import { Field, InlineForm, NumberInput, TextInput } from '../../../ds/components/Input'
import '../../tasks/new-project.css'
import { MultiSelect, Select } from '../../../ds/components/Select'
import { RD_PM_CANDIDATES, RD_PROJECT_TYPES, addRdProject, type RdProject, type RdProjectType } from '../../../data/rdProjects'

/*
 * 研发部 · 新建项目：与市场部同一 FormDialog（md / 取消 + 主按钮 / 就地报错并聚焦第一处 / 遮罩与 Esc 关闭）。
 * 字段沿用 Field 默认置顶标签；每次打开重置为默认值。
 */
type Form = { code: string; name: string; type: RdProjectType | ''; customer: string; amount: string; pms: string[] }
const DEFAULTS: Form = { code: '', name: '', type: RD_PROJECT_TYPES[0], customer: '', amount: '', pms: [] }
type Errors = Partial<Record<keyof Form, string>>

function validate(f: Form): Errors {
  const e: Errors = {}
  if (!f.code.trim()) e.code = '请填写项目编号'
  if (!f.name.trim()) e.name = '请填写项目名称'
  if (!f.type) e.type = '请选择项目类型'
  const a = f.amount.trim()
  if (a && (!/^\d+(\.\d{1,2})?$/.test(a) || Number(a) <= 0)) e.amount = '合同金额须为正数，最多两位小数'
  if (!f.pms.length) e.pms = '请至少选择 1 位项目经理'
  return e
}

export function RdNewProjectDialog({ ctl, onCreated }: { ctl: OverlayCtl; onCreated: (p: RdProject) => void }) {
  const [f, setF] = useState<Form>(DEFAULTS)
  const [err, setErr] = useState<Errors>({})
  const body = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (ctl.open) (setF(DEFAULTS), setErr({}))
  }, [ctl.open])
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }))
    if (err[k]) setErr((x) => ({ ...x, [k]: undefined }))
  }

  const submit = async () => {
    const e = validate(f)
    setErr(e)
    if (Object.keys(e).length) {
      // 聚焦第一处错误（按表单顺序）
      requestAnimationFrame(() => body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return false
    }
    const a = f.amount.trim()
    onCreated(addRdProject({ code: f.code.trim(), name: f.name.trim(), type: f.type as RdProjectType, customer: f.customer.trim(), amount: a ? Number(a) : null, pms: f.pms }))
    return true
  }

  return (
    <FormDialog ctl={ctl} size="md" dirty={false} title="新建项目" submitText="保存" onSubmit={submit}>
      {() => (
        <div className="rdnp" ref={body}>
          {/* 内嵌标签表单（同市场部新建项目）：名称通栏 → 编号｜类型 → 客户通栏 → 金额｜项目经理 */}
          <InlineForm className="np-form">
            <Field labelPlacement="inline" label="项目名称" required htmlFor="rdnp-name" error={err.name}>
              <TextInput id="rdnp-name" placeholder="合同名称 / 产品名称" value={f.name} error={!!err.name} onChange={(e) => set('name', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              <Field labelPlacement="inline" label="项目编号" required htmlFor="rdnp-code" error={err.code}>
                <TextInput id="rdnp-code" placeholder="如 XM-2026-001" value={f.code} error={!!err.code} onChange={(e) => set('code', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="项目类型" required htmlFor="rdnp-type" error={err.type}>
                <Select id="rdnp-type" options={[...RD_PROJECT_TYPES]} value={f.type} error={!!err.type} aria-label="项目类型" onChange={(e) => set('type', e.target.value as RdProjectType)} />
              </Field>
            </div>
            <Field labelPlacement="inline" label="客户" htmlFor="rdnp-customer">
              <TextInput id="rdnp-customer" placeholder="选填" value={f.customer} onChange={(e) => set('customer', e.target.value)} />
            </Field>
            <div className="np-row np-row--2">
              {/* 单位「万元」置于值域右侧（同市场部预算）；step="any"、不设 min：避免浏览器原生校验抢先拦截，统一由 validate 就地报错 */}
              <Field labelPlacement="inline" label="合同金额" htmlFor="rdnp-amount" error={err.amount}>
                <NumberInput id="rdnp-amount" unit="万元" step="any" placeholder="选填" value={f.amount} error={!!err.amount} onChange={(e) => set('amount', e.target.value)} />
              </Field>
              <Field labelPlacement="inline" label="项目经理" required htmlFor="rdnp-pms" error={err.pms}>
                <MultiSelect id="rdnp-pms" options={RD_PM_CANDIDATES} value={f.pms} error={!!err.pms} aria-label="项目经理（可多选）" onChange={(v) => set('pms', v)} />
              </Field>
            </div>
          </InlineForm>
          <p className="rdnp__hint">保存后按项目类型自动生成阶段里程碑；计划、成员、预算后续在详情页补。</p>
        </div>
      )}
    </FormDialog>
  )
}
