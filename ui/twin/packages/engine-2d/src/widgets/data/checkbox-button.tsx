import { useEffect, useMemo, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Shape, Text } from 'react-konva'

import {
  callCheckboxGroupFunction,
  makeCheckboxGroupView,
  resolveCheckboxGroupLayout,
  type CheckboxGroupResolvedItem,
} from '../../checkboxGroupStyle'
import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function isUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}
function rawIsBuiltinIcon(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return !value || value === 'drawing.check' || value === 'drawing.uncheck' || value === 'drawing.radioCheck' || value === 'drawing.radioUncheck'
}

function useHtmlImage(src: string | undefined): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw || rawIsBuiltinIcon(raw) || !isUrl(raw)) {
      setImg(null)
      return
    }
    let alive = true
    const image = new window.Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => alive && setImg(image)
    image.onerror = () => alive && setImg(null)
    image.src = raw
    return () => {
      alive = false
    }
  }, [src])
  return img
}

function itemFontSize(font: string): number {
  const match = /(\d+(?:\.\d+)?)px/.exec(font)
  return match ? Number(match[1]) || 14 : 14
}

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return (c?._context ?? (ctx as CanvasRenderingContext2D))
}

function drawBuiltinIcon(
  context: CanvasRenderingContext2D,
  width: number,
  height: number,
  checked: boolean,
) {
  const size = Math.max(6, Math.min(width, height))
  const r = size * (1.5 / 14)
  const x = size * (0.5 / 14)
  const y = size * (0.5 / 14)
  const bw = size * (13 / 14)
  const bh = size * (13 / 14)
  context.save()
  context.beginPath()
  context.moveTo(x + r, y)
  context.lineTo(x + bw - r, y)
  context.quadraticCurveTo(x + bw, y, x + bw, y + r)
  context.lineTo(x + bw, y + bh - r)
  context.quadraticCurveTo(x + bw, y + bh, x + bw - r, y + bh)
  context.lineTo(x + r, y + bh)
  context.quadraticCurveTo(x, y + bh, x, y + bh - r)
  context.lineTo(x, y + r)
  context.quadraticCurveTo(x, y, x + r, y)
  context.closePath()
  context.fillStyle = checked ? '#5BB5F9' : '#ffffff'
  context.fill()
  context.strokeStyle = checked ? '#589EF8' : '#e4e7ed'
  context.lineWidth = checked ? 0.8 : 1
  context.stroke()
  if (checked) {
    context.strokeStyle = '#ffffff'
    context.lineWidth = 1.2
    context.lineCap = 'butt'
    context.lineJoin = 'miter'
    context.beginPath()
    context.moveTo(size * (11.31 / 14), size * (4.12 / 14))
    context.lineTo(size * (5.56 / 14), size * (9.88 / 14))
    context.lineTo(size * (4.12 / 14), size * (8.44 / 14))
    context.lineTo(size * (2.69 / 14), size * (7.44 / 14))
    context.stroke()
  }
  context.restore()
}

function drawBuiltinLabel(
  context: CanvasRenderingContext2D,
  text: string,
  height: number,
  font: CheckboxGroupResolvedItem['labelFont'],
  color: string,
) {
  context.save()
  context.font = `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
  context.fillStyle = color
  context.textBaseline = 'middle'
  context.fillText(text, 0, height / 2)
  context.restore()
}

function CheckboxIcon({
  item,
  viewNode,
  dataContext,
}: {
  item: CheckboxGroupResolvedItem
  viewNode: WidgetCanvasContext['node']
  dataContext: WidgetCanvasContext
}) {
  const iconRaw = item.checked ? item.checkIcon : item.uncheckIcon
  const image = useHtmlImage(!rawIsBuiltinIcon(iconRaw) && isUrl(iconRaw) ? iconRaw : undefined)
  const view = makeCheckboxGroupView(viewNode)
  if (item.iconDraw.trim()) {
    return (
      <Shape
        x={item.iconRect.x}
        y={item.iconRect.y}
        width={item.iconRect.width}
        height={item.iconRect.height}
        listening={false}
        sceneFunc={(ctx) => {
          const raw = item.checked ? item.checkIcon : item.uncheckIcon
          const userDraw = (innerCtx: CanvasRenderingContext2D) => {
            if (!rawIsBuiltinIcon(raw) && isUrl(raw)) {
              const cached = getCachedHtmlImage(raw)
              if (cached) innerCtx.drawImage(cached, 0, 0, item.iconRect.width, item.iconRect.height)
              return
            }
            drawBuiltinIcon(innerCtx, item.iconRect.width, item.iconRect.height, item.checked)
          }
          const info = {
            checked: item.checked,
            isHovering: false,
            params: dataContext.node.widgetConfig ?? {},
            data: item.option,
            disabled: item.disabled,
            index: item.index,
            hoverOnIcon: false,
            rect: { x: 0, y: 0, width: item.iconRect.width, height: item.iconRect.height },
            defaultDraw: userDraw,
          }
          let drewByDefault = false
          const fallbackDraw = () => {
            if (drewByDefault) return
            drewByDefault = true
            userDraw(rawCtx(ctx))
          }
          callCheckboxGroupFunction(item.iconDraw, ['g', 'info', 'data', 'view'], [
            rawCtx(ctx),
            { ...info, defaultDraw: fallbackDraw },
            item.option,
            view,
          ])
          if (!drewByDefault && rawIsBuiltinIcon(raw)) {
            // Custom draw may intentionally render nothing; do not force a default checkbox.
          }
        }}
      />
    )
  }
  if (image) {
    return (
      <KonvaImage
        image={image}
        x={item.iconRect.x}
        y={item.iconRect.y}
        width={item.iconRect.width}
        height={item.iconRect.height}
        listening={false}
      />
    )
  }
  if (!rawIsBuiltinIcon(iconRaw)) {
    if (isUrl(iconRaw)) {
      const cached = getCachedHtmlImage(iconRaw)
      if (cached) {
        return (
          <KonvaImage
            image={cached}
            x={item.iconRect.x}
            y={item.iconRect.y}
            width={item.iconRect.width}
            height={item.iconRect.height}
            listening={false}
          />
        )
      }
      return null
    }
    return (
      <Text
        x={item.iconRect.x}
        y={item.iconRect.y}
        width={item.iconRect.width}
        height={item.iconRect.height}
        text={iconRaw}
        fill={item.labelColor}
        fontSize={Math.max(8, Math.min(item.iconRect.width, item.iconRect.height) * 0.8)}
        align="center"
        verticalAlign="middle"
        listening={false}
      />
    )
  }
  return (
    <Group x={item.iconRect.x} y={item.iconRect.y} listening={false}>
      <Rect
        width={item.iconRect.width}
        height={item.iconRect.height}
        cornerRadius={Math.min(3, item.iconRect.width * (1.5 / 14))}
        fill={item.checked ? '#5BB5F9' : '#ffffff'}
        stroke={item.checked ? '#589EF8' : '#e4e7ed'}
        strokeWidth={item.checked ? 0.8 : 1}
      />
      {item.checked ? (
        <Line
          points={[
            item.iconRect.width * (11.31 / 14),
            item.iconRect.height * (4.12 / 14),
            item.iconRect.width * (5.56 / 14),
            item.iconRect.height * (9.88 / 14),
            item.iconRect.width * (4.12 / 14),
            item.iconRect.height * (8.44 / 14),
            item.iconRect.width * (2.69 / 14),
            item.iconRect.height * (7 / 14),
          ]}
          stroke="#ffffff"
          strokeWidth={1.2}
          lineCap="butt"
          lineJoin="miter"
        />
      ) : null}
    </Group>
  )
}

function CheckboxOptionIcon({ item }: { item: CheckboxGroupResolvedItem }) {
  const raw = (item.optionIcon ?? '').trim()
  const image = useHtmlImage(raw && isUrl(raw) && !rawIsBuiltinIcon(raw) ? raw : undefined)
  if (!raw) return null
  if (image) {
    return (
      <KonvaImage
        image={image}
        x={item.optionIconRect.x}
        y={item.optionIconRect.y}
        width={item.optionIconRect.width}
        height={item.optionIconRect.height}
        listening={false}
      />
    )
  }
  if (isUrl(raw)) {
    const cached = getCachedHtmlImage(raw)
    if (cached) {
      return (
        <KonvaImage
          image={cached}
          x={item.optionIconRect.x}
          y={item.optionIconRect.y}
          width={item.optionIconRect.width}
          height={item.optionIconRect.height}
          listening={false}
        />
      )
    }
    return null
  }
  return (
    <Text
      x={item.optionIconRect.x}
      y={item.optionIconRect.y}
      width={item.optionIconRect.width}
      height={item.optionIconRect.height}
      text={raw.startsWith('drawing.') ? '' : raw}
      fill={item.labelColor}
      fontSize={Math.max(8, Math.min(item.optionIconRect.width, item.optionIconRect.height) * 0.85)}
      align="center"
      verticalAlign="middle"
      listening={false}
    />
  )
}

function CheckboxButtonCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, commonProps } = ctx
  const resolved = useMemo(() => resolveCheckboxGroupLayout(node), [node])
  const { config, items } = resolved
  const view = useMemo(() => makeCheckboxGroupView(node), [node])
  const itemImages = items.map((item) => getCachedHtmlImage(item.itemBackgroundImage))
  const richText = (() => {
    const rich = config.labelStyle.rich
    if (!Array.isArray(rich)) return ''
    const parts: string[] = []
    for (const entry of rich) {
      if (typeof entry === 'string') parts.push(entry)
      else if (entry && typeof entry === 'object' && typeof (entry as { text?: unknown }).text === 'string') {
        parts.push((entry as { text: string }).text)
      }
    }
    return parts.join('')
  })()
  const emptyImage = config.emptyStyle.image ? getCachedHtmlImage(config.emptyStyle.image) : null
  const emptyText = config.emptyStyle.text
  const labelFont = itemFontSize(config.labelStyle.font)
  return (
    <Group {...commonProps}>
      <Rect width={w} height={h} fill="transparent" />
      {items.length === 0 ? (
        emptyImage || emptyText ? (
          <Group>
            {emptyImage ? (
              <KonvaImage
                image={emptyImage}
                x={w / 2 - Math.min(w * 0.5, 120) / 2}
                y={h / 2 - Math.min(h * 0.5, 80) / 2 - (emptyText ? 10 : 0)}
                width={Math.min(w * 0.5, 120)}
                height={Math.min(h * 0.5, 80)}
                listening={false}
              />
            ) : null}
            {emptyText ? (
              <Text
                x={0}
                y={emptyImage ? h / 2 + Math.min(h * 0.25, 40) - 10 : h / 2 - labelFont / 2}
                width={w}
                text={emptyText}
                align="center"
                fill={config.labelStyle.color}
                fontSize={labelFont}
                listening={false}
              />
            ) : null}
          </Group>
        ) : null
      ) : null}
      {items.map((item, idx) => {
        const bgImg = itemImages[idx]
        const richTextValue = richText || item.label
        return (
          <Group key={`${item.option.name}-${item.index}`}>
            {bgImg ? (
              <KonvaImage
                image={bgImg}
                x={item.rect.x}
                y={item.rect.y}
                width={item.rect.width}
                height={item.rect.height}
                listening={false}
              />
            ) : null}
            <CheckboxIcon item={item} viewNode={node} dataContext={ctx} />
            <CheckboxOptionIcon item={item} />
            {item.labelDraw.trim() ? (
              <Shape
                x={item.labelRect.x}
                y={item.labelRect.y}
                width={item.labelRect.width}
                height={item.labelRect.height}
                listening={false}
                sceneFunc={(shapeCtx) => {
                  const userDefault = (innerCtx: CanvasRenderingContext2D) => {
                    drawBuiltinLabel(innerCtx, richTextValue, item.labelRect.height, item.labelFont, item.labelColor)
                  }
                  const fallbackDraw = () => userDefault(rawCtx(shapeCtx))
                  const info = {
                    data: item.option,
                    option: item.option,
                    checked: item.checked,
                    disabled: item.disabled,
                    index: item.index,
                    rect: { x: 0, y: 0, width: item.labelRect.width, height: item.labelRect.height },
                    style: { color: item.labelColor, font: item.labelFont },
                    defaultDraw: fallbackDraw,
                  }
                  callCheckboxGroupFunction(item.labelDraw, ['g', 'info', 'data', 'view'], [
                    rawCtx(shapeCtx),
                    info,
                    item.option,
                    view,
                  ])
                }}
              />
            ) : (
              <Text
                x={item.labelRect.x}
                y={item.labelRect.y}
                width={Math.max(1, item.labelRect.width)}
                height={Math.max(1, item.labelRect.height)}
                text={richTextValue}
                fill={item.labelColor}
                fontFamily={item.labelFont.fontFamily}
                fontSize={item.labelFont.fontSize}
                fontStyle={[item.labelFont.fontWeight === 'bold' ? 'bold' : '', item.labelFont.fontStyle === 'italic' ? 'italic' : ''].filter(Boolean).join(' ') || 'normal'}
                verticalAlign="middle"
                align="left"
                wrap="none"
                ellipsis
                listening={false}
              />
            )}
          </Group>
        )
      })}
    </Group>
  )
}

export const checkboxButtonWidget: WidgetDefinition = {
  type: 'checkbox-button',
  label: '复选按钮',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'options-list',
  renderCanvas: (ctx) => <CheckboxButtonCanvas {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}>
      <rect x="4" y="8" width="7" height="7" rx="1.5" fill="currentColor" />
      <path d="M5.5 11.5l1.4 1.5 2.2-2.3" fill="none" stroke="#0f172a" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="14" y1="11.5" x2="24" y2="11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <rect x="4" y="17" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <line x1="14" y1="20.5" x2="21" y2="20.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.7" />
    </svg>
  ),
}
