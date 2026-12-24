import { Group, Rect, Shape } from 'react-konva'

import { drawPie, type PieImageMap } from './pieDraw'
import { callListFunction } from './listStyle'
import { resolvePieConfig, resolvePieLayout } from './pieStyle'
import { usePieImages } from './usePieImages'
import { usePieReveal } from './usePieReveal'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function PieCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = usePieImages(node)
  const reveal = usePieReveal(node)
  const config = resolvePieConfig(node.widgetConfig ?? {}, node)
  const layout = resolvePieLayout(node, null, [], reveal)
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
          drawPie(g, node, images as PieImageMap, { reveal })
          if (config.draw.trim()) {
            const info = {
              rect: { x: 0, y: 0, width: w, height: h },
              center: { x: layout.cx, y: layout.cy },
              total: layout.total,
              items: layout.slices,
              params: config,
              defaultDraw: () => drawPie(g, node, images as PieImageMap, { reveal }),
            }
            callListFunction(config.draw, ['g', 'info', 'data', 'view'], [g, info, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
          }
          g.restore()
        }}
      />
    </Group>
  )
}

export function PieCanvas2D(ctx: WidgetCanvasContext) {
  return <PieCanvas ctx={ctx} />
}
