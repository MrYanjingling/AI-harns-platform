import type Konva from 'konva'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Rect, Shape } from 'react-konva'

import { applyChartThemeClass } from './chartCommon'
import { runNodeComponentEvent } from './component-event'
import { applyLiquidEasing } from './liquidStyle'
import { callListFunction } from './listStyle'
import { useWordCloudImages } from './useWordCloudImages'
import type { WidgetCanvasContext } from './widgets/types'
import {
  drawWordCloud,
  hitTestWordCloud,
  resolveWordCloudLayout,
  type WordCloudLayoutItem,
} from './wordCloudDraw'
import { resolveWordCloudConfig } from './wordCloudStyle'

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

function drawCanvasTooltip(ctx: CanvasRenderingContext2D, tooltip: CanvasTooltipState, images: Record<string, HTMLImageElement | null>) {
  const pad = 6
  ctx.save()
  ctx.font = '12px sans-serif, Arial'
  const lines = [tooltip.text, ...(tooltip.attrText ? [tooltip.attrText] : [])]
  const lineHeight = 16
  const lineCount = lines.reduce((sum, line) => sum + line.split('\n').length, 0)
  const image = tooltip.image ? images[tooltip.image] : null
  const imgW = image && image.naturalWidth > 0 ? Math.min(120, image.naturalWidth) : 0
  const imgH = image && image.naturalHeight > 0 ? Math.min(90, image.naturalHeight) : 0
  const textWidth = Math.max(...lines.flatMap((line) => line.split('\n').map((part) => ctx.measureText(part).width)), 0)
  const boxWidth = tooltip.width || Math.max(textWidth + pad * 2, imgW + pad * 2, 80)
  const boxHeight = tooltip.height || Math.max(imgH + (imgH ? 4 : 0) + lineCount * lineHeight + pad * 2, 28)
  const x = tooltip.x + 10
  const y = tooltip.y + 10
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
}

function WordCloudCanvas({ ctx }: { ctx: WidgetCanvasContext }) {
  const { node, w, h, commonProps, mode } = ctx
  const hoveredKeyRef = useRef<string | null>(null)
  const hoverProgressRef = useRef(0)
  const initFiredRef = useRef<string | null>(null)
  const config = useMemo(() => resolveWordCloudConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const layout = useMemo(
    () => resolveWordCloudLayout(node, config),
    [node.id, node.width, node.height, node.chartData?.wordCloudItems, node.chartData?.pieItems, config],
  )
  const images = useWordCloudImages(node)
  const view = useMemo(
    () => ({ width: node.width, height: node.height, id: node.id, name: node.name }),
    [node.width, node.height, node.id, node.name],
  )
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [hoverProgress, setHoverProgress] = useState(0)
  const [progress, setProgress] = useState(1)
  const [tooltip, setTooltip] = useState<CanvasTooltipState | null>(null)
  const latestRef = useRef({ node, layout, config, images, view })
  latestRef.current = { node, layout, config, images, view }

  useEffect(() => {
    hoveredKeyRef.current = null
    hoverProgressRef.current = 0
    setHoveredKey(null)
    setHoverProgress(0)
    setTooltip(null)
  }, [node.id])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = {
      kind: 'init',
      type: 'init',
      trigger: 'init',
      data: layout.wordItemList.map((word) => word.data),
    }
    runNodeComponentEvent(node, payload, view)
    ctx.onNodeEvent?.(node.id, 'init' as any, payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const tr = config.transition
  useEffect(() => {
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
  }, [node.id, node.width, node.height, node.chartData?.wordCloudItems, node.chartData?.pieItems, config.colors, config.font, config.shapeType, config.rotateRatio, config.minRotation, config.maxRotation, config.minFontSize, config.maxFontSize, config.zoomToFit, config.randomSeedEnabled, config.randomSeed, config.valueOption, config.isVisible, config.getLabelColor, tr])

  useEffect(() => {
    const target = hoveredKey && config.hoverStyle.enabled ? 1 : 0
    const duration = Number(tr.duration) || 0
    if (!tr.enabled || duration <= 0) {
      hoverProgressRef.current = target
      setHoverProgress(target)
      return
    }
    const frames = Number(tr.frames) || 0
    const easing = String(tr.easing || '')
    const from = hoverProgressRef.current
    let raf = 0
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const tick = (now: number) => {
      const raw = Math.min(1, Math.max(0, (now - start) / duration))
      const quantized = frames > 0 ? Math.min(1, Math.floor(raw * frames) / frames) : raw
      const eased = applyLiquidEasing(easing, quantized)
      const next = from + (target - from) * eased
      hoverProgressRef.current = next
      setHoverProgress(next)
      if (raw < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [hoveredKey, tr, config.hoverStyle.enabled])

  const dispatch = (trigger: string, word: WordCloudLayoutItem, nativeEvent?: Event | null) => {
    const current = latestRef.current
    const item = word.data
    const body: Record<string, unknown> = {
      kind: trigger,
      type: trigger,
      trigger,
      data: item,
      raw: item,
      item,
      index: word.dataIndex,
      dataIndex: word.dataIndex,
      seriesIndex: 0,
      seriesName: '',
      name: word.text,
      displayName: word.text,
      text: word.text,
      value: word.weight,
      weight: word.weight,
      color: word.color,
      tag: item.tag,
      toolTip: item.toolTip,
      ...(nativeEvent ? { nativeEvent } : {}),
    }
    runNodeComponentEvent(current.node, body, current.view)
    ctx.onNodeEvent?.(current.node.id, trigger as any, body)
  }

  const buildTooltip = (word: WordCloudLayoutItem, x: number, y: number): CanvasTooltipState | null => {
    const current = latestRef.current
    const cfg = current.config
    if (!cfg.toolTipEnabled) return null
    const text = String(word.data.toolTip ?? '').trim()
    if (!text) return null
    const info = { data: word.data, text: word.text, toolTip: text, label: text }
    let size: { width?: number; height?: number } = {}
    if (cfg.getToolTipSize.trim()) {
      const raw = callListFunction(cfg.getToolTipSize, ['info', 'data', 'view'], [info, word.data, current.view])
      size = resolveSize(raw)
    }
    let attrText = ''
    if (cfg.getToolTipAttr.trim()) {
      const attr = callListFunction(cfg.getToolTipAttr, ['info', 'data', 'view'], [info, word.data, current.view])
      attrText = formatAttrText(attr)
    }
    return { x, y, text, ...size, attrText, image: cfg.toolTipImage.trim() || undefined }
  }

  const pointFromEvent = (event: Konva.KonvaEventObject<MouseEvent>): { x: number; y: number } | null => {
    const stage = event.target.getStage()
    const pointer = stage?.getPointerPosition()
    if (!pointer || !event.target) return null
    const transform = event.target.getAbsoluteTransform().copy()
    transform.invert()
    const local = transform.point(pointer)
    return { x: local.x, y: local.y }
  }

  const handleMove = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    const point = pointFromEvent(event)
    if (!point) return
    const current = latestRef.current
    const word = hitTestWordCloud(current.layout, point.x, point.y)
    const nextKey = word?.key ?? null
    if (nextKey !== hoveredKeyRef.current) {
      const prevKey = hoveredKeyRef.current
      if (prevKey) {
        const prev = current.layout.wordMap.get(prevKey)
        if (prev) dispatch('leaveData', prev, event.evt)
      }
      if (word) dispatch('enterData', word, event.evt)
      hoveredKeyRef.current = nextKey
      setHoveredKey(nextKey)
    }
    if (word) setTooltip(buildTooltip(word, point.x, point.y))
    else setTooltip(null)
    const container = event.target.getStage()?.container()
    if (container) {
      container.style.cursor = word && current.config.hoverStyle.enabled
        ? String(current.config.hoverStyle.cursor || 'pointer')
        : ''
    }
  }

  const handleLeave = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    const current = latestRef.current
    const prevKey = hoveredKeyRef.current
    if (prevKey) {
      const prev = current.layout.wordMap.get(prevKey)
      if (prev) dispatch('leaveData', prev, event.evt)
    }
    hoveredKeyRef.current = null
    setHoveredKey(null)
    setTooltip(null)
    const container = event.target.getStage()?.container()
    if (container) container.style.cursor = ''
  }

  const handleClick = (event: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview') return
    const current = latestRef.current
    if (!current.config.hoverStyle.enabled) return
    const point = pointFromEvent(event)
    if (!point) return
    const word = hitTestWordCloud(current.layout, point.x, point.y)
    if (!word) return
    dispatch('clickData', word, event.evt)
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        fill="rgba(0,0,0,0.001)"
        listening
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onClick={(e) => {
          handleClick(e)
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
          applyChartThemeClass(g.canvas, config.themeClass)
          g.clearRect(0, 0, w, h)
          drawWordCloud(g, node, layout, config, images, {
            hoveredKey,
            progress,
            hoverProgress: config.transition.enabled ? hoverProgress : hoveredKey ? 1 : 0,
          })
          if (tooltip && mode === 'preview') drawCanvasTooltip(g, tooltip, images)
          g.restore()
        }}
      />
    </Group>
  )
}

export function WordCloudCanvas2D(ctx: WidgetCanvasContext) {
  return <WordCloudCanvas ctx={ctx} />
}
