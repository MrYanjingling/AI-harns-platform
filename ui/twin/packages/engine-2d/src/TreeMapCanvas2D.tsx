import { Group, Rect, Shape } from 'react-konva'

import { applyChartThemeClass } from './chartCommon'
import { drawTreeMap, type TreeMapImageMap } from './treeMapDraw'
import { resolveTreeMapConfig } from './treeMapStyle'
import { useTreeMapImages } from './useTreeMapImages'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function TreeMapCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useTreeMapImages(node)
  const config = resolveTreeMapConfig(node.widgetConfig ?? {}, node)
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
          applyChartThemeClass(g.canvas, config.themeClass)
          drawTreeMap(g, node, images as TreeMapImageMap)
          if (config.draw.trim()) {
            // top-level draw is applied per tile inside drawTreeMap; this is kept for CDP-style info payload compatibility
          }
          g.restore()
        }}
      />
    </Group>
  )
}

export function TreeMapCanvas2D(ctx: WidgetCanvasContext) {
  return <TreeMapCanvas ctx={ctx} />
}
