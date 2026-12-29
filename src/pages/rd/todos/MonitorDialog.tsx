import { useEffect, useRef, useState } from 'react'
import { Button, IconButton } from '../../../ds/components/Button'
import { Dialog, type OverlayCtl } from '../../../ds/components/Dialog'
import { Tag } from '../../../ds/components/Tag'
import { useToast } from '../../../ds/components/Toast'
import * as I from '../../../ds/lib/icons'
import { useRdTodos, type Run } from '../../../data/rdTodos'

/*
 * 执行监控（Dialog，约 960 宽）。
 * ds Dialog 的底部固定为「关闭」、头部无 ✕：这里在业务层用样式补齐——隐藏内置「关闭」，footerExtra 放「自动刷新说明 + 刷新」，
 * ✕ 绝对定位到头部右侧（见 rd-todos.css 的 .dialog:has(.td-mon)，已记 DS-TODO）。打开期间每 10 秒自动刷新，关闭后停止。
 */
const AUTO_MS = 10_000

function RunItem({ r }: { r: Run }) {
  const toast = useToast()
  return (
    <li className="td-run">
      <div className="td-run__top">
        <span className="td-run__title">{r.title}</span>
        <span className="pcard__tag is-warning">
          <Tag>{r.status}</Tag>
        </span>
        <span className="td-run__proj">{r.project}</span>
      </div>
      <div className="td-run__meta">
        <span>
          {r.executor} · {r.model} · 第 <span className="num">{r.attempt}</span> 次 · 开始 <span className="num">{r.start}</span> · 结束 <span className="num">{r.end}</span>
        </span>
        <Button variant="link" onClick={() => toast('日志页待建设')}>
          查看日志
        </Button>
      </div>
      <p className="td-run__note">{r.note}</p>
    </li>
  )
}

export function MonitorDialog({ ctl }: { ctl: OverlayCtl }) {
  const { running, recent } = useRdTodos()
  const [refreshing, setRefreshing] = useState(false)
  const [, bump] = useState(0)
  const timer = useRef(0)
  const refresh = () => {
    setRefreshing(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => (bump((n) => n + 1), setRefreshing(false)), 500)
  }
  // 打开期间自动刷新；关闭后停止
  useEffect(() => {
    if (!ctl.open) return
    const id = window.setInterval(() => bump((n) => n + 1), AUTO_MS)
    return () => window.clearInterval(id)
  }, [ctl.open])
  useEffect(() => () => window.clearTimeout(timer.current), [])

  return (
    <Dialog
      ctl={ctl}
      title="执行监控"
      variant="long"
      footerExtra={
        <>
          <span className="td-mon__auto">每 10 秒自动刷新</span>
          <Button loading={refreshing} onClick={refresh}>
            刷新
          </Button>
        </>
      }
    >
      <div className="td-mon">
        {running.length === 0 ? (
          <p className="td-mon__tip" role="status">
            当前没有运行中的执行
          </p>
        ) : (
          <ul className="td-mon__list">
            {running.map((r) => (
              <RunItem key={r.id} r={r} />
            ))}
          </ul>
        )}
        <section aria-label="最近执行">
          <h3 className="td-mon__h">
            最近执行 · <span className="num">{recent.length}</span> 条
          </h3>
          <ul className="td-mon__list">
            {recent.map((r) => (
              <RunItem key={r.id} r={r} />
            ))}
          </ul>
        </section>
        <span className="td-mon__x">
          <IconButton icon={I.IconX} label="关闭" size="md" onClick={() => ctl.hide()} />
        </span>
      </div>
    </Dialog>
  )
}
