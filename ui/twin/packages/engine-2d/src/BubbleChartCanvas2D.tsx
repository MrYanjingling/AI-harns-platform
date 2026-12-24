import { Group, Rect, Shape } from 'react-konva'
import { useEffect, useMemo, useState } from 'react'

import { drawBubbleChart, type BubbleChartImageMap } from './bubbleChartDraw'
import { normalizeBubbleChartNode, resolveBubbleChartConfig, resolveBubbleChartLayout } from './bubbleChartStyle'
import { useBubbleChartImages } from './useBubbleChartImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function BubbleChartCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useBubbleChartImages(node)
  const config = useMemo(() => resolveBubbleChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const normalized = useMemo(() => normalizeBubbleChartNode(node), [node])
  const layout = useMemo(() => resolveBubbleChartLayout(normalized, config), [normalized, config])
  const dataKey = JSON.stringify(node.chartData?.series ?? [])
  const [progress, setProgress] = useState(1)
  useEffect(() => {
    const tr = (config.transition ?? {}) as Record<string, any>
    const enabled = tr.enabled !== false
    const duration = Math.max(0, Number(tr.duration) || 0)
    if (!enabled || duration <= 0) { setProgress(1); return }
    let raf = 0
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now()
    setProgress(0)
    const tick = (now: number) => {
      const ratio = Math.min(1, Math.max(0, (now - started) / duration))
      setProgress(ratio)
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
          drawBubbleChart(g, normalized, images as BubbleChartImageMap, { layout, progress, config })
          g.restore()
        }}
      />
    </Group>
  )
}

export function BubbleChartCanvas2D(ctx: WidgetCanvasContext) {
  return <BubbleChartCanvas ctx={ctx} />
}
