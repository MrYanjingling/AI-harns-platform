import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import {
  drawChordChart,
  formatChordDataTooltip,
  formatChordEdgeTooltip,
  hitTestChord,
  resolveChordLayout,
  type ChordAnyHit,
  type ChordEdgeLayout,
} from './chordDraw'
import { resolveChordConfig } from './chordStyle'
import { runNodeComponentEvent } from './component-event'
import { applyLiquidEasing } from './liquidStyle'
import { callListFunction } from './listStyle'
import { useChordImages } from './useChordImages'

interface ChordTooltipState {
  x: number
  y: number
  text: string
  width?: number
  height?: number
  attrText?: string
  image?: string
}

function resolveSize(raw: unknown): { width?: number; height?: number } {
  if (Array.isArray(raw) && raw.length >= 2) {
    const width = Number(raw[0])
    const height = Number(raw[1])
    return {
      width: Number.isFinite(width) && width > 0 ? width : undefined,
      height: Number.isFinite(height) && height > 0 ? height : undefined,
    }
  }
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    const rec = raw as { width?: unknown; height?: unknown }
    const width = Number(rec.width)
    const height = Number(rec.height)
    return {
      width: Number.isFinite(width) && width > 0 ? width : undefined,
      height: Number.isFinite(height) && height > 0 ? height : undefined,
    }
  }
  return {}
}

function formatAttrText(value: unknown): string {
  if (typeof value === 'string') return value
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (Array.isArray(item)) return item.length >= 2 ? `${String(item[0])}: ${String(item[1])}` : String(item[0] ?? '')
        if (item && typeof item === 'object') return JSON.stringify(item)
        return String(item ?? '')
      })
      .filter(Boolean)
      .join('\n')
  }
  if (value && typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>)
      .map(([key, item]) => `${key}: ${typeof item === 'object' ? JSON.stringify(item) : String(item ?? '')}`)
      .join('\n')
  }
  return ''
}

export function Chord2DPreview({
  node,
  scale = 1,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void
}) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const hoveredRef = useRef<ChordAnyHit | null>(null)
  const initFiredRef = useRef<string | null>(null)
  const config = useMemo(() => resolveChordConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(
    () => resolveChordLayout(node, config),
    [node.id, node.width, node.height, node.chartData?.chordNodes, config.links, node.chartData?.categories, config],
  )
  const images = useChordImages(node)
  const view = useMemo(
    () => ({ width: node.width, height: node.height, id: node.id, name: node.name }),
    [node.width, node.height, node.id, node.name],
  )
  const [hovered, setHovered] = useState<ChordAnyHit | null>(null)
  const [tooltip, setTooltip] = useState<ChordTooltipState | null>(null)
  const [progress, setProgress] = useState(1)
  const dataKey = useMemo(
    () => JSON.stringify({
      w: node.width,
      h: node.height,
      nodes: node.chartData?.chordNodes ?? node.chartData?.categories ?? [],
      links: config.links ?? [],
      config: {
        linkMerge: config.linkMerge,
        colors: config.colors,
        valueOption: config.valueOption,
        itemStyle: config.itemStyle,
        labelStyle: config.labelStyle,
        lineStyle: config.lineStyle,
        hoverStyle: config.hoverStyle,
        centerX: config.centerX,
        centerY: config.centerY,
        radius: config.radius,
        dataWidth: config.dataWidth,
        startAngle: config.startAngle,
        gapAngle: config.gapAngle,
      },
    }),
    [node.width, node.height, node.chartData?.chordNodes, config.links, node.chartData?.categories, config],
  )

  useEffect(() => {
    hoveredRef.current = null
    setHovered(null)
    setTooltip(null)
  }, [node.id])

  useEffect(() => {
    const tr = config.transition
    const duration = Number(tr.duration) || 0
    if (!tr.enabled || duration <= 0) {
      setProgress(1)
      return
    }
    const frames = Number(tr.frames) || 0
    const easing = String(tr.easing || '')
    let raf = 0
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
    setProgress(0)
    const tick = (now: number) => {
      const raw = Math.min(1, Math.max(0, (now - start) / duration))
      const quantized = frames > 0 ? Math.min(1, Math.floor(raw * frames) / frames) : raw
      setProgress(Math.max(0, Math.min(1, applyLiquidEasing(easing, quantized))))
      if (raw < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [dataKey, config.transition])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = {
      kind: 'init',
      type: 'init',
      trigger: 'init',
      data: layout.nodes.map((item) => item.data),
      links: layout.edges.map((edge) => ({ source: edge.source, target: edge.target, value: edge.value })),
    }
    runNodeComponentEvent(node, payload, view)
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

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
    ctx.clearRect(0, 0, node.width, node.height)
    drawChordChart(ctx, node, layout, config, images, {
      progress: config.transition.enabled ? progress : 1,
      hovered,
    })
    ctx.restore()
  }, [node, layout, config, images, progress, hovered, S])

  const dispatch = (trigger: string, hit: ChordAnyHit, nativeEvent?: Event | null) => {
    let body: Record<string, unknown>
    if (hit.type === 'data') {
      const item = hit.node
      body = {
        kind: trigger,
        type: 'data',
        trigger,
        data: item.data,
        raw: item.data,
        item: item.data,
        index: item.dataIndex,
        dataIndex: item.dataIndex,
        seriesIndex: 0,
        seriesName: '',
        name: item.label,
        label: item.label,
        displayName: item.label,
        text: item.label,
        value: item.layout.value,
        ...(nativeEvent ? { nativeEvent } : {}),
      }
    } else {
      const edge = hit.edge
      const targetValue = edge.minValue !== undefined ? edge.minValue : edge.value
      body = {
        kind: trigger,
        type: 'edge',
        trigger,
        sourceData: edge.node1.data,
        sourceValue: edge.value,
        sourceName: edge.node1.label,
        targetData: edge.node2.data,
        targetValue,
        targetName: edge.node2.label,
        source: edge.source,
        target: edge.target,
        value: edge.value,
        isMergeEdge: edge.minValue !== undefined,
        index: edge.dataIndex,
        dataIndex: edge.dataIndex,
        seriesIndex: 0,
        ...(nativeEvent ? { nativeEvent } : {}),
      }
    }
    runNodeComponentEvent(node, body, view)
    onEvent?.(trigger, body)
  }

  const localPoint = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return {
      x: (event.clientX - rect.left) / S,
      y: (event.clientY - rect.top) / S,
    }
  }

  const buildTooltip = (hit: ChordAnyHit, x: number, y: number): ChordTooltipState | null => {
    if (!config.toolTipEnabled) return null
    let text = ''
    let info: Record<string, unknown>
    let dataArg: unknown
    if (hit.type === 'data') {
      text = formatChordDataTooltip(hit.node, config, node, view)
      info = { type: 'data', data: hit.node.data, name: hit.node.label, value: hit.node.layout.value }
      dataArg = hit.node.data
    } else {
      const edge: ChordEdgeLayout = hit.edge
      text = formatChordEdgeTooltip(edge, config, node, view)
      info = {
        type: 'edge',
        isMergeEdge: edge.minValue !== undefined,
        sourceData: edge.node1.data,
        sourceValue: edge.value,
        targetData: edge.node2.data,
        targetValue: edge.minValue !== undefined ? edge.minValue : edge.value,
      }
      dataArg = edge.node1.data
    }
    if (!text.trim()) return null
    const tooltipInfo = { ...info, text, toolTip: text, label: text }
    let size: { width?: number; height?: number } = {}
    if (config.getToolTipSize.trim()) {
      const raw = callListFunction(config.getToolTipSize, ['info', 'data', 'view'], [tooltipInfo, dataArg, view])
      size = resolveSize(raw)
    }
    let attrText = ''
    if (config.getToolTipAttr.trim()) {
      const attr = callListFunction(config.getToolTipAttr, ['info', 'data', 'view'], [tooltipInfo, dataArg, view])
      attrText = formatAttrText(attr)
    }
    return { x, y, text, ...size, attrText, image: config.toolTipImage.trim() || undefined }
  }

  const sameHit = (a: ChordAnyHit | null, b: ChordAnyHit | null) => {
    if (!a || !b) return a === b
    if (a.type !== b.type) return false
    if (a.type === 'data' && b.type === 'data') return a.node === b.node
    if (a.type === 'edge' && b.type === 'edge') return a.edge === b.edge
    return false
  }

  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const point = localPoint(event)
    const next = hitTestChord(layout, point.x, point.y, config)
    if (!sameHit(hoveredRef.current, next)) {
      if (hoveredRef.current) dispatch('leaveData', hoveredRef.current, event.nativeEvent)
      if (next) dispatch('enterData', next, event.nativeEvent)
      hoveredRef.current = next
      setHovered(next)
    }
    setTooltip(next ? buildTooltip(next, point.x, point.y) : null)
  }

  const handleLeave = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (hoveredRef.current) dispatch('leaveData', hoveredRef.current, event.nativeEvent)
    hoveredRef.current = null
    setHovered(null)
    setTooltip(null)
  }

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const point = localPoint(event)
    const hit = hitTestChord(layout, point.x, point.y, config)
    if (!hit) return
    dispatch(hit.type === 'data' ? 'clickData' : 'clickEdge', hit, event.nativeEvent)
  }

  const tooltipImage = tooltip?.image
    ? images[tooltip.image]?.src ??
      (/^(https?:|data:|blob:|\/|\.\/)/i.test(tooltip.image) ? tooltip.image : undefined)
    : undefined
  const cursor = hovered ? String(config.hoverStyle.cursor || 'pointer') : 'default'

  return (
    <div
      className={config.themeClass || undefined}
      data-theme-class={config.themeClass || undefined}
      style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}
    >
      <canvas
        ref={canvasRef}
        className={config.themeClass || undefined}
        data-theme-class={config.themeClass || undefined}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onClick={handleClick}
        style={{ width: node.width * S, height: node.height * S, display: 'block', cursor }}
      />
      {tooltip ? (
        <div
          style={{
            position: 'absolute',
            left: tooltip.x * S + 10,
            top: tooltip.y * S + 10,
            zIndex: 20,
            maxWidth: 260,
            width: tooltip.width ? tooltip.width * S : undefined,
            height: tooltip.height ? tooltip.height * S : undefined,
            padding: '4px 8px',
            borderRadius: 4,
            background: 'rgba(0,7,38,0.9)',
            color: '#ffffff',
            fontSize: 12 * S,
            pointerEvents: 'none',
            whiteSpace: 'pre-wrap',
          }}
        >
          {tooltipImage ? (
            <img src={tooltipImage} alt="" style={{ display: 'block', maxWidth: 120, maxHeight: 90, marginBottom: 4 }} />
          ) : null}
          {tooltip.text}
          {tooltip.attrText ? <div style={{ marginTop: 2, opacity: 0.85 }}>{tooltip.attrText}</div> : null}
        </div>
      ) : null}
    </div>
  )
}
