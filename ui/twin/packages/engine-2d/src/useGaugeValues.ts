import { useEffect, useMemo, useRef, useState } from 'react'

import { applyLiquidEasing } from './liquidStyle'
import { resolveGaugeConfig, resolveGaugeValues, type GaugeConfig, type GaugeValues } from './gaugeStyle'
import type { Node2D } from '@twin-studio/schema'

export function useGaugeValues(node: Node2D): { config: GaugeConfig; values: GaugeValues } {
  const config = useMemo(() => resolveGaugeConfig(node.widgetConfig ?? {}, node), [node])
  const target = config.value
  const [displayValue, setDisplayValue] = useState(target)
  const prevTargetRef = useRef(target)
  const displayRef = useRef(target)
  displayRef.current = displayValue

  useEffect(() => {
    const prevTarget = prevTargetRef.current
    prevTargetRef.current = target
    if (target === prevTarget) {
      setDisplayValue((prev) => (prev === target ? prev : target))
      return
    }
    if (!config.transition.enabled) {
      setDisplayValue(target)
      return
    }
    const frames = config.transition.frames > 0 ? config.transition.frames : 0
    const duration = frames > 0 ? Math.max(16, frames * 16) : Math.max(0, config.transition.duration)
    if (duration <= 0) {
      setDisplayValue(target)
      return
    }
    const from = displayRef.current
    const start = performance.now()
    let raf = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = applyLiquidEasing(config.transition.easing, t)
      setDisplayValue(from + (target - from) * eased)
      if (t < 1) {
        raf = requestAnimationFrame(step)
      } else {
        setDisplayValue(target)
      }
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [
    target,
    config.transition.enabled,
    config.transition.duration,
    config.transition.frames,
    config.transition.easing,
  ])

  const values = useMemo(() => resolveGaugeValues(node, displayValue), [node, displayValue])
  return { config, values }
}
