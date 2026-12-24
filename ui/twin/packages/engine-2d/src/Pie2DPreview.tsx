import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { callListFunction } from './listStyle'
import { drawPie, type PieImageMap } from './pieDraw'
import { resolvePieConfig, resolvePieLayout } from './pieStyle'
import { runNodeComponentEvent } from './component-event'
import { usePieImages } from './usePieImages'
import { usePieReveal } from './usePieReveal'

function pointInSlice(x: number, y: number, cx: number, cy: number, slice: { startAngle: number; endAngle: number; innerR: number; outerR: number; midAngle: number; scale: number; offset: number }) {
  const midRad = (slice.midAngle * Math.PI) / 180
  const offset = slice.scale + slice.offset
  const sx = cx + Math.cos(midRad) * offset
  const sy = cy + Math.sin(midRad) * offset
  const px = x - sx
  const py = y - sy
  const dist = Math.hypot(px, py)
  if (dist < slice.innerR || dist > slice.outerR) return false
  let angle = (Math.atan2(py, px) * 180) / Math.PI
  const start = slice.startAngle
  const end = slice.endAngle
  while (angle < start) angle += 360
  while (angle > start + 360) angle -= 360
  return angle >= start && angle <= end
}

export function Pie2DPreview({ node, scale = 1, onUpdateNode, onEvent }: { node: Node2D; scale?: number; onUpdateNode?: (id: string, patch: Partial<Node2D>) => void; onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void }) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const images = usePieImages(node)
  const reveal = usePieReveal(node)
  const config = useMemo(() => resolvePieConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [tooltip, setTooltip] = useState<{
    x: number
    y: number
    text: string
    width?: number
    height?: number
    style?: Record<string, string | number>
  } | null>(null)
  const initFiredRef = useRef<string | null>(null)
  const selectedTokens = useMemo(() => String(node.selectedOption ?? '').split(',').map((v) => v.trim()).filter(Boolean), [node.selectedOption])
  const layout = useMemo(() => resolvePieLayout(node, hoveredIndex, layoutSelected(layoutBase(node), selectedTokens), reveal), [node, hoveredIndex, selectedTokens, reveal])
  const slices = layout.slices
  const selectedIndices = slices.filter((slice) => selectedTokens.includes(slice.name) || selectedTokens.includes(String(slice.index))).map((slice) => slice.index)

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
    drawPie(ctx, node, images as PieImageMap, { hoveredIndex, selectedIndices, reveal })
    if (config.draw.trim()) {
      const info = {
        rect: { x: 0, y: 0, width: node.width, height: node.height },
        center: { x: layout.cx, y: layout.cy },
        total: layout.total,
        items: slices,
        params: config,
        defaultDraw: () => drawPie(ctx, node, images as PieImageMap, { hoveredIndex, selectedIndices, reveal }),
      }
      callListFunction(config.draw, ['g', 'info', 'data', 'view'], [ctx, info, node, { width: node.width, height: node.height, id: node.id, name: node.name }])
    }
    ctx.restore()
  }, [node, config, images, hoveredIndex, selectedIndices, layout, slices, S, reveal])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = { kind: 'init', type: 'init', items: slices.map((s) => s.name), selectedValues: selectedTokens, value: node.selectedOption ?? '' }
    runNodeComponentEvent(node, payload, { width: node.width, height: node.height, id: node.id, name: node.name })
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const findSlice = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    return slices.find((slice) => pointInSlice(x, y, layout.cx, layout.cy, slice)) ?? null
  }

  const dispatch = (trigger: string, slice: typeof slices[number] | null, extra: Record<string, unknown> = {}) => {
    const payload: Record<string, unknown> = {
      kind: trigger,
      type: trigger,
      trigger,
      item: slice ?? null,
      data: slice ?? null,
      index: slice?.index,
      name: slice?.name,
      value: slice?.value,
      percent: slice ? slice.share * 100 : undefined,
      seriesIndex: 0,
      selectedValues: selectedTokens,
      ...extra,
    }
    runNodeComponentEvent(node, payload, { width: node.width, height: node.height, id: node.id, name: node.name })
    onEvent?.(trigger, payload)
  }

  const showTooltip = (event: ReactMouseEvent<HTMLCanvasElement>, slice: typeof slices[number]) => {
    if (!config.toolTipEnabled) return
    const precisionRaw = Number(config.outerLabelStyle.percentPrecision)
    const precision = Number.isFinite(precisionRaw) ? Math.max(0, Math.round(precisionRaw)) : 2
    let text = config.toolTipFormatter.trim()
      ? config.toolTipFormatter.replace(/\{a\}/g, slice.name).replace(/\{b\}/g, String(slice.value)).replace(/\{c\}/g, `${(slice.share * 100).toFixed(precision)}%`)
      : `${slice.name}: ${slice.value}`
    const info = { name: slice.name, value: slice.value, percent: slice.share * 100, data: slice, slice, item: slice }
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }
    if (config.getToolTipFormatter.trim()) {
      const custom = callListFunction(config.getToolTipFormatter, ['info', 'data', 'view'], [info, { name: slice.name, value: slice.value }, view])
      if (custom !== undefined && custom !== null) text = String(custom)
    }
    let width: number | undefined
    let height: number | undefined
    if (config.getToolTipSize.trim()) {
      const size = callListFunction(config.getToolTipSize, ['info', 'data', 'view'], [info, { name: slice.name, value: slice.value }, view])
      if (Array.isArray(size)) {
        const w = Number(size[0])
        const h = Number(size[1])
        if (Number.isFinite(w) && w > 0) width = w
        if (Number.isFinite(h) && h > 0) height = h
      } else if (size && typeof size === 'object') {
        const rec = size as Record<string, unknown>
        const w = Number(rec.width ?? rec.w)
        const h = Number(rec.height ?? rec.h)
        if (Number.isFinite(w) && w > 0) width = w
        if (Number.isFinite(h) && h > 0) height = h
      } else {
        const n = Number(size)
        if (Number.isFinite(n) && n > 0) {
          width = n
          height = n
        }
      }
    }
    let style: Record<string, string | number> | undefined
    if (config.getToolTipAttr.trim()) {
      const attrs = callListFunction(config.getToolTipAttr, ['info', 'data', 'view'], [info, { name: slice.name, value: slice.value }, view])
      if (attrs && typeof attrs === 'object' && !Array.isArray(attrs)) {
        style = {}
        for (const [key, val] of Object.entries(attrs as Record<string, unknown>)) {
          if (typeof val === 'string' || typeof val === 'number') style[key] = val
        }
      }
    }
    const rect = event.currentTarget.getBoundingClientRect()
    setTooltip({ x: (event.clientX - rect.left) / S, y: (event.clientY - rect.top) / S, text, width, height, style })
  }

  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const slice = findSlice(event)
    if (!slice) {
      setHoveredIndex(null)
      setTooltip(null)
      return
    }
    if (hoveredIndex !== slice.index) {
      if (hoveredIndex !== null) dispatch('leaveData', slices.find((s) => s.index === hoveredIndex) ?? null)
      setHoveredIndex(slice.index)
      dispatch('enterData', slice)
    }
    showTooltip(event, slice)
  }

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const slice = findSlice(event)
    if (!slice) return
    dispatch('clickData', slice, { oldValue: node.selectedOption ?? '' })
    if (config.selectMode === 'none' || !slice.selectable) return
    const previous = selectedTokens.slice()
    const token = slice.name
    const was = previous.includes(token)
    const next = config.selectMode === 'multiple' ? (was ? previous.filter((v) => v !== token) : [...previous, token]) : (was ? [] : [token])
    const nextSelected = next.join(',')
    onUpdateNode?.(node.id, { selectedOption: nextSelected })
    dispatch('selectionChange', slice, { oldValue: previous.join(','), newValue: nextSelected, selectedValues: next, selection: slices.filter((s) => next.includes(s.name)) })
  }

  const imageKey = String(config.toolTipImage || '').trim()
  const tooltipImage = imageKey
    ? ((images as PieImageMap)[imageKey]?.src || (/^(https?:|data:|blob:|\/|\.\/)/i.test(imageKey) ? imageKey : ''))
    : ''
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      <canvas
        ref={canvasRef}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseLeave={() => { if (hoveredIndex !== null) dispatch('leaveData', slices.find((s) => s.index === hoveredIndex) ?? null); setHoveredIndex(null); setTooltip(null) }}
        onClick={handleClick}
        tabIndex={config.hoverStyle.focusable ? 0 : undefined}
        style={{ width: node.width * S, height: node.height * S, display: 'block', cursor: hoveredIndex !== null ? String(config.hoverStyle.cursor || 'pointer') : 'default' }}
      />
      {tooltip ? (
        <div
          style={{
            position: 'absolute',
            left: tooltip.x * S + 8,
            top: tooltip.y * S + 8,
            zIndex: 20,
            maxWidth: 220,
            padding: '4px 8px',
            borderRadius: 4,
            background: 'rgba(0,7,38,0.9)',
            color: '#ffffff',
            fontSize: 12 * S,
            pointerEvents: 'none',
            whiteSpace: 'pre-wrap',
            ...(tooltip.style ?? {}),
            ...(tooltip.width ? { width: tooltip.width } : {}),
            ...(tooltip.height ? { height: tooltip.height } : {}),
          }}
        >
          {tooltipImage ? <img src={tooltipImage} alt="" style={{ display: 'block', maxWidth: '100%', marginBottom: 4 }} /> : null}
          {tooltip.text}
        </div>
      ) : null}
    </div>
  )
}

function layoutBase(node: Node2D) {
  return node
}
function layoutSelected(node: Node2D, tokens: string[]) {
  const base = resolvePieLayout(node, null, [])
  return base.slices.filter((slice) => tokens.includes(slice.name) || tokens.includes(String(slice.index))).map((slice) => slice.index)
}
