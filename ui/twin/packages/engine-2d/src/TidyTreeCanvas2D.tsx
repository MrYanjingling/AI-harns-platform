import { Group, Rect, Shape } from 'react-konva'
import { useEffect, useMemo, useState } from 'react'

import { drawTidyTree, type TidyTreeImageMap } from './tidyTreeDraw'
import { resolveTidyTreeConfig, resolveTidyTreeLayout } from './tidyTreeStyle'
import { useTidyTreeImages } from './useTidyTreeImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function TidyTreeCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useTidyTreeImages(node)
  const config = useMemo(() => resolveTidyTreeConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(() => resolveTidyTreeLayout(node, config), [node, config])
  const dataKey = JSON.stringify(node.chartData?.treeItems ?? [])
  const [progress, setProgress] = useState(1)
  const [dashOffset, setDashOffset] = useState(0)
  useEffect(() => {
    const tr = config.transition ?? {}
    const enabled = tr.enabled !== false
    const duration = Math.max(0, Number(tr.duration) || 0)
    if (!enabled || duration <= 0) {
      setProgress(1)
      return
    }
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
  useEffect(() => {
    if (!config.lineDashAnimateEnable) {
      setDashOffset(0)
      return
    }
    let raf = 0
    let last = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const tick = (now: number) => {
      const dt = Math.max(0, now - last)
      last = now
      const speed = Math.max(0, Number(config.lineDashAnimateSpeed) || 0)
      const dir = config.lineDashDirectionReverse ? -1 : 1
      setDashOffset((prev) => prev + dir * (speed * dt) / 40)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [config.lineDashAnimateEnable, config.lineDashDirectionReverse, config.lineDashAnimateSpeed])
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
          drawTidyTree(g, node, images as TidyTreeImageMap, { layout, progress, dashOffset })
          g.restore()
        }}
      />
    </Group>
  )
}

export function TidyTreeCanvas2D(ctx: WidgetCanvasContext) {
  return <TidyTreeCanvas ctx={ctx} />
}
