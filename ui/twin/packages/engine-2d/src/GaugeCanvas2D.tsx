import { Group, Rect, Shape } from 'react-konva'

import { drawGauge, type GaugeImageMap } from './gaugeDraw'
import { callListFunction } from './listStyle'
import { useGaugeImages } from './useGaugeImages'
import { useGaugeValues } from './useGaugeValues'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function GaugeCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const images = useGaugeImages(node)
  const { config, values } = useGaugeValues(node)
  const hasCustomPointer = Boolean(config.drawPointer.trim())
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
          drawGauge(g, w, h, config, values, images as GaugeImageMap, { skipPointer: hasCustomPointer })
          if (config.pointerVisible && hasCustomPointer) {
            const info = {
              value: values.value,
              min: values.min,
              max: values.max,
              percent: values.ratio * 100,
              angle: values.valueAngle,
              center: { x: w / 2, y: h / 2 },
              radius: Math.min(w, h) / 2,
              pointer: { visible: config.pointerVisible, width: config.pointerWidth, height: config.pointerHeight, offsetX: config.pointerOffsetX, offsetY: config.pointerOffsetY, color: config.pointerColor },
              rect: { x: 0, y: 0, width: w, height: h },
              params: config,
              defaultDraw: () => drawGauge(g, w, h, config, values, images as GaugeImageMap, { pointerOnly: true }),
            }
            callListFunction(config.drawPointer, ['g', 'info', 'data', 'view'], [g, info, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
          }
          g.restore()
        }}
      />
    </Group>
  )
}

export function GaugeCanvas2D(ctx: WidgetCanvasContext) {
  return <GaugeCanvas ctx={ctx} />
}
