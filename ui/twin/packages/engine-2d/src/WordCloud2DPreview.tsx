import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { runNodeComponentEvent } from './component-event'
import { applyLiquidEasing } from './liquidStyle'
import { callListFunction } from './listStyle'
import { useWordCloudImages } from './useWordCloudImages'
import {
  drawWordCloud,
  hitTestWordCloud,
  resolveWordCloudLayout,
  type WordCloudLayoutItem,
} from './wordCloudDraw'
import { resolveWordCloudConfig } from './wordCloudStyle'

interface WordCloudTooltipState {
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

export function WordCloud2DPreview({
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
  const [tooltip, setTooltip] = useState<WordCloudTooltipState | null>(null)
  const dataKey = useMemo(
    () => JSON.stringify({
      w: node.width,
      h: node.height,
      items: node.chartData?.wordCloudItems ?? node.chartData?.pieItems ?? [],
      config: {
        colors: config.colors,
        font: config.font,
        shapeType: config.shapeType,
        rotateRatio: config.rotateRatio,
        minRotation: config.minRotation,
        maxRotation: config.maxRotation,
        minFontSize: config.minFontSize,
        maxFontSize: config.maxFontSize,
        zoomToFit: config.zoomToFit,
        randomSeedEnabled: config.randomSeedEnabled,
        randomSeed: config.randomSeed,
        valueOption: config.valueOption,
        isVisible: config.isVisible,
        getLabelColor: config.getLabelColor,
      },
    }),
    [node.width, node.height, node.chartData?.wordCloudItems, node.chartData?.pieItems, config],
  )

  useEffect(() => {
    hoveredKeyRef.current = null
    hoverProgressRef.current = 0
    setHoveredKey(null)
    setHoverProgress(0)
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
    const tr = config.transition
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
  }, [hoveredKey, config.transition, config.hoverStyle.enabled])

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
    drawWordCloud(ctx, node, layout, config, images, {
      hoveredKey,
      progress,
      hoverProgress: config.transition.enabled ? hoverProgress : hoveredKey ? 1 : 0,
    })
    ctx.restore()
  }, [node, layout, config, images, hoveredKey, progress, hoverProgress, S])

  const dispatch = (trigger: string, word: WordCloudLayoutItem, nativeEvent?: Event | null) => {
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

  const buildTooltip = (word: WordCloudLayoutItem, x: number, y: number): WordCloudTooltipState | null => {
    if (!config.toolTipEnabled) return null
    const text = String(word.data.toolTip ?? '').trim()
    if (!text) return null
    const info = { data: word.data, text: word.text, toolTip: text, label: text }
    let size: { width?: number; height?: number } = {}
    if (config.getToolTipSize.trim()) {
      const raw = callListFunction(config.getToolTipSize, ['info', 'data', 'view'], [info, word.data, view])
      size = resolveSize(raw)
    }
    let attrText = ''
    if (config.getToolTipAttr.trim()) {
      const attr = callListFunction(config.getToolTipAttr, ['info', 'data', 'view'], [info, word.data, view])
      attrText = formatAttrText(attr)
    }
    const image = config.toolTipImage.trim() || undefined
    return { x, y, text, ...size, attrText, image }
  }

  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const point = localPoint(event)
    const word = hitTestWordCloud(layout, point.x, point.y)
    const nextKey = word?.key ?? null
    if (nextKey !== hoveredKeyRef.current) {
      const prevKey = hoveredKeyRef.current
      if (prevKey) {
        const prev = layout.wordMap.get(prevKey)
        if (prev) dispatch('leaveData', prev, event.nativeEvent)
      }
      if (word) dispatch('enterData', word, event.nativeEvent)
      hoveredKeyRef.current = nextKey
      setHoveredKey(nextKey)
    }
    if (word) setTooltip(buildTooltip(word, point.x, point.y))
    else setTooltip(null)
  }

  const handleLeave = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const prevKey = hoveredKeyRef.current
    if (prevKey) {
      const prev = layout.wordMap.get(prevKey)
      if (prev) dispatch('leaveData', prev, event.nativeEvent)
    }
    hoveredKeyRef.current = null
    setHoveredKey(null)
    setTooltip(null)
  }

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (!config.hoverStyle.enabled) return
    const point = localPoint(event)
    const word = hitTestWordCloud(layout, point.x, point.y)
    if (!word) return
    dispatch('clickData', word, event.nativeEvent)
  }

  const tooltipImage = tooltip?.image
    ? images[tooltip.image]?.src ??
      (/^(https?:|data:|blob:|\/|\.\/)/i.test(tooltip.image) ? tooltip.image : undefined)
    : undefined
  const cursor = hoveredKey && config.hoverStyle.enabled ? String(config.hoverStyle.cursor || 'pointer') : 'default'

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

export default WordCloud2DPreview
