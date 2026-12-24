import type { Node2D, NodeEventTrigger } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { paintToBackgroundStyle, paintToCss } from './GradientColorPicker'
import { SliderDrawCanvas } from './sliderDraw'
import {
  callSliderFunction,
  resolveMultiSliderData,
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
  type MultiSliderDataItem,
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
function isImageUrl(raw: string): boolean {
  return /^(https?:|data:|blob:|\/|\.{0,2}\/)/i.test(raw.trim())
}
function paintOrColor(value: unknown, fallback: string): string {
  const raw = str(value, '').trim()
  return raw ? paintToCss(raw, fallback) : fallback
}
function paintBg(value: unknown, fallback: string): CSSProperties {
  const raw = str(value, '').trim()
  return raw ? paintToBackgroundStyle(raw, fallback) : paintToBackgroundStyle(fallback, fallback)
}
function parseFont(raw: unknown, fallbackSize = 14): { size: number; family: string } {
  const text = str(raw, `${fallbackSize}px arial, sans-serif`).trim() || `${fallbackSize}px arial, sans-serif`
  const match = /(\d+(?:\.\d+)?)px\s+(.+)$/i.exec(text)
  return match ? { size: Number(match[1]), family: match[2]! } : { size: fallbackSize, family: text }
}
function estimateTextWidth(text: string, fontSize: number): number {
  let w = 0
  for (const ch of text) w += ch.charCodeAt(0) > 255 ? fontSize : fontSize * 0.58
  return w
}

function RangeLikePreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
  mode,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger) => void
  mode: 'range' | 'multi'
}) {
  const wc = record(node.widgetConfig)
  const config = useMemo(() => resolveSliderConfig(wc), [wc])
  const S = scale || 1
  const px = (v: number) => v * S
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const step = config.step
  const disabled = Boolean(node.disabled || config.disabled)
  const vertical = config.vertical
  const reverse = config.reverse
  const rawLo = num(wc.rangeMin, min + (max - min) * 0.25)
  const rawHi = num(wc.rangeMax, min + (max - min) * 0.75)
  const baseLo = sliderClampValue(Math.min(rawLo, rawHi), min, max, step)
  const baseHi = sliderClampValue(Math.max(rawLo, rawHi), min, max, step)
  const items: MultiSliderDataItem[] = useMemo(
    () =>
      mode === 'multi'
        ? resolveMultiSliderData(wc, node.value)
            .filter((item) => item.visible !== false)
            .map((item) => ({ ...item, value: sliderClampValue(item.value, min, max, step) }))
        : [],
    [mode, wc, node.value, min, max, step],
  )
  const rootRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{ active: boolean; index: number; startValue: number; startLo: number; startHi: number }>({
    active: false,
    index: 0,
    startValue: min,
    startLo: baseLo,
    startHi: baseHi,
  })
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const [draftRange, setDraftRange] = useState<[number, number] | null>(null)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const lo = draftRange ? draftRange[0] : baseLo
  const hi = draftRange ? draftRange[1] : baseHi
  const values = mode === 'multi' ? items.map((item) => item.value) : [lo, hi]
  const latest = useRef({ node, wc, config, items, lo, hi, min, max, step })
  latest.current = { node, wc, config, items, lo, hi, min, max, step }

  const bar = config.barStyle
  const vbar = config.valueBarStyle
  const thumb = config.sliderStyle
  const tip = config.valueTipStyle
  const markStyle = config.markStyle
  const ds = config.disabledStyle
  const barThickness = Math.max(1, num(bar.width, 4)) * S
  const vThickness = Math.max(0, num(vbar.width, 0)) * S
  const baseThumbW = Math.max(1, num(thumb.width, 8)) * S
  const baseThumbH = Math.max(1, num(thumb.height, 8)) * S
  const baseThumbBorder = Math.max(0, num(thumb.borderWidth, 0)) * S
  const maxThumbW = mode === 'multi' && items.length > 0 ? Math.max(...items.map((it) => num(it.width, num(thumb.width, 8)))) * S : baseThumbW
  const maxThumbH = mode === 'multi' && items.length > 0 ? Math.max(...items.map((it) => num(it.height, num(thumb.height, 8)))) * S : baseThumbH
  const barBorder = Math.max(num(bar.borderWidth, 0), num(vbar.borderWidth, 0)) * S
  const tipFont = parseFont(tip.font, 14)
  const markFont = parseFont(markStyle.font, 14)
  const tipEnabled = Boolean(tip.enabled)
  const tipTextMin = sliderFormatValue(min, min, max, step)
  const tipTextMax = sliderFormatValue(max, min, max, step)
  const pad = vertical
    ? Math.max((maxThumbH + baseThumbBorder) / 2, barBorder / 2, tipEnabled ? tipFont.size / 2 : 0) * S
    : Math.max(
        (maxThumbW + baseThumbBorder) / 2,
        barBorder / 2,
        tipEnabled ? Math.max(estimateTextWidth(tipTextMin, tipFont.size), estimateTextWidth(tipTextMax, tipFont.size)) / 2 : 0,
      ) * S
  const wPx = Math.max(1, num(node.width, 270)) * S
  const hPx = Math.max(1, num(node.height, 50)) * S
  const trackLen = Math.max(1, (vertical ? hPx : wPx) - pad * 2)
  const axis = vertical ? wPx / 2 : hPx / 2
  const trackStart = pad
  const fractionOf = (v: number) => {
    const f = sliderValueToFraction(v, min, max)
    return vertical ? (reverse ? f : 1 - f) : (reverse ? 1 - f : f)
  }
  const pointOf = (v: number) => trackStart + fractionOf(v) * trackLen

  const commitRange = (nextLo: number, nextHi: number, nativeEvent?: unknown) => {
    const cur = latest.current
    onUpdateNode?.(cur.node.id, {
      widgetConfig: { ...cur.wc, rangeMin: nextLo, rangeMax: nextHi } as Node2D['widgetConfig'],
    })
    runSliderHandleEvent(cur.node, { kind: 'change', type: 'change', oldValue: cur.lo, newValue: nextLo, value: nextLo, nativeEvent }, cur.config)
    onEvent?.('valueChange')
  }

  const commitMulti = (nextItems: MultiSliderDataItem[], changedIndex: number, nativeEvent?: unknown) => {
    const cur = latest.current
    const normalized = nextItems.map((item) => ({ ...item, value: sliderClampValue(item.value, cur.min, cur.max, cur.step) }))
    onUpdateNode?.(cur.node.id, {
      widgetConfig: { ...cur.wc, multiSliderData: normalized } as Node2D['widgetConfig'],
    })
    const changed = normalized[changedIndex]?.value ?? cur.items[changedIndex]?.value ?? 0
    runSliderHandleEvent(cur.node, { kind: 'change', type: 'change', oldValue: cur.items[changedIndex]?.value ?? changed, newValue: changed, value: changed, nativeEvent }, cur.config)
    onEvent?.('valueChange')
  }

  const valueFromPointer = (clientX: number, clientY: number) => {
    const el = rootRef.current
    if (!el) return min
    const rect = el.getBoundingClientRect()
    const raw = vertical
      ? (clientY - rect.top - pad) / Math.max(1, trackLen)
      : (clientX - rect.left - pad) / Math.max(1, trackLen)
    const bounded = Math.max(0, Math.min(1, raw))
    const f = vertical ? (reverse ? bounded : 1 - bounded) : (reverse ? 1 - bounded : bounded)
    return sliderFractionToValue(f, min, max, step)
  }

  const applyRangeValues = (
    nextLo: number,
    nextHi: number,
    nativeEvent?: unknown,
    final = false,
  ) => {
    const cur = latest.current
    const low = sliderClampValue(Math.min(nextLo, nextHi), cur.min, cur.max, cur.step)
    const high = sliderClampValue(Math.max(nextLo, nextHi), cur.min, cur.max, cur.step)
    if (cur.config.instant || final) {
      commitRange(low, high, nativeEvent)
      if (final) setDraftRange(null)
    } else {
      setDraftRange([low, high])
    }
  }

  const setHandleFromPointer = (
    index: number,
    clientX: number,
    clientY: number,
    nativeEvent?: unknown,
    final = false,
  ) => {
    if (disabled) return
    const cur = latest.current
    let nextVal = valueFromPointer(clientX, clientY)
    if (mode === 'multi') {
      if (!cur.items[index] || cur.items[index]!.disabled) return
      const nextItems = cur.items.map((item, idx) => (idx === index ? { ...item, value: sliderClampValue(nextVal, cur.min, cur.max, cur.step) } : item))
      commitMulti(nextItems, index, nativeEvent)
      return
    }
    if (index === -1) {
      const drag = dragRef.current
      const delta = nextVal - drag.startValue
      const span = drag.startHi - drag.startLo
      let nextLo = drag.startLo + delta
      let nextHi = drag.startHi + delta
      if (nextLo < cur.min) {
        nextLo = cur.min
        nextHi = cur.min + span
      }
      if (nextHi > cur.max) {
        nextHi = cur.max
        nextLo = cur.max - span
      }
      applyRangeValues(nextLo, nextHi, nativeEvent, final)
      return
    }
    if (index === 0) {
      nextVal = Math.max(cur.min, Math.min(nextVal, cur.hi - cur.config.minRange))
      applyRangeValues(sliderClampValue(nextVal, cur.min, cur.max, cur.step), cur.hi, nativeEvent, final)
    } else {
      nextVal = Math.min(cur.max, Math.max(nextVal, cur.lo + cur.config.minRange))
      applyRangeValues(cur.lo, sliderClampValue(nextVal, cur.min, cur.max, cur.step), nativeEvent, final)
    }
  }

  useEffect(() => {
    if (draggingIndex === null) return
    const onMove = (e: PointerEvent) => setHandleFromPointer(draggingIndex, e.clientX, e.clientY, e, false)
    const onUp = (e: PointerEvent) => {
      setHandleFromPointer(draggingIndex, e.clientX, e.clientY, e, !config.instant)
      dragRef.current.active = false
      setDraggingIndex(null)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  })

  const pickNearest = (val: number): number => {
    if (mode === 'multi') {
      let nearest = -1
      let best = Infinity
      items.forEach((item, idx) => {
        if (item.disabled) return
        const d = Math.abs(item.value - val)
        if (d < best) {
          best = d
          nearest = idx
        }
      })
      return nearest
    }
    return Math.abs(lo - val) <= Math.abs(hi - val) ? 0 : 1
  }

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return
    e.preventDefault()
    rootRef.current?.focus({ preventScroll: true })
    const val = valueFromPointer(e.clientX, e.clientY)
    if (mode === 'range' && config.trackDraggable && val > lo && val < hi) {
      dragRef.current = {
        active: true,
        index: -1,
        startValue: val,
        startLo: lo,
        startHi: hi,
      }
      setDraggingIndex(-1)
      return
    }
    const nearest = pickNearest(val)
    if (nearest < 0) return
    dragRef.current = {
      active: true,
      index: nearest,
      startValue: val,
      startLo: lo,
      startHi: hi,
    }
    setDraggingIndex(nearest)
    setHandleFromPointer(nearest, e.clientX, e.clientY, e.nativeEvent)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    const delta = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? (step > 0 ? step : 1) : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -(step > 0 ? step : 1) : 0
    if (!delta) return
    e.preventDefault()
    const cur = latest.current
    const dragIndex = dragRef.current.index
    const idx = dragIndex < 0 ? 0 : dragIndex
    if (mode === 'multi') {
      if (!cur.items[idx] || cur.items[idx]!.disabled) return
      const nextItems = cur.items.map((item, i) => (i === idx ? { ...item, value: sliderClampValue(item.value + delta, cur.min, cur.max, cur.step) } : item))
      commitMulti(nextItems, idx, e.nativeEvent)
    } else if (idx === 0) {
      commitRange(sliderClampValue(cur.lo + delta, cur.min, cur.max, cur.step), cur.hi, e.nativeEvent)
    } else {
      commitRange(cur.lo, sliderClampValue(cur.hi + delta, cur.min, cur.max, cur.step), e.nativeEvent)
    }
  }

  const barColor = paintOrColor(disabled && str(ds.barBackground) ? ds.barBackground : bar.background, 'rgba(91,181,249,0.25)')
  const barBorderColor = paintOrColor(disabled && str(ds.barBorderColor) ? ds.barBorderColor : bar.borderColor, 'rgba(0,0,0,0)')
  const barBorderWidth = Math.max(0, num(bar.borderWidth, 0)) * S
  const valueColor = disabled && str(ds.valueBarBackground) ? ds.valueBarBackground : vbar.background
  const valueBorderColor = paintOrColor(disabled && str(ds.valueBarBorderColor) ? ds.valueBarBorderColor : vbar.borderColor, 'rgba(0,0,0,0)')
  const valueBorderWidth = Math.max(0, num(vbar.borderWidth, 0)) * S
  const barRadius = sliderCornerRadius(bar.cornerRadius, barThickness)
  const barStyle: CSSProperties = vertical
    ? {
        position: 'absolute',
        left: axis - barThickness / 2,
        top: trackStart,
        width: barThickness,
        height: trackLen,
        borderRadius: Math.min(barRadius, barThickness / 2),
        ...paintBg(disabled && str(ds.barBackground) ? ds.barBackground : bar.background, 'rgba(91,181,249,0.25)'),
        border: barBorderWidth > 0 ? `${barBorderWidth}px solid ${barBorderColor}` : undefined,
        pointerEvents: 'none',
      }
    : {
        position: 'absolute',
        left: trackStart,
        top: axis - barThickness / 2,
        width: trackLen,
        height: barThickness,
        borderRadius: Math.min(barRadius, barThickness / 2),
        ...paintBg(disabled && str(ds.barBackground) ? ds.barBackground : bar.background, 'rgba(91,181,249,0.25)'),
        border: barBorderWidth > 0 ? `${barBorderWidth}px solid ${barBorderColor}` : undefined,
        pointerEvents: 'none',
      }
  const valueThickness = vThickness > 0 ? vThickness : barThickness
  const valuesFrac = values.map(fractionOf)
  const rangeStart = valuesFrac.length ? Math.min(...valuesFrac) : 0
  const rangeEnd = valuesFrac.length ? Math.max(...valuesFrac) : 0
  const segLen = Math.max(0, (rangeEnd - rangeStart) * trackLen)
  const valueBarStyle: CSSProperties = vertical
    ? {
        position: 'absolute',
        left: axis - valueThickness / 2,
        top: trackStart + rangeStart * trackLen,
        width: valueThickness,
        height: segLen,
        borderRadius: Math.min(barRadius, valueThickness / 2),
        ...paintBg(valueColor, '#5bb5f9'),
        border: valueBorderWidth > 0 ? `${valueBorderWidth}px solid ${valueBorderColor}` : undefined,
        pointerEvents: 'none',
      }
    : {
        position: 'absolute',
        left: trackStart + rangeStart * trackLen,
        top: axis - valueThickness / 2,
        width: segLen,
        height: valueThickness,
        borderRadius: Math.min(barRadius, valueThickness / 2),
        ...paintBg(valueColor, '#5bb5f9'),
        border: valueBorderWidth > 0 ? `${valueBorderWidth}px solid ${valueBorderColor}` : undefined,
        pointerEvents: 'none',
      }

  const drawView = { width: node.width, height: node.height, id: node.id, name: node.name }
  const baseDrawInfo = {
    min,
    max,
    values,
    value: values[0] ?? min,
    vertical,
    reverse,
    disabled,
    mode,
  }

  const renderMarks = () =>
    config.marks.map((mark, idx) => {
      if (mark.value < min || mark.value > max) return null
      const label = sliderMarkLabel(mark, min, max, step)
      const font = parseFont(mark.font || markStyle.font, markFont.size)
      const gap = Math.max(0, num(mark.gap, num(markStyle.gap, 12)) * S)
      const pos = pointOf(mark.value)
      const dotR = Math.max(1.2, 0.6 * barThickness)
      const active = values.length ? mark.value >= Math.min(...values) && mark.value <= Math.max(...values) : false
      const fill = paintOrColor(mark.background || (disabled && str(ds.markBackground) ? ds.markBackground : markStyle.background) || bar.background, barColor)
      const stroke = active ? paintOrColor(valueColor, '#5bb5f9') : barColor
      const color = paintOrColor(mark.labelColor || (disabled && str(ds.markLabelColor) ? ds.markLabelColor : markStyle.labelColor), 'rgba(163,215,255,0.6)')
      const labelW = estimateTextWidth(label, font.size) * S
      const markImage = str(mark.image, '').trim()
      const markImageUrl = markImage && isImageUrl(markImage) ? markImage : ''
      const markW = Math.max(1, num(mark.width, dotR * 2) * S)
      const markH = Math.max(1, num(mark.height, dotR * 2) * S)
      return (
        <div key={idx} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {mark.signVisible !== false ? (
            markImageUrl ? (
              <img
                src={markImageUrl}
                alt=""
                style={{ position: 'absolute', left: (vertical ? axis : pos) - markW / 2, top: (vertical ? pos : axis) - markH / 2, width: markW, height: markH, objectFit: 'contain' }}
              />
            ) : (
              <div style={{ position: 'absolute', left: (vertical ? axis : pos) - markW / 2, top: (vertical ? pos : axis) - markH / 2, width: markW, height: markH, borderRadius: '50%', background: fill, border: `${Math.max(1, px(1))}px solid ${stroke}`, boxSizing: 'border-box' }} />
            )
          ) : null}
          {vertical ? (
            <div style={{ position: 'absolute', top: pos - font.size * S / 2, left: mark.otherSide ? axis - gap - labelW : axis + gap, width: labelW, font: `${font.size * S}px ${font.family}`, lineHeight: `${font.size * S}px`, color, whiteSpace: 'nowrap', textAlign: mark.otherSide ? 'right' : 'left' }}>{label}</div>
          ) : (
            <div style={{ position: 'absolute', left: pos - labelW / 2, top: mark.otherSide ? axis - gap - font.size * S : axis + gap, width: labelW, font: `${font.size * S}px ${font.family}`, lineHeight: `${font.size * S}px`, color, whiteSpace: 'nowrap', textAlign: 'center' }}>{label}</div>
          )}
        </div>
      )
    })

  const renderHandle = (idx: number) => {
    const item = mode === 'multi' ? items[idx] : undefined
    const value = item ? item.value : values[idx]!
    const itemDisabled = disabled || Boolean(item?.disabled)
    const background = item?.background !== undefined ? item.background : itemDisabled && str(ds.sliderBackground) ? ds.sliderBackground : thumb.background
    const borderColor = paintOrColor(item?.borderColor !== undefined ? item.borderColor : itemDisabled && str(ds.sliderBorderColor) ? ds.sliderBorderColor : thumb.borderColor, 'rgba(91,181,249,0.6)')
    const w = Math.max(1, num(item?.width, num(thumb.width, 8))) * S
    const h = Math.max(1, num(item?.height, num(thumb.height, 8))) * S
    const borderW = Math.max(0, num(item?.borderWidth, num(thumb.borderWidth, 0))) * S
    const offsetX = num(item?.offsetX, num(thumb.offsetX, 0)) * S
    const offsetY = num(item?.offsetY, num(thumb.offsetY, 0)) * S
    const radius = sliderCornerRadius(thumb.cornerRadius, Math.min(w, h))
    const pos = pointOf(value)
    const label = sliderFormatValue(value, min, max, step)
    const labelW = estimateTextWidth(label, tipFont.size) * S
    const tipGap = Math.max(0, num(tip.gap, 12) * S)
    const image = str(item?.image !== undefined ? item.image : thumb.image, '').trim()
    const thumbBgStyle = image && isImageUrl(image)
      ? { backgroundImage: `url("${image}")`, backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat', backgroundPosition: 'center' }
      : paintBg(background, '#ffffff')
    const shadowColor = str(thumb.shadowColor, '').trim()
    const thumbShadow = shadowColor && (num(thumb.shadowBlur, 0) > 0 || num(thumb.shadowOffsetX, 0) !== 0 || num(thumb.shadowOffsetY, 0) !== 0)
      ? `${px(num(thumb.shadowOffsetX, 0))}px ${px(num(thumb.shadowOffsetY, 0))}px ${px(num(thumb.shadowBlur, 0))}px ${paintToCss(shadowColor, 'rgba(0,0,0,0.35)')}`
      : undefined
    const thumbStyle: CSSProperties = {
      position: 'absolute',
      left: (vertical ? axis : pos) - w / 2 + offsetX,
      top: (vertical ? pos : axis) - h / 2 + offsetY,
      width: w,
      height: h,
      borderRadius: radius,
      ...thumbBgStyle,
      border: borderW > 0 ? `${borderW}px solid ${borderColor}` : undefined,
      boxShadow: thumbShadow,
      boxSizing: 'border-box',
      cursor: itemDisabled ? str(ds.cursor, 'not-allowed') : str(thumb.cursor, 'pointer'),
      pointerEvents: 'none',
      zIndex: draggingIndex === idx ? 3 : 2,
    }
    const handleDrawInfo = { ...baseDrawInfo, value, index: idx }
    return (
      <div key={idx}>
        <div style={thumbStyle}>
          <SliderDrawCanvas code={str(thumb.draw, '')} info={handleDrawInfo} data={item ?? node} view={drawView} />
        </div>
        {tipEnabled ? (
          vertical ? (
            <div style={{ position: 'absolute', top: pos - tipFont.size * S / 2, left: tip.otherSide ? axis - tipGap - labelW : axis + tipGap, width: labelW, height: tipFont.size * S, font: `${tipFont.size * S}px ${tipFont.family}`, lineHeight: `${tipFont.size * S}px`, color: paintOrColor(itemDisabled && str(ds.valueTipLabelColor) ? ds.valueTipLabelColor : tip.labelColor, 'rgba(163,215,255,0.6)'), whiteSpace: 'nowrap', textAlign: tip.otherSide ? 'right' : 'left', pointerEvents: 'none' }}>
              <SliderDrawCanvas code={str(tip.draw, '')} info={{ ...handleDrawInfo, text: label }} data={item ?? node} view={drawView} />
              {label}
            </div>
          ) : (
            <div style={{ position: 'absolute', left: pos - labelW / 2, top: tip.otherSide ? axis - tipGap - tipFont.size * S : axis + tipGap, width: labelW, height: tipFont.size * S, font: `${tipFont.size * S}px ${tipFont.family}`, lineHeight: `${tipFont.size * S}px`, color: paintOrColor(itemDisabled && str(ds.valueTipLabelColor) ? ds.valueTipLabelColor : tip.labelColor, 'rgba(163,215,255,0.6)'), whiteSpace: 'nowrap', textAlign: 'center', pointerEvents: 'none' }}>
              <SliderDrawCanvas code={str(tip.draw, '')} info={{ ...handleDrawInfo, text: label }} data={item ?? node} view={drawView} />
              {label}
            </div>
          )
        ) : null}
      </div>
    )
  }

  const activeHandleIndex = hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < values.length
    ? hoveredIndex
    : null
  const activeValue = activeHandleIndex !== null ? values[activeHandleIndex]! : min
  const activeItem = mode === 'multi' && activeHandleIndex !== null ? items[activeHandleIndex] : undefined
  const showHoverTip = config.toolTipEnabled && activeHandleIndex !== null && !disabled
  const rawTooltipText = showHoverTip ? sliderTooltipText(node, config, activeValue, min, max) : ''
  const itemLabel = activeItem ? str(activeItem.displayName ?? activeItem.name, '').trim() : ''
  const tooltipPrefix = itemLabel || (mode === 'multi' && config.valueName && config.valueName !== 'value' ? config.valueName : '')
  const tooltipText = rawTooltipText ? (tooltipPrefix ? `${tooltipPrefix}: ${rawTooltipText}` : rawTooltipText) : ''
  const tooltipView = { width: node.width, height: node.height, id: node.id, name: node.name }
  const tooltipData = {
    id: node.id,
    name: node.name,
    value: activeValue,
    min,
    max,
    valueName: config.valueName,
    index: activeHandleIndex ?? 0,
    ...(activeItem ? { displayName: activeItem.displayName, itemName: activeItem.name } : {}),
  }
  const tooltipInfo = {
    value: activeValue,
    min,
    max,
    formattedText: sliderFormatValue(activeValue, min, max, step),
    valueName: config.valueName,
    index: activeHandleIndex ?? 0,
  }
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
  const activePos = activeHandleIndex !== null ? pointOf(activeValue) : trackStart
  const hoverTipStyle: CSSProperties = {
    position: 'absolute',
    left: vertical ? Math.min(wPx - 20, axis + 14) : Math.max(0, Math.min(wPx - 80, activePos - 40)),
    top: vertical ? Math.max(0, activePos - 20) : Math.max(0, axis - 34 * S),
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
      aria-valuenow={values[0] ?? min}
      aria-disabled={disabled}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      onMouseMove={(e) => {
        if (disabled) return
        const val = valueFromPointer(e.clientX, e.clientY)
        const idx = pickNearest(val)
        setHoveredIndex(idx >= 0 ? idx : null)
      }}
      onMouseLeave={() => setHoveredIndex(null)}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'visible',
        userSelect: 'none',
        touchAction: 'none',
        outline: 'none',
        cursor: disabled
          ? str(ds.cursor, 'not-allowed')
          : hoveredIndex !== null ? str(thumb.cursor, 'pointer') : str(bar.cursor, 'pointer'),
      }}
    >
      <div style={barStyle}>
        <SliderDrawCanvas code={str(bar.draw, '')} info={baseDrawInfo} data={node} view={drawView} />
      </div>
      {values.length > 0 ? (
        <div style={valueBarStyle}>
          <SliderDrawCanvas code={str(vbar.draw, '')} info={baseDrawInfo} data={node} view={drawView} />
        </div>
      ) : null}
      {renderMarks()}
      {values.map((_v, idx) => renderHandle(idx))}
      {showHoverTip && tooltipText ? (
        <div style={hoverTipStyle}>
          {tipImage && isImageUrl(tipImage) ? <img src={tipImage} alt="" style={{ width: px(14), height: px(14), objectFit: 'contain' }} /> : null}
          <span>{tooltipText}</span>
        </div>
      ) : null}
    </div>
  )
}

export function RangeSlider2DPreview(props: { node: Node2D; scale?: number; onUpdateNode?: (id: string, patch: Partial<Node2D>) => void; onEvent?: (trigger: NodeEventTrigger) => void }) {
  return <RangeLikePreview {...props} mode="range" />
}

export function MultiSlider2DPreview(props: { node: Node2D; scale?: number; onUpdateNode?: (id: string, patch: Partial<Node2D>) => void; onEvent?: (trigger: NodeEventTrigger) => void }) {
  return <RangeLikePreview {...props} mode="multi" />
}
