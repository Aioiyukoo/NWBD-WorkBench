import { Button } from '../../ds/components/Button'
import { Drawer, type OverlayCtl } from '../../ds/components/Dialog'
import { Badge } from '../../ds/components/Tag'
import { useToast } from '../../ds/components/Toast'
import * as I from '../../ds/lib/icons'
import { STATUS_LABEL, STATUS_TONE, currentStage, doneCount, md, ymdhm, type Project } from '../../data/tasks'
import { stageHref } from './ProjectCard'

/* 项目任务详情抽屉（720）。标题旁徽标为「当前阶段」状态，而非项目整体状态。 */
export function ProjectDrawer({ ctl, project: p }: { ctl: OverlayCtl; project: Project | null }) {
  const toast = useToast()
  if (!p) return null
  const cur = currentStage(p)
  const done = doneCount(p)
  const go = (href: string) => {
    ctl.hide()
    window.location.hash = href.slice(1)
  }
  const meta: [string, string][] = [
    ['预算', `${p.budget.toLocaleString()} 万元`],
    ['投标截止', ymdhm(p.deadline)],
    ['风险', p.risk],
    ['当前阶段', cur.name],
    ['整体进度', `${Math.round((done / 3) * 100)}% · 已完成 ${done} / 3 阶段`],
    ['项目待办', `${p.todo} 项`],
  ]
  return (
    <Drawer
      ctl={ctl}
      size="lg"
      title={`项目任务详情 · ${p.code}`}
      footer={
        <>
          <Button variant="ghost" onClick={ctl.hide}>
            关闭
          </Button>
          <Button variant="primary" onClick={() => go(stageHref(p.id, cur.key))}>
            进入当前阶段工作台
          </Button>
        </>
      }
    >
      <div className="pd">
        <div className="pd__head">
          <div className="pd__title-row">
            <h2 className="pd__title">{p.name}</h2>
            <Badge tone={STATUS_TONE[cur.status]}>
              {cur.name} · {STATUS_LABEL[cur.status]}
            </Badge>
          </div>
          <div className="pd__sub">
            <span className="num">{p.code}</span> · {p.buyer} · {p.platform}
          </div>
        </div>

        <dl className="pd__grid pd__box">
          {meta.map(([k, v]) => (
            <div key={k} className="pd__cell">
              <dt>{k}</dt>
              <dd className="num">{v}</dd>
            </div>
          ))}
        </dl>

        <section className="pd__sec pd__box">
          <h3 className="pd__sec-title">来源与原文</h3>
          <div className="pd__source">
            <span>{p.platform}</span>
            <Button variant="link" icon={I.IconExternal} onClick={() => toast('原文链接将在接入数据后打开')}>
              打开原文
            </Button>
          </div>
        </section>

        <section className="pd__sec pd__box">
          <h3 className="pd__sec-title">流程节点与产出成果</h3>
          {/* 纵向步骤条：左轨道（圆 20 + 向下连线），右侧左栏阶段信息 / 右栏产出清单 */}
          <ol className="pd-flow">
            {p.stages.map((s, i) => {
              const tone = STATUS_TONE[s.status]
              return (
                <li key={s.key} className={`pd-flow__step ${s.status === 'done' ? 'is-passed' : ''}`}>
                  <div className="pd-flow__rail" aria-hidden="true">
                    <span className={`pd-flow__dot pd-flow__dot--${s.status} st-${tone}`}>
                      {s.status === 'done' ? <I.IconCheck /> : <span className="num">{i + 1}</span>}
                    </span>
                    {i < p.stages.length - 1 && <span className="pd-flow__line" />}
                  </div>
                  <div className="pd-flow__body">
                    <div className="pd-flow__head">
                      <span className="pd-flow__name">{s.name}</span>
                      <Badge tone={tone}>{STATUS_LABEL[s.status]}</Badge>
                      <Button variant="link" className="pd-flow__link" onClick={() => toast('资料成果目录将在后续步骤中提供')}>
                        资料成果目录 →
                      </Button>
                    </div>
                    <div className="pd-flow__meta">
                      执行 <span className="num">{md(s.start)}→{md(s.end)}</span> · 主责 {s.owner}
                    </div>
                    <ul className="pd-flow__outputs">
                      {s.outputs.map((o) => (
                        <li key={o.name} className={o.done ? 'is-done' : ''} title={o.name}>
                          <span className="pd-flow__mark" aria-label={o.done ? '已完成' : '待填'}>
                            {o.done ? '✓' : '○'}
                          </span>
                          <span className="pd-flow__out-text">{o.name}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              )
            })}
          </ol>
        </section>
      </div>
    </Drawer>
  )
}
