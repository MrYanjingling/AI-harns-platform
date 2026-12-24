import type { Node2D, NodeEventTrigger } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { paintToBackgroundStyle, paintToCss } from './GradientColorPicker'
import { SliderDrawCanvas } from './sliderDraw'
import {
  callSliderFunction,
  resolveSliderConfig,
  runSliderHandleEvent,
  sliderClampValue,
  sliderCornerRadius,
  sliderFormatValue,
  sliderFractionToValue,
  sliderMarkLabel,
  sliderMaxValue,
  sliderMinValue,
  sliderTooltipText,
  sliderValueToFraction,
  type SliderConfig,
  type SliderMark,
} from './sliderStyle'

function record(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}
function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:|\/|\.{0,2}\/)/i.test(raw.trim())
}
function parseFont(raw: unknown, fallbackSize = 14): { size: number; family: string; css: string } {
  const text = str(raw, `${fallbackSize}px arial, sans-serif`).trim() || `${fallbackSize}px arial, sans-serif`
  const match = /(\d+(?:\.\d+)?)px\s+(.+)$/i.exec(text)
  if (match) return { size: Number(match[1]), family: match[2]!, css: text }
  const sizeMatch = /(\d+(?:\.\d+)?)px/.exec(text)
  return { size: sizeMatch ? Number(sizeMatch[1]) : fallbackSize, family: text, css: text }
}
function estimateTextWidth(text: string, fontSize: number): number {
  let width = 0
  for (const ch of text) width += ch.charCodeAt(0) > 255 ? fontSize : fontSize * 0.58
  return width
}
function paintOrColor(value: unknown, fallback: string): string {
  const raw = str(value, '').trim()
  return raw ? paintToCss(raw, fallback) : fallback
}
function paintBg(value: unknown, fallback: string): CSSProperties {
  const raw = str(value, '').trim()
  return raw ? paintToBackgroundStyle(raw, fallback) : paintToBackgroundStyle(fallback, fallback)
}

interface SliderGeometry {
  w: number
  h: number
  barX: number
  barY: number
  barW: number
  barH: number
  barThickness: number
  barPad: number
  thumbW: number
  thumbH: number
  thumbBorder: number
  thumbX: number
  thumbY: number
  trackLen: number
  vertical: boolean
  value: number
  ratio: number
}

function computeGeometry(
  node: Node2D,
  config: SliderConfig,
  scale: number,
  draftValue?: number | null,
): SliderGeometry {
  const S = scale || 1
  const w = Math.max(1, num(node.width, 270) * S)
  const h = Math.max(1, num(node.height, 50) * S)
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const rawValue = draftValue ?? num(node.value, 0)
  const value = sliderClampValue(rawValue, min, max, config.step)
  const ratio = sliderValueToFraction(value, min, max)
  const vertical = config.vertical
  const bar = config.barStyle
  const vbar = config.valueBarStyle
  const thumb = config.sliderStyle
  const tip = config.valueTipStyle
  const barThickness = Math.max(1, num(bar.width, 4) * S)
  const vThickness = Math.max(0, num(vbar.width, 0) * S)
  const thumbW = Math.max(1, num(thumb.width, 8) * S)
  const thumbH = Math.max(1, num(thumb.height, 8) * S)
  const thumbBorder = Math.max(0, num(thumb.borderWidth, 0)) * S
  const barBorder = Math.max(num(bar.borderWidth, 0), num(vbar.borderWidth, 0)) * S
  const tipFont = parseFont(tip.font, 14)
  const tipTextMin = sliderFormatValue(min, min, max, config.step)
  const tipTextMax = sliderFormatValue(max, min, max, config.step)
  const tipEnabled = Boolean(tip.enabled)
  const markFont = parseFont(config.markStyle.font, 14)
  let markLinearPad = 0
  for (const mark of config.marks) {
    const label = mark.label || sliderFormatValue(mark.value, min, max, config.step)
    const f = parseFont(mark.font || config.markStyle.font, markFont.size)
    const size = (vertical ? f.size : estimateTextWidth(label, f.size)) / 2
    markLinearPad = Math.max(markLinearPad, size)
  }
  if (vertical) {
    const pad = Math.max(
      (thumbH + thumbBorder) / 2,
      barBorder / 2,
      tipEnabled ? (tipFont.size * S) / 2 : 0,
      markLinearPad * S,
    )
    const barX = w / 2
    const barY = pad
    const barH = Math.max(1, h - pad * 2)
    const crossThickness = vThickness > 0 ? vThickness : barThickness
    const pointY = barY + (config.reverse ? ratio : 1 - ratio) * barH
    const pointX = barX
    return {
      w,
      h,
      barX,
      barY,
      barW: barThickness,
      barH,
      barThickness: crossThickness,
      barPad: pad,
      thumbW,
      thumbH,
      thumbBorder,
      thumbX: pointX + num(thumb.offsetX, 0) * S,
      thumbY: pointY + num(thumb.offsetY, 0) * S,
      trackLen: barH,
      vertical,
      value,
      ratio,
    }
  }
  const pad = Math.max(
    (thumbW + thumbBorder) / 2,
    barBorder / 2,
    tipEnabled ? Math.max(estimateTextWidth(tipTextMin, tipFont.size), estimateTextWidth(tipTextMax, tipFont.size)) / 2 * S : 0,
    markLinearPad * S,
  )
  const barX = pad
  const barY = h / 2
  const barW = Math.max(1, w - pad * 2)
  const crossThickness = vThickness > 0 ? vThickness : barThickness
  const pointX = barX + (config.reverse ? 1 - ratio : ratio) * barW
  const pointY = barY
  return {
    w,
    h,
    barX,
    barY,
    barW,
    barH: barThickness,
    barThickness: crossThickness,
    barPad: pad,
    thumbW,
    thumbH,
    thumbBorder,
    thumbX: pointX + num(thumb.offsetX, 0) * S,
    thumbY: pointY + num(thumb.offsetY, 0) * S,
    trackLen: barW,
    vertical,
    value,
    ratio,
  }
}

export function Slider2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger) => void
}) {
  const wc = record(node.widgetConfig)
  const config = useMemo(() => resolveSliderConfig(wc), [wc])
  const S = scale || 1
  const px = (v: number) => v * S
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const disabled = Boolean(node.disabled || config.disabled)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{ active: boolean; lastValue: number; startValue: number }>({
    active: false,
    lastValue: num(node.value, 0),
    startValue: num(node.value, 0),
  })
  const [dragging, setDragging] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [nearThumb, setNearThumb] = useState(false)
  const [draftValue, setDraftValue] = useState<number | null>(null)
  const geo = computeGeometry(node, config, S, dragging ? draftValue : null)

  const commitValue = (next: number, nativeEvent?: unknown) => {
    const oldValue = sliderClampValue(node.value, min, max, config.step)
    const value = sliderClampValue(next, min, max, config.step)
    if (value !== oldValue) {
      onUpdateNode?.(node.id, { value })
      runSliderHandleEvent(node, { kind: 'change', type: 'change', oldValue, newValue: value, value, nativeEvent }, config)
      onEvent?.('valueChange')
    }
  }

  const valueFromClient = (clientX: number, clientY: number): number => {
    const el = rootRef.current
    if (!el) return geo.value
    const rect = el.getBoundingClientRect()
    const styleWidth = Math.max(1, rect.width || geo.w)
    const styleHeight = Math.max(1, rect.height || geo.h)
    // 以实际渲染尺寸为准，缩放后重新计算轨道像素位置
    const localGeo = computeGeometry({ ...node, width: styleWidth / S, height: styleHeight / S }, config, S)
    let fraction: number
    if (localGeo.vertical) {
      const raw = (clientY - rect.top - localGeo.barPad) / Math.max(1, localGeo.trackLen)
      const bounded = Math.max(0, Math.min(1, raw))
      fraction = config.reverse ? bounded : 1 - bounded
    } else {
      const raw = (clientX - rect.left - localGeo.barPad) / Math.max(1, localGeo.trackLen)
      const bounded = Math.max(0, Math.min(1, raw))
      fraction = config.reverse ? 1 - bounded : bounded
    }
    return sliderFractionToValue(fraction, min, max, config.step)
  }

  const setValueFromPointer = (clientX: number, clientY: number, nativeEvent?: unknown, final = false) => {
    if (disabled) return
    const next = valueFromClient(clientX, clientY)
    if (config.instant) {
      setDraftValue(next)
      commitValue(next, nativeEvent)
    } else {
      setDraftValue(next)
      dragRef.current.lastValue = next
      if (final) {
        commitValue(next, nativeEvent)
        setDraftValue(null)
      }
    }
  }

  useEffect(() => {
    if (!dragging) return
    const onMove = (e: PointerEvent) => {
      setValueFromPointer(e.clientX, e.clientY, e, false)
    }
    const onUp = (e: PointerEvent) => {
      if (!config.instant) {
        const next = valueFromClient(e.clientX, e.clientY)
        const final = sliderClampValue(next, min, max, config.step)
        commitValue(final, e)
        setDraftValue(null)
      }
      dragRef.current.active = false
      setDragging(false)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragging, config.instant, config.reverse, config.step, config.vertical, min, max, node.width, node.height, draftValue])

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return
    e.preventDefault()
    rootRef.current?.focus({ preventScroll: true })
    dragRef.current = {
      active: true,
      lastValue: sliderClampValue(node.value, min, max, config.step),
      startValue: sliderClampValue(node.value, min, max, config.step),
    }
    setDragging(true)
    setValueFromPointer(e.clientX, e.clientY, e.nativeEvent, false)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const step = config.step > 0 ? config.step : 1
    const current = sliderClampValue(node.value, min, max, config.step)
    let next = current
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = current + step
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = current - step
    else if (e.key === 'Home') next = min
    else if (e.key === 'End') next = max
    else return
    e.preventDefault()
    next = sliderClampValue(next, min, max, config.step)
    commitValue(next, e.nativeEvent)
  }

  const bar = config.barStyle
  const vbar = config.valueBarStyle
  const thumb = config.sliderStyle
  const tip = config.valueTipStyle
  const markStyle = config.markStyle
  const ds = config.disabledStyle
  const value = geo.value
  const tipFont = parseFont(tip.font, 14)
  const markFont = parseFont(markStyle.font, 14)

  const barColor = paintOrColor(disabled && str(ds.barBackground) ? ds.barBackground : bar.background, 'rgba(91,181,249,0.25)')
  const barBorderColor = paintOrColor(disabled && str(ds.barBorderColor) ? ds.barBorderColor : bar.borderColor, 'rgba(0,0,0,0)')
  const barBorderWidth = Math.max(0, num(bar.borderWidth, 0) * S)
  const valueColor = paintOrColor(disabled && str(ds.valueBarBackground) ? ds.valueBarBackground : vbar.background, '#5bb5f9')
  const valueBorderColor = paintOrColor(disabled && str(ds.valueBarBorderColor) ? ds.valueBarBorderColor : vbar.borderColor, 'rgba(0,0,0,0)')
  const valueBorderWidth = Math.max(0, num(vbar.borderWidth, 0) * S)
  const thumbImage = str(thumb.image, '').trim()
  const thumbColor = paintOrColor(disabled && str(ds.sliderBackground) ? ds.sliderBackground : thumb.background, '#ffffff')
  const thumbBorderColor = paintOrColor(disabled && str(ds.sliderBorderColor) ? ds.sliderBorderColor : thumb.borderColor, 'rgba(91,181,249,0.6)')
  const thumbBorderWidth = Math.max(0, num(thumb.borderWidth, 0) * S)
  const thumbRadius = sliderCornerRadius(thumb.cornerRadius, Math.min(geo.thumbW, geo.thumbH))
  const barRadius = sliderCornerRadius(bar.cornerRadius, Math.min(geo.barW, geo.barH))
  const valueRadius = barRadius
  const tipColor = paintOrColor(disabled && str(ds.valueTipLabelColor) ? ds.valueTipLabelColor : tip.labelColor, 'rgba(163,215,255,0.6)')
  const tipEnabled = Boolean(tip.enabled)
  const tipText = sliderFormatValue(value, min, max, config.step)
  const tipGap = Math.max(0, num(tip.gap, 12) * S)
  const otherSide = Boolean(tip.otherSide)
  const thumbBgStyle = thumbImage && isUrl(thumbImage)
    ? { backgroundImage: `url("${thumbImage}")`, backgroundSize: '100% 100%', backgroundPosition: 'center', backgroundRepeat: 'no-repeat' }
    : paintBg(disabled && str(ds.sliderBackground) ? ds.sliderBackground : thumb.background, '#ffffff')
  const thumbShadow = str(thumb.shadowColor, '').trim() && (num(thumb.shadowBlur, 0) > 0 || num(thumb.shadowOffsetX, 0) !== 0 || num(thumb.shadowOffsetY, 0) !== 0)
    ? `${px(num(thumb.shadowOffsetX, 0))}px ${px(num(thumb.shadowOffsetY, 0))}px ${px(num(thumb.shadowBlur, 0))}px ${paintToCss(thumb.shadowColor, 'rgba(0,0,0,0.35)')}`
    : undefined

  const valueBarRadius = valueRadius
  let valueBarStyle: CSSProperties
  if (geo.vertical) {
    const barLeft = geo.barX - geo.barW / 2
    const barTop = geo.barY
    const valueW = config.valueBarStyle.width && num(config.valueBarStyle.width, 0) > 0 ? geo.barThickness : geo.barW
    const valueH = Math.max(0, geo.barH * geo.ratio)
    valueBarStyle = {
      position: 'absolute',
      left: barLeft + (geo.barW - valueW) / 2,
      top: config.reverse ? barTop : barTop + geo.barH - valueH,
      width: valueW,
      height: valueH,
      borderRadius: Math.min(valueBarRadius, Math.min(valueW, valueH) / 2),
      ...paintBg(disabled && str(ds.valueBarBackground) ? ds.valueBarBackground : vbar.background, '#5bb5f9'),
      border: valueBorderWidth > 0 ? `${valueBorderWidth}px solid ${valueBorderColor}` : undefined,
      pointerEvents: 'none',
    }
  } else {
    const barLeft = geo.barX
    const barTop = geo.barY - geo.barH / 2
    const valueH = config.valueBarStyle.width && num(config.valueBarStyle.width, 0) > 0 ? geo.barThickness : geo.barH
    const valueW = Math.max(0, geo.barW * geo.ratio)
    valueBarStyle = {
      position: 'absolute',
      left: config.reverse ? barLeft + geo.barW - valueW : barLeft,
      top: barTop + (geo.barH - valueH) / 2,
      width: valueW,
      height: valueH,
      borderRadius: Math.min(valueBarRadius, Math.min(valueW, valueH) / 2),
      ...paintBg(disabled && str(ds.valueBarBackground) ? ds.valueBarBackground : vbar.background, '#5bb5f9'),
      border: valueBorderWidth > 0 ? `${valueBorderWidth}px solid ${valueBorderColor}` : undefined,
      pointerEvents: 'none',
    }
  }

  const barStyle: CSSProperties = geo.vertical
    ? {
        position: 'absolute',
        left: geo.barX - geo.barW / 2,
        top: geo.barY,
        width: geo.barW,
        height: geo.barH,
        borderRadius: Math.min(barRadius, Math.min(geo.barW, geo.barH) / 2),
        ...paintBg(disabled && str(ds.barBackground) ? ds.barBackground : bar.background, 'rgba(91,181,249,0.25)'),
        border: barBorderWidth > 0 ? `${barBorderWidth}px solid ${barBorderColor}` : undefined,
        pointerEvents: 'none',
      }
    : {
        position: 'absolute',
        left: geo.barX,
        top: geo.barY - geo.barH / 2,
        width: geo.barW,
        height: geo.barH,
        borderRadius: Math.min(barRadius, Math.min(geo.barW, geo.barH) / 2),
        ...paintBg(disabled && str(ds.barBackground) ? ds.barBackground : bar.background, 'rgba(91,181,249,0.25)'),
        border: barBorderWidth > 0 ? `${barBorderWidth}px solid ${barBorderColor}` : undefined,
        pointerEvents: 'none',
      }

  const renderMarks = () =>
    config.marks.map((mark, index) => {
      const m: SliderMark = mark
      const fraction = sliderValueToFraction(m.value, min, max)
      if (m.value < Math.min(min, max) || m.value > Math.max(min, max)) return null
      const label = sliderMarkLabel(m, min, max, config.step)
      const font = parseFont(m.font || markStyle.font, markFont.size)
      const gap = Math.max(0, num(m.gap, num(markStyle.gap, 12)) * S)
      const markPos = geo.vertical
        ? geo.barY + (config.reverse ? fraction : 1 - fraction) * geo.barH
        : geo.barX + (config.reverse ? 1 - fraction : fraction) * geo.barW
      const cross = geo.vertical ? geo.barX : geo.barY
      const active = m.value >= Math.min(min, value) && m.value <= Math.max(min, value)
      const dotRadius = Math.max(1.5, 0.6 * geo.barThickness)
      const dotFill = paintOrColor(
        m.background || (disabled && str(ds.markBackground) ? ds.markBackground : markStyle.background) || bar.background,
        barColor,
      )
      const dotStroke = active ? valueColor : barColor
      const labelColor = paintOrColor(
        m.labelColor || (disabled && str(ds.markLabelColor) ? ds.markLabelColor : markStyle.labelColor),
        '#a3d7ff',
      )
      const showSign = m.signVisible !== false
      const markImage = str(m.image, '').trim()
      const markImageUrl = markImage && isUrl(markImage) ? markImage : ''
      const markW = Math.max(1, num(m.width, dotRadius * 2) * S)
      const markH = Math.max(1, num(m.height, dotRadius * 2) * S)
      const dotLeft = geo.vertical ? cross - markW / 2 : markPos - markW / 2
      const dotTop = geo.vertical ? markPos - markH / 2 : cross - markH / 2
      let labelStyle: CSSProperties
      if (geo.vertical) {
        labelStyle = {
          position: 'absolute',
          top: markPos - font.size * S / 2,
          left: m.otherSide ? geo.barX - gap - estimateTextWidth(label, font.size) * S : geo.barX + gap,
          width: estimateTextWidth(label, font.size) * S,
          font: `${font.size * S}px ${font.family}`,
          lineHeight: `${font.size * S}px`,
          color: labelColor,
          whiteSpace: 'nowrap',
          textAlign: m.otherSide ? 'right' : 'left',
          pointerEvents: 'none',
        }
      } else {
        labelStyle = {
          position: 'absolute',
          left: markPos - estimateTextWidth(label, font.size) * S / 2,
          top: m.otherSide ? geo.barY - gap - font.size * S : geo.barY + gap,
          width: estimateTextWidth(label, font.size) * S,
          font: `${font.size * S}px ${font.family}`,
          lineHeight: `${font.size * S}px`,
          color: labelColor,
          whiteSpace: 'nowrap',
          textAlign: 'center',
          pointerEvents: 'none',
        }
      }
      return (
        <div key={`mark-${index}-${m.value}`} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {showSign ? (
            markImageUrl ? (
              <img
                src={markImageUrl}
                alt=""
                style={{
                  position: 'absolute',
                  left: dotLeft,
                  top: dotTop,
                  width: markW,
                  height: markH,
                  objectFit: 'contain',
                }}
              />
            ) : (
              <div
                style={{
                  position: 'absolute',
                  left: dotLeft,
                  top: dotTop,
                  width: markW,
                  height: markH,
                  borderRadius: '50%',
                  background: dotFill,
                  border: `${Math.max(1, px(1))}px solid ${dotStroke}`,
                  boxSizing: 'border-box',
                }}
              />
            )
          ) : null}
          <div style={labelStyle}>{label}</div>
        </div>
      )
    })

  const tipStyle = (() => {
    const fontSize = tipFont.size * S
    const base: CSSProperties = {
      position: 'absolute',
      font: `${fontSize}px ${tipFont.family}`,
      lineHeight: `${fontSize}px`,
      color: tipColor,
      whiteSpace: 'nowrap',
      pointerEvents: 'none',
    }
    if (geo.vertical) {
      return {
        ...base,
        left: otherSide ? geo.barX - tipGap - estimateTextWidth(tipText, tipFont.size) * S : geo.barX + tipGap,
        top: geo.thumbY - fontSize / 2,
        width: estimateTextWidth(tipText, tipFont.size) * S,
        textAlign: otherSide ? 'right' : 'left',
      } as CSSProperties
    }
    return {
      ...base,
      left: geo.thumbX - estimateTextWidth(tipText, tipFont.size) * S / 2,
      top: otherSide ? geo.barY - tipGap - fontSize : geo.barY + tipGap,
      width: estimateTextWidth(tipText, tipFont.size) * S,
      textAlign: 'center',
    } as CSSProperties
  })()

  const drawView = { width: node.width, height: node.height, id: node.id, name: node.name }
  const drawInfo = { value, min, max, ratio: geo.ratio, vertical: geo.vertical, reverse: config.reverse, disabled }
  const showHoverTip = config.toolTipEnabled && hovered && !disabled
  const tooltipText = showHoverTip ? sliderTooltipText(node, config, value, min, max) : ''
  const tooltipData = { id: node.id, name: node.name, value, min, max }
  const tooltipView = { width: node.width, height: node.height, id: node.id, name: node.name }
  const tooltipInfo = { value, min, max, formattedText: sliderFormatValue(value, min, max, config.step) }
  const tooltipSize = showHoverTip
    ? callSliderFunction(config.toolTipSizeCode, ['info', 'data', 'view'], [tooltipInfo, tooltipData, tooltipView], 'slider.tooltipSize')
    : undefined
  const tooltipAttr = showHoverTip
    ? record(callSliderFunction(config.toolTipAttrCode, ['info', 'data', 'view'], [tooltipInfo, tooltipData, tooltipView], 'slider.tooltipAttr'))
    : {}
  const tipImage = config.toolTipImage.trim()
  const rawTipWidth = Number(tooltipSize?.width)
  const rawTipHeight = Number(tooltipSize?.height)
  const hoverTipWidth = Number.isFinite(rawTipWidth) && rawTipWidth > 0 ? rawTipWidth * S : undefined
  const hoverTipHeight = Number.isFinite(rawTipHeight) && rawTipHeight > 0 ? rawTipHeight * S : undefined
  const hoverTipStyle: CSSProperties = {
    position: 'absolute',
    left: Math.max(0, Math.min(geo.w - 80, geo.thumbX - 40)),
    top: Math.max(0, geo.thumbY - 34 * S),
    zIndex: 20,
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    padding: `${px(4)}px ${px(8)}px`,
    borderRadius: px(3),
    border: `${px(1)}px solid ${str(tooltipAttr.borderColor, 'rgba(91,181,249,0.4)')}`,
    background: str(tooltipAttr.background, 'rgba(18,32,60,0.92)'),
    color: str(tooltipAttr.color, '#e6f2ff'),
    font: `${px(12)}px arial, sans-serif`,
    lineHeight: `${px(16)}px`,
    whiteSpace: 'nowrap',
    pointerEvents: 'none',
    width: hoverTipWidth,
    height: hoverTipHeight,
    boxSizing: 'border-box',
  }

  return (
    <div
      ref={rootRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-disabled={disabled}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false)
        setNearThumb(false)
      }}
      onMouseMove={(e) => {
        if (disabled) return
        const rect = rootRef.current?.getBoundingClientRect()
        if (!rect) return
        const x = e.clientX - rect.left
        const y = e.clientY - rect.top
        const radius = Math.max(geo.thumbW, geo.thumbH) / 2 + 4
        setNearThumb(Math.hypot(x - geo.thumbX, y - geo.thumbY) <= radius)
      }}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'visible',
        userSelect: 'none',
        touchAction: 'none',
        outline: 'none',
        cursor: disabled
          ? str(config.disabledStyle.cursor, str(thumb.cursor, 'not-allowed'))
          : nearThumb ? str(thumb.cursor, 'pointer') : str(bar.cursor, 'pointer'),
      }}
    >
      <div style={barStyle}>
        <SliderDrawCanvas code={str(bar.draw, '')} info={drawInfo} data={node} view={drawView} />
      </div>
      {config.included ? (
        <div style={valueBarStyle}>
          <SliderDrawCanvas code={str(vbar.draw, '')} info={drawInfo} data={node} view={drawView} />
        </div>
      ) : null}
      {renderMarks()}
      <div
        style={{
          position: 'absolute',
          left: geo.thumbX - geo.thumbW / 2,
          top: geo.thumbY - geo.thumbH / 2,
          width: geo.thumbW,
          height: geo.thumbH,
          borderRadius: thumbRadius,
          background: thumbImage && isUrl(thumbImage) ? undefined : thumbColor,
          ...thumbBgStyle,
          border: thumbBorderWidth > 0 ? `${thumbBorderWidth}px solid ${thumbBorderColor}` : undefined,
          boxSizing: 'border-box',
          boxShadow: thumbShadow,
          cursor: disabled ? str(config.disabledStyle.cursor, 'not-allowed') : str(thumb.cursor, 'pointer'),
        }}
      >
        <SliderDrawCanvas code={str(thumb.draw, '')} info={drawInfo} data={node} view={drawView} />
      </div>
      {tipEnabled ? (
        <div style={tipStyle}>
          <SliderDrawCanvas code={str(tip.draw, '')} info={{ ...drawInfo, text: tipText }} data={node} view={drawView} />
          {tipText}
        </div>
      ) : null}
      {showHoverTip && tooltipText ? (
        <div style={hoverTipStyle}>
          {tipImage && isUrl(tipImage) ? <img src={tipImage} alt="" style={{ width: px(14), height: px(14), objectFit: 'contain' }} /> : null}
          <span>{tooltipText}</span>
        </div>
      ) : null}
    </div>
  )
}
