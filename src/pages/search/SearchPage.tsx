import { useLayoutEffect, useState, useSyncExternalStore, type KeyboardEvent } from 'react'
import { Button, IconButton } from '../../ds/components/Button'
import { Field, TextInput } from '../../ds/components/Input'
import { Select } from '../../ds/components/Select'
import { Badge, Status } from '../../ds/components/Tag'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { TbButton } from '../../ds/pages/shell/TopBar'
import { skillpack as S } from '../../data/skillpack'
import './search.css'

/*
 * 招投标智能检索（一级页 #/bidding）· 技能包配置。
 * 顶栏「保存技能包」由外壳渲染，与页面通过模块级小 store 共享：是否有未保存修改、启用关键词数、保存失败态。
 */
let store = { dirty: false, enabled: S.keywords.length, error: false }
const subs = new Set<() => void>()
const setStore = (p: Partial<typeof store>) => {
  store = { ...store, ...p }
  subs.forEach((f) => f())
}
const useStore = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => store,
  )

/* ---------------- 顶栏：未保存提示 + 保存技能包 ---------------- */
export function SearchActions() {
  const s = useStore()
  const toast = useToast()
  const save = () => {
    if (s.enabled < S.minKeywords) {
      setStore({ error: true })
      toast(`关键词库不足 ${S.minKeywords} 个，无法保存`)
      return
    }
    setStore({ dirty: false, error: false })
    toast('已保存技能包')
  }
  return (
    <>
      {s.dirty && <span className="sp-dirty">有未保存的修改</span>}
      <TbButton primary onClick={save}>
        保存技能包
      </TbButton>
    </>
  )
}

type Kw = { word: string; on: boolean }

/* ---------------- 关键词库 ---------------- */
function Keywords({ list, onChange }: { list: Kw[]; onChange: (l: Kw[]) => void }) {
  const toast = useToast()
  const s = useStore()
  const [input, setInput] = useState('')
  const enabled = list.filter((k) => k.on).length
  const ok = enabled >= S.minKeywords
  const add = () => {
    const w = input.trim()
    if (!w) return
    if (list.some((k) => k.word === w)) return toast('关键词已存在')
    onChange([...list, { word: w, on: true }])
    setInput('')
  }
  return (
    <section className="sp-block">
      <header className="sp-block__head">
        <h3 className="sp-block__title">
          关键词库 <em>*</em>
        </h3>
        <span className="sp-block__end num">
          已启用 {enabled} / {list.length}
        </span>
      </header>
      <ul className="sp-chips" aria-label="关键词">
        {list.map((k) => (
          <li key={k.word} className={`sp-chip ${k.on ? 'is-on' : 'is-off'}`}>
            <button
              type="button"
              className="sp-chip__word"
              aria-pressed={k.on}
              data-tip={k.on ? '点击禁用' : '点击恢复'}
              onClick={() => onChange(list.map((x) => (x.word === k.word ? { ...x, on: !x.on } : x)))}
            >
              {k.word}
            </button>
            <button
              type="button"
              className="sp-chip__x"
              aria-label={`删除 ${k.word}`}
              onClick={(e) => {
                e.stopPropagation()
                onChange(list.filter((x) => x.word !== k.word))
              }}
            >
              <I.IconX />
            </button>
          </li>
        ))}
      </ul>
      <div className="sp-add">
        <div className="sp-add__input">
          <TextInput
            value={input}
            placeholder="输入关键词，回车添加"
            aria-label="添加关键词"
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
              if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                e.preventDefault()
                add()
              }
            }}
          />
        </div>
        <Button variant="secondary" icon={I.IconPlus} onClick={add}>
          添加
        </Button>
      </div>
    </section>
  )
}

/* ---------------- 平台集 ---------------- */
type Plat = { name: string; loggedIn: boolean; logging?: boolean }
function Platforms({ list, onLogin }: { list: Plat[]; onLogin: (name: string) => void }) {
  const n = list.filter((p) => p.loggedIn).length
  const ok = n >= S.minPlatforms
  return (
    <section className="sp-block">
      <header className="sp-block__head">
        <h3 className="sp-block__title">
          平台集 <em>*</em>
        </h3>
        <span className="sp-block__end sp-plats__sum num">
          {ok ? (
            <Status tone="success">
              已登录 {n} / {list.length} · 已达最低要求
            </Status>
          ) : (
            <Status tone="warning">
              已登录 {n} / {list.length} · 未达 {S.minPlatforms} 个，检索被阻断
            </Status>
          )}
        </span>
        {/* 登录说明收起为提示按钮，悬浮 / 聚焦显示 */}
        <IconButton className="sp-tip" icon={I.IconHelp} size="row" label="五个平台使用后端配置中的用户名和密码自动登录。登录失败时点「登录」再触发一次，仍使用配置账号，页面不录入密码。连续自动失败 3 次将锁定并告警；锁定后自动登录跳过该平台，手动「登录」仍可触发。" />
      </header>
      <ul className="sp-plats">
        {list.map((p) => (
          <li key={p.name} className="sp-plat">
            <span className={`sp-plat__dot ${p.loggedIn ? 'st-success' : 'st-neutral'}`} aria-hidden="true" />
            <span className="sp-plat__name">{p.name}</span>
            <span className="sp-plat__end">
              {p.loggedIn ? (
                <Badge tone="success">已登录</Badge>
              ) : (
                <Button variant="secondary" loading={p.logging} onClick={() => onLogin(p.name)}>
                  {p.logging ? '登录中…' : '登录'}
                </Button>
              )}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/* ---------------- 页面 ---------------- */
export function SearchPage() {
  const [kws, setKws] = useState<Kw[]>(() => S.keywords.map((w) => ({ word: w, on: true })))
  const [date, setDate] = useState(S.dateRanges[2])
  const [region, setRegion] = useState(S.regions[0])
  const [plats, setPlats] = useState<Plat[]>(() => S.platforms.map((p) => ({ ...p })))

  // 首次进入为已保存状态
  useLayoutEffect(() => setStore({ dirty: false, enabled: S.keywords.length, error: false }), [])
  const touch = () => setStore({ dirty: true })
  const changeKws = (l: Kw[]) => {
    setKws(l)
    const enabled = l.filter((k) => k.on).length
    setStore({ dirty: true, enabled, error: store.error && enabled < S.minKeywords })
  }
  const login = (name: string) => {
    touch()
    setPlats((l) => l.map((p) => (p.name === name ? { ...p, logging: true } : p)))
    window.setTimeout(() => setPlats((l) => l.map((p) => (p.name === name ? { ...p, logging: false, loggedIn: true } : p))), 1200)
  }

  return (
    <div className="sp">
      <div className="sp-card">
        <Keywords list={kws} onChange={changeKws} />
        <section className="sp-block sp-ranges">
          <Field label="发布日期范围" required htmlFor="sp-date">
            <Select id="sp-date" options={S.dateRanges} value={date} aria-label="发布日期范围" onChange={(e) => (setDate(e.target.value), touch())} />
          </Field>
          <Field label="区域范围" required htmlFor="sp-region">
            <Select id="sp-region" options={S.regions} value={region} aria-label="区域范围" onChange={(e) => (setRegion(e.target.value), touch())} />
          </Field>
        </section>
      </div>
      {/* 平台集独立一张卡片 */}
      <div className="sp-card">
        <Platforms list={plats} onLogin={login} />
      </div>
    </div>
  )
}
