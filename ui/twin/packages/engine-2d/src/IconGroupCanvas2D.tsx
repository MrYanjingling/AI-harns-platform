import { useEffect, useMemo, useState } from 'react'
import { Group, Image as KonvaImage, Rect, Shape, Text } from 'react-konva'

import { getCachedHtmlImage } from './ExtendedWidgets2D'
import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import { iconGroupBuiltinImageDataUri, iconGroupEmptyDataUri, iconGroupLoadingDataUri, isIconGroupImageUrl } from './iconGroupIcons'
import { resolveIconGroupLayout, type IconGroupResolvedItem } from './iconGroupStyle'
import type { WidgetCanvasContext } from './widgets/types'

function useCachedImage(src: string | undefined): HTMLImageElement | null {
  const raw = (src ?? '').trim()
  const [image, setImage] = useState<HTMLImageElement | null>(() => (isIconGroupImageUrl(raw) ? getCachedHtmlImage(raw) : null))
  useEffect(() => {
    if (!raw || !isIconGroupImageUrl(raw)) { setImage(null); return }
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

function rectPaintProps(background: string, width: number, height: number): Record<string, unknown> {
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

function parseFont(font: string): { fontSize: number; fontFamily: string } {
  const raw = (font || '12px arial, sans-serif').trim()
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  return {
    fontSize: match ? Math.max(6, Number(match[1]) || 12) : 12,
    fontFamily: match ? match[2]!.trim() : raw || 'arial, sans-serif',
  }
}

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function ItemIconImage({ src, x, y, width, height }: { src: string; x: number; y: number; width: number; height: number }) {
  const img = useCachedImage(src)
  if (!img) return <Text x={x} y={y} width={width} height={height} text="★" fill="#ffba00" fontSize={Math.min(width, height) * 0.8} align="center" verticalAlign="middle" listening={false} />
  return <KonvaImage image={img} x={x} y={y} width={width} height={height} listening={false} />
}

function DrawFunctionLayer({
  item,
  code,
  node,
}: {
  item: IconGroupResolvedItem
  code: string
  node: WidgetCanvasContext['node']
}) {
  if (!code.trim()) return null
  const info = {
    rect: { x: 0, y: 0, width: item.width, height: item.height },
    data: item,
    params: {},
    selected: item.selected,
    disabled: item.disabled,
    isHovering: item.hovered,
    isSelected: item.selected,
    isDisabled: item.disabled,
    defaultDraw: () => undefined,
  }
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  return (
    <Shape
      x={0}
      y={0}
      width={Math.max(1, item.width)}
      height={Math.max(1, item.height)}
      listening={false}
      sceneFunc={(shapeCtx) => {
        const g = rawCtx(shapeCtx)
        callListFunction(code, ['g', 'info', 'data', 'view'], [g, info, item, view])
      }}
    />
  )
}

function IconGroupCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const layout = useMemo(() => resolveIconGroupLayout(node), [node])
  const { config } = layout
  const labelFont = parseFont(String(config.labelStyle.font || '12px arial, sans-serif'))
  const labelVisible = Boolean(config.labelStyle.visible)
  const labelColor = String(config.labelStyle.color || 'rgb(0,0,0)')
  const labelAlign = String(config.labelStyle.align || 'left')
  const labelGap = Number(config.labelStyle.iconLabelGap) || 6
  const borderWidth = Math.max(0, Number(config.borderStyle.width) || 0)
  const borderColor = String(config.borderStyle.color || '#ffffff')
  const cornerRadius = Math.max(0, Number(config.borderStyle.cornerRadius) || 0)
  const borderPattern = Array.isArray(config.borderStyle.pattern) ? config.borderStyle.pattern.map(Number).filter((v: number) => Number.isFinite(v) && v > 0) : []
  const bg = String(config.background || '')
  const bgImage = useCachedImage(config.backgroundImage)
  const loadingStyle = config.loadingStyle
  const emptyStyle = config.emptyStyle
  const loadingImage = useCachedImage(isIconGroupImageUrl(String(loadingStyle.image || '')) ? String(loadingStyle.image) : iconGroupLoadingDataUri())
  const emptyImage = useCachedImage(isIconGroupImageUrl(String(emptyStyle.image || '')) ? String(emptyStyle.image) : (String(emptyStyle.image || '') ? iconGroupEmptyDataUri() : ''))
  const scrollbarStyle = config.scrollbarStyle
  const showScrollbar = Boolean(scrollbarStyle.scrollable) && layout.overflowY && layout.scrollMaxY > 0
  const scrollbarWidth = Math.max(1, Number(scrollbarStyle.scrollbarWidth) || 4)
  const scrollbarGap = Math.max(0, Number(scrollbarStyle.scrollbarGap) || 0)
  const scrollbarColor = String(scrollbarStyle.scrollbarColor || 'rgba(23,139,255,0.60)')
  const scrollbarRadius = Math.max(0, Number((scrollbarStyle.trackStyle as Record<string, unknown>)?.cornerRadius) || scrollbarWidth / 2)
  const trackColor = String((scrollbarStyle.trackStyle as Record<string, unknown>)?.color || 'transparent')
  const hasVisibleItems = layout.items.length > 0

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
      {bg && bg !== 'transparent' ? (
        <Rect width={w} height={h} cornerRadius={cornerRadius} listening={false} {...rectPaintProps(bg, w, h)} />
      ) : null}
      {bgImage ? <KonvaImage image={bgImage} x={0} y={0} width={w} height={h} cornerRadius={cornerRadius} listening={false} /> : null}
      {borderWidth > 0 ? (
        <Rect width={w} height={h} cornerRadius={cornerRadius} stroke={borderColor} strokeWidth={borderWidth} dash={borderPattern.length ? borderPattern : undefined} listening={false} />
      ) : null}
      {hasVisibleItems
        ? layout.items.map((item) => {
            const iconBg = item.effectiveIconBackground
            const iconRadius = Math.max(0, Number(item.iconStyle.backgroundCornerRadius) || 0)
            const builtinSrc = iconGroupBuiltinImageDataUri(item.effectiveIcon, item.effectiveBlendColor)
            const imageSrc = builtinSrc || (isIconGroupImageUrl(item.effectiveIcon) ? item.effectiveIcon : '')
            const label = item.displayName
            return (
              <Group key={item.key} x={0} y={0} listening={false}>
                {iconBg ? (
                  <Rect
                    x={item.x}
                    y={item.y}
                    width={item.width}
                    height={item.height}
                    cornerRadius={iconRadius}
                    listening={false}
                    {...rectPaintProps(iconBg, item.width, item.height)}
                  />
                ) : null}
                {imageSrc ? (
                  <ItemIconImage src={imageSrc} x={item.x} y={item.y} width={item.width} height={item.height} />
                ) : (
                  <Text
                    x={item.x}
                    y={item.y}
                    width={item.width}
                    height={item.height}
                    text={item.effectiveIcon && !item.effectiveIcon.startsWith('drawing.') ? item.effectiveIcon : '★'}
                    fill={item.effectiveBlendColor || '#ffba00'}
                    fontSize={Math.min(item.width, item.height) * 0.8}
                    align="center"
                    verticalAlign="middle"
                    listening={false}
                  />
                )}
                {labelVisible && label ? (
                  <Text
                    x={item.x}
                    y={item.y + item.height + labelGap}
                    width={item.width}
                    height={Math.max(12, labelFont.fontSize + 2)}
                    text={label}
                    fill={labelColor}
                    fontFamily={labelFont.fontFamily}
                    fontSize={labelFont.fontSize}
                    align={labelAlign}
                    verticalAlign="top"
                    listening={false}
                  />
                ) : null}
                {config.draw.trim() ? (
                  <Group x={item.x} y={item.y}>
                    <DrawFunctionLayer item={item} code={config.draw} node={node} />
                  </Group>
                ) : null}
              </Group>
            )
          })
        : null}
      {!hasVisibleItems && !config.loading ? (
        <Group listening={false}>
          {emptyImage ? (
            <KonvaImage
              image={emptyImage}
              x={(w - Number(emptyStyle.width || 32.5)) / 2 + (Number(emptyStyle.offsetX) || 0)}
              y={(h - Number(emptyStyle.height || 33.75)) / 2 + (Number(emptyStyle.offsetY) || 0)}
              width={Math.max(1, Number(emptyStyle.width) || 32.5)}
              height={Math.max(1, Number(emptyStyle.height) || 33.75)}
            />
          ) : null}
          {String(emptyStyle.label || '') ? (
            <Text
              x={0}
              y={h / 2 + (Number(emptyStyle.height) || 33.75) / 2 + 6 + (Number(emptyStyle.offsetY) || 0)}
              width={w}
              text={String(emptyStyle.label)}
              fill={labelColor}
              fontFamily={labelFont.fontFamily}
              fontSize={labelFont.fontSize}
              align={labelAlign}
              listening={false}
            />
          ) : null}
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
      {showScrollbar ? (
        <Group listening={false}>
          <Rect
            x={w - scrollbarGap - scrollbarWidth}
            y={0}
            width={scrollbarWidth}
            height={h}
            fill={trackColor}
            stroke={scrollbarColor}
            strokeWidth={0}
          />
          <Rect
            x={w - scrollbarGap - scrollbarWidth}
            y={0}
            width={scrollbarWidth}
            height={Math.max(scrollbarWidth, h * (h / Math.max(h, layout.contentHeight)))}
            cornerRadius={scrollbarRadius}
            fill={scrollbarColor}
          />
        </Group>
      ) : null}
    </Group>
  )
}

export function IconGroupCanvas2D(ctx: WidgetCanvasContext) {
  return <IconGroupCanvas ctx={ctx} />
}
