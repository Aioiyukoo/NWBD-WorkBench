import { useState, type ComponentType, type SVGProps } from 'react'

/**
 * Skill 标识：彩色图形（原尺寸 20，自带底色，不另加容器背景）（public/icons 下的 SVG），只用于 Skill 类入口（见 docs/DS-TODO.md 第 85 条）。
 * 图片缺失或加载失败时退回给定的 Lucide 图标，避免导航出现破图。
 */
export function skillIcon(src: string, Fallback: ComponentType<SVGProps<SVGSVGElement>>): ComponentType<SVGProps<SVGSVGElement>> {
  function SkillIcon() {
    const [failed, setFailed] = useState(false)
    return (
      <span className="skill-mark" aria-hidden="true">
        {failed ? <Fallback /> : <img src={src} alt="" width={20} height={20} onError={() => setFailed(true)} />}
      </span>
    )
  }
  return SkillIcon
}
