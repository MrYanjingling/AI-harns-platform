import { useEffect, useMemo, useState } from 'react'
import { Group, Image as KonvaImage, Rect } from 'react-konva'

import { getCachedHtmlImage } from './ExtendedWidgets2D'
import { parsePaint } from './GradientColorPicker'
import { formBoxLoadingDataUri, isFormBoxImageUrl, resolveFormBoxLayout } from './formBoxStyle'
import type { WidgetCanvasContext } from './widgets/types'

function useCachedImage(src: string | undefined): HTMLImageElement | null {
  const raw = (src ?? '').trim()
  const [image, setImage] = useState<HTMLImageElement | null>(() => (isFormBoxImageUrl(raw) ? getCachedHtmlImage(raw) : null))
  useEffect(() => {
    if (!raw || !isFormBoxImageUrl(raw)) { setImage(null); return }
    const cached = getCachedHtmlImage(raw)
    if (cached) { setImage(cached); return }
    let alive = true
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => alive && setImage(img)
    img.onerror = () => alive && setImage(null)
    img.src = raw
    return () => { alive = false }
  }, [raw])
  return image
}

function paintProps(background: string, width: number, height: number): Record<string, unknown> {
  const raw = (background ?? '').trim()
  if (!raw || raw === 'transparent' || raw === 'rgba(0,0,0,0)') return { fill: 'transparent' }
  const paint = parsePaint(raw, 'transparent')
  if (paint.type === 'color') return { fill: paint.color }
  const stops: Array<number | string> = []
  for (const stop of paint.stops) stops.push(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const len = (Math.abs(dx) * width + Math.abs(dy) * height) / 2
    return {
      fillLinearGradientStartPoint: { x: width / 2 - dx * len, y: height / 2 - dy * len },
      fillLinearGradientEndPoint: { x: width / 2 + dx * len, y: height / 2 + dy * len },
      fillLinearGradientColorStops: stops,
    }
  }
  return {
    fillRadialGradientStartPoint: { x: (width * paint.cx) / 100, y: (height * paint.cy) / 100 },
    fillRadialGradientEndPoint: { x: width / 2, y: height / 2 },
    fillRadialGradientStartRadius: 0,
    fillRadialGradientEndRadius: Math.max(width, height) * 0.75,
    fillRadialGradientColorStops: stops,
  }
}

function FormBoxCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const layout = useMemo(() => resolveFormBoxLayout(node), [node])
  const { config } = layout
  const loadingStyle = config.loadingStyle
  const loadingImage = useCachedImage(isFormBoxImageUrl(String(loadingStyle.image || '')) ? String(loadingStyle.image) : formBoxLoadingDataUri())
  const gridBackground = String(config.gridBackground || '')
  const showScrollbar = layout.scrollMaxY > 0.5 && !config.autoHideScrollbar
  const barWidth = config.scrollbarWidth
  const barGap = config.scrollbarGap
  const track = config.trackStyle
  const scrollbarPadding = config.padding
  const trackColor = String(track.color || '')
  const trackRadius = Math.max(0, Number(track.cornerRadius) || barWidth / 2)
  const extend = Math.max(0, Number(track.extendSize) || 0)
  const trackX = w - scrollbarPadding[1] - barGap - barWidth
  const trackY = scrollbarPadding[0]
  const trackHeight = Math.max(1, h - scrollbarPadding[0] - scrollbarPadding[2])
  const thumbHeight = Math.max(barWidth, h * (layout.innerHeight / Math.max(layout.innerHeight, layout.contentHeight)))
  const thumbColor = String(config.scrollbarColor || '#0097f7')

  return (
    <Group {...commonProps} clipWidth={w} clipHeight={h}>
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
      {layout.cells.map((cell) => (
        <Rect
          key={`${cell.row}:${cell.col}`}
          x={cell.x}
          y={cell.y}
          width={Math.max(1, cell.width)}
          height={Math.max(1, cell.height)}
          cornerRadius={config.gridCornerRadius}
          listening={false}
          {...paintProps(gridBackground, cell.width, cell.height)}
        />
      ))}
      {showScrollbar ? (
        <Group listening={false}>
          {trackColor ? (
            <Rect
              x={trackX - extend}
              y={trackY - extend}
              width={barWidth + extend * 2}
              height={trackHeight + extend * 2}
              cornerRadius={trackRadius}
              listening={false}
              {...paintProps(trackColor, barWidth + extend * 2, trackHeight + extend * 2)}
            />
          ) : null}
          <Rect
            x={trackX}
            y={trackY}
            width={barWidth}
            height={Math.min(trackHeight, thumbHeight)}
            cornerRadius={trackRadius}
            listening={false}
            {...paintProps(thumbColor, barWidth, thumbHeight)}
          />
        </Group>
      ) : null}
      {config.loading ? (
        <Group listening={false}>
          <Rect width={w} height={h} fill={String(loadingStyle.background || 'rgba(28,37,48,0.80)')} />
          {loadingImage ? (
            <KonvaImage
              image={loadingImage}
              x={(w - Number(loadingStyle.width || 64)) / 2 + (Number(loadingStyle.offsetX) || 0)}
              y={(h - Number(loadingStyle.height || 64)) / 2 + (Number(loadingStyle.offsetY) || 0)}
              width={Math.max(1, Number(loadingStyle.width) || 64)}
              height={Math.max(1, Number(loadingStyle.height) || 64)}
            />
          ) : null}
        </Group>
      ) : null}
    </Group>
  )
}

export function FormBoxCanvas2D(ctx: WidgetCanvasContext) {
  return <FormBoxCanvas ctx={ctx} />
}
