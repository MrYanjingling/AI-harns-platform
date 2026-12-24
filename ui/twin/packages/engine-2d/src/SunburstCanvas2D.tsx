import { Group, Rect, Shape } from 'react-konva'

import { applyChartThemeClass } from './chartCommon'
import { drawSunburst } from './sunburstDraw'
import { useSunburstImages } from './useSunburstImages'
import { resolveSunburstConfig } from './sunburstStyle'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function SunburstCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useSunburstImages(node)
  const config = resolveSunburstConfig(node.widgetConfig ?? {}, node)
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
          drawSunburst(g, node, images)
          g.restore()
        }}
      />
    </Group>
  )
}

export function SunburstCanvas2D(ctx: WidgetCanvasContext) {
  return <SunburstCanvas ctx={ctx} />
}
