import { Group, Rect, Shape } from 'react-konva'

import { callListFunction } from './listStyle'
import { drawProgress, type ProgressImageMap } from './progressDraw'
import { useProgressImages } from './useProgressImages'
import { useProgressValues } from './useProgressValues'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function ProgressCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useProgressImages(node)
  const { config, values } = useProgressValues(node)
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
          drawProgress(g, w, h, config, values, images as ProgressImageMap)
          if (config.draw.trim()) {
            const info = {
              percent: values.percent,
              value: values.value,
              successPercent: values.successPercent,
              successValue: values.successValue,
              maxValue: values.maxValue,
              rect: { x: 0, y: 0, width: w, height: h },
              label: values.labelText,
              params: config,
              defaultDraw: () => drawProgress(g, w, h, config, values, images as ProgressImageMap),
            }
            callListFunction(config.draw, ['g', 'info', 'data', 'view'], [g, info, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
          }
          g.restore()
        }}
      />
    </Group>
  )
}

export function ProgressCanvas2D(ctx: WidgetCanvasContext) {
  return <ProgressCanvas ctx={ctx} />
}
