import { Group, Rect, Shape } from 'react-konva'
import { useEffect, useMemo, useState } from 'react'

import { applyLiquidEasing } from './liquidStyle'
import { callListFunction } from './listStyle'
import { drawRose, type RoseImageMap } from './roseDraw'
import { resolveRoseConfig, resolveRoseLayout } from './roseStyle'
import { useRoseImages } from './useRoseImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function RoseCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useRoseImages(node)
  const config = useMemo(() => resolveRoseConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(() => resolveRoseLayout(node), [node])
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const dataKey = JSON.stringify(node.chartData?.pieItems ?? [])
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
          drawRose(g, node, images as RoseImageMap, { progress })
          const info = {
            rect: { x: 0, y: 0, width: w, height: h },
            center: { x: layout.cx, y: layout.cy },
            total: layout.total,
            items: layout.slices,
            params: config,
            defaultDraw: () => drawRose(g, node, images as RoseImageMap),
          }
          if (config.draw.trim()) callListFunction(config.draw, ['g', 'info', 'data', 'view'], [g, info, node, view])
          if (config.labelLayout.trim()) callListFunction(config.labelLayout, ['info', 'data', 'view'], [info, node, view])
          g.restore()
        }}
      />
    </Group>
  )
}

export function RoseCanvas2D(ctx: WidgetCanvasContext) {
  return <RoseCanvas ctx={ctx} />
}
