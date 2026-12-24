import type Konva from 'konva'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Rect, Shape } from 'react-konva'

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
import { applyChartThemeClass } from './chartCommon'
import { useAxisChartImages } from './useAxisChartImages'
import type { WidgetCanvasContext } from './widgets/types'

interface CanvasTooltipState {
  x: number
  y: number
  text: string
  width?: number
  height?: number
  attrText?: string
  image?: string
}

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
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

function drawCanvasTooltip(ctx: CanvasRenderingContext2D, tooltip: CanvasTooltipState, images: Record<string, HTMLImageElement | null>) {
  const pad = 6
  ctx.save()
  ctx.font = '12px sans-serif, Arial'
  const lines = [`${tooltip.text}`, ...(tooltip.attrText ? [tooltip.attrText] : [])]
  const textWidth = Math.max(...lines.flatMap((line) => line.split('\n').map((part) => ctx.measureText(part).width)), 0)
  const lineHeight = 16
  const lineCount = lines.reduce((sum, line) => sum + line.split('\n').length, 0)
  const image = tooltip.image ? images[tooltip.image] : null
  const imgW = image && image.naturalWidth > 0 ? Math.min(120, image.naturalWidth) : 0
  const imgH = image && image.naturalHeight > 0 ? Math.min(90, image.naturalHeight) : 0
  const boxWidth = tooltip.width || Math.max(textWidth + pad * 2, imgW + pad * 2, 80)
  const boxHeight = tooltip.height || Math.max(imgH + (imgH ? 4 : 0) + lineCount * lineHeight + pad * 2, 28)
  const x = tooltip.x + 8
  const y = tooltip.y + 8
  ctx.fillStyle = 'rgba(0,7,38,0.9)'
  ctx.fillRect(x, y, boxWidth, boxHeight)
  let cursorY = y + pad
  if (image && image.naturalWidth > 0) {
    ctx.drawImage(image, x + pad, cursorY, imgW, imgH)
    cursorY += imgH + 4
  }
  ctx.fillStyle = '#ffffff'
  for (const line of lines) {
    for (const part of line.split('\n')) {
      ctx.fillText(part, x + pad, cursorY + 12)
      cursorY += lineHeight
    }
  }
  ctx.restore()
  void textWidth
}

function AxisChartCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps, mode, updateNode } = ctx
  const images = useAxisChartImages(node)
  const config = useMemo(() => resolveAxisChartConfig(node.widgetConfig), [node.widgetConfig])
  const [livePatch, setLivePatch] = useState<Partial<AxisChartConfig>>({})
  const livePatchRef = useRef<Partial<AxisChartConfig>>({})
  const effectiveConfig = useMemo<AxisChartConfig>(() => ({ ...config, ...livePatch }), [config, livePatch])
  const layout = useMemo(() => resolveAxisLayout(effectiveConfig, Math.max(1, node.width), Math.max(1, node.height)), [effectiveConfig, node.width, node.height])
  const view = useMemo(() => ({ width: node.width, height: node.height, id: node.id, name: node.name }), [node.width, node.height, node.id, node.name])
  const [activeAxis, setActiveAxis] = useState<AxisKey | 'xy' | null>(null)
  const [dragUi, setDragUi] = useState<AxisDrawState>({})
  const [tooltip, setTooltip] = useState<CanvasTooltipState | null>(null)
  const dragRef = useRef<AxisDragSession | null>(null)
  const lastResultRef = useRef<AxisDrawResult | null>(null)
  const latestRef = useRef({ node, config, effectiveConfig, layout, view, images })
  latestRef.current = { node, config, effectiveConfig, layout, view, images }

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

  const worldPoint = (event: Konva.KonvaEventObject<MouseEvent | WheelEvent>): { x: number; y: number } | null => {
    const stage = event.target.getStage()
    const pointer = stage?.getPointerPosition()
    if (!pointer || !event.target) return null
    const transform = event.target.getAbsoluteTransform().copy()
    transform.invert()
    const local = transform.point(pointer)
    return { x: local.x, y: local.y }
  }

  const emitPatch = (patch: Partial<AxisChartConfig>) => {
    livePatchRef.current = { ...livePatchRef.current, ...patch }
    setLivePatch(livePatchRef.current)
    if (updateNode) {
      const current = latestRef.current.node
      updateNode(axisWidgetConfigPatch(current, livePatchRef.current))
    }
  }

  const buildTooltip = (entry: { label?: string; funInfo?: Record<string, unknown> }, point: { x: number; y: number }): CanvasTooltipState | null => {
    const current = latestRef.current
    const cfg = current.effectiveConfig
    if (!cfg.toolTipEnabled) return null
    const text = entry.label ?? 'axis'
    const info: Record<string, unknown> = {
      ...(entry.funInfo ?? {}),
      label: text,
      text,
      toolTip: text,
      data: current.node,
    }
    let size: { width?: number; height?: number } = {}
    if (cfg.getToolTipSize.trim()) {
      const raw = callAxisToolTipFunction(cfg.getToolTipSize, current.node, current.view, info)
      size = resolveToolTipSize(raw)
    }
    let attrText = ''
    if (cfg.getToolTipAttr.trim()) {
      const attr = callAxisToolTipFunction(cfg.getToolTipAttr, current.node, current.view, info)
      attrText = formatAttrText(attr)
    }
    return { x: point.x, y: point.y, text, ...size, attrText, image: cfg.toolTipImage.trim() || undefined }
  }

  const handleOverlayMouseMove = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    const point = worldPoint(event)
    if (!point) return
    const current = latestRef.current
    const session = dragRef.current
    if (session) {
      const runtime = createAxisRuntime(current.node, current.effectiveConfig, current.view, current.layout)
      const { state, patch } = updateAxisDrag(session, current.effectiveConfig, current.layout, runtime, point)
      if (patch) {
        livePatchRef.current = { ...livePatchRef.current, ...patch }
        setLivePatch(livePatchRef.current)
      }
      setDragUi(state)
      setActiveAxis(session.axis)
      setTooltip(null)
      const container = event.target.getStage()?.container()
      if (container) container.style.cursor = session.mode === 'pan' ? 'grabbing' : session.axis === 'x' ? 'ew-resize' : session.axis === 'y' ? 'ns-resize' : 'zoom-in'
      return
    }
    const hit = resolveAxisHit(current.layout, current.effectiveConfig, point.x, point.y)
    setActiveAxis(hit)
    const cursor = hit === 'x' ? 'ew-resize' : hit === 'y' ? 'ns-resize' : ''
    const container = event.target.getStage()?.container()
    if (container) container.style.cursor = cursor
    if (hit === 'xy' && current.effectiveConfig.toolTipEnabled) {
      const result = lastResultRef.current
      const entry = result ? resolveAxisRectForHitTest(result, point.x, point.y) : null
      setTooltip(entry ? buildTooltip(entry, point) : null)
    } else {
      setTooltip(null)
    }
  }

  const finishCanvasDrag = (event: Konva.KonvaEventObject<MouseEvent>) => {
    const session = dragRef.current
    if (!session) return
    const point = worldPoint(event)
    const current = latestRef.current
    dragRef.current = null
    if (point) {
      const patch = endAxisDrag(current.node, session, current.effectiveConfig, current.layout, point, current.view)
      if (patch) emitPatch(patch)
      else if (Object.keys(livePatchRef.current).length > 0 && updateNode) {
        updateNode(axisWidgetConfigPatch(current.node, livePatchRef.current))
      }
    }
    setDragUi({})
    setActiveAxis(null)
    setTooltip(null)
    const container = event.target.getStage()?.container()
    if (container) container.style.cursor = ''
  }

  const handleOverlayMouseDown = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    const point = worldPoint(event)
    if (!point) return
    const current = latestRef.current
    const native = event.evt
    const hit = resolveAxisHit(current.layout, current.effectiveConfig, point.x, point.y)
    const session = startAxisDrag(current.effectiveConfig, current.layout, hit, point, native.button)
    if (!session) return
    native.preventDefault()
    native.stopPropagation()
    event.cancelBubble = true
    dragRef.current = session
    setActiveAxis(session.axis)
    setTooltip(null)
    setDragUi(
      session.mode === 'box'
        ? { dataZoomRect: session.dataZoomRect, isValidDataZoom: false, isResizeDataZoom: false }
        : {},
    )
    const container = event.target.getStage()?.container()
    if (container) container.style.cursor = session.mode === 'pan' ? 'grabbing' : session.axis === 'x' ? 'ew-resize' : session.axis === 'y' ? 'ns-resize' : 'zoom-in'
  }

  const handleOverlayLeave = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    if (dragRef.current) {
      finishCanvasDrag(event)
      return
    }
    setActiveAxis(null)
    setTooltip(null)
    const container = event.target.getStage()?.container()
    if (container) container.style.cursor = ''
  }

  const handleOverlayWheel = (event: Konva.KonvaEventObject<WheelEvent>) => {
    if (mode !== 'preview') return
    const point = worldPoint(event)
    if (!point) return
    const current = latestRef.current
    const hit = resolveAxisHit(current.layout, current.effectiveConfig, point.x, point.y)
    const patch = axisWheelPatch(current.node, current.effectiveConfig, current.layout, hit, point, event.evt.deltaY)
    if (!patch) return
    event.evt.preventDefault()
    event.evt.stopPropagation()
    emitPatch(patch)
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        fill="rgba(0,0,0,0.001)"
        listening
        onMouseMove={handleOverlayMouseMove}
        onMouseDown={handleOverlayMouseDown}
        onMouseUp={finishCanvasDrag}
        onMouseLeave={handleOverlayLeave}
        onWheel={handleOverlayWheel}
        onContextMenu={(event) => {
          if (mode !== 'preview') return
          event.evt.preventDefault()
          event.cancelBubble = true
        }}
        onClick={(e) => {
          const handler = commonProps.onClick as ((evt: unknown) => void) | undefined
          if (handler) handler(e)
        }}
      />
      <Shape
        x={0}
        y={0}
        width={w}
        height={h}
        listening={false}
        sceneFunc={(shapeCtx) => {
          const g = rawCtx(shapeCtx)
          g.save()
          applyChartThemeClass(g.canvas, effectiveConfig.themeClass)
          g.clearRect(0, 0, w, h)
          const result = drawAxisChart(
            g,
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
          if (tooltip && mode === 'preview') drawCanvasTooltip(g, tooltip, images)
          g.restore()
        }}
      />
    </Group>
  )
}

export function AxisChartCanvas2D(ctx: WidgetCanvasContext) {
  return <AxisChartCanvas ctx={ctx} />
}

export type { AxisRect }
