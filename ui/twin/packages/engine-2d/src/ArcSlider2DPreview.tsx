import type { Node2D, NodeEventTrigger } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { parsePaint } from './GradientColorPicker'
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
function isImageUrl(raw: string | undefined): boolean {
  return /^(https?:|data:|blob:|\/|\.{0,2}\/)/i.test((raw ?? '').trim())
}
function paintValue(raw: unknown, fallback: string, id: string): { value: string; def?: React.ReactElement } {
  const paint = parsePaint(typeof raw === 'string' ? raw : '', fallback)
  if (paint.type === 'color') return { value: paint.color }
  const stops = paint.stops.map((stop) => `${Math.max(0, Math.min(1, stop.position / 100))}`)
  return {
    value: `url(#${id})`,
    def: paint.type === 'linear' ? (
      <linearGradient id={id} x1="0%" y1="0%" x2="0%" y2="100%">
        {paint.stops.map((stop, idx) => (
          <stop key={idx} offset={stops[idx]} stopColor={stop.color} />
        ))}
      </linearGradient>
    ) : (
      <radialGradient id={id}>
        {paint.stops.map((stop, idx) => (
          <stop key={idx} offset={stops[idx]} stopColor={stop.color} />
        ))}
      </radialGradient>
    ),
  }
}
function arcPoint(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180
  return { x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r }
}
function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const span = endDeg - startDeg
  if (Math.abs(span) < 0.01) return ''
  const p1 = arcPoint(cx, cy, r, startDeg)
  const p2 = arcPoint(cx, cy, r, endDeg)
  const large = Math.abs(span) > 180 ? 1 : 0
  const sweep = span >= 0 ? 1 : 0
  return `M ${p1.x} ${p1.y} A ${r} ${r} 0 ${large} ${sweep} ${p2.x} ${p2.y}`
}

function ArcPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
  isRange,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger) => void
  isRange: boolean
}) {
  const wc = record(node.widgetConfig)
  const config = useMemo(() => resolveSliderConfig(wc), [wc])
  const S = scale || 1
  const min = sliderMinValue(node)
  const max = sliderMaxValue(node)
  const disabled = Boolean(node.disabled || config.disabled)
  const step = config.step
  const startAngle = num(config.startAngle, -180)
  let endAngle = num(config.endAngle, 0)
  if (endAngle <= startAngle) endAngle += 360
  const span = endAngle - startAngle
  const reverse = config.reverse
  const wPx = Math.max(1, num(node.width, 200)) * S
  const hPx = Math.max(1, num(node.height, 200)) * S
  const cx = wPx / 2
  const cy = hPx / 2
  const bar = config.barStyle
  const vbar = config.valueBarStyle
  const thumb = config.sliderStyle
  const tip = config.valueTipStyle
  const markStyle = config.markStyle
  const ds = config.disabledStyle
  const barWidth = Math.max(1, num(bar.width, 4)) * S
  const vWidth = num(vbar.width, 0) > 0 ? num(vbar.width, 0) * S : barWidth
  const thumbW = Math.max(1, num(thumb.width, 8)) * S
  const thumbH = Math.max(1, num(thumb.height, 8)) * S
  const thumbBorder = Math.max(0, num(thumb.borderWidth, 0)) * S
  const pad = Math.max(0, num(config.arcPadding, 10) * S + Math.max(thumbW, thumbH, barWidth) / 2)
  const radius = Math.max(8, Math.min(wPx, hPx) / 2 - pad)

  const rawLo = num(wc.rangeMin, min + (max - min) * 0.25)
  const rawHi = num(wc.rangeMax, min + (max - min) * 0.75)
  const baseLo = sliderClampValue(Math.min(rawLo, rawHi), min, max, step)
  const baseHi = sliderClampValue(Math.max(rawLo, rawHi), min, max, step)
  const baseValue = sliderClampValue(num(node.value, 0), min, max, step)
  const rawValues = isRange ? [baseLo, baseHi] : [baseValue]
  const rootRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{ active: boolean; index: number; startValue: number; startLo: number; startHi: number }>({
    active: false,
    index: 0,
    startValue: min,
    startLo: baseLo,
    startHi: baseHi,
  })
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const [draftValues, setDraftValues] = useState<number[] | null>(null)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const values = draftValues ?? rawValues
  const lo = values[0] ?? baseLo
  const hi = values[1] ?? baseHi
  const value = values[0] ?? baseValue
  const latest = useRef({ node, wc, config, values, min, max, step })
  latest.current = { node, wc, config, values, min, max, step }
  const angleOf = (v: number) => {
    const ratio = sliderMaxValue !== undefined && max > min ? (v - min) / (max - min) : 0
    const f = reverse ? 1 - ratio : ratio
    return startAngle + f * span
  }
  const pointOf = (v: number, r = radius) => arcPoint(cx, cy, r, angleOf(v))

  const commit = (nextValues: number[], nativeEvent?: unknown) => {
    const cur = latest.current
    const nwc = cur.wc
    const sorted = [...nextValues].sort((a, b) => a - b)
    let patch: Partial<Node2D>
    if (isRange) {
      patch = { widgetConfig: { ...nwc, rangeMin: sorted[0]!, rangeMax: sorted[1]! } as Node2D['widgetConfig'] }
    } else {
      patch = { value: sorted[0]! }
    }
    onUpdateNode?.(cur.node.id, patch)
    runSliderHandleEvent(cur.node, { kind: 'change', type: 'change', oldValue: cur.values[0]!, newValue: sorted[0]!, value: sorted[0]!, nativeEvent }, cur.config)
    onEvent?.('valueChange')
  }

  const valueFromPointer = (clientX: number, clientY: number) => {
    const el = rootRef.current
    if (!el) return min
    const rect = el.getBoundingClientRect()
    const x = (clientX - rect.left) * (wPx / Math.max(1, rect.width))
    const y = (clientY - rect.top) * (hPx / Math.max(1, rect.height))
    let deg = (Math.atan2(y - cy, x - cx) * 180) / Math.PI
    while (deg < startAngle) deg += 360
    while (deg > startAngle + 360) deg -= 360
    if (deg > endAngle) deg = deg > startAngle + span / 2 ? startAngle : endAngle
    const f = Math.max(0, Math.min(1, (deg - startAngle) / Math.max(0.001, span)))
    const ratio = reverse ? 1 - f : f
    return sliderFractionToValue(ratio, min, max, step)
  }

  const applyValues = (nextValues: number[], nativeEvent?: unknown, final = false) => {
    const cur = latest.current
    const sorted = [...nextValues].sort((a, b) => a - b)
    if (cur.config.instant || final) {
      commit(sorted, nativeEvent)
      if (final) setDraftValues(null)
    } else {
      setDraftValues(sorted)
    }
  }

  const updateHandle = (index: number, clientX: number, clientY: number, nativeEvent?: unknown, final = false) => {
    if (disabled) return
    const cur = latest.current
    const next = valueFromPointer(clientX, clientY)
    if (isRange && index === -1) {
      const drag = dragRef.current
      const delta = next - drag.startValue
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
      applyValues([nextLo, nextHi], nativeEvent, final)
      return
    }
    const vals = [...cur.values]
    if (isRange) {
      let nextValue = next
      if (index === 0) nextValue = Math.min(nextValue, vals[1]! - cur.config.minRange)
      else nextValue = Math.max(nextValue, vals[0]! + cur.config.minRange)
      vals[index] = sliderClampValue(nextValue, cur.min, cur.max, cur.step)
    } else {
      vals[0] = sliderClampValue(next, cur.min, cur.max, cur.step)
    }
    applyValues(vals, nativeEvent, final)
  }

  useEffect(() => {
    if (draggingIndex === null) return
    const onMove = (e: PointerEvent) => updateHandle(draggingIndex, e.clientX, e.clientY, e, false)
    const onUp = (e: PointerEvent) => {
      updateHandle(draggingIndex, e.clientX, e.clientY, e, !config.instant)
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

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled) return
    e.preventDefault()
    rootRef.current?.focus({ preventScroll: true })
    const next = valueFromPointer(e.clientX, e.clientY)
    if (isRange && config.trackDraggable && next > lo && next < hi) {
      dragRef.current = { active: true, index: -1, startValue: next, startLo: lo, startHi: hi }
      setDraggingIndex(-1)
      return
    }
    let nearest = 0
    let best = Infinity
    values.forEach((v, idx) => {
      const d = Math.abs(v - next)
      if (d < best) {
        best = d
        nearest = idx
      }
    })
    dragRef.current = { active: true, index: nearest, startValue: next, startLo: lo, startHi: hi }
    setDraggingIndex(nearest)
    updateHandle(nearest, e.clientX, e.clientY, e.nativeEvent, false)
  }

  const uid = `arc-${nodesafe(node.id)}`
  const barPaint = paintValue(disabled && str(ds.barBackground) ? ds.barBackground : bar.background, 'rgba(91,181,249,0.25)', `${uid}-bar`)
  const valuePaint = paintValue(disabled && str(ds.valueBarBackground) ? ds.valueBarBackground : vbar.background, '#5bb5f9', `${uid}-val`)
  const thumbPaint = paintValue(disabled && str(ds.sliderBackground) ? ds.sliderBackground : thumb.background, '#ffffff', `${uid}-thumb`)
  const thumbStroke = paintValue(disabled && str(ds.sliderBorderColor) ? ds.sliderBorderColor : thumb.borderColor, 'rgba(91,181,249,0.6)', `${uid}-thumbb`).value
  const barStroke = paintValue(disabled && str(ds.barBorderColor) ? ds.barBorderColor : bar.borderColor, 'rgba(0,0,0,0)', `${uid}-barb`).value
  const valueStroke = paintValue(disabled && str(ds.valueBarBorderColor) ? ds.valueBarBorderColor : vbar.borderColor, 'rgba(0,0,0,0)', `${uid}-valb`).value
  const thumbRadius = sliderCornerRadius(thumb.cornerRadius, Math.min(thumbW, thumbH))
  const barBorderWidth = Math.max(0, num(bar.borderWidth, 0)) * S
  const valueBorderWidth = Math.max(0, num(vbar.borderWidth, 0)) * S
  const tipFontRaw = str(tip.font, '14px arial, sans-serif')
  const tipSizeMatch = /(\d+(?:\.\d+)?)px/.exec(tipFontRaw)
  const tipSize = (tipSizeMatch ? Number(tipSizeMatch[1]) : 14) * S
  const tipColor = paintValue(disabled && str(ds.valueTipLabelColor) ? ds.valueTipLabelColor : tip.labelColor, 'rgba(163,215,255,0.6)', `${uid}-tip`).value
  const markColor = paintValue(disabled && str(ds.markLabelColor) ? ds.markLabelColor : markStyle.labelColor, 'rgba(163,215,255,0.6)', `${uid}-mark`).value
  const markBg = paintValue(disabled && str(ds.markBackground) ? ds.markBackground : markStyle.background || bar.background, 'rgba(91,181,249,0.25)', `${uid}-markbg`).value
  const startFrac = isRange ? (Math.min(lo, hi) - min) / Math.max(1, max - min) : 0
  const endFrac = isRange ? (Math.max(lo, hi) - min) / Math.max(1, max - min) : (value - min) / Math.max(1, max - min)
  const fracToAngle = (ratio: number) => startAngle + (reverse ? 1 - ratio : ratio) * span
  const valueStart = fracToAngle(startFrac)
  const valueEnd = fracToAngle(endFrac)
  const thumbImageRaw = str(thumb.image, '').trim()
  const thumbImageUrl = thumbImageRaw && isImageUrl(thumbImageRaw) ? thumbImageRaw : ''
  const drawView = { width: node.width, height: node.height, id: node.id, name: node.name }
  const arcDrawInfo = {
    min,
    max,
    values,
    value,
    cx,
    cy,
    radius,
    startAngle,
    endAngle,
    span,
    vertical: false,
    reverse,
    disabled,
  }
  const activeHandleIndex = hoveredIndex !== null && hoveredIndex >= 0 && hoveredIndex < values.length ? hoveredIndex : null
  const activeArcValue = activeHandleIndex !== null ? values[activeHandleIndex]! : min
  const showHoverTip = config.toolTipEnabled && activeHandleIndex !== null && !disabled
  const rawTooltipText = showHoverTip ? sliderTooltipText(node, config, activeArcValue, min, max) : ''
  const tooltipText = rawTooltipText || ''
  const tooltipView = drawView
  const tooltipData = {
    id: node.id,
    name: node.name,
    value: activeArcValue,
    min,
    max,
    valueName: config.valueName,
    index: activeHandleIndex ?? 0,
  }
  const tooltipInfo = {
    value: activeArcValue,
    min,
    max,
    formattedText: sliderFormatValue(activeArcValue, min, max, step),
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
  const activePos = activeHandleIndex !== null ? pointOf(activeArcValue) : { x: cx, y: cy }
  const hoverTipStyle: CSSProperties = {
    position: 'absolute',
    left: Math.max(0, Math.min(wPx - 80, activePos.x - 40)),
    top: Math.max(0, activePos.y - 36 * S),
    zIndex: 20,
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    padding: `${4 * S}px ${8 * S}px`,
    borderRadius: 3 * S,
    border: `${S}px solid ${str(tooltipAttr.borderColor, 'rgba(91,181,249,0.4)')}`,
    background: str(tooltipAttr.background, 'rgba(18,32,60,0.92)'),
    color: str(tooltipAttr.color, '#e6f2ff'),
    font: `${12 * S}px arial, sans-serif`,
    lineHeight: `${16 * S}px`,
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
      aria-disabled={disabled}
      onPointerDown={onPointerDown}
      onMouseMove={(e) => {
        if (disabled) return
        const next = valueFromPointer(e.clientX, e.clientY)
        let nearest = 0
        let best = Infinity
        values.forEach((v, idx) => {
          const d = Math.abs(v - next)
          if (d < best) {
            best = d
            nearest = idx
          }
        })
        setHoveredIndex(nearest)
      }}
      onMouseLeave={() => setHoveredIndex(null)}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'visible',
        touchAction: 'none',
        userSelect: 'none',
        outline: 'none',
        cursor: disabled
          ? str(ds.cursor, 'not-allowed')
          : activeHandleIndex !== null ? str(thumb.cursor, 'pointer') : str(bar.cursor, 'pointer'),
      }}
    >
      <svg width="100%" height="100%" viewBox={`0 0 ${wPx} ${hPx}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
        <defs>{barPaint.def}{valuePaint.def}{thumbPaint.def}</defs>
        {barBorderWidth > 0 ? <path d={arcPath(cx, cy, radius, startAngle, endAngle)} fill="none" stroke={barStroke} strokeWidth={barWidth + barBorderWidth * 2} strokeLinecap="round" strokeLinejoin="round" /> : null}
        <path d={arcPath(cx, cy, radius, startAngle, endAngle)} fill="none" stroke={barPaint.value} strokeWidth={barWidth} strokeLinecap="round" strokeLinejoin="round" />
        {config.included || isRange ? (
          <>
            {valueBorderWidth > 0 ? <path d={arcPath(cx, cy, radius, valueStart, valueEnd)} fill="none" stroke={valueStroke} strokeWidth={vWidth + valueBorderWidth * 2} strokeLinecap="round" /> : null}
            <path d={arcPath(cx, cy, radius, valueStart, valueEnd)} fill="none" stroke={valuePaint.value} strokeWidth={vWidth} strokeLinecap="round" />
          </>
        ) : null}
        {config.marks.map((mark, idx) => {
          if (mark.value < min || mark.value > max) return null
          const pos = pointOf(mark.value)
          const label = sliderMarkLabel(mark, min, max, step)
          const gap = Math.max(0, num(mark.gap, num(markStyle.gap, 12)) * S)
          const r = Math.max(1.5, 0.6 * barWidth)
          const markImage = str(mark.image, '').trim()
          const markImageUrl = markImage && isImageUrl(markImage) ? markImage : ''
          const markW = Math.max(1, num(mark.width, r * 2) * S)
          const markH = Math.max(1, num(mark.height, r * 2) * S)
          const markFontRaw = str(mark.font || markStyle.font, '14px arial, sans-serif')
          const markSizeMatch = /(\d+(?:\.\d+)?)px/.exec(markFontRaw)
          const markFontSize = (markSizeMatch ? Number(markSizeMatch[1]) : 14) * S
          const markFontFamily = /arial/i.test(markFontRaw) ? 'Arial, sans-serif' : markFontRaw.replace(/^[^ ]+ /, '')
          const lp = mark.otherSide ? arcPoint(cx, cy, radius - gap, angleOf(mark.value)) : arcPoint(cx, cy, radius + gap, angleOf(mark.value))
          return (
            <g key={idx}>
              {mark.signVisible !== false ? (
                markImageUrl ? (
                  <image href={markImageUrl} x={pos.x - markW / 2} y={pos.y - markH / 2} width={markW} height={markH} preserveAspectRatio="xMidYMid meet" />
                ) : (
                  <>
                    {mark.radial ? <line x1={cx} y1={cy} x2={pos.x} y2={pos.y} stroke={mark.background ? paintValue(mark.background, markBg, `${uid}-m${idx}`).value : markBg} strokeWidth={Math.max(0.5, S)} /> : null}
                    <ellipse cx={pos.x} cy={pos.y} rx={markW / 2} ry={markH / 2} fill={mark.background ? paintValue(mark.background, markBg, `${uid}-m${idx}`).value : markBg} stroke={valuePaint.value} strokeWidth={0.8} />
                  </>
                )
              ) : null}
              <text x={lp.x} y={lp.y} textAnchor="middle" dominantBaseline="middle" fill={mark.labelColor ? paintValue(mark.labelColor, markColor, `${uid}-ml${idx}`).value : markColor} fontSize={markFontSize} fontFamily={markFontFamily}>{label}</text>
            </g>
          )
        })}
        {values.map((v, idx) => {
          const pos = pointOf(v)
          const label = sliderFormatValue(v, min, max, step)
          const tipP = tip.otherSide ? arcPoint(cx, cy, radius - num(tip.gap, 12) * S, angleOf(v)) : arcPoint(cx, cy, radius + num(tip.gap, 12) * S + tipSize, angleOf(v))
          const thumbX = pos.x - thumbW / 2 + num(thumb.offsetX, 0) * S
          const thumbY = pos.y - thumbH / 2 + num(thumb.offsetY, 0) * S
          return (
            <g key={idx}>
              {thumbImageUrl ? (
                <image href={thumbImageUrl} x={thumbX} y={thumbY} width={thumbW} height={thumbH} preserveAspectRatio="xMidYMid meet" style={{ filter: str(thumb.shadowColor) ? `drop-shadow(${num(thumb.shadowOffsetX, 0) * S}px ${num(thumb.shadowOffsetY, 0) * S}px ${num(thumb.shadowBlur, 0) * S}px ${thumb.shadowColor})` : undefined }} />
              ) : (
                <rect
                  x={thumbX}
                  y={thumbY}
                  width={thumbW}
                  height={thumbH}
                  rx={thumbRadius}
                  ry={thumbRadius}
                  fill={thumbPaint.value}
                  stroke={thumbBorder > 0 ? thumbStroke : 'none'}
                  strokeWidth={thumbBorder}
                  style={{ filter: str(thumb.shadowColor) ? `drop-shadow(${num(thumb.shadowOffsetX, 0) * S}px ${num(thumb.shadowOffsetY, 0) * S}px ${num(thumb.shadowBlur, 0) * S}px ${thumb.shadowColor})` : undefined }}
                />
              )}
              {tip.enabled ? (
                <text x={tipP.x} y={tipP.y} textAnchor="middle" dominantBaseline="middle" fill={tipColor} fontSize={tipSize} fontFamily={/arial/i.test(tipFontRaw) ? 'Arial, sans-serif' : tipFontRaw.replace(/^[^ ]+ /, '')}>{label}</text>
              ) : null}
            </g>
          )
        })}
      </svg>
      <SliderDrawCanvas code={str(bar.draw, '')} info={{ ...arcDrawInfo, layer: 'bar' }} data={node} view={drawView} />
      <SliderDrawCanvas code={str(vbar.draw, '')} info={{ ...arcDrawInfo, layer: 'valueBar' }} data={node} view={drawView} />
      <SliderDrawCanvas code={str(thumb.draw, '')} info={{ ...arcDrawInfo, layer: 'thumb' }} data={node} view={drawView} />
      <SliderDrawCanvas code={str(tip.draw, '')} info={{ ...arcDrawInfo, layer: 'valueTip' }} data={node} view={drawView} />
      {showHoverTip && tooltipText ? (
        <div style={hoverTipStyle}>
          {tipImage && isImageUrl(tipImage) ? <img src={tipImage} alt="" style={{ width: 14 * S, height: 14 * S, objectFit: 'contain' }} /> : null}
          <span>{tooltipText}</span>
        </div>
      ) : null}
    </div>
  )
}

function nodesafe(id: string) {
  return id.replace(/[^a-zA-Z0-9_-]/g, '')
}

export function ArcSlider2DPreview(props: { node: Node2D; scale?: number; onUpdateNode?: (id: string, patch: Partial<Node2D>) => void; onEvent?: (trigger: NodeEventTrigger) => void }) {
  return <ArcPreview {...props} isRange={false} />
}

export function ArcRangeSlider2DPreview(props: { node: Node2D; scale?: number; onUpdateNode?: (id: string, patch: Partial<Node2D>) => void; onEvent?: (trigger: NodeEventTrigger) => void }) {
  return <ArcPreview {...props} isRange />
}
