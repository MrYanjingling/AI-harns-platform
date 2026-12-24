import { useEffect, useMemo, useState } from 'react'
import { Group, Image as KonvaImage, Rect, Text } from 'react-konva'

import { getCachedHtmlImage } from './ExtendedWidgets2D'
import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import { parseFormInputFont, resolveFormInputLayout } from './formInputStyle'
import type { WidgetCanvasContext } from './widgets/types'

const CLEAR_ICON_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="rgb(99,164,255)" stroke-width="1.6" stroke-linecap="round"/></svg>')}`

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

function FormInputCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps } = ctx
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const errorText = String(wc.errorMsg ?? '')
  const layout = useMemo(() => resolveFormInputLayout(node, errorText), [node, errorText])
  const { config, controlRect, labelRect } = layout
  const disabled = config.disabled
  const stateStyle = disabled ? config.disabledStyle : config.warning ? config.warnStyle : {}
  const background = String(stateStyle.background || config.background || '')
  const borderColor = String(stateStyle.borderColor || config.borderStyle.color || 'rgba(0,138,255,0.00)')
  const borderWidth = Math.max(0, Number(config.borderStyle.width) || 0)
  const borderPattern = Array.isArray(config.borderStyle.pattern) ? config.borderStyle.pattern.map(Number).filter((v: number) => Number.isFinite(v) && v > 0) : []
  const cornerRadius = Math.max(0, Number(config.borderStyle.cornerRadius) || 0)
  const bgImage = useCachedImage(String(stateStyle.backgroundImage || config.backgroundImage || ''))
  const prefix = config.prefixStyle
  const prefixIcon = useCachedImage(isUrl(String(prefix.icon || '')) ? String(prefix.icon) : '')
  const clearIcon = useCachedImage(String(config.clearButtonStyle.icon || '') === 'drawing.clear' ? CLEAR_ICON_URI : String(config.clearButtonStyle.icon || ''))
  const labelFont = parseFormInputFont(config.labelFont)
  const valueFont = parseFormInputFont(String(config.labelStyle.font || '14px arial, sans-serif'))
  const valueText = (() => {
    let text = config.value
    if (String(config.labelStyle.formatter || '').trim()) {
      text = String(config.labelStyle.formatter).replace(/\{a\}/g, config.value).replace(/\{value\}/g, config.value)
    }
    if (String(config.labelStyle.getFormatter || '').trim()) {
      const info = { data: { value: config.value }, value: config.value }
      const custom = callListFunction(String(config.labelStyle.getFormatter), ['info', 'data', 'view'], [info, node, { width: w, height: h, id: node.id, name: node.name }])
      if (custom !== undefined && custom !== null) text = String(custom)
    }
    return text
  })()
  const showPlaceholder = valueText.length === 0 && config.placeholder.length > 0
  const padding = config.padding
  const prefixText = String(prefix.text || '')
  const prefixFont = parseFormInputFont(String(prefix.textFont || '12px sans-serif, Arial'))
  const prefixTextWidth = prefixText ? prefixFont.fontSize * prefixText.length * 0.62 + Number(prefix.textLeftGap || 0) + Number(prefix.textRightGap || 0) : 0
  const prefixIconWidth = prefix.icon ? Number(prefix.iconLeftGap || 0) + Number(prefix.iconWidth || 12) + Number(prefix.iconRightGap || 0) : 0
  const prefixWidth = prefixTextWidth + prefixIconWidth
  const clearW = Number(config.clearButtonStyle.width) || 16
  const clearH = Number(config.clearButtonStyle.height) || 16
  const clearGap = Number(config.clearButtonStyle.rightGap) || 0
  const showClear = !disabled && Boolean(config.clearButtonStyle.icon) && valueText.length > 0 && !config.clearButtonStyle.showWhenHover
  const labelText = layout.labelText
  const requiredStar = layout.requiredMark ? '* ' : ''
  const labelAlign = config.labelAlign
  const labelVAlign = config.labelVAlign
  const errorPos = config.errorMsgPosition
  const errorFont = parseFormInputFont(config.errorMsgFont)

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
      {labelRect && labelText ? (
        <Text
          x={labelRect.x}
          y={labelRect.y}
          width={labelRect.width}
          height={labelRect.height}
          text={`${requiredStar}${labelText}`}
          fill={config.labelColor}
          fontFamily={labelFont.fontFamily}
          fontSize={labelFont.fontSize}
          align={labelAlign}
          verticalAlign={labelVAlign}
          ellipsis
          wrap="none"
          listening={false}
        />
      ) : null}
      <Group x={controlRect.x} y={controlRect.y} listening={false}>
        {background ? <Rect width={controlRect.width} height={controlRect.height} cornerRadius={cornerRadius} {...paintProps(background, controlRect.width, controlRect.height)} /> : null}
        {bgImage ? <KonvaImage image={bgImage} x={0} y={0} width={controlRect.width} height={controlRect.height} cornerRadius={cornerRadius} /> : null}
        {borderWidth > 0 ? (
          <Rect width={controlRect.width} height={controlRect.height} cornerRadius={cornerRadius} stroke={borderColor} strokeWidth={borderWidth} dash={borderPattern.length ? borderPattern : undefined} />
        ) : null}
        {prefixWidth > 0 ? (
          <Group>
            {prefix.textBackground ? (
              <Rect x={0} y={0} width={prefixWidth} height={controlRect.height} cornerRadius={cornerRadius} {...paintProps(String(prefix.textBackground), prefixWidth, controlRect.height)} />
            ) : null}
            {prefixText ? (
              <Text
                x={Number(prefix.textLeftGap) || 0}
                y={0}
                width={Math.max(1, prefixTextWidth - (Number(prefix.textLeftGap) || 0) - (Number(prefix.textRightGap) || 0))}
                height={controlRect.height}
                text={prefixText}
                fill={String(prefix.textColor || 'rgb(0,0,0)')}
                fontFamily={prefixFont.fontFamily}
                fontSize={prefixFont.fontSize}
                verticalAlign="middle"
              />
            ) : null}
            {prefix.icon ? (
              prefixIcon ? (
                <KonvaImage
                  image={prefixIcon}
                  x={prefixTextWidth + (Number(prefix.iconLeftGap) || 0)}
                  y={(controlRect.height - (Number(prefix.iconHeight) || 12)) / 2}
                  width={Number(prefix.iconWidth) || 12}
                  height={Number(prefix.iconHeight) || 12}
                />
              ) : null
            ) : null}
          </Group>
        ) : null}
        <Text
          x={padding[3] + prefixWidth}
          y={padding[0]}
          width={Math.max(1, controlRect.width - padding[1] - padding[3] - prefixWidth - (showClear ? clearW + clearGap : 0))}
          height={Math.max(1, controlRect.height - padding[0] - padding[2])}
          text={showPlaceholder ? config.placeholder : valueText}
          fill={showPlaceholder ? (disabled ? String(config.disabledStyle.labelColor || config.placeholderLabelColor) : config.placeholderLabelColor) : String(config.labelStyle.color || 'rgb(99,164,255)')}
          fontFamily={valueFont.fontFamily}
          fontSize={valueFont.fontSize}
          align={String(config.labelStyle.align || 'left')}
          verticalAlign="middle"
          ellipsis
          wrap="none"
        />
        {showClear && clearIcon ? (
          <KonvaImage
            image={clearIcon}
            x={controlRect.width - clearGap - clearW}
            y={(controlRect.height - clearH) / 2}
            width={clearW}
            height={clearH}
          />
        ) : null}
      </Group>
      {config.errorMsgVisible && errorText ? (
        <Text
          x={errorPos === 'left' ? controlRect.x - 180 : errorPos === 'right' ? controlRect.x + controlRect.width + 4 : controlRect.x}
          y={errorPos === 'top' ? controlRect.y - errorFont.fontSize - 4 : errorPos === 'bottom' ? controlRect.y + controlRect.height + 4 : controlRect.y + controlRect.height / 2 - errorFont.fontSize / 2}
          width={errorPos === 'left' || errorPos === 'right' ? 176 : controlRect.width}
          height={errorFont.fontSize + 4}
          text={errorText}
          fill={config.errorMsgColor}
          fontFamily={errorFont.fontFamily}
          fontSize={errorFont.fontSize}
          align={errorPos === 'left' ? 'right' : 'left'}
          verticalAlign="middle"
          listening={false}
        />
      ) : null}
    </Group>
  )
}

export function FormInputCanvas2D(ctx: WidgetCanvasContext) {
  return <FormInputCanvas ctx={ctx} />
}
