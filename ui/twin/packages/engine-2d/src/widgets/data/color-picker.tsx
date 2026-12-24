import { useEffect, useMemo, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Shape, Text } from 'react-konva'

import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import { parsePaint } from '../../GradientColorPicker'
import {
  colorPickerFontStyle,
  colorPickerPadding,
  colorPickerRgbaString,
  parseColorPickerFont,
  parseCssColor,
  resolveColorPickerConfig,
} from '../../colorPickerStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\.{0,2}\/)/i.test((value ?? '').trim())
}
function isGradient(raw: string): boolean {
  const t = (raw ?? '').trim().toLowerCase()
  return t.startsWith('linear-gradient') || t.startsWith('radial-gradient') || t.startsWith('gradient')
}
function solidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color?.trim() || fallback
}
function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(() => getCachedHtmlImage(src))
  useEffect(() => {
    const cached = getCachedHtmlImage(src)
    if (cached) {
      setImg(cached)
      return
    }
    if (!src || !isImageUrl(src)) {
      setImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = src
    return () => {
      alive = false
    }
  }, [src])
  return img
}

function roundRectPath(ctx: CanvasRenderingContext2D | any, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.lineTo(x + w - rr, y)
  ctx.arcTo(x + w, y, x + w, y + h, rr)
  ctx.lineTo(x + w, y + h - rr)
  ctx.arcTo(x + w, y + h, x, y + h, rr)
  ctx.lineTo(x + rr, y + h)
  ctx.arcTo(x, y + h, x, y, rr)
  ctx.lineTo(x, y + rr)
  ctx.arcTo(x, y, x + w, y, rr)
  ctx.closePath()
}
function drawChecker(ctx: CanvasRenderingContext2D | any, x: number, y: number, w: number, h: number, size = 6) {
  ctx.save()
  ctx.beginPath()
  ctx.rect(x, y, w, h)
  ctx.clip()
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = 'rgb(204,204,204)'
  for (let row = 0; row * size < h; row += 1) {
    for (let col = 0; col * size < w; col += 1) {
      if ((row + col) % 2 === 0) ctx.fillRect(x + col * size, y + row * size, size, size)
    }
  }
  ctx.restore()
}

function ColorPickerCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, commonProps, shapeShadowProps, onNodeEvent } = ctx
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = useMemo(() => resolveColorPickerConfig(wc), [wc])
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const disabled = Boolean(node.disabled || config.disabled)
  const warning = Boolean(config.warning) && !disabled
  const state = disabled ? config.disabledStyle : warning ? config.warnStyle : hovered ? config.hoverStyle : focused ? config.selectStyle : {}
  const stateRec = (state ?? {}) as Record<string, any>
  const background = typeof stateRec.background === 'string' && stateRec.background.trim() ? stateRec.background : config.background
  const backgroundImage =
    typeof stateRec.backgroundImage === 'string' && stateRec.backgroundImage.trim()
      ? stateRec.backgroundImage
      : config.backgroundImage
  const bgImage = useHtmlImage(backgroundImage)
  const borderColor = typeof stateRec.borderColor === 'string' && stateRec.borderColor.trim() ? stateRec.borderColor : config.borderStyle.color
  const borderWidth = Math.max(0, Number(config.borderStyle.width) || 0)
  const borderPattern = Array.isArray(config.borderStyle.pattern)
    ? config.borderStyle.pattern.map(Number).filter((v) => Number.isFinite(v) && v > 0)
    : []
  const cornerRadius = Math.max(0, Number(config.borderStyle.cornerRadius) || 0)
  const simpleMode = Boolean(config.borderStyle.simpleMode)
  const pad = colorPickerPadding(config.padding)
  const [padTop, padRight, padBottom, padLeft] = pad
  const labelFont = parseColorPickerFont(config.labelStyle.font, 14)
  const labelAlign = ['left', 'center', 'right'].includes(String(config.labelStyle.align))
    ? (config.labelStyle.align as 'left' | 'center' | 'right')
    : 'left'
  const rawValue = String(node.stroke ?? '').trim()
  const displayValue = isGradient(rawValue)
    ? (String(config.labelStyle.align) ? '渐变' : 'Gradient')
    : rawValue
      ? colorPickerRgbaString(parseCssColor(rawValue, '#38bdf8'))
      : ''
  const displayText = displayValue || String(config.placeholder || '')
  const labelColor = disabled
    ? String(config.disabledStyle.labelColor ?? 'rgba(120,128,136,0.6)')
    : rawValue
      ? String(stateRec.labelColor && String(stateRec.labelColor).trim() ? stateRec.labelColor : config.labelStyle.color)
      : String(config.placeholderLabelColor)
  const dropdown = config.dropdownIconStyle as Record<string, any>
  const clearBtn = config.clearButtonStyle as Record<string, any>
  const colorIcon = config.colorIconStyle as Record<string, any>
  const dropdownW = Math.max(0, Number(dropdown.width) || 12)
  const dropdownH = Math.max(0, Number(dropdown.height) || 12)
  const dropdownGap = Math.max(0, Number(dropdown.rightGap) || 8)
  const clearW = Math.max(0, Number(clearBtn.width) || 16)
  const clearH = Math.max(0, Number(clearBtn.height) || 16)
  const clearGap = Math.max(0, Number(clearBtn.rightGap) || 12)
  const showClear = config.clearable && !disabled && !config.readonly && Boolean(rawValue) && (!Boolean(clearBtn.showWhenHover) || hovered || focused)
  const clearColor = String(clearBtn.color ?? '#94a3b8')
  const clearIconRaw = String(clearBtn.icon ?? '').trim()
  const clearIconImage = useHtmlImage(isImageUrl(clearIconRaw) ? clearIconRaw : undefined)
  const dropdownIconRaw = String(dropdown.icon ?? '').trim()
  const dropdownColor = disabled ? String(config.disabledStyle.dropdownIconColor ?? 'rgba(145,175,255,0.3)') : String(dropdown.color ?? '#5bb5f9')
  const cursor = disabled ? String(config.disabledStyle.cursor ?? 'not-allowed') : hovered ? String(config.hoverStyle.cursor ?? 'text') : focused ? String(config.selectStyle.cursor ?? 'text') : 'text'
  const rightIconsW = dropdownW + dropdownGap + (showClear ? clearW + clearGap + 4 : 0)
  const fullMode = Boolean(config.fullMode)
  const iconW = Math.max(4, Number(colorIcon.width) || 18)
  const iconH = Math.max(4, Number(colorIcon.height) || 18)
  const iconRadius = Math.max(0, Number(colorIcon.cornerRadius) || 4)
  const iconOffsetX = Number(colorIcon.offsetX) || 0
  const iconOffsetY = Number(colorIcon.offsetY) || 0
  const iconGap = Math.max(0, Number(config.iconLabelGap) || 8)
  const swatchX = padLeft + iconOffsetX
  const swatchY = (h - iconH) / 2 + iconOffsetY
  const textX = fullMode && rawValue && !isGradient(rawValue) ? padLeft : swatchX + iconW + iconGap
  const textW = Math.max(8, w - textX - padRight - rightIconsW)
  const textH = Math.max(8, h - padTop - padBottom)
  const bgPaint = paintToKonvaProps(background, 0, 0, w, h, 'transparent')
  const clearX = w - padRight - dropdownGap - dropdownW - clearGap - clearW
  const clearY = (h - clearH) / 2
  const dropdownX = w - padRight - dropdownGap - dropdownW
  const dropdownY = (h - dropdownH) / 2
  const parsedValue = rawValue && !isGradient(rawValue) ? parseCssColor(rawValue, '#38bdf8') : null

  return (
    <Group {...commonProps}>
      <Rect
        width={Math.max(1, w)}
        height={Math.max(1, h)}
        fill="transparent"
        onMouseEnter={(e) => {
          setHovered(true)
          const stage = e.target.getStage()
          if (stage) stage.container().style.cursor = cursor || 'default'
        }}
        onMouseLeave={(e) => {
          setHovered(false)
          const stage = e.target.getStage()
          if (stage) stage.container().style.cursor = 'default'
        }}
        onMouseDown={() => !disabled && !config.readonly && setFocused(true)}
        onClick={(e) => {
          if (disabled) return
          if (e.cancelBubble) return
          onNodeEvent?.(node.id, 'click')
        }}
      />
      <Group clipFunc={(ctx2d) => roundRectPath(ctx2d as unknown as CanvasRenderingContext2D, 0, 0, w, h, simpleMode ? 0 : cornerRadius)}>
        <Rect width={w} height={h} cornerRadius={simpleMode ? 0 : cornerRadius} {...bgPaint} shadowEnabled={Boolean(shapeShadowProps?.shadowEnabled)} {...shapeShadowProps} listening={false} />
        {bgImage ? <KonvaImage image={bgImage} width={w} height={h} listening={false} /> : null}
      </Group>
      {borderWidth > 0 && !simpleMode ? (
        <Rect
          x={borderWidth / 2}
          y={borderWidth / 2}
          width={Math.max(0, w - borderWidth)}
          height={Math.max(0, h - borderWidth)}
          cornerRadius={Math.max(0, cornerRadius - borderWidth / 2)}
          stroke={solidColor(borderColor, '#5bb5f9')}
          strokeWidth={borderWidth}
          dash={borderPattern.length > 0 ? borderPattern : undefined}
          dashOffset={Number(config.borderStyle.dashOffset) || 0}
          lineCap={config.borderStyle.cap === 'round' || config.borderStyle.cap === 'square' ? config.borderStyle.cap : 'butt'}
          lineJoin={config.borderStyle.join === 'miter' || config.borderStyle.join === 'bevel' ? config.borderStyle.join : 'round'}
          listening={false}
        />
      ) : null}
      {simpleMode && borderWidth > 0 ? (
        <Line points={[0, h - borderWidth / 2, w, h - borderWidth / 2]} stroke={solidColor(borderColor, '#5bb5f9')} strokeWidth={borderWidth} listening={false} />
      ) : null}
      {fullMode && rawValue && !isGradient(rawValue) && parsedValue ? (
        <Shape
          width={w}
          height={h}
          listening={false}
          sceneFunc={(context) => {
            const c = context as unknown as CanvasRenderingContext2D
            c.save()
            roundRectPath(c, 0, 0, w, h, simpleMode ? 0 : cornerRadius)
            c.clip()
            drawChecker(c, 0, 0, w, h, 6)
            c.fillStyle = `rgba(${parsedValue.r},${parsedValue.g},${parsedValue.b},${parsedValue.a})`
            c.fillRect(0, 0, w, h)
            c.restore()
          }}
        />
      ) : null}
      {rawValue && (!fullMode || isGradient(rawValue)) ? (
        <Shape
          x={rawValue && !fullMode ? swatchX : padLeft}
          y={rawValue && !fullMode ? swatchY : padTop}
          width={rawValue && !fullMode ? iconW : 0}
          height={rawValue && !fullMode ? iconH : 0}
          listening={false}
          sceneFunc={(context) => {
            const c = context as unknown as CanvasRenderingContext2D
            if (!rawValue) return
            if (fullMode) return
            c.save()
            roundRectPath(c, 0, 0, iconW, iconH, iconRadius)
            c.clip()
            if (parsedValue && parsedValue.a < 1) drawChecker(c, 0, 0, iconW, iconH, 4)
            c.fillStyle = isGradient(rawValue) ? solidColor(rawValue, '#38bdf8') : `rgba(${parsedValue?.r ?? 56},${parsedValue?.g ?? 189},${parsedValue?.b ?? 248},${parsedValue?.a ?? 1})`
            c.fillRect(0, 0, iconW, iconH)
            c.restore()
            c.save()
            c.strokeStyle = 'rgba(148,163,184,0.65)'
            c.lineWidth = 1
            roundRectPath(c, 0.5, 0.5, iconW - 1, iconH - 1, Math.max(0, iconRadius - 0.5))
            c.stroke()
            c.restore()
          }}
        />
      ) : !rawValue && !fullMode ? (
        <Rect x={swatchX} y={swatchY} width={iconW} height={iconH} cornerRadius={iconRadius} stroke="rgba(148,163,184,0.45)" strokeWidth={1} dash={[3, 2]} listening={false} />
      ) : null}
      <Text
        x={textX}
        y={padTop}
        width={textW}
        height={textH}
        text={displayText}
        align={labelAlign}
        verticalAlign="middle"
        fill={rawValue ? labelColor : String(config.placeholderLabelColor)}
        fontFamily={labelFont.fontFamily}
        fontSize={labelFont.fontSize}
        fontStyle={colorPickerFontStyle(labelFont)}
        ellipsis={String(config.labelStyle.textOverflow ?? 'clip') === 'ellipsis'}
        wrap="none"
        listening={false}
      />
      {showClear ? (
        <Group x={clearX} y={clearY} listening={false}>
          {clearIconRaw && isImageUrl(clearIconRaw) ? (
            clearIconImage ? <KonvaImage image={clearIconImage} width={clearW} height={clearH} /> : null
          ) : (
            <Text width={clearW} height={clearH} text={clearIconRaw && !clearIconRaw.startsWith('drawing.') ? clearIconRaw : '×'} align="center" verticalAlign="middle" fill={solidColor(clearColor, '#94a3b8')} fontSize={Math.max(8, Math.min(clearW, clearH) * 0.8)} fontStyle="bold" />
          )}
        </Group>
      ) : null}
      {dropdownIconRaw && isImageUrl(dropdownIconRaw) ? (
        <ColorDropdownImage src={dropdownIconRaw} x={dropdownX} y={dropdownY} width={dropdownW} height={dropdownH} />
      ) : dropdownIconRaw && !dropdownIconRaw.startsWith('drawing.') ? (
        <Text
          x={dropdownX}
          y={dropdownY}
          width={dropdownW}
          height={dropdownH}
          align="center"
          verticalAlign="middle"
          text={dropdownIconRaw}
          fill={solidColor(dropdownColor, '#5bb5f9')}
          fontSize={Math.max(8, Math.min(dropdownW, dropdownH) * 0.85)}
          listening={false}
        />
      ) : (
        <Shape
          x={dropdownX + dropdownW / 2}
          y={dropdownY + dropdownH / 2}
          width={dropdownW}
          height={dropdownH}
          listening={false}
          sceneFunc={(ctx) => {
            const s = Math.max(7, Math.min(dropdownW, dropdownH))
            const k = s / 16
            ctx.save()
            ctx.strokeStyle = solidColor(dropdownColor, '#5bb5f9')
            ctx.fillStyle = solidColor(dropdownColor, '#5bb5f9')
            ctx.lineWidth = Math.max(1, 1.25 * k)
            ctx.lineJoin = 'round'
            ctx.beginPath()
            ctx.moveTo(0, -7.3 * k)
            ctx.bezierCurveTo(4.5 * k, -7.3 * k, 7.3 * k, -4.5 * k, 7.3 * k, 0)
            ctx.bezierCurveTo(7.3 * k, 1.6 * k, 6.6 * k, 2.8 * k, 5.4 * k, 2.8 * k)
            ctx.bezierCurveTo(4.7 * k, 2.8 * k, 4.1 * k, 2.3 * k, 3.8 * k, 1.7 * k)
            ctx.bezierCurveTo(3.4 * k, 2.5 * k, 2.8 * k, 3.1 * k, 1.9 * k, 3.6 * k)
            ctx.bezierCurveTo(0.7 * k, 4.2 * k, -0.3 * k, 4.6 * k, -1.7 * k, 4.6 * k)
            ctx.bezierCurveTo(-5.2 * k, 4.6 * k, -7.3 * k, 2.6 * k, -7.3 * k, 0)
            ctx.bezierCurveTo(-7.3 * k, -4.5 * k, -4.5 * k, -7.3 * k, 0, -7.3 * k)
            ctx.closePath()
            ctx.stroke()
            const dots: Array<[number, number]> = [[-4.1, -1.7], [-1.6, -4.1], [1.9, -4.0], [4.4, -1.6]]
            for (const [dx, dy] of dots) {
              ctx.beginPath()
              ctx.arc(dx * k, dy * k, Math.max(0.8, 0.95 * k), 0, Math.PI * 2)
              ctx.fill()
            }
            // center hole
            ctx.beginPath()
            ctx.arc(-1.1 * k, 1.7 * k, 1.5 * k, 0, Math.PI * 2)
            ctx.fillStyle = 'rgba(0,0,0,0)'
            ctx.stroke()
            ctx.restore()
          }}
        />
      )}
    </Group>
  )
}

function ColorDropdownImage({ src, x, y, width, height }: { src: string; x: number; y: number; width: number; height: number }) {
  const img = useHtmlImage(src)
  if (!img) return null
  return <KonvaImage image={img} x={x} y={y} width={width} height={height} listening={false} />
}

export const colorPickerWidget: WidgetDefinition = {
  type: 'color-picker',
  label: '颜色选择',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><circle cx="11" cy="12" r="5" fill="#38bdf8" fillOpacity="0.7" /><circle cx="17" cy="12" r="5" fill="#f59e0b" fillOpacity="0.7" /><circle cx="14" cy="17" r="5" fill="#ec4899" fillOpacity="0.7" /></svg>
  ),
  renderCanvas: (ctx) => <ColorPickerCanvas {...ctx} />,
}
