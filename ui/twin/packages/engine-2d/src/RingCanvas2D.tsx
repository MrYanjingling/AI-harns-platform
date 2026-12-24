import { Group, Rect, Shape } from 'react-konva'
import { useEffect, useMemo, useState } from 'react'

import { applyLiquidEasing } from './liquidStyle'
import { drawRing, type RingImageMap } from './ringDraw'
import { resolveRingConfig } from './ringStyle'
import { useRingImages } from './useRingImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function RingCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useRingImages(node)
  const config = useMemo(() => resolveRingConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const dataKey = useMemo(() => JSON.stringify(node.chartData?.pieItems ?? []), [node.chartData])
  const [progress, setProgress] = useState(1)
  useEffect(() => {
    const tr = config.transition ?? {}
    const enabled = tr.enabled !== false
    const duration = Math.max(0, Number(tr.duration) || 0)
    if (!enabled || duration <= 0) { setProgress(1); return }
    const frames = Math.max(0, Number(tr.frames) || 0)
    const easing = String(tr.easing || '')
    let raf = 0
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now()
    setProgress(0)
    const tick = (now: number) => {
      let ratio = Math.min(1, Math.max(0, (now - started) / duration))
      if (frames > 0) ratio = Math.min(1, Math.round(ratio * frames) / frames)
      setProgress(Math.max(0, Math.min(1, applyLiquidEasing(easing, ratio))))
      if (ratio < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [dataKey, config.transition])
  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        fill="rgba(0,0,0,0.001)"
        listening
        onClick={(e) => {
          const handler = commonProps.onClick as ((evt: unknown) => void) | undefined
          if (handler) handler(e)
        }}
      />
      <Shape
        x={0}
        y={0}
        width={w}
        height={h}
        listening={false}
        sceneFunc={(shapeCtx) => {
          const g = rawCtx(shapeCtx)
          g.save()
          g.clearRect(0, 0, w, h)
          drawRing(g, node, images as RingImageMap, { progress })
          g.restore()
        }}
      />
    </Group>
  )
}

export function RingCanvas2D(ctx: WidgetCanvasContext) {
  return <RingCanvas ctx={ctx} />
}
