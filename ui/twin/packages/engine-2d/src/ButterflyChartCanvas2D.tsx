import { Group, Rect, Shape } from 'react-konva'
import { useEffect, useMemo, useState } from 'react'

import { applyLiquidEasing } from './liquidStyle'

import { applyChartThemeClass } from './chartCommon'
import { drawButterflyChart } from './butterflyChartDraw'
import { resolveButterflyChartConfig } from './butterflyChartStyle'
import { useButterflyChartImages } from './useButterflyChartImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function ButterflyChartCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useButterflyChartImages(node)
  const config = useMemo(() => resolveButterflyChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(() => resolveButterflyLayoutForCanvas(node, config), [node, config])
  const dataKey = JSON.stringify(node.chartData?.series ?? [])
  const [progress, setProgress] = useState(1)
  useEffect(() => {
    const tr = config.transition ?? {}
    if (tr.enabled === false || !(Number(tr.duration) > 0)) { setProgress(1); return }
    let raf = 0
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const frames = Math.max(0, Number(tr.frames) || 0)
    const easing = String(tr.easing || '')
    setProgress(0)
    const tick = (now: number) => {
      let p = Math.min(1, Math.max(0, (now - start) / Number(tr.duration)))
      if (frames > 0) p = Math.min(1, Math.round(p * frames) / frames)
      setProgress(applyLiquidEasing(easing, p))
      if (p < 1) raf = requestAnimationFrame(tick)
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
          drawButterflyChart(g, node, layout, config, images, { progress })
          g.restore()
        }}
      />
    </Group>
  )
}

import { resolveButterflyChartLayout } from './butterflyChartDraw'
import type { ButterflyChartConfig } from './butterflyChartStyle'
import type { Node2D } from '@twin-studio/schema'
function resolveButterflyLayoutForCanvas(node: Node2D, config: ButterflyChartConfig) {
  return resolveButterflyChartLayout(node, config)
}

export function ButterflyChartCanvas2D(ctx: WidgetCanvasContext) {
  return <ButterflyChartCanvas ctx={ctx} />
}
