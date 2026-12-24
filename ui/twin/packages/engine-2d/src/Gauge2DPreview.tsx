import type { Node2D } from '@twin-studio/schema'
import { useEffect, useRef } from 'react'

import { drawGauge, type GaugeImageMap } from './gaugeDraw'
import { callListFunction } from './listStyle'
import { useGaugeImages } from './useGaugeImages'
import { useGaugeValues } from './useGaugeValues'

export function Gauge2DPreview({ node, scale = 1 }: { node: Node2D; scale?: number; onUpdateNode?: (id: string, patch: Partial<Node2D>) => void; onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void }) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const images = useGaugeImages(node)
  const { config, values } = useGaugeValues(node)
  const hasCustomPointer = Boolean(config.drawPointer.trim())

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    const cw = Math.max(1, Math.round(node.width * S))
    const ch = Math.max(1, Math.round(node.height * S))
    canvas.width = Math.round(cw * ratio)
    canvas.height = Math.round(ch * ratio)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.save()
    ctx.scale(S, S)
    drawGauge(ctx, node.width, node.height, config, values, images as GaugeImageMap, { skipPointer: hasCustomPointer })
    if (config.pointerVisible && hasCustomPointer) {
      const info = {
        value: values.value,
        min: values.min,
        max: values.max,
        percent: values.ratio * 100,
        angle: values.valueAngle,
        center: { x: node.width / 2, y: node.height / 2 },
        radius: Math.min(node.width, node.height) / 2,
        pointer: { visible: config.pointerVisible, width: config.pointerWidth, height: config.pointerHeight, offsetX: config.pointerOffsetX, offsetY: config.pointerOffsetY, color: config.pointerColor },
        rect: { x: 0, y: 0, width: node.width, height: node.height },
        params: config,
        defaultDraw: () => drawGauge(ctx, node.width, node.height, config, values, images as GaugeImageMap, { pointerOnly: true }),
      }
      callListFunction(config.drawPointer, ['g', 'info', 'data', 'view'], [ctx, info, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    }
    ctx.restore()
  }, [node, config, values, images, S])

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      <canvas
        ref={canvasRef}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        style={{ width: node.width * S, height: node.height * S, display: 'block', pointerEvents: 'none' }}
      />
    </div>
  )
}
