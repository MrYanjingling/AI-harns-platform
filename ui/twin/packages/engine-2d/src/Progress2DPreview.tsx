import type { Node2D } from '@twin-studio/schema'
import { useEffect, useRef } from 'react'

import { callListFunction } from './listStyle'
import { drawProgress, type ProgressImageMap } from './progressDraw'
import { useProgressImages } from './useProgressImages'
import { useProgressValues } from './useProgressValues'

export function Progress2DPreview({ node, scale = 1 }: { node: Node2D; scale?: number; onUpdateNode?: (id: string, patch: Partial<Node2D>) => void; onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void }) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const images = useProgressImages(node)
  const { config, values } = useProgressValues(node)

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
    drawProgress(ctx, node.width, node.height, config, values, images as ProgressImageMap)
    if (config.draw.trim()) {
      const info = {
        percent: values.percent,
        value: values.value,
        successPercent: values.successPercent,
        successValue: values.successValue,
        maxValue: values.maxValue,
        rect: { x: 0, y: 0, width: node.width, height: node.height },
        label: values.labelText,
        params: config,
        defaultDraw: () => drawProgress(ctx, node.width, node.height, config, values, images as ProgressImageMap),
      }
      callListFunction(config.draw, ['g', 'info', 'data', 'view'], [ctx, info, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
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
