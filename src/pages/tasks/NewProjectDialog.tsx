import { useEffect, useRef, useState } from "react"
import { FormDialog, type OverlayCtl } from "../../ds/components/Dialog"
import { DateTimeInput } from "../../ds/components/DatePicker"
import {
  Field,
  InlineForm,
  NumberInput,
  TextInput,
} from "../../ds/components/Input"
import { Select } from "../../ds/components/Select"
import { Tag } from "../../ds/components/Tag"
import { TextArea } from "../../ds/components/Textarea"
import * as I from "../../ds/lib/icons"
import { addProject, projects, type Project } from "../../data/tasks"

/*
 * 投标管理 · 新建项目（非集采平台来源）。
 * 使用 ds FormDialog（640）；必填就地报错并聚焦第一个错误；提交成功后入库到 01 筛选报名。
 * 每次打开重置为默认值（关闭不保留填写内容）。
 */
const SOURCES = ["线下函件 / 邀请", "客户直投", "单一来源", "竞争性谈判"]
const BRANCHES = ["电子标", "纸质标", "电子+纸质"]
const MANAGERS = ["李明", "陈静", "孙倩", "王思远"]
const RISKS: Project["risk"][] = ["低", "中", "高"]
type Form = {
  name: string
  buyer: string
  code: string
  source: string
  budget: string
  branch: string
  manager: string
  deadline: string
  risk: Project["risk"]
  note: string
}
const DEFAULTS: Form = {
  name: "",
  buyer: "",
  code: "",
  source: SOURCES[0],
  budget: "200",
  branch: BRANCHES[0],
  manager: MANAGERS[0],
  deadline: "2026-12-15T09:30",
  risk: "中",
  note: "",
}
type Errors = Partial<Record<keyof Form, string>>

function validate(f: Form): Errors {
  const e: Errors = {}
  if (!f.name.trim()) e.name = "请填写项目名称"
  if (!f.buyer.trim()) e.buyer = "请填写采购单位"
  if (!f.source) e.source = "请选择来源方式"
  if (!f.budget.trim()) e.budget = "请填写预算"
  else if (!/^\d+(\.\d{1,2})?$/.test(f.budget.trim()) || Number(f.budget) <= 0)
    e.budget = "预算须为正数，最多两位小数"
  if (!f.deadline) e.deadline = "请选择投标截止时间"
  return e
}

/** 留空自动生成：ZB-2026- + 4 位数字（避开已有编号） */
function genCode() {
  for (;;) {
    const c = `ZB-2026-${String(Math.floor(1000 + Math.random() * 9000))}`
    if (!projects.some((p) => p.code === c)) return c
  }
}

export function NewProjectDialog({
  ctl,
  onCreated,
}: {
  ctl: OverlayCtl
  onCreated: (p: Project) => void
}) {
  const [f, setF] = useState<Form>(DEFAULTS)
  const [err, setErr] = useState<Errors>({})
  const body = useRef<HTMLDivElement>(null)
  // 每次打开都回到默认值
  useEffect(() => {
    if (ctl.open) {
      setF(DEFAULTS)
      setErr({})
    }
  }, [ctl.open])
  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setF((x) => ({ ...x, [k]: v }))
    if (err[k]) setErr((x) => ({ ...x, [k]: undefined }))
  }
  const submit = async () => {
    const e = validate(f)
    setErr(e)
    if (Object.keys(e).length) {
      // 聚焦第一个错误项（按表单顺序）
      requestAnimationFrame(() =>
        body.current
          ?.querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus(),
      )
      return false
    }
    const p = addProject({
      name: f.name.trim(),
      buyer: f.buyer.trim(),
      code: f.code.trim() || genCode(),
      source: f.source,
      budget: Number(f.budget),
      branch: f.branch,
      manager: f.manager,
      deadline: new Date(f.deadline).toISOString(),
      risk: f.risk,
      note: f.note.trim(),
    })
    onCreated(p)
    return true
  }
  return (
    <FormDialog
      ctl={ctl}
      size="md"
      dirty={false}
      submitText="项目入库"
      onSubmit={submit}
      title={
        <span className="np-title">
          新建项目
          <Tag>非集采平台来源</Tag>
        </span>
      }
    >
      {() => (
        <div className="np" ref={body}>
          <p className="np-info">
            <I.IconInfo aria-hidden="true" />
            {/* 提示条为 flex：文字包一层，换行才生效 */}
            <span>
              用于录入不是从平台集中检索获得的项目：线下函件、邀标、客户直投、单一来源、竞争性谈判等。
              <br />
              入库后自动落在「筛选报名」阶段，后续流程与平台项目一致。
            </span>
          </p>
          {/* 内嵌标签表单：标签列宽由 InlineForm 按本表最长标签统一计算；统一两列网格 + 两条通栏 */}
          <InlineForm className="np-form">
            <Field
              labelPlacement="inline"
              label="项目名称"
              required
              htmlFor="np-name"
              error={err.name}
            >
              <TextInput
                id="np-name"
                value={f.name}
                error={!!err.name}
                placeholder="如：某部指挥控制系统升级改造"
                onChange={(e) => set("name", e.target.value)}
              />
            </Field>
            <div className="np-row np-row--2">
              <Field
                labelPlacement="inline"
                label="采购单位"
                required
                htmlFor="np-buyer"
                error={err.buyer}
              >
                <TextInput
                  id="np-buyer"
                  value={f.buyer}
                  error={!!err.buyer}
                  placeholder="如：海军某部装备部"
                  onChange={(e) => set("buyer", e.target.value)}
                />
              </Field>
              <Field labelPlacement="inline" label="项目编号" htmlFor="np-code">
                <TextInput
                  id="np-code"
                  value={f.code}
                  placeholder="留空自动生成"
                  onChange={(e) => set("code", e.target.value)}
                />
              </Field>
            </div>
            <div className="np-row np-row--2">
              <Field
                labelPlacement="inline"
                label="来源方式"
                required
                htmlFor="np-source"
                error={err.source}
              >
                <Select
                  id="np-source"
                  options={SOURCES}
                  value={f.source}
                  error={!!err.source}
                  aria-label="来源方式"
                  onChange={(e) => set("source", e.target.value)}
                />
              </Field>
              {/* step="any"、不设 min：避免浏览器原生校验抢先拦截提交，校验统一由 validate 就地报错 */}
              <Field
                labelPlacement="inline"
                label="预算"
                required
                htmlFor="np-budget"
                error={err.budget}
              >
                <NumberInput
                  id="np-budget"
                  unit="万元"
                  value={f.budget}
                  step="any"
                  error={!!err.budget}
                  onChange={(e) => set("budget", e.target.value)}
                />
              </Field>
            </div>
            <div className="np-row np-row--2">
              <Field
                labelPlacement="inline"
                label="平台分支"
                htmlFor="np-branch"
              >
                <Select
                  id="np-branch"
                  options={BRANCHES}
                  value={f.branch}
                  aria-label="平台分支"
                  onChange={(e) => set("branch", e.target.value)}
                />
              </Field>
              <Field
                labelPlacement="inline"
                label="负责人"
                htmlFor="np-manager"
              >
                <Select
                  id="np-manager"
                  options={MANAGERS}
                  value={f.manager}
                  aria-label="负责人"
                  onChange={(e) => set("manager", e.target.value)}
                />
              </Field>
            </div>
            <div className="np-row np-row--2">
              <Field
                labelPlacement="inline"
                label="投标截止"
                required
                htmlFor="np-deadline"
                error={err.deadline}
              >
                <DateTimeInput
                  id="np-deadline"
                  value={f.deadline}
                  error={!!err.deadline}
                  aria-label="投标截止"
                  onChange={(e) => set("deadline", e.target.value)}
                />
              </Field>
              <Field labelPlacement="inline" label="风险等级" htmlFor="np-risk">
                <Select
                  id="np-risk"
                  options={RISKS}
                  value={f.risk}
                  aria-label="风险等级"
                  onChange={(e) =>
                    set("risk", e.target.value as Project["risk"])
                  }
                />
              </Field>
            </div>
            <Field labelPlacement="inline" label="备注" htmlFor="np-note">
              <TextArea
                id="np-note"
                rows={3}
                value={f.note}
                placeholder="来源说明、对接人、特殊要求等"
                onChange={(e) => set("note", e.target.value)}
              />
            </Field>
          </InlineForm>
        </div>
      )}
    </FormDialog>
  )
}
