import { useEffect, useMemo, useRef, useState } from 'react'

import { applyLiquidEasing } from './liquidStyle'
import { resolvePieConfig } from './pieStyle'
import type { Node2D } from '@twin-studio/schema'

export function usePieReveal(node: Node2D): number {
  const config = useMemo(() => resolvePieConfig(node.widgetConfig ?? {}, node), [node])
  const signature = useMemo(() => {
    const items = node.chartData?.pieItems
    if (!Array.isArray(items)) return ''
    return JSON.stringify(items.map((item) => {
      const rec = item && typeof item === 'object' ? (item as Record<string, unknown>) : {}
      return [rec.name, rec.value, rec.visible]
    }))
  }, [node.chartData?.pieItems])
  const [reveal, setReveal] = useState(1)
  const rafRef = useRef(0)

  useEffect(() => {
    cancelAnimationFrame(rafRef.current)
    if (!config.transition.enabled || !config.initTransitionType) {
      setReveal(1)
      return
    }
    const frames = config.transition.frames > 0 ? config.transition.frames : 0
    const duration = frames > 0 ? Math.max(16, frames * 16) : Math.max(0, config.transition.duration)
    if (duration <= 0) {
      setReveal(1)
      return
    }
    const start = performance.now()
    setReveal(0)
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      setReveal(applyLiquidEasing(config.transition.easing, t))
      if (t < 1) {
        rafRef.current = requestAnimationFrame(step)
      } else {
        setReveal(1)
      }
    }
    rafRef.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(rafRef.current)
  }, [
    signature,
    config.transition.enabled,
    config.transition.duration,
    config.transition.frames,
    config.transition.easing,
    config.initTransitionType,
  ])

  return reveal
}
