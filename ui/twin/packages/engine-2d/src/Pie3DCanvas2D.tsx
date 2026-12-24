import { Group, Rect, Shape } from 'react-konva'
import { useEffect, useMemo, useState } from 'react'

import { applyLiquidEasing } from './liquidStyle'
import { drawPie3D, type Pie3DImageMap } from './pie3dDraw'
import { callListFunction } from './listStyle'
import { resolvePie3DConfig, resolvePie3DLayout } from './pie3dStyle'
import { usePie3DImages } from './usePie3DImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function Pie3DCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = usePie3DImages(node)
  const config = useMemo(() => resolvePie3DConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(() => resolvePie3DLayout(node), [node])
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
          drawPie3D(g, node, images as Pie3DImageMap, { progress })
          if (config.labelLayout.trim()) {
            const info = { rect: { x: 0, y: 0, width: w, height: h }, center: { x: layout.cx, y: layout.cy }, items: layout.slices, params: config }
            callListFunction(config.labelLayout, ['info', 'data', 'view'], [info, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
          }
          g.restore()
        }}
      />
    </Group>
  )
}

export function Pie3DCanvas2D(ctx: WidgetCanvasContext) {
  return <Pie3DCanvas ctx={ctx} />
}
