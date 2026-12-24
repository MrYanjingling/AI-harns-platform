import { Group, Rect, Shape } from 'react-konva'
import { useEffect, useMemo, useState } from 'react'

import { drawLineChart, type LineChartImageMap } from './lineChartDraw'
import { applyChartThemeClass } from './chartCommon'
import { resolveCandlestickChartConfig, resolveCandlestickChartLayout } from './candlestickChartStyle'
import { useCandlestickChartImages } from './useCandlestickChartImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function CandlestickChartCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useCandlestickChartImages(node)
  const config = useMemo(() => resolveCandlestickChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(() => resolveCandlestickChartLayout(node, config), [node, config])
  const dataKey = JSON.stringify(node.chartData?.series ?? [])
  const [progress, setProgress] = useState(1)
  useEffect(() => {
    const tr = config.transition ?? {}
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
          applyChartThemeClass(g.canvas, config.themeClass)
          g.clearRect(0, 0, w, h)
          drawLineChart(g, node, images as LineChartImageMap, { layout, progress })
          g.restore()
        }}
      />
    </Group>
  )
}

export function CandlestickChartCanvas2D(ctx: WidgetCanvasContext) {
  return <CandlestickChartCanvas ctx={ctx} />
}
