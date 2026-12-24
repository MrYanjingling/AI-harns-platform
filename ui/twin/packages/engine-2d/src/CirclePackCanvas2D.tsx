import { Group, Rect, Shape } from 'react-konva'
import { useMemo } from 'react'

import { applyChartThemeClass } from './chartCommon'
import { drawCirclePack, type CirclePackImageMap } from './circlePackDraw'
import { resolveCirclePackConfig, resolveCirclePackLayout } from './circlePackStyle'
import { useCirclePackImages } from './useCirclePackImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function CirclePackCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useCirclePackImages(node)
  const config = useMemo(() => resolveCirclePackConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(() => resolveCirclePackLayout(node, config), [node, config])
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
          drawCirclePack(g, node, layout, config, images as CirclePackImageMap)
          g.restore()
        }}
      />
    </Group>
  )
}

export function CirclePackCanvas2D(ctx: WidgetCanvasContext) {
  return <CirclePackCanvas ctx={ctx} />
}
