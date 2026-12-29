import { useMemo, useState } from 'react'
import * as I from '../../lib/icons'
import { AppShell, type NavGroup } from '../shell/AppShell'
import { TbButton, TbDivider, TbFilter, TbSearch, TbSort, type SortDir, type SortRule } from '../shell/TopBar'
import { demoNav } from '../shell/demoNav'
import { Table, TableCell, RowActions, type Column } from '../../components/Table'
import { Pagination } from '../../components/Pagination'
import { Card } from '../../components/Card'
import { Status } from '../../components/Tag'
import { useToast } from '../../components/Toast'
import { listRows, statusMeta, type RecordRow, type RecordStatus } from '../../fixtures/list'

/* 列表页模板：顶栏（搜索 / 筛选 / 排序 / 主行动）+ 工具条（状态选项卡 / 批量操作 / 视图切换）+ 表格 + 分页。
 * 一级页面：顶栏只显示标题，不显示面包屑。数据从 props 传入，缺省用 fixtures。 */

const integer = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 })
const TABS: ('all' | RecordStatus)[] = ['all', 'active', 'pending', 'processing', 'overdue', 'draft']

/** 视图切换（分段控件，模板内私有） */
function ViewSwitch({ value, onChange }: { value: 'list' | 'tiles'; onChange: (v: 'list' | 'tiles') => void }) {
  const opts: ['list' | 'tiles', typeof I.IconList, string][] = [
    ['list', I.IconList, '列表视图'],
    ['tiles', I.IconTiles, '卡片视图'],
  ]
  return (
    <div className="segmented segmented--compact" role="group" aria-label="视图">
      {opts.map(([k, Ico, label]) => (
        <button key={k} type="button" aria-pressed={value === k} aria-label={label} data-tip={label} onClick={() => onChange(k)}>
          <Ico />
        </button>
      ))}
    </div>
  )
}

export function ListPage({
  title = '列表',
  rows = listRows,
  total = 128,
  pageCount = 12,
  nav = demoNav,
  current = '#/',
  primaryAction = '新建',
  batchAction = '批量处理',
  loading = false,
  onOpen = () => (location.hash = '#/detail'),
}: {
  title?: string
  rows?: RecordRow[]
  /** 服务端总条数（分页文案用） */
  total?: number
  pageCount?: number
  nav?: NavGroup[]
  current?: string
  primaryAction?: string
  batchAction?: string
  loading?: boolean
  onOpen?: (row: RecordRow) => void
}) {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [status, setStatus] = useState<'all' | RecordStatus>('all')
  const [view, setView] = useState<'list' | 'tiles'>('list')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<Record<string, string[]>>({})
  const [rule, setRule] = useState<SortRule>('更新时间')
  const [dir, setDir] = useState<SortDir>('倒序')
  const groups = useMemo(() => [...new Set(rows.map((r) => r.group))], [rows])

  const data = useMemo(() => {
    const gs = filters['分组'] ?? []
    const d = rows.filter((r) => (status === 'all' || r.status === status) && (r.name + r.code + r.owner).includes(q.trim()) && (!gs.length || gs.includes(r.group)))
    const key = (r: RecordRow) => (rule === '名称' ? r.name : rule === '创建时间' ? r.code : r.updated)
    return [...d].sort((x, y) => key(x).localeCompare(key(y), 'zh-CN') * (dir === '正序' ? 1 : -1))
  }, [rows, q, status, filters, rule, dir])
  const picked = data.filter((r) => selected.has(r.id)).length

  // 列宽只用档位：主信息 xl（溢出时冻结）、编号 sm、状态 xs、负责人 fill（可伸缩列）、时间 md；勾选列与操作列由组件固定
  const columns: Column<RecordRow>[] = [
    {
      key: 'name',
      title: '名称',
      width: 'xl',
      render: (r) => (
        <TableCell.Primary onClick={() => onOpen(r)} sub={r.group}>
          {r.name}
        </TableCell.Primary>
      ),
    },
    { key: 'code', title: '编号', width: 'sm', className: 'list-dim' },
    { key: 'status', title: '状态', width: 'xs', render: (r) => <Status tone={statusMeta[r.status].tone}>{statusMeta[r.status].label}</Status> },
    { key: 'owner', title: '负责人', width: 'fill', className: 'list-dim' },
    { key: 'updated', title: '更新时间', width: 'md', className: 'num list-dim' },
  ]

  return (
    <AppShell
      nav={nav}
      current={current}
      title={title}
      actions={
        <>
          <TbSearch value={q} onChange={setQ} placeholder="搜索名称、编号、负责人" />
          <TbFilter groups={[{ name: '分组', options: groups }]} value={filters} onChange={setFilters} />
          <TbSort rule={rule} dir={dir} onChange={(r, d) => (setRule(r), setDir(d))} />
          <TbDivider />
          <TbButton primary icon={<I.IconPlus />} onClick={() => toast(primaryAction)}>
            {primaryAction}
          </TbButton>
        </>
      }
    >
      <div className="g24 list-page">
        <section className="list-block span-24">
          <div className="list-toolbar">
            <div className="tabs tabs--bare" role="tablist" aria-label="状态筛选">
              {TABS.map((s) => (
                <button key={s} role="tab" aria-selected={status === s} onClick={() => setStatus(s)}>
                  {s === 'all' ? '全部' : statusMeta[s].label}
                  <span className="num">{s === 'all' ? total : rows.filter((r) => r.status === s).length}</span>
                  {s === 'all' ? ' 条' : null}
                </button>
              ))}
            </div>
            <div className="list-toolbar__tools">
              {picked > 0 && (
                <>
                  <span className="label-xs">
                    已选 <span className="num">{picked}</span>
                  </span>
                  <button className="btn btn--secondary btn--sm" onClick={() => toast(`${batchAction}：${picked} 项`)}>
                    {batchAction}
                  </button>
                </>
              )}
              <ViewSwitch value={view} onChange={setView} />
            </div>
          </div>

          {view === 'list' ? (
            <Table
              columns={columns}
              rows={data}
              rowKey={(r) => r.id}
              rowLabel={(r) => r.name}
              selectable
              selected={selected}
              onSelectChange={setSelected}
              loading={loading}
              emptyText="没有符合条件的记录"
              actions={(r) => (
                <RowActions
                  primary="查看"
                  items={[{ label: '编辑' }, { label: '复制' }, { label: '删除', danger: true }]}
                  onAction={(a) => (a === '查看' ? onOpen(r) : toast(`${a}：${r.name}`))}
                />
              )}
              footer={
                <footer className="list-pager">
                  <span>
                    第 <span className="num">{data.length ? `1–${data.length}` : 0}</span> 条，共 <span className="num">{total}</span> 条
                  </span>
                  <Pagination page={page} total={pageCount} onChange={setPage} />
                </footer>
              }
            />
          ) : (
            <div className="g24">
              {data.map((r) => (
                <div key={r.id} className="span-8">
                  <Card
                    title={r.name}
                    subtitle={<span className="num">{r.code}</span>}
                    status={<Status tone={statusMeta[r.status].tone}>{statusMeta[r.status].label}</Status>}
                    footer={
                      <span>
                        更新 <span className="num">{r.updated.slice(0, 10)}</span>
                      </span>
                    }
                    footerActions={
                      <button className="btn btn--text" onClick={(e) => (e.stopPropagation(), onOpen(r))}>
                        查看
                      </button>
                    }
                    selected={selected.has(r.id)}
                    onClick={() =>
                      setSelected((s) => {
                        const n = new Set(s)
                        if (n.has(r.id)) n.delete(r.id)
                        else n.add(r.id)
                        return n
                      })
                    }
                  >
                    <dl className="kv">
                      <dt>金额（元）</dt>
                      <dd className="num">{integer.format(r.amount)}</dd>
                      <dt>分组</dt>
                      <dd>{r.group}</dd>
                    </dl>
                  </Card>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  )
}
