import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'

import { runNodeComponentEvent } from './component-event'
import { applyLiquidEasing } from './liquidStyle'
import { callListFunction } from './listStyle'
import { drawRadar, type RadarImageMap } from './radarDraw'
import {
  asRecordForRadar,
  getRadarSeries,
  radarPointInPolygon,
  resolveRadarConfig,
  resolveRadarLayout,
  resolveRadarLegendItems,
  resolveSeriesStyles,
  type RadarConfig,
  type RadarIndicator,
  type RadarRecord,
  type RadarSeries,
  type RadarSeriesPoint,
} from './radarStyle'
import { useRadarImages } from './useRadarImages'

type HitTarget =
  | { type: 'legend'; seriesIndex: number }
  | { type: 'name'; indicator: RadarIndicator; index: number }
  | { type: 'label'; series: RadarSeries; point: RadarSeriesPoint; text: string }
  | { type: 'symbol'; series: RadarSeries; point: RadarSeriesPoint }
  | { type: 'data'; series: RadarSeries }

interface RectBox {
  x: number
  y: number
  width: number
  height: number
}

function fontSizeOf(font: string, fallback = 14): number {
  const m = /(\d+(?:\.\d+)?)px/.exec(font || '')
  return m ? Math.max(6, Number(m[1]) || fallback) : fallback
}

function paddingOf(value: unknown): [number, number, number, number] {
  if (!Array.isArray(value)) return [0, 0, 0, 0]
  const p = value.map((v) => Number(v) || 0)
  if (p.length >= 4) return [p[0]!, p[1]!, p[2]!, p[3]!]
  if (p.length === 2) return [p[0]!, p[1]!, p[0]!, p[1]!]
  if (p.length === 1) return [p[0]!, p[0]!, p[0]!, p[0]!]
  return [0, 0, 0, 0]
}

function boxFromAnchor(anchorX: number, anchorY: number, width: number, height: number, align: CanvasTextAlign, baseline: CanvasTextBaseline): RectBox {
  let x = anchorX
  if (align === 'center') x -= width / 2
  else if (align === 'right' || align === 'end') x -= width
  let y = anchorY
  if (baseline === 'middle') y -= height / 2
  else if (baseline === 'bottom' || baseline === 'alphabetic') y -= height
  return { x, y, width, height }
}

function pointInBox(x: number, y: number, box: RectBox): boolean {
  return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height
}

function axisTextAlign(angle: number): { align: CanvasTextAlign; baseline: CanvasTextBaseline } {
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  if (Math.abs(sin - 1) < 1e-3) return { align: 'center', baseline: 'bottom' }
  if (Math.abs(sin + 1) < 1e-3) return { align: 'center', baseline: 'top' }
  if (cos >= 0) return { align: 'left', baseline: 'middle' }
  return { align: 'right', baseline: 'middle' }
}

function labelAnchorFor(point: RadarSeriesPoint, style: RadarRecord, layout: ReturnType<typeof resolveRadarLayout>) {
  const dx = point.x - layout.cx
  const dy = point.y - layout.cy
  const len = Math.hypot(dx, dy)
  const dirX = len > 0 ? dx / len : 0
  const dirY = len > 0 ? dy / len : -1
  const offset = Number(style.offset) || 0
  const baseX = point.x + dirX * offset
  const baseY = point.y + dirY * offset
  const distance = Number(style.distance) || 5
  const position = String(style.position || 'top')
  let x = baseX
  let y = baseY
  let align: CanvasTextAlign = 'center'
  let baseline: CanvasTextBaseline = 'middle'
  if (position === 'top') {
    y -= distance
    baseline = 'bottom'
  } else if (position === 'bottom') {
    y += distance
    baseline = 'top'
  } else if (position === 'left') {
    x -= distance
    align = 'right'
  } else if (position === 'right') {
    x += distance
    align = 'left'
  }
  if (style.align === 'left' || style.align === 'center' || style.align === 'right') align = style.align
  if (style.vAlign === 'top' || style.vAlign === 'middle' || style.vAlign === 'bottom') baseline = style.vAlign === 'middle' ? 'middle' : style.vAlign === 'top' ? 'top' : 'bottom'
  if (style.relativeToName) {
    const name = layout.names[point.indicatorIndex]
    if (name) {
      x = name.x
      y = name.y
    }
  }
  return { x, y, align, baseline, rotate: (Number(style.rotate) || 0) * Math.PI / 180 }
}

function estimateTextBox(text: string, style: RadarRecord, anchorX: number, anchorY: number, align: CanvasTextAlign, baseline: CanvasTextBaseline, distanceOffset = 0): RectBox {
  const fontSize = fontSizeOf(String(style.font || '14px arial, sans-serif'))
  const pad = paddingOf(style.padding)
  const lines = String(text).split('\n')
  const contentW = Math.max(fontSize, ...lines.map((l) => l.length * fontSize * 0.62)) + distanceOffset
  const contentH = lines.length * Math.max(fontSize * 1.2, Number(style.lineHeight) || 0)
  const width = Math.max(Number(style.width) || 0, contentW) + pad[1]! + pad[3]!
  const height = Math.max(Number(style.height) || 0, contentH) + pad[0]! + pad[2]!
  return boxFromAnchor(anchorX, anchorY, width, height, align, baseline)
}

function applyTemplate(template: string, vars: Record<string, string>): string {
  let text = template
  for (const [key, value] of Object.entries(vars)) text = text.replace(new RegExp(`\\{${key}\\}`, 'g'), value)
  return text
}

function formatRadarTooltip(node: Node2D, series: RadarSeries, config: RadarConfig, indicators: RadarIndicator[]): {
  title: string
  rows: Array<{ name: string; value: string; unit: string; color: string; valueColor: string; rawValue: number | undefined; indicator: RadarIndicator; index: number }>
  option: RadarRecord
  attrText: string
} {
  let option = { ...config.toolTipOption }
  const getOption = String(option.getOption || '').trim()
  if (getOption) {
    try {
      const custom = callListFunction(getOption, ['option', 'data', 'view'], [option, series.raw, { width: node.width, height: node.height, id: node.id, name: node.name }])
      if (custom && typeof custom === 'object' && !Array.isArray(custom)) option = { ...option, ...(custom as RadarRecord) }
    } catch {
      // ignore custom option errors
    }
  }
  const label = asRecordForRadar(option.labelStyle)
  const color = config.colors[series.index % config.colors.length] || '#38bdf8'
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  let title = series.name
  if (String(label.titleFormatter || '').trim()) title = applyTemplate(String(label.titleFormatter), { a: series.name, name: series.name, value: series.value.join(', ') })
  const rows = indicators.map((indicator, i) => {
    const raw = series.value[i]
    const rawValue = raw === undefined || !Number.isFinite(raw) ? undefined : Number(raw)
    let name = indicator.name
    if (String(label.nameFormatter || '').trim()) name = applyTemplate(String(label.nameFormatter), { a: indicator.name, name: indicator.name, value: rawValue === undefined ? '' : String(rawValue), unit: indicator.unit || '' })
    if (String(label.getNameFormatter || '').trim()) {
      try {
        const custom = callListFunction(String(label.getNameFormatter), ['info', 'data', 'view'], [{ name, value: rawValue, indicator, index: i, series, data: series.raw }, series.raw, view])
        if (custom !== undefined && custom !== null) name = String(custom)
      } catch { /* ignore */ }
    }
    let value = rawValue === undefined ? '' : String(Number(rawValue.toFixed(6)))
    if (String(label.valueFormatter || '').trim()) value = applyTemplate(String(label.valueFormatter), { a: value, b: indicator.name, name: indicator.name, value, unit: indicator.unit || '' })
    if (String(label.getValueFormatter || '').trim()) {
      try {
        const custom = callListFunction(String(label.getValueFormatter), ['info', 'data', 'view'], [{ name, value, rawValue, indicator, index: i, series, data: series.raw }, series.raw, view])
        if (custom !== undefined && custom !== null) value = String(custom)
      } catch { /* ignore */ }
    }
    let valueColor = String(label.valueColor || label.color || '')
    if (String(label.getValueColor || '').trim()) {
      try {
        const custom = callListFunction(String(label.getValueColor), ['info', 'data', 'view'], [{ name, value, rawValue, indicator, index: i, series, data: series.raw }, series.raw, view])
        if (typeof custom === 'string' && custom.trim()) valueColor = custom
      } catch { /* ignore */ }
    }
    return { name, value, unit: indicator.unit || '', color, valueColor, rawValue, indicator, index: i }
  })
  let attrText = ''
  if (String(config.getToolTipAttr || '').trim()) {
    try {
      const attr = callListFunction(config.getToolTipAttr, ['info', 'data', 'view'], [{ title, items: rows, series }, series.raw, view])
      if (typeof attr === 'string') attrText = attr
      else if (attr && typeof attr === 'object' && typeof (attr as { title?: unknown }).title === 'string') title = (attr as { title: string }).title
    } catch { /* ignore */ }
  }
  return { title, rows, option, attrText }
}

function resolveImageUrl(images: RadarImageMap, src: string): string | undefined {
  const raw = String(src || '').trim()
  if (!raw) return undefined
  const loaded = images[raw]
  if (loaded?.src) return loaded.src
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(raw) ? raw : undefined
}

function TooltipDrawOverlay({ code, info, node }: { code: string; info: Record<string, unknown>; node: Node2D }) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    try {
      callListFunction(code, ['g', 'info', 'data', 'view'], [ctx, info, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    } catch { /* ignore custom draw errors */ }
  }, [code, info, node])
  return <canvas ref={ref} width={220} height={140} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }} />
}

export function Radar2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void
}) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const images = useRadarImages(node)
  const config = useMemo(() => resolveRadarConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const seriesList = useMemo(() => getRadarSeries(node, config), [node, config])
  const layout = useMemo(() => resolveRadarLayout(node, config, seriesList), [node, config, seriesList])
  const indicators = layout.indicators
  const [hoveredSeriesIndex, setHoveredSeriesIndex] = useState<number | null>(null)
  const [hoveredLegendIndex, setHoveredLegendIndex] = useState<number | null>(null)
  const [animProgress, setAnimProgress] = useState(1)
  const [hoverType, setHoverType] = useState<HitTarget['type'] | null>(null)
  type TooltipState = { kind: 'series'; x: number; y: number; series: RadarSeries; width?: number; height?: number; attrText?: string } | { kind: 'legend'; x: number; y: number; name: string; visible: boolean; width?: number; height?: number; attrText?: string; image?: string }
  const [tooltip, setTooltip] = useState<TooltipState | null>(null)
  const initFiredRef = useRef<string | null>(null)

  const dataAnimKey = useMemo(() => JSON.stringify(seriesList.map((s) => ({ name: s.name, value: s.value, visible: s.visible }))), [seriesList])
  useEffect(() => {
    const tr = config.transition ?? {}
    const enabled = tr.enabled !== false
    const duration = Math.max(0, Number(tr.duration) || 0)
    const frames = Math.max(0, Number(tr.frames) || 0)
    const easing = String(tr.easing || '')
    if (!enabled || duration <= 0) {
      setAnimProgress(1)
      return
    }
    let raf = 0
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now()
    setAnimProgress(0)
    const tick = (now: number) => {
      let ratio = Math.min(1, Math.max(0, (now - started) / duration))
      if (frames > 0) ratio = Math.min(1, Math.round(ratio * frames) / frames)
      setAnimProgress(Math.max(0, Math.min(1, applyLiquidEasing(easing, ratio))))
      if (ratio < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [dataAnimKey, config.transition])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    const cw = Math.max(1, Math.round(node.width * S))
    const ch = Math.max(1, Math.round(node.height * S))
    canvas.width = Math.round(cw * ratio)
    canvas.height = Math.round(ch * ratio)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.save()
    ctx.scale(S, S)
    drawRadar(ctx, node, images as RadarImageMap, { hoveredSeriesIndex, hoveredLegendIndex, layout, progress: animProgress })
    ctx.restore()
  }, [node, config, images, hoveredSeriesIndex, hoveredLegendIndex, S, layout, animProgress])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = {
      kind: 'init',
      type: 'init',
      trigger: 'init',
      items: seriesList.map((s) => s.raw),
      datas: seriesList.map((s) => s.raw),
      series: seriesList.map((s) => ({ name: s.name, value: s.value, visible: s.visible, index: s.index })),
      indicators: indicators.map((i) => ({ name: i.name, unit: i.unit, min: i.min, max: i.max, color: i.color })),
      dataArray: [],
    }
    runNodeComponentEvent(node, payload, { width: node.width, height: node.height, id: node.id, name: node.name })
    onEvent?.('init', payload)
  }, [node.id, seriesList, indicators, node, onEvent])

  const legendLayout = useMemo(() => resolveRadarLegendItems(node, config, seriesList), [node, config, seriesList])
  const axisNameBoxes = useMemo(() => {
    if (!config.axisName.visible) return [] as Array<{ indicator: RadarIndicator; index: number; box: RectBox }>
    return layout.names.map((name) => {
      const { align, baseline } = axisTextAlign(name.angle)
      const text = name.name
      const box = estimateTextBox(text, config.axisName, name.x, name.y, align, baseline)
      return { indicator: layout.indicators[name.axis.index]!, index: name.axis.index, box }
    })
  }, [config.axisName, layout])

  const seriesLabelBoxes = useMemo(() => {
    const boxes: Array<{ series: RadarSeries; point: RadarSeriesPoint; text: string; box: RectBox }> = []
    for (const entry of layout.seriesGeometry) {
      if (!entry.series.visible) continue
      const styles = resolveSeriesStyles(entry.series, config, false)
      if (!styles.labelStyle.visible) continue
      for (const point of entry.points) {
        if (point.missing) continue
        const anchor = labelAnchorFor(point, styles.labelStyle, layout)
        const text = String(point.value)
        const box = estimateTextBox(text, styles.labelStyle, anchor.x, anchor.y, anchor.align, anchor.baseline)
        boxes.push({ series: entry.series, point, text, box })
      }
    }
    return boxes
  }, [layout, config])

  const findHit = (event: ReactMouseEvent<HTMLCanvasElement>): { hit: HitTarget | null; x: number; y: number } => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    if (legendLayout.visible) {
      for (const item of legendLayout.items) {
        if (x >= item.x && x <= item.x + item.width && y >= item.y && y <= item.y + item.height) {
          return { hit: { type: 'legend', seriesIndex: item.seriesIndex }, x, y }
        }
      }
    }
    for (const entry of axisNameBoxes) {
      if (pointInBox(x, y, entry.box)) return { hit: { type: 'name', indicator: entry.indicator, index: entry.index }, x, y }
    }
    for (let i = seriesLabelBoxes.length - 1; i >= 0; i -= 1) {
      const entry = seriesLabelBoxes[i]!
      if (pointInBox(x, y, entry.box)) return { hit: { type: 'label', series: entry.series, point: entry.point, text: entry.text }, x, y }
    }
    for (let i = layout.seriesGeometry.length - 1; i >= 0; i -= 1) {
      const entry = layout.seriesGeometry[i]!
      if (!entry.series.visible) continue
      const styles = resolveSeriesStyles(entry.series, config, false)
      const width = Math.max(0, Number(styles.symbolStyle.width) || 0)
      const height = Math.max(0, Number(styles.symbolStyle.height) || 0)
      const radius = Math.max(width, height) / 2 + 2
      if (width <= 0 && height <= 0) continue
      for (const point of entry.points) {
        if (point.missing) continue
        const dx = point.x - layout.cx
        const dy = point.y - layout.cy
        const len = Math.hypot(dx, dy)
        const ox = len > 0 ? dx / len : 0
        const oy = len > 0 ? dy / len : -1
        const offset = Number(styles.symbolStyle.offset) || 0
        const sx = point.x + ox * offset
        const sy = point.y + oy * offset
        if (Math.hypot(x - sx, y - sy) <= radius) return { hit: { type: 'symbol', series: entry.series, point }, x, y }
      }
    }
    for (let i = layout.seriesGeometry.length - 1; i >= 0; i -= 1) {
      const entry = layout.seriesGeometry[i]!
      if (!entry.series.visible) continue
      if (radarPointInPolygon(x, y, entry.points)) return { hit: { type: 'data', series: entry.series }, x, y }
    }
    return { hit: null, x, y }
  }

  const tooltipSize = (series: RadarSeries, x: number, y: number) => {
    let width: number | undefined
    let height: number | undefined
    if (String(config.getToolTipSize || '').trim()) {
      try {
        const custom = callListFunction(config.getToolTipSize, ['info', 'data', 'view'], [{ series, items: series.value }, series.raw, { width: node.width, height: node.height, id: node.id, name: node.name }])
        if (Array.isArray(custom) && custom.length >= 2) {
          width = Number(custom[0]) || undefined
          height = Number(custom[1]) || undefined
        } else if (custom && typeof custom === 'object') {
          const box = custom as { width?: unknown; height?: unknown }
          width = Number(box.width) || undefined
          height = Number(box.height) || undefined
        }
      } catch {
        // ignore custom size errors
      }
    }
    return { x, y, series, width, height }
  }

  const dispatch = (trigger: string, payload: Record<string, unknown>) => {
    const body = { kind: trigger, type: trigger, trigger, ...payload }
    runNodeComponentEvent(node, body, { width: node.width, height: node.height, id: node.id, name: node.name })
    onEvent?.(trigger, body)
  }

  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const { hit, x, y } = findHit(event)
    setHoverType(hit?.type ?? null)
    if (!hit) {
      setHoveredSeriesIndex(null)
      setTooltip(null)
      return
    }
    if (hit.type === 'legend') {
      setHoveredSeriesIndex(null)
      setHoveredLegendIndex(hit.seriesIndex)
      const ls = config.legendStyle
      const target = seriesList.find((s) => s.index === hit.seriesIndex)
      if (target && ls.toolTipEnabled) {
        let width: number | undefined
        let height: number | undefined
        const info = { name: target.name, value: target.value, visible: target.visible, series: target, data: target.raw }
        if (String(ls.getToolTipSize || '').trim()) {
          try {
            const custom = callListFunction(String(ls.getToolTipSize), ['info', 'data', 'view'], [info, target.raw, { width: node.width, height: node.height, id: node.id, name: node.name }])
            if (Array.isArray(custom) && custom.length >= 2) { width = Number(custom[0]) || undefined; height = Number(custom[1]) || undefined }
            else if (custom && typeof custom === 'object') {
              const rec = custom as { width?: unknown; height?: unknown }
              width = Number(rec.width) || undefined; height = Number(rec.height) || undefined
            }
          } catch { /* ignore */ }
        }
        let attrText = ''
        if (String(ls.getToolTipAttr || '').trim()) {
          try {
            const attr = callListFunction(String(ls.getToolTipAttr), ['info', 'data', 'view'], [info, target.raw, { width: node.width, height: node.height, id: node.id, name: node.name }])
            if (typeof attr === 'string') attrText = attr
          } catch { /* ignore */ }
        }
        const image = resolveImageUrl(images as RadarImageMap, String(ls.toolTipImage || '')) || String(ls.toolTipImage || '') || undefined
        setTooltip({ kind: 'legend', x, y, name: target.name, visible: target.visible, width, height, attrText, image })
      } else setTooltip(null)
      return
    }
    setHoveredLegendIndex(null)
    if (hit.type === 'name') {
      setHoveredSeriesIndex(null)
      setTooltip(null)
      return
    }
    setHoveredSeriesIndex(hit.series.index)
    if (config.toolTipEnabled) {
      const data = seriesList.find((s) => s.index === hit.series.index) ?? hit.series
      const info = tooltipSize(data, x, y)
      const formatted = formatRadarTooltip(node, data, config, indicators)
      setTooltip({ kind: 'series', ...info, attrText: formatted.attrText })
    } else {
      setTooltip(null)
    }
  }

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const { hit } = findHit(event)
    if (!hit) return
    if (hit.type === 'legend') {
      const target = seriesList.find((s) => s.index === hit.seriesIndex)
      if (!target) return
      const handler = String(config.legendStyle.handleEvent || '').trim()
      if (handler) {
        try {
          callListFunction(handler, ['event', 'data', 'view', 'rt'], [
            { kind: 'legendClick', name: target.name, index: target.index, visible: target.visible, value: target.value },
            target.raw,
            { width: node.width, height: node.height, id: node.id, name: node.name },
            {},
          ])
        } catch { /* ignore */ }
      }
      if (!config.legendStyle.visibleToggleEnabled) return
      const rawItems = Array.isArray(node.chartData?.radarItems)
        ? node.chartData!.radarItems.map((item) => ({ ...asRecordForRadar(item) }))
        : seriesList.map((s) => ({ ...s.raw }))
      while (rawItems.length <= target.index) rawItems.push({ ...seriesList[rawItems.length]?.raw })
      rawItems[target.index] = { ...rawItems[target.index], visible: target.visible ? false : true }
      onUpdateNode?.(node.id, {
        chartData: {
          ...(node.chartData ?? { sourceMode: 'static' }),
          radarItems: rawItems as NonNullable<Node2D['chartData']>['radarItems'],
        },
      })
      return
    }
    if (hit.type === 'name') {
      dispatch('clickName', {
        name: hit.indicator.name,
        index: hit.index,
        indicatorIndex: hit.index,
        item: { ...hit.indicator },
        indicator: { ...hit.indicator },
      })
      return
    }
    const series = hit.series
    if (hit.type === 'label') {
      const point = hit.point
      dispatch('clickLabel', {
        data: series.raw,
        radarData: series.raw,
        dataIndex: series.index,
        seriesIndex: series.index,
        seriesName: series.name,
        index: series.index,
        pointIndex: point.index,
        symbolIndex: point.index,
        indicatorIndex: point.indicatorIndex,
        indicator: indicators[point.indicatorIndex],
        name: series.name,
        value: point.value,
        rawValue: point.value,
        label: hit.text,
      })
      return
    }
    if (hit.type === 'symbol') {
      const point = hit.point
      dispatch('clickSymbol', {
        data: series.raw,
        radarData: series.raw,
        dataIndex: series.index,
        seriesIndex: series.index,
        seriesName: series.name,
        index: series.index,
        symbolIndex: point.index,
        pointIndex: point.index,
        indicatorIndex: point.indicatorIndex,
        indicator: indicators[point.indicatorIndex],
        name: series.name,
        value: point.value,
        rawValue: point.value,
      })
      return
    }
    dispatch('clickData', {
      data: series.raw,
      radarData: series.raw,
      dataIndex: series.index,
      seriesIndex: series.index,
      seriesName: series.name,
      index: series.index,
      name: series.name,
      value: [...series.value],
      values: [...series.value],
      rawValue: [...series.value],
      indicators: indicators.map((ind) => ({ name: ind.name, unit: ind.unit, min: ind.min, max: ind.max })),
    })
  }

  const tooltipContent = useMemo(() => {
    if (!tooltip) return null
    if (tooltip.kind === 'legend') {
      const t = tooltip
      return (
        <div
          style={{
            position: 'absolute', left: t.x * S + 8, top: t.y * S + 8, zIndex: 20, pointerEvents: 'none',
            width: t.width, height: t.height, maxWidth: 220, padding: '4px 8px', borderRadius: 4,
            background: 'rgba(0,85,204,0.70)', color: '#e8f2ff', fontSize: 12 * S, whiteSpace: 'pre-wrap',
          }}
        >
          {t.image ? <img src={t.image} alt="" style={{ display: 'block', maxWidth: 120, maxHeight: 90, marginBottom: 4 }} /> : null}
          <div>{t.name}{t.visible ? '' : ' (隐藏)'}</div>
          {t.attrText ? <div style={{ marginTop: 2, opacity: 0.85 }}>{t.attrText}</div> : null}
        </div>
      )
    }
    const formatted = formatRadarTooltip(node, tooltip.series, config, indicators)
    const option = formatted.option
    const label = asRecordForRadar(option.labelStyle)
    const icon = asRecordForRadar(option.iconStyle)
    const border = asRecordForRadar(option.borderStyle)
    const hPadding = Number(option.hPadding) || 0
    const vPadding = Number(option.vPadding) || 0
    const titleHeight = Number(option.titleHeight) || 20
    const itemHeight = Number(option.itemHeight) || 20
    const vGap = Number(option.vGap) || 0
    const borderColor = String(border.color || 'rgb(70,104,179)')
    const borderWidth = Math.max(0, Number(border.width) || 0)
    const borderPattern = Array.isArray(border.pattern) ? border.pattern.map((v: unknown) => Number(v) || 0).filter((v: number) => v > 0) : []
    const borderRadius = Array.isArray(border.cornerRadius) ? Number(border.cornerRadius[0]) || 0 : Number(border.cornerRadius) || 0
    const borderDashOffset = Number(border.dashOffset) || 0
    const borderCap = String(border.cap || 'butt')
    const borderJoin = String(border.join || 'round')
    const labelColor = String(label.color || 'rgb(232,242,255)')
    const titleColor = String(label.titleColor || labelColor)
    const nameColor = String(label.nameColor || labelColor)
    const valueColor = String(label.valueColor || labelColor)
    const unitColor = String(label.unitColor || labelColor)
    const nameFont = String(label.nameFont || label.font || '14px arial, sans-serif')
    const valueFont = String(label.valueFont || label.font || '14px arial, sans-serif')
    const fontSize = fontSizeOf(String(label.font || '14px arial, sans-serif'))
    const iconW = Number(icon.width) || 6
    const iconH = Number(icon.height) || 6
    const iconGap = Number(icon.gap) || 4
    const iconOffsetX = Number(icon.offsetX) || 0
    const iconOffsetY = Number(icon.offsetY) || 0
    const iconBorderWidth = Number(icon.borderWidth) || 0
    const iconRadiusRaw = Array.isArray(icon.cornerRadius) ? Number(icon.cornerRadius[0]) || 0 : Number(icon.cornerRadius) || 0
    const iconBrightness = Number(icon.borderColorBrightness) || 0
    const backgroundImage = resolveImageUrl(images as RadarImageMap, String(option.backgroundImage || ''))
    const tooltipImage = resolveImageUrl(images as RadarImageMap, String(config.toolTipImage || '')) || String(config.toolTipImage || '') || undefined
    const shadow = String(label.shadowColor || '').trim()
      ? `${Number(label.shadowOffsetX) || 0}px ${Number(label.shadowOffsetY) || 0}px ${Number(label.shadowBlur) || 0}px ${String(label.shadowColor)}`
      : undefined
    const richList = Array.isArray(label.rich) ? label.rich : []
    const richMap = new Map<string, RadarRecord>()
    for (const entry of richList) {
      if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
        const rec = entry as RadarRecord
        if (typeof rec.styleName === 'string') richMap.set(rec.styleName, rec)
      }
    }
    const renderRich = (text: string, baseColor: string): ReactNode => {
      if (richMap.size === 0 || !/\{[a-zA-Z0-9_]+\|[^}]+\}/.test(text)) return text
      const out: ReactNode[] = []
      const re = /\{([a-zA-Z0-9_]+)\|([^}]*)\}/g
      let cursor = 0
      let match: RegExpExecArray | null
      while ((match = re.exec(text))) {
        if (match.index > cursor) out.push(text.slice(cursor, match.index))
        const style = richMap.get(match[1]!)
        out.push(<span key={`${match.index}-${out.length}`} style={{ color: style?.color ? String(style.color) : baseColor, font: style?.font ? String(style.font) : undefined }}>{match[2]}</span>)
        cursor = match.index + match[0].length
      }
      if (cursor < text.length) out.push(text.slice(cursor))
      return out
    }
    const renderIcon = (row: { color: string; name: string; value: string; indicator: RadarIndicator; index: number }) => {
      if (icon.backgroundVisible === false) return null
      let key = String(icon.icon || '')
      if (String(icon.getIcon || '').trim()) {
        try {
          const custom = callListFunction(String(icon.getIcon), ['info', 'data', 'view'], [{ name: row.name, value: row.value, indicator: row.indicator, series: tooltip.series, data: tooltip.series.raw }, tooltip.series.raw, { width: node.width, height: node.height, id: node.id, name: node.name }])
          if (typeof custom === 'string' && custom.trim()) key = custom
        } catch { /* ignore */ }
      }
      const url = resolveImageUrl(images as RadarImageMap, key) || (/^(https?:|data:|blob:|\/|\.\/)/i.test(key) ? key : undefined)
      const borderStyle = iconBorderWidth > 0 ? `${iconBorderWidth}px solid ${row.color}` : undefined
      const commonStyle = {
        display: 'inline-block', width: iconW, height: iconH, flexShrink: 0,
        marginRight: iconGap, marginLeft: iconOffsetX, marginTop: iconOffsetY,
        borderRadius: iconRadiusRaw, border: borderStyle,
        filter: iconBorderWidth > 0 ? `brightness(${Math.max(0.2, 1 + iconBrightness / 100)})` : undefined,
      }
      if (url) {
        if (icon.iconBlend !== false) {
          return <span style={{ ...commonStyle, background: row.color, WebkitMaskImage: `url(${url})`, maskImage: `url(${url})`, maskSize: '100% 100%', maskRepeat: 'no-repeat' }} />
        }
        return <img src={url} alt="" style={{ ...commonStyle, objectFit: 'contain' }} />
      }
      return <span style={{ ...commonStyle, background: row.color }} />
    }
    return (
      <div
        style={{
          position: 'absolute',
          left: tooltip.x * S + 8,
          top: tooltip.y * S + 8,
          zIndex: 20,
          pointerEvents: 'none',
          width: tooltip.width,
          height: tooltip.height,
          background: String(option.background || 'rgba(0,85,204,0.70)'),
          backgroundImage: backgroundImage ? `url(${backgroundImage})` : undefined,
          backgroundSize: '100% 100%',
          borderRadius: borderRadius || 2,
          overflow: 'hidden',
          color: labelColor,
          fontSize,
          lineHeight: 1.2,
          textShadow: shadow,
        }}
      >
        {backgroundImage ? <div style={{ position: 'absolute', inset: 0, backgroundImage: `url(${backgroundImage})`, backgroundSize: '100% 100%', pointerEvents: 'none' }} /> : null}
        {borderWidth > 0 ? (
          <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }} aria-hidden="true">
            <rect x="0.5" y="0.5" width="99.5%" height="99.5%" fill="none" stroke={borderColor} strokeWidth={borderWidth} strokeDasharray={borderPattern.length > 0 ? borderPattern.join(' ') : undefined} strokeDashoffset={borderDashOffset} strokeLinecap={borderCap as 'butt' | 'round' | 'square'} strokeLinejoin={borderJoin as 'round' | 'miter' | 'bevel'} rx={borderRadius} />
          </svg>
        ) : null}
        {tooltipImage ? (
          <img
            src={tooltipImage}
            alt=""
            style={{ position: 'absolute', left: 4, top: 4, width: 24, height: 24, objectFit: 'contain', pointerEvents: 'none' }}
          />
        ) : null}
        {option.titleVisible !== false ? (
          <div
            style={{
              position: 'relative',
              height: titleHeight,
              lineHeight: `${titleHeight}px`,
              background: String(option.titleBackground || 'rgb(0,85,204)'),
              color: titleColor,
              font: String(label.titleFont || label.font || '14px arial, sans-serif'),
              textAlign: (String(label.titleAlign || 'center') === 'left' ? 'left' : String(label.titleAlign) === 'right' ? 'right' : 'center') as 'left' | 'center' | 'right',
              padding: `0 ${hPadding}px`,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              fontWeight: 600,
            }}
          >
            {renderRich(formatted.title, titleColor)}
          </div>
        ) : null}
        <div style={{ position: 'relative', padding: `${vPadding}px ${hPadding}px` }}>
          {formatted.rows.map((row, idx) => {
            const rowNameColor = label.useSeriesColor ? row.color : nameColor
            const rowValueColor = label.valueUseSeriesColor ? row.color : (row.valueColor || valueColor)
            const rowUnitColor = label.unitUseSeriesColor ? row.color : unitColor
            const gap = Number(label.labelValueGap)
            const safeGap = Number.isFinite(gap) && gap > 0 ? gap : 6
            return (
              <div
                key={idx}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 0,
                  minHeight: itemHeight,
                  height: itemHeight,
                  marginBottom: idx < formatted.rows.length - 1 ? vGap : 0,
                  whiteSpace: 'nowrap',
                }}
              >
                {renderIcon(row)}
                <span style={{ color: rowNameColor, font: nameFont, whiteSpace: 'nowrap' }}>{renderRich(row.name, rowNameColor)}</span>
                {label.colonVisible !== false ? <span style={{ color: rowNameColor, font: nameFont, margin: '0 3px' }}>:</span> : <span style={{ width: safeGap, flexShrink: 0 }} />}
                <span style={{ color: rowValueColor, font: valueFont, marginLeft: 'auto', textAlign: 'right' }}>{renderRich(row.value, rowValueColor)}</span>
                {row.unit ? <span style={{ color: rowUnitColor, font: String(label.unitFont || label.font || '14px arial, sans-serif'), marginLeft: 4, display: 'inline-block', minWidth: 16, textAlign: (String(label.unitAlign || 'right') === 'left' ? 'left' : String(label.unitAlign) === 'center' ? 'center' : 'right') as 'left' | 'center' | 'right' }}>{row.unit}</span> : null}
              </div>
            )
          })}
          {formatted.attrText ? <div style={{ color: labelColor, whiteSpace: 'pre-wrap' }}>{formatted.attrText}</div> : null}
        </div>
        {String(label.draw || '').trim() ? <TooltipDrawOverlay code={String(label.draw)} info={{ series: tooltip.series, option, rows: formatted.rows, title: formatted.title, params: config }} node={node} /> : null}
      </div>
    )
  }, [tooltip, node, config, indicators, S, images])

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      <canvas
        ref={canvasRef}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseLeave={() => {
          setHoveredSeriesIndex(null)
          setHoveredLegendIndex(null)
          setHoverType(null)
          setTooltip(null)
        }}
        onClick={handleClick}
        style={{
          width: node.width * S,
          height: node.height * S,
          display: 'block',
          cursor: hoverType ? String(config.hoverStyle.cursor || 'pointer') : 'default',
        }}
      />
      {tooltipContent}
    </div>
  )
}
