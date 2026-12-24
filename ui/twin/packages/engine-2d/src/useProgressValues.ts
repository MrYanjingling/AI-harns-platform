import { useEffect, useMemo, useRef, useState } from 'react'

import { applyLiquidEasing } from './liquidStyle'
import { resolveProgressConfig, resolveProgressValues, type ProgressConfig, type ProgressValues } from './progressStyle'
import type { Node2D } from '@twin-studio/schema'

interface ProgressDisplay {
  active: number
  success: number
}

export function useProgressValues(node: Node2D): { config: ProgressConfig; values: ProgressValues } {
  const config = useMemo(() => resolveProgressConfig(node.widgetConfig ?? {}, node), [node])
  const target = useMemo<ProgressDisplay>(() => {
    const values = resolveProgressValues(node)
    return {
      active: config.valueMode ? values.value : values.percent,
      success: config.valueMode ? values.successValue : values.successPercent,
    }
  }, [node, config])

  const [display, setDisplay] = useState<ProgressDisplay>(target)
  const prevTargetRef = useRef<ProgressDisplay>(target)
  const displayRef = useRef<ProgressDisplay>(target)
  displayRef.current = display

  const setDisplayIfChanged = (next: ProgressDisplay) => {
    setDisplay((prev) =>
      prev.active === next.active && prev.success === next.success ? prev : next,
    )
  }

  useEffect(() => {
    const prevTarget = prevTargetRef.current
    prevTargetRef.current = target
    if (target.active === prevTarget.active && target.success === prevTarget.success) {
      setDisplayIfChanged(target)
      return
    }
    if (!config.transition.enabled) {
      setDisplayIfChanged(target)
      return
    }
    const frames = config.transition.frames > 0 ? config.transition.frames : 0
    const duration = frames > 0 ? Math.max(16, frames * 16) : Math.max(0, config.transition.duration)
    if (duration <= 0) {
      setDisplayIfChanged(target)
      return
    }
    const from = displayRef.current
    const start = performance.now()
    let raf = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = applyLiquidEasing(config.transition.easing, t)
      setDisplay({
        active: from.active + (target.active - from.active) * eased,
        success: from.success + (target.success - from.success) * eased,
      })
      if (t < 1) {
        raf = requestAnimationFrame(step)
      } else {
        setDisplay(target)
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [
    target.active,
    target.success,
    config.transition.enabled,
    config.transition.duration,
    config.transition.frames,
    config.transition.easing,
  ])

  const values = useMemo(
    () => resolveProgressValues(node, { active: display.active, success: display.success }),
    [node, display],
  )
  return { config, values }
}
