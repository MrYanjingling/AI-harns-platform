import { useEffect, useMemo, useState } from 'react'
import { Circle, Group, Image as KonvaImage, Path, Rect, Shape, Text } from 'react-konva'

import { getCachedHtmlImage } from './ExtendedWidgets2D'
import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import {
  PAGINATION_DOUBLE_ARROW_PATH,
  PAGINATION_ELLIPSIS_DOTS,
  PAGINATION_ICON_VIEWBOX,
  PAGINATION_SINGLE_ARROW_PATH,
  paginationEffectiveIcon,
  paginationIconGlyph,
  paginationIconRotation,
} from './paginationIcons'
import { resolvePaginationLayout, type PaginationResolvedItem } from './paginationStyle'
import type { WidgetCanvasContext } from './widgets/types'

function isUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}

function useCachedImage(src: string | undefined): HTMLImageElement | null {
  const raw = (src ?? '').trim()
  const [image, setImage] = useState<HTMLImageElement | null>(() => (isUrl(raw) ? getCachedHtmlImage(raw) : null))
  useEffect(() => {
    if (!raw || !isUrl(raw)) { setImage(null); return }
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

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function fallbackIconText(item: PaginationResolvedItem): string {
  if (item.kind === 'prev') return '‹'
  if (item.kind === 'next') return '›'
  if (item.kind === 'first') return '«'
  if (item.kind === 'last') return '»'
  if (item.kind === 'ellipsis') return '…'
  return ''
}

function ItemIcon({
  item,
  icon,
  vertical,
  x,
  y,
  width,
  height,
}: {
  item: PaginationResolvedItem
  icon: string
  vertical: boolean
  x: number
  y: number
  width: number
  height: number
}) {
  const raw = icon.trim()
  const img = useCachedImage(isUrl(raw) && !raw.startsWith('drawing.') ? raw : undefined)
  if (img) return <KonvaImage image={img} x={x} y={y} width={width} height={height} listening={false} />
  const glyph = paginationIconGlyph(raw)
  if (glyph) {
    const rotation = paginationIconRotation(item.kind, item.value, vertical)
    const scale = Math.min(width, height) / PAGINATION_ICON_VIEWBOX
    const offsetX = (width - PAGINATION_ICON_VIEWBOX * scale) / 2
    const offsetY = (height - PAGINATION_ICON_VIEWBOX * scale) / 2
    return (
      <Group x={x + offsetX + (PAGINATION_ICON_VIEWBOX * scale) / 2} y={y + offsetY + (PAGINATION_ICON_VIEWBOX * scale) / 2} rotation={rotation} listening={false}>
        {glyph === 'ellipsis' ? (
          PAGINATION_ELLIPSIS_DOTS.map((dot, index) => (
            <Circle key={index} x={(dot.cx - PAGINATION_ICON_VIEWBOX / 2) * scale} y={(dot.cy - PAGINATION_ICON_VIEWBOX / 2) * scale} radius={dot.r * scale} fill={item.labelColor} />
          ))
        ) : (
          <Path
            data={glyph === 'double-arrow' ? PAGINATION_DOUBLE_ARROW_PATH : PAGINATION_SINGLE_ARROW_PATH}
            x={-PAGINATION_ICON_VIEWBOX * scale / 2}
            y={-PAGINATION_ICON_VIEWBOX * scale / 2}
            scaleX={scale}
            scaleY={scale}
            stroke={item.labelColor}
            strokeWidth={1.4}
            lineCap="round"
            lineJoin="round"
          />
        )}
      </Group>
    )
  }
  const text = raw && !raw.startsWith('drawing.') && !isUrl(raw) ? raw : fallbackIconText(item)
  return (
    <Text
      x={x}
      y={y}
      width={width}
      height={height}
      text={text}
      fill={item.labelColor}
      fontFamily={item.fontFamily}
      fontSize={item.kind === 'page' ? item.fontSize : Math.max(10, Math.min(width, height) * 0.85)}
      align="center"
      verticalAlign="middle"
      listening={false}
    />
  )
}

function DrawItemLayer({
  item,
  code,
  node,
  w,
  h,
}: {
  item: PaginationResolvedItem
  code: string
  node: WidgetCanvasContext['node']
  w: number
  h: number
}) {
  if (!code.trim()) return null
  const info = {
    rect: { x: 0, y: 0, width: w, height: h },
    value: item.value,
    textColor: item.labelColor,
    borderColor: item.borderColor,
    background: item.background,
    selected: item.selected,
    disabled: item.disabled,
  }
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  return (
    <Shape
      x={0}
      y={0}
      width={Math.max(1, w)}
      height={Math.max(1, h)}
      listening={false}
      sceneFunc={(shapeCtx) => {
        const g = rawCtx(shapeCtx)
        const defaultDraw = () => {
          // Default fallback is already rendered by Konva shapes underneath.
        }
        callListFunction(code, ['g', 'info', 'data', 'view'], [g, { ...info, defaultDraw }, node, view])
      }}
    />
  )
}

function PaginationCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const layout = useMemo(() => resolvePaginationLayout(node), [node])
  const rootFill = node.fill && node.fill !== 'transparent' ? String(node.fill) : 'transparent'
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
      {rootFill !== 'transparent' || (node.stroke && Math.max(0, Number(node.strokeWidth) || 0) > 0) ? (
        <Rect width={w} height={h} fill={rootFill} cornerRadius={Math.max(0, node.cornerRadius ?? 0)} stroke={node.stroke || undefined} strokeWidth={Math.max(0, Number(node.strokeWidth) || 0)} listening={false} />
      ) : null}
      {layout.hidden
        ? null
        : layout.items.map((item) => {
            const x = layout.offsetX + item.x
            const y = layout.offsetY + item.y
            const padding = layout.config.itemPadding
            const icon = paginationEffectiveIcon(item, layout.config.forwardIcon)
            return (
              <Group key={item.key} x={0} y={0} listening={false}>
                {item.kind === 'ellipsis' ? null : (
                  <Rect
                    x={x}
                    y={y}
                    width={item.width}
                    height={item.height}
                    cornerRadius={item.cornerRadius}
                    stroke={item.borderWidth > 0 ? item.borderColor : undefined}
                    strokeWidth={item.borderWidth}
                    {...rectPaintProps(item.background, item.width, item.height)}
                  />
                )}
                {item.kind === 'page' ? (
                  <Text
                    x={x + padding[3]}
                    y={y + padding[0]}
                    width={Math.max(1, item.width - padding[1] - padding[3])}
                    height={Math.max(1, item.height - padding[0] - padding[2])}
                    text={item.label}
                    fill={item.labelColor}
                    fontFamily={item.fontFamily}
                    fontSize={item.fontSize}
                    fontStyle={item.selected ? 'bold' : 'normal'}
                    align="center"
                    verticalAlign="middle"
                    listening={false}
                  />
                ) : (
                  <ItemIcon
                    item={item}
                    icon={icon}
                    vertical={layout.config.vertical}
                    x={x + (item.width - layout.config.iconWidth) / 2}
                    y={y + (item.height - layout.config.iconHeight) / 2}
                    width={layout.config.iconWidth}
                    height={layout.config.iconHeight}
                  />
                )}
                {layout.config.drawItem.trim() ? (
                  <Group x={x} y={y}>
                    <DrawItemLayer item={item} code={layout.config.drawItem} node={node} w={item.width} h={item.height} />
                  </Group>
                ) : null}
              </Group>
            )
          })}
    </Group>
  )
}

export function PaginationCanvas2D(ctx: WidgetCanvasContext) {
  return <PaginationCanvas ctx={ctx} />
}
