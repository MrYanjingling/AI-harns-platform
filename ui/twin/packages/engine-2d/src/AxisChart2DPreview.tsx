import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent, type WheelEvent as ReactWheelEvent } from 'react'

import {
  callAxisToolTipFunction,
  createAxisRuntime,
  drawAxisChart,
  resolveAxisHit,
  resolveAxisLayout,
  resolveAxisRectForHitTest,
  resolveToolTipSize,
  type AxisDrawResult,
  type AxisDrawState,
  type AxisRect,
} from './axisChartDraw'
import {
  axisWidgetConfigPatch,
  axisWheelPatch,
  endAxisDrag,
  startAxisDrag,
  updateAxisDrag,
  type AxisDragSession,
} from './axisChartInteraction'
import { asAxisRecord, resolveAxisChartConfig, type AxisChartConfig, type AxisKey } from './axisChartStyle'
import { useAxisChartImages } from './useAxisChartImages'

interface AxisTooltipState {
  x: number
  y: number
  text: string
  width?: number
  height?: number
  attrText?: string
  image?: string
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

function AxisChart2DPreview({
  node,
  scale = 1,
  onUpdateNode,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void
}) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const dragRef = useRef<AxisDragSession | null>(null)
  const lastResultRef = useRef<AxisDrawResult | null>(null)
  const livePatchRef = useRef<Partial<AxisChartConfig>>({})

  const config = useMemo(() => resolveAxisChartConfig(node.widgetConfig), [node.widgetConfig])
  const images = useAxisChartImages(node)
  const [livePatch, setLivePatch] = useState<Partial<AxisChartConfig>>({})
  const [activeAxis, setActiveAxis] = useState<AxisKey | 'xy' | null>(null)
  const [dragUi, setDragUi] = useState<AxisDrawState>({})
  const [cursor, setCursor] = useState('default')
  const [tooltip, setTooltip] = useState<AxisTooltipState | null>(null)

  const effectiveConfig = useMemo<AxisChartConfig>(() => ({ ...config, ...livePatch }), [config, livePatch])
  const layout = useMemo(() => resolveAxisLayout(effectiveConfig, Math.max(1, node.width), Math.max(1, node.height)), [effectiveConfig, node.width, node.height])
  const view = useMemo(() => ({ width: node.width, height: node.height, id: node.id, name: node.name }), [node.width, node.height, node.id, node.name])

  useEffect(() => {
    dragRef.current = null
    livePatchRef.current = {}
    setLivePatch({})
    setActiveAxis(null)
    setDragUi({})
    setTooltip(null)
  }, [node.id])

  useEffect(() => {
    const raw = asAxisRecord(asAxisRecord(node.widgetConfig).chartAxisConfig)
    setLivePatch((prev) => {
      const keys = Object.keys(prev)
      if (keys.length === 0) return prev
      if (keys.every((key) => raw[key] === (prev as Record<string, unknown>)[key])) {
        livePatchRef.current = {}
        return {}
      }
      return prev
    })
  }, [node.widgetConfig])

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
    const result = drawAxisChart(
      ctx,
      node,
      images,
      {
        activeAxis: dragRef.current ? dragRef.current.axis : activeAxis,
        dataZoomRect: dragUi.dataZoomRect,
        isValidDataZoom: dragUi.isValidDataZoom,
        isResizeDataZoom: dragUi.isResizeDataZoom,
      },
      effectiveConfig,
    )
    lastResultRef.current = result
    ctx.restore()
  }, [node, images, effectiveConfig, activeAxis, dragUi, S, dragRef.current?.axis, view])

  const localPoint = (event: { clientX: number; clientY: number }, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect()
    return {
      x: (event.clientX - rect.left) / S,
      y: (event.clientY - rect.top) / S,
    }
  }

  const buildTooltip = (entry: { label?: string; funInfo?: Record<string, unknown> }, point: { x: number; y: number }): AxisTooltipState | null => {
    if (!effectiveConfig.toolTipEnabled) return null
    const text = entry.label ?? 'axis'
    const funInfo = entry.funInfo ?? {}
    const info: Record<string, unknown> = {
      ...funInfo,
      label: text,
      text,
      toolTip: text,
      data: node,
    }
    let size: { width?: number; height?: number } = {}
    if (effectiveConfig.getToolTipSize.trim()) {
      const raw = callAxisToolTipFunction(effectiveConfig.getToolTipSize, node, view, info)
      size = resolveToolTipSize(raw)
    }
    let attrText = ''
    if (effectiveConfig.getToolTipAttr.trim()) {
      const attr = callAxisToolTipFunction(effectiveConfig.getToolTipAttr, node, view, info)
      attrText = formatAttrText(attr)
    }
    const image = effectiveConfig.toolTipImage.trim() || undefined
    return { x: point.x, y: point.y, text, ...size, attrText, image }
  }

  const applyLivePatch = (patch: Partial<AxisChartConfig>) => {
    livePatchRef.current = { ...livePatchRef.current, ...patch }
    setLivePatch(livePatchRef.current)
  }

  const emitPatch = (patch: Partial<AxisChartConfig>) => {
    applyLivePatch(patch)
    if (onUpdateNode) {
      onUpdateNode(node.id, axisWidgetConfigPatch(node, livePatchRef.current))
    }
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget
    const point = localPoint(event, canvas)
    const hit = resolveAxisHit(layout, effectiveConfig, point.x, point.y)
    const session = startAxisDrag(effectiveConfig, layout, hit, point, event.button)
    if (!session) return
    event.preventDefault()
    event.stopPropagation()
    dragRef.current = session
    try {
      canvas.setPointerCapture(event.pointerId)
    } catch {
      // ignore pointer capture errors
    }
    setTooltip(null)
    setActiveAxis(session.axis)
    setDragUi(
      session.mode === 'box'
        ? {
            dataZoomRect: session.dataZoomRect,
            isValidDataZoom: false,
            isResizeDataZoom: false,
          }
        : {},
    )
    setCursor(session.mode === 'pan' ? 'grabbing' : session.axis === 'x' ? 'ew-resize' : session.axis === 'y' ? 'ns-resize' : 'zoom-in')
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget
    const point = localPoint(event, canvas)
    const session = dragRef.current
    if (session) {
      event.preventDefault()
      event.stopPropagation()
      const runtime = createAxisRuntime(node, effectiveConfig, view, layout)
      const { state, patch } = updateAxisDrag(session, effectiveConfig, layout, runtime, point)
      if (patch) applyLivePatch(patch)
      setDragUi(state)
      setActiveAxis(session.axis)
      setCursor(session.mode === 'pan' ? 'grabbing' : session.axis === 'x' ? 'ew-resize' : session.axis === 'y' ? 'ns-resize' : 'zoom-in')
      setTooltip(null)
      return
    }
    const hit = resolveAxisHit(layout, effectiveConfig, point.x, point.y)
    setActiveAxis(hit)
    setCursor(hit === 'x' ? 'ew-resize' : hit === 'y' ? 'ns-resize' : 'default')
    if (hit === 'xy' && effectiveConfig.toolTipEnabled) {
      const result = lastResultRef.current
      const entry = result ? resolveAxisRectForHitTest(result, point.x, point.y) : null
      if (entry) {
        setTooltip(buildTooltip(entry, point))
        return
      }
    }
    setTooltip(null)
  }

  const finishDrag = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const session = dragRef.current
    if (!session) return
    const canvas = event.currentTarget
    const point = localPoint(event, canvas)
    const patch = endAxisDrag(node, session, effectiveConfig, layout, point, view)
    dragRef.current = null
    try {
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    } catch {
      // ignore pointer capture errors
    }
    setDragUi({})
    setActiveAxis(null)
    setTooltip(null)
    setCursor('default')
    if (patch || Object.keys(livePatchRef.current).length > 0) {
      if (patch) emitPatch(patch)
      else if (onUpdateNode) onUpdateNode(node.id, axisWidgetConfigPatch(node, livePatchRef.current))
    }
  }

  const handleWheel = (event: ReactWheelEvent<HTMLCanvasElement>) => {
    const canvas = event.currentTarget
    const point = localPoint(event, canvas)
    const hit = resolveAxisHit(layout, effectiveConfig, point.x, point.y)
    const patch = axisWheelPatch(node, effectiveConfig, layout, hit, point, event.deltaY)
    if (!patch) return
    event.preventDefault()
    event.stopPropagation()
    emitPatch(patch)
  }

  const handleLeave = () => {
    if (dragRef.current) return
    setActiveAxis(null)
    setTooltip(null)
    setCursor('default')
  }

  const tooltipImage = tooltip?.image
    ? images[tooltip.image]?.src ?? tooltip.image
    : undefined

  return (
    <div
      className={effectiveConfig.themeClass || undefined}
      data-theme-class={effectiveConfig.themeClass || undefined}
      style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}
    >
      <canvas
        ref={canvasRef}
        className={effectiveConfig.themeClass || undefined}
        data-theme-class={effectiveConfig.themeClass || undefined}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onPointerLeave={handleLeave}
        onWheel={handleWheel}
        onContextMenu={(event) => {
          event.preventDefault()
          event.stopPropagation()
        }}
        style={{
          width: node.width * S,
          height: node.height * S,
          display: 'block',
          cursor,
          touchAction: 'none',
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

export { AxisChart2DPreview }
export function AxisChartPreview({ node, scale = 1, onUpdateNode, onEvent }: { node: Node2D; scale?: number; onUpdateNode?: (id: string, patch: Partial<Node2D>) => void; onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void }) {
  return <AxisChart2DPreview node={node} scale={scale} onUpdateNode={onUpdateNode} onEvent={onEvent} />
}

export type { AxisRect }
