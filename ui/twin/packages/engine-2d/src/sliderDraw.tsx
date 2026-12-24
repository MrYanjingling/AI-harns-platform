import { useEffect, useRef, type CSSProperties } from 'react'

import { callSliderFunction } from './sliderStyle'

export function SliderDrawCanvas({
  code,
  info,
  data,
  view,
  style,
}: {
  code: string
  info: Record<string, unknown>
  data: unknown
  view: unknown
  style?: CSSProperties
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const trimmed = code.trim()
    if (!trimmed) return
    const draw = () => {
      const canvas = ref.current
      if (!canvas) return
      const width = Math.max(1, canvas.clientWidth || Number((info.rect as Record<string, unknown> | undefined)?.width) || 1)
      const height = Math.max(1, canvas.clientHeight || Number((info.rect as Record<string, unknown> | undefined)?.height) || 1)
      const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
      canvas.width = Math.max(1, Math.round(width * ratio))
      canvas.height = Math.max(1, Math.round(height * ratio))
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
      ctx.clearRect(0, 0, width, height)
      const drawInfo = {
        ...info,
        rect: {
          x: 0,
          y: 0,
          width,
          height,
          ...(info.rect && typeof info.rect === 'object' && !Array.isArray(info.rect)
            ? (info.rect as Record<string, unknown>)
            : {}),
        },
        defaultDraw: () => undefined,
      }
      callSliderFunction(trimmed, ['g', 'info', 'data', 'view'], [ctx, drawInfo, data, view], 'slider.draw')
    }
    draw()
    const canvas = ref.current
    if (!canvas || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [code, info, data, view])
  if (!code.trim()) return null
  return (
    <canvas
      ref={ref}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
        ...style,
      }}
    />
  )
}
