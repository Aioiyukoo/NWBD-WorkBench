import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '../../ds/components/Button'
import { Drawer, useOverlay } from '../../ds/components/Dialog'
import { EmptyState } from '../../ds/components/EmptyState'
import { TextInput } from '../../ds/components/Input'
import { Pagination } from '../../ds/components/Pagination'
import { Table } from '../../ds/components/Table'
import { Status, Tag } from '../../ds/components/Tag'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { logs, type LogEntry, type LogTag } from '../../data/logs'
import './logs.css'

/*
 * 任务日志（一级页 #/logs）：说明 / 计数 / 导出 + 搜索 / 项目筛选 + 日志表；
 * 点行 → 日志详情抽屉（720）；点产出成果 → 文件预览抽屉（720），两者互不触发。
 */
export const TAG_TONE: Record<LogTag, 'success' | 'danger' | 'warning' | 'info'> = { 通过: 'success', 完成: 'success', 阻断: 'danger', 超时: 'warning', 进行中: 'info' }
const ALL = '全部项目'
/** YYYY-MM-DD HH:mm → M/D HH:mm（月日不补零） */
/** 起止时间：同日 11-09 11:42 → 15:42；跨天 11-09 23:40 → 11-10 01:10（补零、等宽数字） */
const range = (a: string, b: string) => {
  const md = (s: string) => s.slice(5, 10)
  const hm = (s: string) => s.slice(11, 16)
  return md(a) === md(b) ? `${md(a)} ${hm(a)} → ${hm(b)}` : `${md(a)} ${hm(a)} → ${md(b)} ${hm(b)}`
}
/** 横幅底色：阻断 > 超时 > 进行中 > 通过 / 完成 */
const bannerTone = (tags: LogTag[]) => (tags.includes('阻断') ? 'danger' : tags.includes('超时') ? 'warning' : tags.includes('进行中') ? 'info' : 'success')
const BANNER_ICON = { success: I.IconSuccess, danger: I.IconDanger, warning: I.IconWarning, info: I.IconInfo }

function useDebounced<T>(v: T, ms: number) {
  const [d, setD] = useState(v)
  useEffect(() => {
    const t = window.setTimeout(() => setD(v), ms)
    return () => window.clearTimeout(t)
  }, [v, ms])
  return d
}

/* ---------------- 日志详情抽屉 ---------------- */
function LogDrawer({ ctl, log, onOutput }: { ctl: ReturnType<typeof useOverlay>; log: LogEntry | null; onOutput: () => void }) {
  const toast = useToast()
  if (!log) return <Drawer ctl={ctl} size="lg" title="日志详情">{null}</Drawer>
  const tone = bannerTone(log.tags)
  const Icon = BANNER_ICON[tone]
  const kv = (rows: [string, React.ReactNode][]) => (
    <dl className="tl-kv">
      {rows.map(([k, v]) => (
        <div key={k} className="tl-kv__row">
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  )
  return (
    <Drawer
      ctl={ctl}
      size="lg"
      title={
        <span className="tl-dtitle">
          日志详情
          <Tag>{log.id}</Tag>
        </span>
      }
      footer={
        <>
          <Button variant="ghost" onClick={() => ctl.hide()}>
            关闭
          </Button>
          <Button variant="secondary" icon={I.IconDownload} onClick={() => toast(`已导出 ${log.id}`)}>
            导出本条日志
          </Button>
        </>
      }
    >
      <div className="tl-detail">
        <div className={`tl-banner st-${tone}`}>
          <Icon className="tl-banner__icon" aria-hidden="true" />
          <div>
            <p className="tl-banner__title">
              {log.node} · {log.tags.join(' · ')} · {log.timing}
            </p>
            <p className="tl-banner__sub">{log.output}</p>
          </div>
        </div>
        <section className="tl-sec">
          <h4 className="tl-sec__title">基本信息</h4>
          {kv([
            ['项目名称', `${log.project}（${log.code}）`],
            ['流程节点', `${log.node} · ${log.stage}`],
            ['开始时间', <span className="num">{log.start}</span>],
            ['截止时间', <span className="num">{log.end}</span>],
            ['处理耗时', <span className="num">{log.hours} 小时</span>],
            ['积分消耗', <span className="num">{log.pointsNote ?? `${log.points} 分`}</span>],
          ])}
        </section>
        <section className="tl-sec">
          <h4 className="tl-sec__title">执行信息</h4>
          {kv([
            [
              '执行结果',
              <button type="button" className="tl-output" onClick={onOutput}>
                <span className="tl-output__text tl-output__text--wrap">{log.output}</span>
                <span aria-hidden="true">›</span>
              </button>,
            ],
            ['动作类型', log.action],
            ['留痕编号', <span className="num">{log.id}</span>],
            ['操作人', log.operator],
          ])}
        </section>
        <section className="tl-sec">
          <h4 className="tl-sec__title">依据与过程</h4>
          <dl className="tl-kv tl-kv--full">
            <div className="tl-kv__row">
              <dt>输入依据</dt>
              <dd>{log.basis}</dd>
            </div>
            <div className="tl-kv__row">
              <dt>过程说明</dt>
              <dd>{log.process}</dd>
            </div>
          </dl>
        </section>
      </div>
    </Drawer>
  )
}

/* ---------------- 资料成果抽屉 ---------------- */
type OutFile = { name: string; size: string; kind: 'pdf' | 'excel' | 'zip' }
/** 成果文件：H-8842 用指定 3 个；其余按该行执行结果生成 2–3 个同结构文件 */
function filesOf(l: LogEntry): OutFile[] {
  if (l.id === 'H-8842')
    return [
      { name: '五表评审核验报告_V1.0.pdf', size: '1.7 MB', kind: 'pdf' },
      { name: '方案与评审表自动校验_过程记录.xlsx', size: '0.4 MB', kind: 'excel' },
      { name: '输入依据与文件快照.zip', size: '8 MB', kind: 'zip' },
    ]
  const main = l.output.split(' · ')[0].replace(/（.*?）/g, '').trim()
  const n = Number(l.id.slice(2))
  const list: OutFile[] = [
    { name: `${main}.pdf`, size: `${(0.6 + (n % 7) * 0.3).toFixed(1)} MB`, kind: 'pdf' },
    { name: `${l.node}_过程记录.xlsx`, size: `${(0.2 + (n % 4) * 0.1).toFixed(1)} MB`, kind: 'excel' },
  ]
  if (n % 2 === 0) list.push({ name: '输入依据与文件快照.zip', size: `${3 + (n % 6)} MB`, kind: 'zip' })
  return list
}

function OutputDrawer({ ctl, log }: { ctl: ReturnType<typeof useOverlay>; log: LogEntry | null }) {
  const toast = useToast()
  if (!log) return <Drawer ctl={ctl} size="lg" title="资料成果">{null}</Drawer>
  const files = filesOf(log)
  return (
    <Drawer
      ctl={ctl}
      size="lg"
      title={`资料成果 · ${log.node}`}
      footer={
        <>
          <Button variant="ghost" onClick={() => ctl.hide()}>
            关闭
          </Button>
          <Button variant="secondary" icon={I.IconDownload} onClick={() => toast(`已打包导出 ${files.length} 个成果文件`)}>
            打包导出
          </Button>
        </>
      }
    >
      <div className="tl-detail">
        <div className="tl-banner st-success">
          <I.IconSuccess className="tl-banner__icon" aria-hidden="true" />
          <div>
            <p className="tl-banner__title">{log.output}</p>
            <p className="tl-banner__sub">成果已归档，文件哈希写入留痕 {log.id}，可直接用于复盘、审计与考核</p>
          </div>
        </div>
        <section className="tl-sec">
          <h4 className="tl-sec__title">基本信息</h4>
          <dl className="tl-kv tl-kv--full">
            {(
              [
                ['项目名称', `${log.project}（${log.code}）`],
                ['流程节点', `${log.node} · ${log.stage}`],
                ['产出时间', `${log.start} · 耗时 ${log.hours} 小时 · 消耗 ${log.points} 分`],
                ['归档位置', `/data/bidding/files/${log.code}/成果/${log.id}/`],
              ] as [string, string][]
            ).map(([k, v]) => (
              <div key={k} className="tl-kv__row">
                <dt>{k}</dt>
                <dd className={k === '项目名称' || k === '流程节点' ? undefined : 'num'}>{v}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="tl-sec">
          <h4 className="tl-sec__title">
            成果文件（<span className="num">{files.length}</span>）
          </h4>
          <ul className="tl-files">
            {files.map((f) => (
              <li key={f.name} className="tl-file">
                <img src={`/icons/filetype-${f.kind}.svg`} alt="" aria-hidden="true" width={24} height={24} />
                <span className="tl-file__text">
                  <span className="tl-file__name" data-tip={f.name}>
                    {f.name}
                  </span>
                  <span className="tl-file__meta num">{f.size} · 已归档</span>
                </span>
                <span className="tl-file__ops">
                  <Button variant="link" icon={I.IconPreviewer} onClick={() => toast('预览暂未接入')}>
                    预览
                  </Button>
                  <Button variant="link" icon={I.IconDownload} onClick={() => toast('已开始下载')}>
                    下载
                  </Button>
                </span>
              </li>
            ))}
          </ul>
          <p className="tl-note">成果须经人工确认后方可归档（A08 / A11）；下载件与归档件哈希一致，定稿后修改须走变更单（G06）。</p>
        </section>
      </div>
    </Drawer>
  )
}

/* ---------------- 页面 ---------------- */
export function LogsPage() {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [proj, setProj] = useState(ALL)
  const kw = useDebounced(q.trim().toLowerCase(), 150)
  const detail = useOverlay('drawer')
  const preview = useOverlay('drawer')
  const [active, setActive] = useState<LogEntry | null>(null)

  const rows = useMemo(
    () => logs.filter((l) => (proj === ALL || l.project === proj) && (!kw || l.project.toLowerCase().includes(kw) || l.code.toLowerCase().includes(kw) || l.node.toLowerCase().includes(kw))),
    [kw, proj],
  )
  // 分页：每页固定 10 条（已按开始时间倒序）；搜索 / 筛选变化回到第 1 页；≤ 10 条不显示分页条
  const PAGE = 10
  const [page, setPage] = useState(1)
  const pages = Math.max(1, Math.ceil(rows.length / PAGE))
  useEffect(() => setPage(1), [kw, proj])
  const pageRows = rows.slice((page - 1) * PAGE, page * PAGE)
  const listRef = useRef<HTMLElement>(null)
  const goPage = (p: number) => {
    setPage(p)
    // 翻页后表格回到顶部（只在表格顶部已滚出视野时滚动）
    const el = listRef.current
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' })
  }
  const openDetail = (l: LogEntry) => (setActive(l), detail.show())
  const openOutput = (l: LogEntry) => (setActive(l), preview.show())
  const clear = () => (setQ(''), setProj(ALL))

  return (
    <div className="lg">
      <div className="tl-tools">
        <div className="tl-search">
          <TextInput icon={<I.IconSearch />} placeholder="搜索项目 / 节点名称" aria-label="搜索项目 / 节点名称" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <span className="tl-tools__export">
          <Button variant="secondary" icon={I.IconDownload} onClick={() => toast(`已导出当前 ${rows.length} 条日志`)}>
            导出日志
          </Button>
        </span>
      </div>

      <section className="tl-list" aria-label="日志明细" ref={listRef}>
        {rows.length ? (
          // ds Table 不支持行点击：在容器上委托，按行内标记找到对应日志；产出成果链接 stopPropagation 互不触发
          <div
            className="tl-table"
            onClick={(e) => {
              const id = (e.target as HTMLElement).closest('tr')?.querySelector<HTMLElement>('[data-log]')?.dataset.log
              const l = id && logs.find((x) => x.id === id)
              if (l) openDetail(l)
            }}
          >
            {/* 9 列单行：左冻结「项目名称」（首列 xl）、右冻结「产出成果」（ds 操作列）；冻结由 ds Table 在溢出时自动处理 */}
            <Table<LogEntry>
              rowKey={(r) => r.id}
              rows={pageRows}
              footer={
                rows.length > PAGE ? (
                  <footer className="list-pager">
                    <span className="tl-pager__total num">
                      共 {rows.length} 条 · 每页 {PAGE} 条
                    </span>
                    <Pagination page={page} total={pages} onChange={goPage} />
                  </footer>
                ) : undefined
              }
              columns={[
                { key: 'project', title: '项目名称', width: 'xl', render: (r) => <span data-log={r.id}>{r.project}</span> },
                { key: 'code', title: '项目编号', width: 'md', render: (r) => <span className="num">{r.code}</span> },
                { key: 'node', title: '流程节点', width: 'lg', render: (r) => r.node },
                { key: 'stage', title: '动作 · 阶段', width: 'md', render: (r) => `${r.action} · ${r.stage}` },
                { key: 'range', title: '起止时间', width: 'lg', render: (r) => <span className="num">{range(r.start, r.end)}</span> },
                {
                  key: 'hours',
                  title: '耗时',
                  width: 'sm',
                  numeric: true,
                  render: (r) => (
                    <span className="tl-hours">
                      {r.hours} h
                      {/* 超时：耗时值后的 warning 小标识，不进执行结果列 */}
                      {r.tags.includes('超时') && (
                        <span className="tl-overtime">
                          <I.IconClock aria-hidden="true" />
                          超时
                        </span>
                      )}
                    </span>
                  ),
                },
                { key: 'points', title: '积分消耗', width: 'xs', numeric: true, render: (r) => `${r.points} 分` },
                {
                  key: 'result',
                  title: '执行结果',
                  width: 'xs',
                  render: (r) => {
                    const t = r.tags.find((x) => x !== '超时')
                    return t ? <Status tone={TAG_TONE[t]}>{t}</Status> : null
                  },
                },
              ]}
              actions={(r) => (
                <Button
                  variant="link"
                  icon={I.IconFolder}
                  aria-label={`查看产出成果：${r.output}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    openOutput(r)
                  }}
                >
                  查看
                </Button>
              )}
            />
          </div>
        ) : (
          <div className="filter-empty">
            <EmptyState state="empty" emptyText="没有符合条件的日志" />
            <Button variant="link" onClick={clear}>
              清空筛选
            </Button>
          </div>
        )}
      </section>

      <LogDrawer
        ctl={detail}
        log={active}
        onOutput={() => {
          // 同一时刻只允许一层抽屉：先关详情，待退出动效结束后再开资料成果
          detail.hide()
          window.setTimeout(() => preview.show(), 200)
        }}
      />
      <OutputDrawer ctl={preview} log={active} />
    </div>
  )
}
