import { useEffect, useMemo, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Shape, Text } from 'react-konva'

import { getCachedHtmlImage } from '../../ExtendedWidgets2D'
import { parsePaint } from '../../GradientColorPicker'
import {
  datePickerFontStyle,
  datePickerPadding,
  parseDatePickerFont,
  resolveDatePickerConfig,
} from '../../datePickerStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\.{0,2}\/)/i.test((value ?? '').trim())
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

function DatePickerCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, commonProps, shapeShadowProps, onNodeEvent } = ctx
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = useMemo(() => resolveDatePickerConfig(wc), [wc])
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const disabled = Boolean(node.disabled || config.disabled)
  const warning = Boolean(config.warning) && !disabled
  const state = disabled
    ? config.disabledStyle
    : warning
      ? config.warnStyle
      : hovered
        ? config.hoverStyle
        : focused
          ? config.selectStyle
          : {}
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
  const pad = datePickerPadding(config.padding)
  const [padTop, padRight, padBottom, padLeft] = pad
  const labelFont = parseDatePickerFont(config.labelStyle.font, 14)
  const labelAlign = ['left', 'center', 'right'].includes(String(config.labelStyle.align))
    ? (config.labelStyle.align as 'left' | 'center' | 'right')
    : 'left'
  const hasValue = Boolean((node.text ?? '').trim())
  const placeholderText = node.placeholder !== undefined ? String(node.placeholder) : String(config.placeholder || '')
  const displayText = hasValue ? String(node.text) : placeholderText
  const labelColor = disabled
    ? String(config.disabledStyle.labelColor ?? 'rgba(120,128,136,0.6)')
    : hasValue
      ? String(stateRec.labelColor && String(stateRec.labelColor).trim() ? stateRec.labelColor : config.labelStyle.color)
      : String(config.placeholderLabelColor)
  const dropdown = config.dropdownIconStyle as Record<string, any>
  const clearBtn = config.clearButtonStyle as Record<string, any>
  const dropdownW = Math.max(0, Number(dropdown.width) || 12)
  const dropdownH = Math.max(0, Number(dropdown.height) || 12)
  const dropdownGap = Math.max(0, Number(dropdown.rightGap) || 8)
  const clearW = Math.max(0, Number(clearBtn.width) || 16)
  const clearH = Math.max(0, Number(clearBtn.height) || 16)
  const clearGap = Math.max(0, Number(clearBtn.rightGap) || 6)
  const showClear = config.clearable && !disabled && !config.readonly && hasValue && (!Boolean(clearBtn.showWhenHover) || hovered || focused)
  const clearColor = String(clearBtn.color ?? '#94a3b8')
  const clearIconRaw = String(clearBtn.icon ?? '').trim()
  const clearIconImage = useHtmlImage(isImageUrl(clearIconRaw) ? clearIconRaw : undefined)
  const dropdownColor = disabled ? String(config.disabledStyle.dropdownIconColor ?? 'rgba(145,175,255,0.3)') : String(dropdown.color ?? '#5bb5f9')
  const cursor = disabled
    ? String(config.disabledStyle.cursor ?? 'not-allowed')
    : hovered
      ? String(config.hoverStyle.cursor ?? 'text')
      : focused
        ? String(config.selectStyle.cursor ?? 'text')
        : 'text'
  const rightIconsW = dropdownW + dropdownGap + (showClear ? clearW + clearGap + 4 : 0)
  const textX = padLeft
  const textW = Math.max(8, w - padLeft - padRight - rightIconsW)
  const textH = Math.max(8, h - padTop - padBottom)
  const bgPaint = paintToKonvaProps(background, 0, 0, w, h, 'transparent')
  const clearX = w - padRight - dropdownGap - dropdownW - clearGap - clearW
  const clearY = (h - clearH) / 2
  const dropdownX = w - padRight - dropdownGap - dropdownW
  const dropdownY = (h - dropdownH) / 2
  const dropdownRaw = String(dropdown.icon ?? '')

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
      <Group clipFunc={(ctx2d) => { const c = ctx2d as unknown as CanvasRenderingContext2D; if (cornerRadius > 0) { const r = Math.min(cornerRadius, w / 2, h / 2); c.beginPath(); c.moveTo(r, 0); c.arcTo(w, 0, w, h, r); c.arcTo(w, h, 0, h, r); c.arcTo(0, h, 0, 0, r); c.arcTo(0, 0, w, 0, r); c.closePath() } else { c.beginPath(); c.rect(0, 0, w, h) } }}>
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
      <Text
        x={textX}
        y={padTop}
        width={textW}
        height={textH}
        text={displayText}
        align={labelAlign}
        verticalAlign="middle"
        fill={hasValue ? labelColor : String(config.placeholderLabelColor)}
        fontFamily={labelFont.fontFamily}
        fontSize={labelFont.fontSize}
        fontStyle={datePickerFontStyle(labelFont)}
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
      {dropdownRaw && isImageUrl(dropdownRaw) ? (
        <DateDropdownImage src={dropdownRaw} x={dropdownX} y={dropdownY} width={dropdownW} height={dropdownH} />
      ) : dropdownRaw && !dropdownRaw.startsWith('drawing.') ? (
        <Text
          x={dropdownX}
          y={dropdownY}
          width={dropdownW}
          height={dropdownH}
          align="center"
          verticalAlign="middle"
          text={dropdownRaw}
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
            const s = Math.max(6, Math.min(dropdownW, dropdownH))
            const half = s / 2
            ctx.save()
            ctx.strokeStyle = solidColor(dropdownColor, '#5bb5f9')
            ctx.lineWidth = Math.max(1, s * 0.1)
            ctx.lineCap = 'round'
            ctx.lineJoin = 'round'
            const topY = -half + s * 0.16
            const boxH = s * 0.86
            const r = Math.max(1.2, s * 0.14)
            ctx.beginPath()
            ctx.moveTo(-half + r, topY)
            ctx.lineTo(half - r, topY)
            ctx.quadraticCurveTo(half, topY, half, topY + r)
            ctx.lineTo(half, topY + boxH - r)
            ctx.quadraticCurveTo(half, topY + boxH, half - r, topY + boxH)
            ctx.lineTo(-half + r, topY + boxH)
            ctx.quadraticCurveTo(-half, topY + boxH, -half, topY + boxH - r)
            ctx.lineTo(-half, topY + r)
            ctx.quadraticCurveTo(-half, topY, -half + r, topY)
            ctx.closePath()
            ctx.stroke()
            ctx.beginPath()
            ctx.moveTo(-half, topY + boxH * 0.34)
            ctx.lineTo(half, topY + boxH * 0.34)
            ctx.moveTo(-s * 0.22, -half)
            ctx.lineTo(-s * 0.22, topY + boxH * 0.12)
            ctx.moveTo(s * 0.22, -half)
            ctx.lineTo(s * 0.22, topY + boxH * 0.12)
            ctx.stroke()
            ctx.restore()
          }}
        />
      )}
    </Group>
  )
}

function DateDropdownImage({ src, x, y, width, height }: { src: string; x: number; y: number; width: number; height: number }) {
  const img = useHtmlImage(src)
  if (!img) return null
  return <KonvaImage image={img} x={x} y={y} width={width} height={height} listening={false} />
}

export const datePickerWidget: WidgetDefinition = {
  type: 'date-picker',
  label: '日期选择',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="4" y="6" width="20" height="17" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><line x1="4" y1="11" x2="24" y2="11" stroke="currentColor" strokeWidth="1.5" /><circle cx="14" cy="17" r="2" fill="currentColor" /></svg>
  ),
  renderCanvas: (ctx) => <DatePickerCanvas {...ctx} />,
}
