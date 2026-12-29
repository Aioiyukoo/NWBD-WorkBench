import { Tag } from '../../ds/components/Tag'
import { IconBlocks } from '../../icons'
import { ProjectStepper } from '../../components/ProjectStepper'
import { doneCount, remaining, type Project, type StageKey } from '../../data/tasks'

export const stageHref = (id: string, key: StageKey) => `#/tasks/bidding/${id}/stage/${key}`

/* 投标项目卡片：上段标题行（名称 + 编号 | 剩余时间 · 待办）/ 下段节点条。整卡为 role=button，节点独立聚焦并阻止冒泡。 */
export function ProjectCard({ project: p, now, onOpen }: { project: Project; now: number; onOpen: () => void }) {
  const r = remaining(p, now)
  return (
    <article
      className="pcard"
      role="button"
      tabIndex={0}
      aria-label={`${p.name}，打开详情`}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          onOpen()
        }
      }}
    >
            <div className="pcard__head">
        <div className="pcard__name">
          <span className="pcard__mark" aria-hidden="true">
            <IconBlocks />
          </span>
          <h3 className="pcard__title" title={p.name}>
            {p.name}
          </h3>
          <span className="pcard__code num">{p.code}</span>
        </div>
        <div className="pcard__info">
          <span className={`pcard__tag is-${r.tone}`}>
            <Tag>投标截止 {r.text}</Tag>
          </span>
          {p.todo > 0 && (
            <span className="pcard__tag">
              <Tag>
                待办 <span className="num">{p.todo}</span>
              </Tag>
            </span>
          )}
        </div>
      </div>
      <div className="pcard__steps gap-[64px_208px]">
        <ProjectStepper variant="compact" project={p} onNode={(k) => (window.location.hash = stageHref(p.id, k).slice(1))} />
        {/* 整体进度：装饰性淡印，信息已由三个节点表达 */}
        <div className="pcard__progress" aria-hidden="true">
          <span className="pcard__progress-value">{Math.round((doneCount(p) / 3) * 100)}%</span>
        </div>
      </div>
    </article>
  )
}
