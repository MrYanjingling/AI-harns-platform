import { Group, Rect, Shape } from 'react-konva'
import { useEffect, useMemo, useState } from 'react'

import { applyChartThemeClass } from './chartCommon'
import { drawSankeyChart } from './sankeyChartDraw'
import { resolveSankeyChartConfig, resolveSankeyLayout } from './sankeyChartStyle'
import { useSankeyChartImages } from './useSankeyChartImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function SankeyChartCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useSankeyChartImages(node)
  const config = useMemo(() => resolveSankeyChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(() => resolveSankeyLayout(node, config), [node, config])
  const [flowProgress, setFlowProgress] = useState(0.5)
  useEffect(() => {
    if (!config.flowAnimateEnable) {
      setFlowProgress(0.5)
      return
    }
    const duration = Math.max(1, Number(config.flowAnimateDuration) || 5000)
    let raf = 0
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const tick = (now: number) => {
      setFlowProgress(((now - start) % duration) / duration)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [config.flowAnimateEnable, config.flowAnimateDuration, node.id])
  return (
    <Group {...commonProps}>
      <Rect width={w} height={h} fill="rgba(0,0,0,0.001)" listening onClick={(e) => { const handler = commonProps.onClick as ((evt: unknown) => void) | undefined; if (handler) handler(e) }} />
      <Shape x={0} y={0} width={w} height={h} listening={false} sceneFunc={(shapeCtx) => {
        const g = rawCtx(shapeCtx); g.save(); applyChartThemeClass(g.canvas, config.themeClass); g.clearRect(0, 0, w, h); drawSankeyChart(g, node, layout, config, images, { flowProgress }); g.restore()
      }} />
    </Group>
  )
}
export function SankeyChartCanvas2D(ctx: WidgetCanvasContext) { return <SankeyChartCanvas ctx={ctx} /> }
