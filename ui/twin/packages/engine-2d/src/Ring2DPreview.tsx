import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { runNodeComponentEvent } from './component-event'
import { applyLiquidEasing } from './liquidStyle'
import { callListFunction } from './listStyle'
import { drawRing, type RingImageMap } from './ringDraw'
import { resolveRingConfig, resolveRingLayout, ringPointInLayer, type RingLayer } from './ringStyle'
import { useRingImages } from './useRingImages'

function resolveSize(raw: unknown): { width?: number; height?: number } {
  if (Array.isArray(raw) && raw.length >= 2) {
    const width = Number(raw[0])
    const height = Number(raw[1])
    return { width: Number.isFinite(width) && width > 0 ? width : undefined, height: Number.isFinite(height) && height > 0 ? height : undefined }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as { width?: unknown; height?: unknown }
    const width = Number(rec.width)
    const height = Number(rec.height)
    return { width: Number.isFinite(width) && width > 0 ? width : undefined, height: Number.isFinite(height) && height > 0 ? height : undefined }
  }
  return {}
}

function formatTooltip(node: Node2D, layer: RingLayer, config: ReturnType<typeof resolveRingConfig>): string {
  let text = String(config.toolTipFormatter || '').trim()
    ? String(config.toolTipFormatter)
        .replace(/\{a\}/g, layer.name)
        .replace(/\{b\}/g, String(layer.value))
        .replace(/\{value\}/g, String(layer.value))
    : layer.name
      ? `${layer.name}: ${layer.value}`
      : String(layer.value)
  if (String(config.getToolTipFormatter || '').trim()) {
    const custom = callListFunction(String(config.getToolTipFormatter), ['info', 'data', 'view'], [
      { name: layer.name, value: layer.value, maxValue: layer.maxValue, data: layer, item: layer },
      { name: layer.name, value: layer.value, maxValue: layer.maxValue },
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  return text
}

export function Ring2DPreview({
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
  const images = useRingImages(node)
  const config = useMemo(() => resolveRingConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(() => resolveRingLayout(node, config), [node, config])
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [progress, setProgress] = useState(1)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string; width?: number; height?: number; attrText?: string; image?: string } | null>(null)
  const initFiredRef = useRef<string | null>(null)
  const selectedTokens = useMemo(
    () => String(node.selectedOption ?? '').split(',').map((v) => v.trim()).filter(Boolean),
    [node.selectedOption],
  )
  const dataKey = useMemo(() => JSON.stringify(node.chartData?.pieItems ?? []), [node.chartData])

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
    drawRing(ctx, node, images as RingImageMap, { hoveredIndex, progress })
    ctx.restore()
  }, [node, config, layout, images, hoveredIndex, progress, S])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = {
      kind: 'init',
      type: 'init',
      items: layout.layers.map((layer) => ({ name: layer.name, value: layer.value, maxValue: layer.maxValue, index: layer.index })),
      datas: layout.layers,
      selectedValues: selectedTokens,
      value: node.selectedOption ?? '',
    }
    runNodeComponentEvent(node, payload, { width: node.width, height: node.height, id: node.id, name: node.name })
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const findLayer = (event: ReactMouseEvent<HTMLCanvasElement>): RingLayer | null => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    for (let i = layout.layers.length - 1; i >= 0; i -= 1) {
      const layer = layout.layers[i]!
      if (ringPointInLayer(x, y, layer)) return layer
    }
    return null
  }

  const dispatch = (trigger: string, layer: RingLayer | null, extra: Record<string, unknown> = {}) => {
    const payload: Record<string, unknown> = {
      kind: trigger,
      type: trigger,
      trigger,
      item: layer ?? null,
      data: layer ?? null,
      index: layer?.index,
      dataIndex: layer?.index,
      seriesIndex: 0,
      seriesName: node.name,
      name: layer?.name,
      value: layer?.value,
      maxValue: layer?.maxValue,
      percent: layer && layer.maxValue > 0 ? (layer.value / layer.maxValue) * 100 : undefined,
      selectedValues: selectedTokens,
      ...extra,
    }
    runNodeComponentEvent(node, payload, { width: node.width, height: node.height, id: node.id, name: node.name })
    onEvent?.(trigger, payload)
  }

  const buildTooltip = (layer: RingLayer, x: number, y: number) => {
    const text = formatTooltip(node, layer, config)
    let size: { width?: number; height?: number } = {}
    const info = { name: layer.name, value: layer.value, maxValue: layer.maxValue, data: layer, item: layer }
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }
    if (String(config.getToolTipSize || '').trim()) {
      try {
        const raw = callListFunction(String(config.getToolTipSize), ['info', 'data', 'view'], [info, layer, view])
        size = resolveSize(raw)
      } catch { /* ignore */ }
    }
    let attrText = ''
    if (String(config.getToolTipAttr || '').trim()) {
      try {
        const attr = callListFunction(String(config.getToolTipAttr), ['info', 'data', 'view'], [info, layer, view])
        if (typeof attr === 'string') attrText = attr
      } catch { /* ignore */ }
    }
    const key = String(config.toolTipImage || '').trim()
    const mapped = key ? (images as RingImageMap)[key] : undefined
    const image = mapped?.src || (key && /^(https?:|data:|blob:|\/|\.\/)/i.test(key) ? key : undefined)
    return { x, y, text, ...size, attrText, image }
  }

  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const layer = findLayer(event)
    if (!layer) {
      if (hoveredIndex !== null) dispatch('leaveData', layout.layers.find((l) => l.index === hoveredIndex) ?? null)
      setHoveredIndex(null)
      setTooltip(null)
      return
    }
    if (hoveredIndex !== layer.index) {
      if (hoveredIndex !== null) dispatch('leaveData', layout.layers.find((l) => l.index === hoveredIndex) ?? null)
      setHoveredIndex(layer.index)
      dispatch('enterData', layer)
    }
    if (config.toolTipEnabled) {
      const rect = event.currentTarget.getBoundingClientRect()
      setTooltip(buildTooltip(layer, (event.clientX - rect.left) / S, (event.clientY - rect.top) / S))
    } else {
      setTooltip(null)
    }
  }

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const layer = findLayer(event)
    if (!layer) return
    dispatch('clickData', layer, { oldValue: node.selectedOption ?? '' })
    const token = layer.name
    const was = selectedTokens.includes(token)
    const next = was ? selectedTokens.filter((v) => v !== token) : [token]
    const nextSelected = next.join(',')
    onUpdateNode?.(node.id, { selectedOption: nextSelected })
    dispatch('selectionChange', layer, {
      oldValue: selectedTokens.join(','),
      newValue: nextSelected,
      selectedValues: next,
      selection: layout.layers.filter((l) => next.includes(l.name)),
    })
  }

  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      <canvas
        ref={canvasRef}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseLeave={() => {
          if (hoveredIndex !== null) dispatch('leaveData', layout.layers.find((l) => l.index === hoveredIndex) ?? null)
          setHoveredIndex(null)
          setTooltip(null)
        }}
        onClick={handleClick}
        style={{
          width: node.width * S,
          height: node.height * S,
          display: 'block',
          cursor: hoveredIndex !== null ? String(config.hoverStyle.cursor || 'pointer') : 'default',
        }}
      />
      {tooltip ? (
        <div
          style={{
            position: 'absolute',
            left: tooltip.x * S + 8,
            top: tooltip.y * S + 8,
            zIndex: 20,
            maxWidth: 240,
            width: tooltip.width,
            height: tooltip.height,
            padding: '4px 8px',
            borderRadius: 4,
            background: 'rgba(0,7,38,0.9)',
            color: '#ffffff',
            fontSize: 12 * S,
            pointerEvents: 'none',
            whiteSpace: 'pre-wrap',
          }}
        >
          {tooltip.image ? <img src={tooltip.image} alt="" style={{ display: 'block', maxWidth: 120, maxHeight: 90, marginBottom: 4 }} /> : null}
          {tooltip.text}
          {tooltip.attrText ? <div style={{ marginTop: 2, opacity: 0.85 }}>{tooltip.attrText}</div> : null}
        </div>
      ) : null}
    </div>
  )
}
