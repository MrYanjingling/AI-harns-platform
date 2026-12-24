import type Konva from 'konva'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { paintToCss, parsePaint } from '../../GradientColorPicker'
import {
  createDefaultSelectData,
  normalizeSelectData,
  parseSelectFont,
  resolveSelectConfig,
  resolveSelectValue,
  selectFontStyle,
  type SelectConfig,
  type SelectOption,
} from '../../selectStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}
function textOf(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}
function solidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color?.trim() || fallback
}
function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\/|\.\/)/i.test(value.trim())
}
function normalizePadding(value: unknown): [number, number, number, number] {
  if (Array.isArray(value)) {
    const n = value.map((v) => num(v, 0))
    return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 0]
  }
  const n = num(value, 0)
  return [n, n, n, n]
}
function mergeStyle(...items: unknown[]): Record<string, any> {
  return items.reduce<Record<string, any>>((acc, item) => ({ ...acc, ...asRecord(item) }), {})
}
function compileUserFunction(cache: Map<string, Function | null>, code: string | undefined, argNames: string[]): Function | null {
  const trimmed = (code ?? '').trim()
  if (!trimmed) return null
  const key = `${argNames.join(',')}|${trimmed}`
  if (cache.has(key)) return cache.get(key) ?? null
  let fn: Function | null = null
  try {
    const expr = new Function(`return (${trimmed})`)()
    if (typeof expr === 'function') fn = expr
  } catch {
    // fall through
  }
  if (!fn) {
    try {
      fn = new Function(...argNames, trimmed)
    } catch {
      fn = null
    }
  }
  cache.set(key, fn)
  return fn
}
function callUserFunction(cache: Map<string, Function | null>, code: string | undefined, argNames: string[], args: unknown[]): any {
  const fn = compileUserFunction(cache, code, argNames)
  if (!fn) return undefined
  try {
    return fn(...args)
  } catch (error) {
    console.warn('[select] function failed:', error)
    return undefined
  }
}
function formatTemplate(raw: string, item: SelectOption | undefined, dataApi: Record<string, any>, rawText: string): string {
  const values: Record<string, string> = {
    a: rawText,
    label: item?.label ?? rawText,
    value: item?.value ?? rawText,
  }
  return raw.replace(/\{([a-zA-Z0-9_]+)(?:\|([^}]*))?\}/g, (_m, key: string, fallback?: string) => {
    if (values[key] !== undefined) return values[key]
    const v = dataApi[key]
    if (v !== undefined && v !== null) return String(v)
    return fallback ?? ''
  })
}

let measureCanvas: HTMLCanvasElement | null = null
function measureText(text: string, font: ReturnType<typeof parseSelectFont>, letterGap = 0): number {
  const line = text.split('\n')[0] ?? ''
  if (!line) return 0
  let width: number
  if (typeof document === 'undefined') width = line.length * font.fontSize * 0.58
  else {
    try {
      measureCanvas ??= document.createElement('canvas')
      const ctx = measureCanvas.getContext('2d')
      if (!ctx) width = line.length * font.fontSize * 0.58
      else {
        ctx.font = `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
        width = ctx.measureText(line).width
      }
    } catch {
      width = line.length * font.fontSize * 0.58
    }
  }
  return Math.max(0, width + Math.max(0, letterGap) * Math.max(0, line.length - 1))
}

function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw || raw.startsWith('drawing.') || !isImageUrl(raw)) {
      setImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = raw
    return () => {
      alive = false
    }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}

function SelectImage({
  src,
  x,
  y,
  width,
  height,
  cornerRadius = 0,
}: {
  src: string
  x: number
  y: number
  width: number
  height: number
  cornerRadius?: number | number[]
}) {
  const img = useHtmlImage(src)
  if (!img) return null
  return (
    <KonvaImage
      image={img}
      x={x}
      y={y}
      width={width}
      height={height}
      cornerRadius={cornerRadius}
      listening={false}
    />
  )
}

function SelectCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, commonProps, onNodeEvent } = ctx
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = useMemo(() => resolveSelectConfig(wc), [wc]) as SelectConfig
  const data = useMemo(
    () => normalizeSelectData(wc.dropdownData ?? node.options, createDefaultSelectData()),
    [wc.dropdownData, node.options],
  )
  const fnCache = useRef<Map<string, Function | null>>(new Map())
  const [hovered, setHovered] = useState(false)
  const [hoverRoot, setHoverRoot] = useState(false)
  const [popoverOpen, setPopoverOpen] = useState(false)
  const viewApi = { width: w, height: h }
  const disabled = Boolean(node.disabled || config.disabled)
  const warning = Boolean(config.warning)
  const stateKey = disabled ? 'disabledStyle' : warning ? 'warnStyle' : hovered ? 'hoverStyle' : ''
  const state = stateKey ? asRecord(config[stateKey]) : {}
  const background = state.background || config.background
  const backgroundImage = state.backgroundImage || config.backgroundImage
  const borderColor = state.borderColor || config.borderStyle.color
  const labelStyle = mergeStyle(config.labelStyle)
  const border = config.borderStyle
  const resolvedValue = resolveSelectValue(node.selectedOption, data, Boolean(config.invalidValueVisible))
  const option = resolvedValue.item
  const rawText = resolvedValue.isPlaceholder ? (node.placeholder || config.placeholder || '请选择…') : resolvedValue.text
  const isPlaceholder = resolvedValue.isPlaceholder
  const labelColor = isPlaceholder
    ? (config.placeholderLabelColor || 'rgba(255,255,255,0.5)')
    : (state.labelColor || labelStyle.color || 'rgb(255,255,255)')
  const labelFont = parseSelectFont(textOf(labelStyle.font, '14px arial, sans-serif'), 14)
  const labelAlign = (['left', 'center', 'right'].includes(textOf(labelStyle.align, 'left'))
    ? textOf(labelStyle.align, 'left')
    : 'left') as 'left' | 'center' | 'right'
  const labelTextOverflow = textOf(labelStyle.textOverflow, 'clip') === 'ellipsis' ? 'ellipsis' : 'clip'
  const formatter = textOf(labelStyle.formatter, '')
  const getFormatter = textOf(labelStyle.getFormatter, '')
  let displayText = rawText
  if (!isPlaceholder) {
    if (getFormatter.trim()) {
      const api = { ...(option ?? {}), label: option?.label ?? rawText, value: option?.value ?? rawText, id: option?.value ?? '' }
      const formatted = callUserFunction(fnCache.current, getFormatter, ['info', 'data', 'view'], [{ value: rawText, label: option?.label ?? rawText, item: option ?? null }, api, viewApi])
      if (formatted !== undefined && formatted !== null) displayText = String(formatted)
    } else if (formatter.trim()) {
      displayText = formatTemplate(formatter, option, { ...(option ?? {}) }, rawText)
    }
  }
  const padding = normalizePadding(config.padding)
  const [padTop, padRight, padBottom, padLeft] = padding
  const borderWidth = Math.max(0, num(border.width, 0))
  const cornerRadius = bool(border.simpleMode, false) ? 0 : Math.max(0, num(border.cornerRadius, 0))
  const borderPattern = Array.isArray(border.pattern) ? border.pattern.map((v: unknown) => num(v, 0)).filter((v: number) => v > 0) : []
  const borderDash = borderPattern.length > 0 ? borderPattern : undefined
  const dropdownIcon = config.dropdownIconStyle
  const clearButton = config.clearButtonStyle
  const iconStyle = config.iconStyle
  const prefix = config.prefixStyle
  const dropdownW = Math.max(0, num(dropdownIcon.width, 12))
  const dropdownRightGap = Math.max(0, num(dropdownIcon.rightGap, 8))
  const clearW = clearButton.icon || !isPlaceholder ? Math.max(0, num(clearButton.width, 16)) : 0
  const clearGap = clearW > 0 ? Math.max(0, num(clearButton.rightGap, 12)) : 0
  const rightIconsW = dropdownW + dropdownRightGap + clearW + clearGap + (clearW > 0 ? 4 : 0)
  const boxX = 0
  const boxY = 0
  const boxW = Math.max(1, w)
  const boxH = Math.max(1, h)
  const bgPaint = paintToKonvaProps(background, boxX, boxY, boxW, boxH, 'rgba(0,0,0,0)')
  const prefixText = textOf(prefix.text, '')
  const prefixFont = parseSelectFont(textOf(prefix.textFont, '14px arial, sans-serif'), 14)
  const prefixTextW = prefixText ? measureText(prefixText, prefixFont) : 0
  const prefixIconW = textOf(prefix.icon, '') ? Math.max(0, num(prefix.iconWidth, 0)) : 0
  const prefixLeftStart = boxX + padLeft + Math.max(0, num(prefix.iconLeftGap, 0))
  const prefixIconY = boxY + (boxH - Math.max(0, num(prefix.iconHeight, 0))) / 2
  const prefixTextLeft = prefixLeftStart + (prefixIconW > 0 ? prefixIconW + Math.max(0, num(prefix.iconRightGap, 0)) : 0)
  const prefixTextTotalW = prefixText ? Math.max(0, num(prefix.textLeftGap, 0)) + prefixTextW + Math.max(0, num(prefix.textRightGap, 0)) : 0
  const valueStartLeft = prefixTextLeft + prefixTextTotalW + (prefixText ? prefixFont.fontSize * 0.15 : 0)
  const valueX = prefixText ? valueStartLeft : boxX + padLeft
  const valueWidth = Math.max(1, boxW - (valueX - boxX) - padRight - rightIconsW)
  const valueHeight = Math.max(1, boxH - padTop - padBottom)
  const valueY = boxY + padTop
  const optionIcon = option?.icon ? String(option.icon) : ''
  const iconW = Math.max(1, num(iconStyle.width, 14))
  const iconH = Math.max(1, num(iconStyle.height, 14))
  const iconOffsetX = num(iconStyle.offsetX, 0)
  const iconOffsetY = num(iconStyle.offsetY, 0)
  const iconGap = Math.max(0, num(config.iconLabelGap, 5))
  const textW = optionIcon ? Math.max(1, valueWidth - iconW - iconGap) : valueWidth
  const textX = valueX + (optionIcon ? iconW + iconGap : 0)
  const iconY = valueY + (valueHeight - iconH) / 2 + iconOffsetY
  const showClear = !disabled && !isPlaceholder && (bool(clearButton.showWhenHover, true) ? hoverRoot : true)
  const dropdownColor = disabled ? (state.dropdownIconColor || config.disabledStyle.dropdownIconColor) : dropdownIcon.color
  const dropdownX = boxX + boxW - padRight - dropdownRightGap - dropdownW
  const dropdownY = boxY + (boxH - num(dropdownIcon.height, 12)) / 2
  const clearX = dropdownX - clearGap - clearW
  const shadowColor = textOf(labelStyle.shadowColor, '')
  const shadowBlur = Math.max(0, num(labelStyle.shadowBlur, 0))
  const shadowOffsetX = num(labelStyle.shadowOffsetX, 0)
  const shadowOffsetY = num(labelStyle.shadowOffsetY, 0)
  const labelStrokeWidth = Math.max(0, num(labelStyle.strokeWidth, 0))
  const labelStrokeColor = textOf(labelStyle.strokeColor, '')
  const cursor = disabled ? textOf(config.disabledStyle.cursor, 'not-allowed') : hovered ? textOf(config.hoverStyle.cursor, 'text') : textOf(config.hoverStyle.cursor, 'text')
  const labelTextAlign = labelAlign
  const clearVisible = showClear && clearW > 0

  const handleMouseEnter = (e: Konva.KonvaEventObject<MouseEvent>) => {
    setHovered(true)
    setHoverRoot(true)
    const stage = e.target.getStage()
    if (stage) stage.container().style.cursor = cursor || 'default'
  }
  const handleMouseLeave = (e: Konva.KonvaEventObject<MouseEvent>) => {
    setHovered(false)
    setHoverRoot(false)
    const stage = e.target.getStage()
    if (stage) stage.container().style.cursor = 'default'
  }

  const popoverStyle = asRecord(config.popoverStyle)
  const popTrigger = textOf(popoverStyle.trigger, '')
  const popImage = textOf(popoverStyle.image, '').trim()
  const showPopover =
    Boolean(popImage) &&
    (popTrigger === 'hover' ? hovered || popoverOpen : popTrigger === 'click' ? popoverOpen : popTrigger === 'focus' ? hovered : false)
  const popDistance = Math.max(0, num(popoverStyle.distance, 0))
  const popW = num(popoverStyle.width, 0) > 0 ? num(popoverStyle.width, 0) : Math.min(220, w * 0.6)
  const popH = num(popoverStyle.height, 0) > 0 ? num(popoverStyle.height, 0) : popW * 0.6
  const popPlacement = textOf(popoverStyle.placement, 'left')
  let popX = boxX - popW - popDistance
  let popY = boxY + (boxH - popH) / 2
  if (popPlacement === 'top') {
    popX = boxX + (boxW - popW) / 2
    popY = boxY - popH - popDistance
  } else if (popPlacement === 'bottom') {
    popX = boxX + (boxW - popW) / 2
    popY = boxY + boxH + popDistance
  } else if (popPlacement === 'right') {
    popX = boxX + boxW + popDistance
    popY = boxY + (boxH - popH) / 2
  } else if (popPlacement === 'topLeft') {
    popX = boxX
    popY = boxY - popH - popDistance
  } else if (popPlacement === 'topRight') {
    popX = boxX + boxW - popW
    popY = boxY - popH - popDistance
  } else if (popPlacement === 'rightTop') {
    popX = boxX + boxW + popDistance
    popY = boxY
  } else if (popPlacement === 'rightBottom') {
    popX = boxX + boxW + popDistance
    popY = boxY + boxH - popH
  } else if (popPlacement === 'bottomRight') {
    popX = boxX + boxW - popW
    popY = boxY + boxH + popDistance
  } else if (popPlacement === 'bottomLeft') {
    popX = boxX
    popY = boxY + boxH + popDistance
  } else if (popPlacement === 'leftBottom') {
    popX = boxX - popW - popDistance
    popY = boxY + boxH - popH
  } else if (popPlacement === 'leftTop') {
    popX = boxX - popW - popDistance
    popY = boxY
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={Math.max(1, w)}
        height={Math.max(1, h)}
        fill="transparent"
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onClick={(e) => {
          if (disabled) return
          if (e.cancelBubble) return
          if (popTrigger === 'click') setPopoverOpen((v) => !v)
          onNodeEvent?.(node.id, 'click')
        }}
      />
      <Group clipFunc={(context) => {
        const ctx2d = context as unknown as CanvasRenderingContext2D
        if (cornerRadius > 0) {
          const r = Math.min(cornerRadius, boxW / 2, boxH / 2)
          ctx2d.beginPath()
          ctx2d.moveTo(boxX + r, boxY)
          ctx2d.lineTo(boxX + boxW - r, boxY)
          ctx2d.arcTo(boxX + boxW, boxY, boxX + boxW, boxY + r, r)
          ctx2d.lineTo(boxX + boxW, boxY + boxH - r)
          ctx2d.arcTo(boxX + boxW, boxY + boxH, boxX + boxW - r, boxY + boxH, r)
          ctx2d.lineTo(boxX + r, boxY + boxH)
          ctx2d.arcTo(boxX, boxY + boxH, boxX, boxY + boxH - r, r)
          ctx2d.lineTo(boxX, boxY + r)
          ctx2d.arcTo(boxX, boxY, boxX + r, boxY, r)
          ctx2d.closePath()
        } else {
          ctx2d.beginPath()
          ctx2d.rect(boxX, boxY, boxW, boxH)
        }
      }}>
        <Rect x={boxX} y={boxY} width={boxW} height={boxH} cornerRadius={cornerRadius} {...bgPaint} listening={false} />
        {backgroundImage ? (
          <SelectImage src={backgroundImage} x={boxX} y={boxY} width={boxW} height={boxH} cornerRadius={cornerRadius} />
        ) : null}
      </Group>
      {borderWidth > 0 ? (
        <Rect
          x={boxX + borderWidth / 2}
          y={boxY + borderWidth / 2}
          width={Math.max(0, boxW - borderWidth)}
          height={Math.max(0, boxH - borderWidth)}
          cornerRadius={Math.max(0, cornerRadius - borderWidth / 2)}
          stroke={solidColor(borderColor, '#ffffff')}
          strokeWidth={borderWidth}
          dash={borderDash}
          dashOffset={num(border.dashOffset, 0)}
          lineCap={border.cap === 'round' || border.cap === 'square' ? border.cap : 'butt'}
          lineJoin={border.join === 'miter' || border.join === 'bevel' ? border.join : 'round'}
          listening={false}
        />
      ) : null}
      {prefix.icon ? (
        <SelectImage
          src={String(prefix.icon)}
          x={prefixLeftStart}
          y={prefixIconY}
          width={Math.max(1, num(prefix.iconWidth, 0))}
          height={Math.max(1, num(prefix.iconHeight, 0))}
        />
      ) : null}
      {prefixText ? (
        <Group listening={false}>
          {prefix.textBackground ? (
            <Rect
              x={prefixTextLeft}
              y={boxY + padTop}
              width={prefixTextTotalW}
              height={Math.max(1, boxH - padTop - padBottom)}
              cornerRadius={3}
              {...paintToKonvaProps(prefix.textBackground, prefixTextLeft, boxY + padTop, prefixTextTotalW, boxH - padTop - padBottom, 'rgba(0,0,0,0)')}
            />
          ) : null}
          <Text
            x={prefixTextLeft + Math.max(0, num(prefix.textLeftGap, 0))}
            y={boxY}
            width={Math.max(1, prefixTextW)}
            height={boxH}
            text={prefixText}
            fill={textOf(prefix.textColor, '#ffffff')}
            fontFamily={prefixFont.fontFamily}
            fontSize={prefixFont.fontSize}
            fontStyle={selectFontStyle(prefixFont)}
            verticalAlign="middle"
            wrap="none"
            ellipsis
          />
        </Group>
      ) : null}
      {optionIcon ? (
        <Group x={valueX + iconOffsetX} y={iconY} listening={false}>
          <SelectImage src={optionIcon} x={0} y={0} width={iconW} height={iconH} />
        </Group>
      ) : null}
      <Text
        x={textX + (optionIcon ? 0 : 0)}
        y={valueY}
        width={textW}
        height={valueHeight}
        text={displayText}
        fill={labelColor}
        fontFamily={labelFont.fontFamily}
        fontSize={labelFont.fontSize}
        fontStyle={selectFontStyle(labelFont)}
        align={labelTextAlign}
        verticalAlign="middle"
        wrap="none"
        ellipsis={labelTextOverflow === 'ellipsis'}
        listening={false}
        shadowColor={shadowColor || undefined}
        shadowBlur={shadowColor ? shadowBlur : 0}
        shadowOffsetX={shadowOffsetX}
        shadowOffsetY={shadowOffsetY}
        stroke={labelStrokeWidth > 0 ? labelStrokeColor : undefined}
        strokeWidth={labelStrokeWidth}
        fillAfterStrokeEnabled
      />
      {clearVisible ? (
        <Group x={clearX} y={boxY + (boxH - num(clearButton.height, 16)) / 2} listening={false}>
          {textOf(clearButton.icon, '') ? (
            <SelectImage src={textOf(clearButton.icon, '')} x={0} y={0} width={clearW} height={Math.max(1, num(clearButton.height, 16))} />
          ) : (
            <Line points={[4, 4, clearW - 4, Math.max(1, num(clearButton.height, 16)) - 4]} stroke="#94a3b8" strokeWidth={1.2} />
          )}
        </Group>
      ) : null}
      {textOf(dropdownIcon.icon, '') ? (
        <SelectImage
          src={textOf(dropdownIcon.icon, '')}
          x={dropdownX}
          y={dropdownY}
          width={Math.max(1, dropdownW)}
          height={Math.max(1, num(dropdownIcon.height, 12))}
        />
      ) : (
        <Line
          points={[
            dropdownX,
            dropdownY + Math.max(1, num(dropdownIcon.height, 12)) / 2 - 2,
            dropdownX + Math.max(1, dropdownW) / 2,
            dropdownY + Math.max(1, num(dropdownIcon.height, 12)) / 2 + 2,
            dropdownX + Math.max(1, dropdownW),
            dropdownY + Math.max(1, num(dropdownIcon.height, 12)) / 2 - 2,
          ]}
          stroke={solidColor(dropdownColor, '#5bb5f9')}
          strokeWidth={1.5}
          lineCap="round"
          lineJoin="round"
          listening={false}
        />
      )}
      {showPopover ? (
        <Group x={popX} y={popY} listening={false}>
          <Rect width={popW} height={popH} cornerRadius={4} fill={paintToCss(asRecord(config.dropdownProperties)['box.background'], '#0b1b33')} stroke={paintToCss(asRecord(config.dropdownProperties)['box.borderColor'], '#5bb5f9')} strokeWidth={1} />
          <SelectImage src={popImage} x={4} y={4} width={Math.max(1, popW - 8)} height={Math.max(1, popH - 8)} cornerRadius={2} />
        </Group>
      ) : null}
    </Group>
  )
}

export const selectWidget: WidgetDefinition = {
  type: 'select',
  label: '单项选择',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'select-options',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="3" y="8" width="22" height="12" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" /><path d="M18 12.5l2.5 3 2.5-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
  ),
  renderCanvas: (ctx) => <SelectCanvas {...ctx} />,
}
