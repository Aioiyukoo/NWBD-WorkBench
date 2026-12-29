import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Button, IconButton } from '../../../ds/components/Button'
import { useOverlay } from '../../../ds/components/Dialog'
import { useToast } from '../../../ds/components/Toast'
import * as I from '../../../ds/lib/icons'
import type { RdProject } from '../../../data/rdProjects'
import { getDetail, update, useRdStore } from '../../../data/rdProjectDetail'
import { PurchaseListDialog } from './RdDialogs'

/*
 * 待确认卡组（页面顶部通栏，跨左内容 + 右对话）。
 * 单条：一张 warning 浅底卡，无标题 / 计数 / 圆点 / 箭头。
 * 多条：最前一条为当前卡，后面最多叠 2 张背景卡（只露上沿，向上错位、左右内缩、z 轴在下）；
 *   当前卡上 ‹ › + 圆点切换；所有卡在同一网格格内叠放（高度 = 最高一张），切卡 / 确认时不跳高。
 * 确认：当前卡收起、下一张升为当前；全部确认后整块折叠消失。
 */
export function RdPending({ p }: { p: RdProject }) {
  useRdStore()
  const toast = useToast()
  const list = useOverlay()
  const items = getDetail(p).pending
  const [idx, setIdx] = useState(0)
  const [leaving, setLeaving] = useState<string | null>(null)
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const n = items.length
  if (!n) return null
  const cur = Math.min(idx, n - 1)
  const layers = Math.min(n - 1, 2)
  const go = (dx: number) => setIdx((cur + dx + n) % n)

  const confirm = () => {
    const it = items[cur]
    if (leaving) return
    toast(it.doneToast)
    setLeaving(it.id)
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    timer.current = window.setTimeout(
      () => {
        update(p, (d) => {
          d.pending = d.pending.filter((x) => x.id !== it.id)
        })
        setIdx(cur >= n - 1 ? 0 : cur) // 下一张升为当前；已是最后一张则回到第一张
        setLeaving(null)
      },
      reduce ? 0 : 200,
    )
  }

  return (
    <section className={`rdp ${leaving && n === 1 ? 'is-closing' : ''}`} aria-label="待确认事项">
      <div className="rdp__clip">
        <div className="rdp__stack" style={{ '--layers': layers } as CSSProperties}>
          {items.map((it, i) => {
            const k = (i - cur + n) % n
            const front = k === 0
            return (
              <article
                key={it.id}
                className={`rdp-card ${front ? 'is-front' : ''} ${leaving === it.id ? 'is-leaving' : ''}`}
                style={{ '--k': Math.min(k, 2), zIndex: n - k } as CSSProperties}
                inert={!front}
                aria-hidden={!front || undefined}
              >
                <I.IconWarning className="rdp-card__icon" aria-hidden="true" />
                <div className="rdp-card__body">
                  <p className="rdp-card__title">{it.title}</p>
                  <p className="rdp-card__desc">{it.desc}</p>
                </div>
                <div className="rdp-card__actions">
                  {n > 1 && front && (
                    <div className="rdp-pager" role="group" aria-label="切换待确认事项">
                      <IconButton icon={I.IconChevronLeft} label="上一条" size="row" onClick={() => go(-1)} />
                      <div className="rdp-pager__dots">
                        {items.map((d, j) => (
                          <button key={d.id} type="button" className={`rdp-dot ${j === cur ? 'is-on' : ''}`} aria-label={`切换到第 ${j + 1} 条`} aria-current={j === cur || undefined} onClick={() => setIdx(j)} />
                        ))}
                      </div>
                      <IconButton icon={I.IconChevronRight} label="下一条" size="row" onClick={() => go(1)} />
                    </div>
                  )}
                  <Button variant="ghost" onClick={() => list.show()}>
                    查看清单
                  </Button>
                  <Button onClick={confirm}>确认</Button>
                </div>
              </article>
            )
          })}
        </div>
      </div>
      <PurchaseListDialog ctl={list} items={items[cur].items} />
    </section>
  )
}
