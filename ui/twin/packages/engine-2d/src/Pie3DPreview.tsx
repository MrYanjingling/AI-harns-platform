import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { runNodeComponentEvent } from './component-event'
import { applyLiquidEasing } from './liquidStyle'
import { callListFunction } from './listStyle'
import { drawPie3D, resolvePie3DLegendLayout, type Pie3DImageMap } from './pie3dDraw'
import { resolvePie3DConfig, resolvePie3DLayout } from './pie3dStyle'
import { usePie3DImages } from './usePie3DImages'

function pointInSlice3D(x: number, y: number, cx: number, cy: number, scaleY: number, slice: { startAngle: number; endAngle: number; innerR: number; outerR: number; midAngle: number; offset: number; offsetY: number }) {
  const mid = (slice.midAngle * Math.PI) / 180
  const ox = Math.cos(mid) * slice.offset
  const oy = Math.sin(mid) * slice.offset * scaleY + slice.offsetY
  const dx = x - (cx + ox)
  const dy = (y - (cy + oy)) / scaleY
  const dist = Math.hypot(dx, dy)
  if (dist < slice.innerR || dist > slice.outerR) return false
  let angle = (Math.atan2(dy, dx) * 180) / Math.PI
  while (angle < slice.startAngle) angle += 360
  while (angle > slice.startAngle + 360) angle -= 360
  return angle >= slice.startAngle && angle <= slice.endAngle
}

function resolveSize(raw: unknown): { width?: number; height?: number } {
  if (Array.isArray(raw) && raw.length >= 2) {
    const width = Number(raw[0]); const height = Number(raw[1])
    return { width: Number.isFinite(width) && width > 0 ? width : undefined, height: Number.isFinite(height) && height > 0 ? height : undefined }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as { width?: unknown; height?: unknown }
    const width = Number(rec.width); const height = Number(rec.height)
    return { width: Number.isFinite(width) && width > 0 ? width : undefined, height: Number.isFinite(height) && height > 0 ? height : undefined }
  }
  return {}
}

function precisionOf(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 2
}

interface Pie3DTooltipState {
  x: number
  y: number
  text: string
  width?: number
  height?: number
  attrText?: string
  image?: string
}

export function Pie3DPreview({ node, scale = 1, onUpdateNode, onEvent }: { node: Node2D; scale?: number; onUpdateNode?: (id: string, patch: Partial<Node2D>) => void; onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void }) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const images = usePie3DImages(node)
  const config = useMemo(() => resolvePie3DConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [hoveredLegendIndex, setHoveredLegendIndex] = useState<number | null>(null)
  const [hiddenIndices, setHiddenIndices] = useState<number[]>([])
  const [progress, setProgress] = useState(1)
  const [tooltip, setTooltip] = useState<Pie3DTooltipState | null>(null)
  const initFiredRef = useRef<string | null>(null)
  const selectedTokens = useMemo(() => String(node.selectedOption ?? '').split(',').map((v) => v.trim()).filter(Boolean), [node.selectedOption])
  const baseLayout = useMemo(() => resolvePie3DLayout(node, null, [], hiddenIndices, 1), [node, hiddenIndices])
  const selectedIndices = baseLayout.slices.filter((s) => selectedTokens.includes(s.name) || selectedTokens.includes(String(s.index))).map((s) => s.index)
  const layout = useMemo(() => resolvePie3DLayout(node, hoveredIndex, selectedIndices, hiddenIndices, progress), [node, hoveredIndex, selectedIndices, hiddenIndices, progress])
  const slices = layout.slices
  const scaleY = Math.max(0.25, Math.min(0.9, 0.275 * Math.max(0.1, Number(config.scale) || 2)))
  const dataKey = useMemo(() => JSON.stringify(node.chartData?.pieItems ?? []), [node.chartData])
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const legendLayout = useMemo(() => resolvePie3DLegendLayout(node, config, slices.map((s) => ({ ...s, color: s.topColor })), images as Pie3DImageMap), [node, config, slices, images])

  useEffect(() => {
    const tr = config.transition ?? {}
    const enabled = tr.enabled !== false
    const duration = Math.max(0, Number(tr.duration) || 0)
    if (!enabled || duration <= 0) { setProgress(1); return }
    const frames = Math.max(0, Number(tr.frames) || 0)
    const easing = String(tr.easing || '')
    let raf = 0
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now()
    setProgress(0)
    const tick = (now: number) => {
      let ratio = Math.min(1, Math.max(0, (now - started) / duration))
      if (frames > 0) ratio = Math.min(1, Math.round(ratio * frames) / frames)
      setProgress(Math.max(0, Math.min(1, applyLiquidEasing(easing, ratio))))
      if (ratio < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [dataKey, config.transition])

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
    drawPie3D(ctx, node, images as Pie3DImageMap, { hoveredIndex, selectedIndices, hiddenIndices, progress, hoveredLegendIndex })
    if (config.labelLayout.trim()) {
      const info = { rect: { x: 0, y: 0, width: node.width, height: node.height }, center: { x: layout.cx, y: layout.cy }, items: slices, params: config }
      callListFunction(config.labelLayout, ['info', 'data', 'view'], [info, node, view])
    }
    ctx.restore()
  }, [node, config, images, hoveredIndex, hoveredLegendIndex, selectedIndices, hiddenIndices, layout, slices, progress, S, view.width, view.height, view.id, view.name])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = { kind: 'init', type: 'init', items: slices.map((s) => s.name), selectedValues: selectedTokens, value: node.selectedOption ?? '' }
    runNodeComponentEvent(node, payload, view)
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const findLegendItem = (x: number, y: number) => {
    if (!legendLayout.visible) return null
    const b = legendLayout.box
    if (x < b.x || y < b.y || x > b.x + b.width || y > b.y + b.height) return null
    for (let i = legendLayout.items.length - 1; i >= 0; i -= 1) {
      const item = legendLayout.items[i]!
      if (x >= item.x && x <= item.x + item.width && y >= item.y && y <= item.y + item.height) return item
    }
    return null
  }

  const findSlice = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    return slices.find((slice) => slice.visible && slice.span > 0 && (pointInSlice3D(x, y + slice.height, layout.cx, layout.cy, scaleY, slice) || pointInSlice3D(x, y, layout.cx, layout.cy, scaleY, slice))) ?? null
  }

  const dispatch = (trigger: string, slice: typeof slices[number] | null, extra: Record<string, unknown> = {}) => {
    const payload: Record<string, unknown> = {
      kind: trigger, type: trigger, trigger, item: slice ?? null, data: slice ?? null,
      index: slice?.index, name: slice?.name, value: slice?.value,
      percent: slice ? slice.share * 100 : undefined, seriesIndex: 0, selectedValues: selectedTokens, ...extra,
    }
    runNodeComponentEvent(node, payload, view)
    onEvent?.(trigger, payload)
  }

  const tooltipImageSource = (key: string): string | undefined => {
    if (!key.trim()) return undefined
    const mapped = (images as Pie3DImageMap)[key]
    if (mapped?.src) return mapped.src
    return /^(https?:|data:|blob:|\/|\.\/)/i.test(key) ? key : undefined
  }

  const buildSliceTooltip = (slice: typeof slices[number], x: number, y: number): Pie3DTooltipState => {
    const pct = `${(slice.share * 100).toFixed(precisionOf(config.outerLabelStyle.percentPrecision))}%`
    let text = config.toolTipFormatter.trim()
      ? config.toolTipFormatter.replace(/\{a\}/g, slice.name).replace(/\{b\}/g, String(slice.value)).replace(/\{c\}/g, pct)
      : `${slice.name}: ${slice.value}`
    if (config.getToolTipFormatter.trim()) {
      const custom = callListFunction(config.getToolTipFormatter, ['info', 'data', 'view'], [{ name: slice.name, value: slice.value, percent: slice.share * 100, data: slice }, { name: slice.name, value: slice.value }, view])
      if (custom !== undefined && custom !== null) text = String(custom)
    }
    let size = {}
    if (String(config.getToolTipSize || '').trim()) {
      const raw = callListFunction(String(config.getToolTipSize), ['info', 'data', 'view'], [{ text, name: slice.name, value: slice.value, percent: slice.share * 100, data: slice }, slice, view])
      size = resolveSize(raw)
    }
    let attrText = ''
    if (String(config.getToolTipAttr || '').trim()) {
      const attr = callListFunction(String(config.getToolTipAttr), ['info', 'data', 'view'], [{ text, data: slice }, slice, view])
      if (typeof attr === 'string') attrText = attr
    }
    const imageKey = String(config.toolTipImage || '')
    return { x, y, text, ...size, attrText, image: tooltipImageSource(imageKey) }
  }

  const buildLegendTooltip = (item: NonNullable<ReturnType<typeof findLegendItem>>, x: number, y: number): Pie3DTooltipState => {
    const ls = config.legendStyle
    const pct = `${(item.share * 100).toFixed(precisionOf(ls.labelStyle?.percentPrecision))}%`
    const info = { name: item.name, value: item.value, percent: item.share * 100, data: item.raw, visible: item.visible }
    let size = {}
    if (String(ls.getToolTipSize || '').trim()) {
      const raw = callListFunction(String(ls.getToolTipSize), ['info', 'data', 'view'], [info, item.raw, view])
      size = resolveSize(raw)
    }
    let attrText = ''
    if (String(ls.getToolTipAttr || '').trim()) {
      const attr = callListFunction(String(ls.getToolTipAttr), ['info', 'data', 'view'], [info, item.raw, view])
      if (typeof attr === 'string') attrText = attr
    }
    const imageKey = String(ls.toolTipImage || '')
    return { x, y, text: `${item.name}: ${item.value} (${pct})`, ...size, attrText, image: tooltipImageSource(imageKey) }
  }

  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    const legendItem = findLegendItem(x, y)
    if (legendItem) {
      if (hoveredIndex !== null) {
        dispatch('leaveData', slices.find((s) => s.index === hoveredIndex) ?? null)
        setHoveredIndex(null)
      }
      setHoveredLegendIndex(legendItem.index)
      if (config.legendStyle.toolTipEnabled) setTooltip(buildLegendTooltip(legendItem, x, y))
      else setTooltip(null)
      return
    }
    setHoveredLegendIndex(null)
    const slice = findSlice(event)
    if (!slice) { setHoveredIndex(null); setTooltip(null); return }
    if (hoveredIndex !== slice.index) {
      if (hoveredIndex !== null) dispatch('leaveData', slices.find((s) => s.index === hoveredIndex) ?? null)
      setHoveredIndex(slice.index)
      dispatch('enterData', slice)
    }
    if (config.toolTipEnabled) setTooltip(buildSliceTooltip(slice, x, y))
    else setTooltip(null)
  }

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const lx = (event.clientX - rect.left) / S
    const ly = (event.clientY - rect.top) / S
    const legendItem = findLegendItem(lx, ly)
    if (legendItem) {
      const handler = String(config.legendStyle.handleEvent || '').trim()
      if (handler) {
        try {
          callListFunction(handler, ['event', 'data', 'view', 'rt'], [{ kind: 'legendClick', name: legendItem.name, index: legendItem.index, visible: legendItem.visible, value: legendItem.value }, legendItem.raw, view, {}])
        } catch { /* ignore */ }
      }
      if (!config.legendStyle.visibleToggleEnabled) return
      setHiddenIndices((prev) => (prev.includes(legendItem.index) ? prev.filter((v) => v !== legendItem.index) : [...prev, legendItem.index]))
      return
    }
    const slice = findSlice(event)
    if (!slice) return
    dispatch('clickData', slice, { oldValue: node.selectedOption ?? '' })
    if (config.selectMode === 'none' || !slice.selectable || hiddenIndices.includes(slice.index)) return
    const previous = selectedTokens.slice()
    const token = slice.name
    const was = previous.includes(token)
    const next = config.selectMode === 'multiple' ? (was ? previous.filter((v) => v !== token) : [...previous, token]) : (was ? [] : [token])
    const nextSelected = next.join(',')
    onUpdateNode?.(node.id, { selectedOption: nextSelected })
    dispatch('selectionChange', slice, { oldValue: previous.join(','), newValue: nextSelected, selectedValues: next, selection: slices.filter((s) => next.includes(s.name)) })
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      <canvas
        ref={canvasRef}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseLeave={() => { if (hoveredIndex !== null) dispatch('leaveData', slices.find((s) => s.index === hoveredIndex) ?? null); setHoveredIndex(null); setHoveredLegendIndex(null); setTooltip(null) }}
        onClick={handleClick}
        style={{ width: node.width * S, height: node.height * S, display: 'block', cursor: hoveredIndex !== null || hoveredLegendIndex !== null ? String(config.hoverStyle.cursor || 'pointer') : 'default' }}
      />
      {tooltip ? (
        <div style={{ position: 'absolute', left: tooltip.x * S + 8, top: tooltip.y * S + 8, zIndex: 20, maxWidth: 240, width: tooltip.width, height: tooltip.height, padding: '4px 8px', borderRadius: 4, background: 'rgba(0,7,38,0.9)', color: '#ffffff', fontSize: 12 * S, pointerEvents: 'none', whiteSpace: 'pre-wrap' }}>
          {tooltip.image ? <img src={tooltip.image} alt="" style={{ display: 'block', maxWidth: 120, maxHeight: 90, marginBottom: 4 }} /> : null}
          {tooltip.text}
          {tooltip.attrText ? <div style={{ marginTop: 2, opacity: 0.85 }}>{tooltip.attrText}</div> : null}
        </div>
      ) : null}
    </div>
  )
}
