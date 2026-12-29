import { useEffect, useMemo, useState } from 'react'
import { Button, IconButton } from '../../../ds/components/Button'
import { Dialog, type OverlayCtl } from '../../../ds/components/Dialog'
import { EmptyState } from '../../../ds/components/EmptyState'
import { Table } from '../../../ds/components/Table'
import { Status } from '../../../ds/components/Tag'
import * as I from '../../../ds/lib/icons'
import { TODAY, monthGrid, parseMonth, shiftMonth, tasksOn, type Person } from '../../../data/rdResources'

/*
 * 人员资源详情（合并「明细 + 日历」）：同一个 Dialog，两个下划线选项卡「在办任务 / 资源日历」。
 * ds Dialog 头部无 ✕、底部固定「关闭」：业务层用样式补齐（见 rd-resources.css 的 .dialog:has(.rs-dlg)，未改 src/ds）。
 * 月份状态放在弹窗层：切换选项卡不丢当前月份；每次打开回到今天所在月与「资源日历」。
 */
type Tab = 'tasks' | 'cal'
const WEEK = ['周一', '周二', '周三', '周四', '周五', '周六', '周日']
const dash = (v: string | null) => v ?? '—'

function TasksTab({ p }: { p: Person }) {
  if (!p.tasks.length) return <EmptyState state="empty" emptyText="暂无在办任务" />
  return (
    <div>
      <Table
        columns={[
          { key: 'name', title: '任务', width: 'fill' },
          { key: 'project', title: '项目', width: 'md' },
          { key: 'type', title: '类型', width: 'md' },
          { key: 'status', title: '状态', width: 'sm', render: (t) => <Status tone={t.status === '进行中' ? 'info' : 'success'}>{t.status}</Status> },
          { key: 'range', title: '计划起止', width: 'lg', render: (t) => <span className="num">{`${dash(t.start)} ~ ${dash(t.end)}`}</span> },
        ]}
        rows={p.tasks}
        rowKey={(t) => t.id}
      />
    </div>
  )
}

function CalendarTab({ p, month, onMonth }: { p: Person; month: { y: number; m: number }; onMonth: (v: { y: number; m: number }) => void }) {
  const cells = useMemo(() => monthGrid(month.y, month.m), [month])
  const go = (d: number) => onMonth(shiftMonth(month.y, month.m, d))
  return (
    <div className="rs-cal">
      <div className="rs-cal__bar">
        <div className="rs-cal__nav">
          <IconButton icon={I.IconChevronLeft} label="上个月" size="md" onClick={() => go(-1)} />
          <span className="rs-cal__title num" aria-live="polite">
            {month.y}年{month.m + 1}月
          </span>
          <IconButton icon={I.IconChevronRight} label="下个月" size="md" onClick={() => go(1)} />
        </div>
        <Button onClick={() => onMonth(parseMonth(TODAY))}>今天</Button>
      </div>
      <div className="rs-cal__grid" role="grid" aria-label={`${month.y}年${month.m + 1}月资源日历`}>
        {WEEK.map((w) => (
          <div key={w} className="rs-cal__wk" role="columnheader">
            {w}
          </div>
        ))}
        {cells.map((c) => {
          const ts = tasksOn(p, c.date)
          const today = c.date === TODAY
          const overdue = ts.some((t) => t.overdue)
          const cls = ['rs-cal__cell', c.other && 'is-other', c.weekend && 'is-weekend', ts.length && 'has-task', overdue && 'is-overdue'].filter(Boolean).join(' ')
          return (
            <div key={c.date} className={cls} role="gridcell" aria-label={`${c.date}${today ? ' 今天' : ''}${ts.length ? `，任务：${ts.map((t) => t.name).join('、')}` : ''}`}>
              <span className={`rs-cal__d num ${today ? 'is-today' : ''}`}>{c.day}</span>
              {ts.length > 0 && (
                <ul className="rs-cal__tasks">
                  {ts.slice(0, 2).map((t) => (
                    <li key={t.id} className={t.overdue ? 'is-overdue' : t.done ? 'is-done' : ''} title={t.name}>
                      <span className="rs-cal__bar" aria-hidden="true" />
                      <span className="rs-cal__name">{t.name}</span>
                    </li>
                  ))}
                  {ts.length > 2 && <li className="rs-cal__more">+{ts.length - 2}</li>}
                </ul>
              )}
            </div>
          )
        })}
      </div>
      <ul className="rs-cal__legend" aria-label="图例">
        {(
          [
            ['task', '有任务'],
            ['today', '今天'],
            ['free', '空闲'],
            ['weekend', '周末'],
            ['overdue', '逾期任务'],
          ] as const
        ).map(([k, l]) => (
          <li key={k}>
            <span className={`rs-cal__sw is-${k}`} aria-hidden="true" />
            {l}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function PersonDialog({ ctl, person }: { ctl: OverlayCtl; person: Person | null }) {
  const [tab, setTab] = useState<Tab>('cal')
  const [month, setMonth] = useState(() => parseMonth(TODAY))
  useEffect(() => {
    if (ctl.open) (setTab('cal'), setMonth(parseMonth(TODAY)))
  }, [ctl.open])
  const p = person
  return (
    <Dialog
      ctl={ctl}
      variant="long"
      title={
        p ? (
          <>
            {p.name}
            <span className="rs-dlg__release">截止释放日 {dash(p.release)}</span>
          </>
        ) : (
          '资源详情'
        )
      }
    >
      <div className="rs-dlg">
        {p && (
          <>
            <div className="tabs rs-dlg__tabs" role="tablist" aria-label="资源详情">
              <button type="button" role="tab" aria-selected={tab === 'cal'} onClick={() => setTab('cal')}>
                资源日历
              </button>
              <button type="button" role="tab" aria-selected={tab === 'tasks'} onClick={() => setTab('tasks')}>
                在办任务 <span className="num">{p.tasks.length}</span>
              </button>
            </div>
            <div role="tabpanel">{tab === 'tasks' ? <TasksTab p={p} /> : <CalendarTab p={p} month={month} onMonth={setMonth} />}</div>
          </>
        )}
        <span className="rs-dlg__x">
          <IconButton icon={I.IconX} label="关闭" size="md" onClick={() => ctl.hide()} />
        </span>
      </div>
    </Dialog>
  )
}
