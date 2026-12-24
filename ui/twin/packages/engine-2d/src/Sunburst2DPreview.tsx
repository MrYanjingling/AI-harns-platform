import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { runNodeComponentEvent } from './component-event'
import { callListFunction } from './listStyle'
import { drawSunburst } from './sunburstDraw'
import {
  findSunburstArcAt,
  getSunburstItems,
  getSunburstLabel,
  resolveSunburstConfig,
  resolveSunburstLayout,
  type SunburstArc,
  type SunburstItemData,
} from './sunburstStyle'
import { useSunburstImages } from './useSunburstImages'

function applyEasing(progress: number, easing: string): number {
  const t = Math.max(0, Math.min(1, progress))
  switch (easing) {
    case 'easeIn': return t * t
    case 'easeOut': return 1 - (1 - t) * (1 - t)
    case 'easeBoth': return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    case 'easeInStrong': return t * t * t * t
    case 'easeOutStrong': return 1 - Math.pow(1 - t, 4)
    case 'easeBothStrong': return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2
    case 'backIn': return t === 0 ? 0 : 2.70158 * t * t * t - 1.70158 * t * t
    case 'backOut': return 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2)
    case 'backBoth': {
      const c2 = 1.70158 * 1.525
      return t < 0.5 ? (Math.pow(2 * t, 2) * ((c2 + 1) * 2 * t - c2)) / 2 : (Math.pow(2 * t - 2, 2) * ((c2 + 1) * (t * 2 - 2) + c2) + 2) / 2
    }
    case 'bounceOut': {
      const n1 = 7.5625
      const d1 = 2.75
      if (t < 1 / d1) return n1 * t * t
      if (t < 2 / d1) { const x = t - 1.5 / d1; return n1 * x * x + 0.75 }
      if (t < 2.5 / d1) { const x = t - 2.25 / d1; return n1 * x * x + 0.9375 }
      const x = t - 2.625 / d1
      return n1 * x * x + 0.984375
    }
    case 'bounceIn': return 1 - applyEasing(1 - t, 'bounceOut')
    case 'bounceBoth': return t < 0.5 ? (1 - applyEasing(1 - 2 * t, 'bounceOut')) / 2 : (1 + applyEasing(2 * t - 1, 'bounceOut')) / 2
    case 'elasticIn': return t === 0 || t === 1 ? t : -Math.pow(2, 10 * t - 10) * Math.sin((t * 10 - 10.75) * ((2 * Math.PI) / 3))
    case 'elasticOut': return t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1
    case 'elasticBoth': return t === 0 || t === 1 ? t : t < 0.5 ? -(Math.pow(2, 20 * t - 10) * Math.sin((20 * t - 11.125) * ((2 * Math.PI) / 4.5))) / 2 : (Math.pow(2, -20 * t + 10) * Math.sin((20 * t - 11.125) * ((2 * Math.PI) / 4.5))) / 2 + 1
    default: return t
  }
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

function findSunburstItem(items: SunburstItemData[], id: string | null | undefined): SunburstItemData | null {
  if (!id) return null
  for (const item of items) {
    if (item.id === id) return item
    const child = findSunburstItem(item.children, id)
    if (child) return child
  }
  return null
}

function formatTooltip(node: Node2D, arc: SunburstArc, config: ReturnType<typeof resolveSunburstConfig>): { text: string; width?: number; height?: number; attrText?: string } {
  const name = getSunburstLabel(arc.item)
  const percent = `${(arc.percent * 100).toFixed(2)}%`
  const dataArg = arc.item.raw
  let info: Record<string, unknown> = { name, value: arc.value, percent: arc.percent, data: dataArg, item: arc.item }
  let attrText = ''
  if (config.getToolTipAttr.trim()) {
    const attr = callListFunction(config.getToolTipAttr, ['info', 'data', 'view'], [info, dataArg, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (attr && typeof attr === 'object' && !Array.isArray(attr)) {
      info = { ...info, ...(attr as Record<string, unknown>) }
      attrText = formatAttrText(attr)
    } else if (typeof attr === 'string' && attr.trim()) {
      info = { ...info, text: attr }
      attrText = attr
    } else if (attr !== undefined && attr !== null) {
      attrText = formatAttrText(attr)
    }
  }
  let text = config.toolTipFormatter
    ? config.toolTipFormatter.replace(/\{a\}/g, name).replace(/\{b\}/g, String(arc.value)).replace(/\{c\}/g, percent).replace(/\{percent\}/g, percent).replace(/\{value\}/g, String(arc.value)).replace(/\{name\}/g, name)
    : `${name}: ${arc.value}`
  if (config.getToolTipFormatter.trim()) {
    const custom = callListFunction(config.getToolTipFormatter, ['info', 'data', 'view'], [info, dataArg, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  let width: number | undefined
  let height: number | undefined
  if (config.getToolTipSize.trim()) {
    const size = callListFunction(config.getToolTipSize, ['info', 'data', 'view'], [info, dataArg, { width: node.width, height: node.height, id: node.id, name: node.name }])
    if (Array.isArray(size)) {
      width = Number(size[0]) || undefined
      height = Number(size[1]) || undefined
    } else if (size && typeof size === 'object') {
      const r = size as Record<string, unknown>
      width = Number(r.width ?? r.w) || undefined
      height = Number(r.height ?? r.h) || undefined
    }
  }
  return { text, width, height, attrText }
}

export function Sunburst2DPreview({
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
  const images = useSunburstImages(node)
  const config = useMemo(() => resolveSunburstConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const items = useMemo(() => getSunburstItems(node, config), [node, config])
  const [currentRootId, setCurrentRootId] = useState<string | null>(null)
  useEffect(() => { setCurrentRootId(null) }, [node.id])
  useEffect(() => {
    if (currentRootId && !findSunburstItem(items, currentRootId)) setCurrentRootId(null)
  }, [items, currentRootId])
  const layout = useMemo(() => resolveSunburstLayout(node, config, items, currentRootId), [node, config, items, currentRootId])
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string; width?: number; height?: number; attrText?: string } | null>(null)
  const [progress, setProgress] = useState(1)
  const initFiredRef = useRef<string | null>(null)
  const transitionKey = `${node.id}:${node.width}:${node.height}:${JSON.stringify(node.chartData ?? {})}:${currentRootId ?? ''}`
  const transitionKeyRef = useRef(transitionKey)

  useEffect(() => {
    if (transitionKeyRef.current === transitionKey) return
    transitionKeyRef.current = transitionKey
    const duration = config.transition.enabled === false ? 0 : Math.max(0, Number(config.transition.duration) || 0)
    if (duration <= 0) { setProgress(1); return }
    let raf = 0
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
    setProgress(0)
    const tick = () => {
      const elapsed = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - start
      const raw = Math.min(1, elapsed / duration)
      const frames = Math.max(0, Math.floor(Number(config.transition.frames) || 0))
      const eased = applyEasing(raw, String(config.transition.easing || ''))
      setProgress(frames > 0 ? Math.round(eased * frames) / frames : eased)
      if (raw < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [transitionKey])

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
    drawSunburst(ctx, node, images, { currentRootId, hoveredId, progress })
    ctx.restore()
  }, [node, config, images, layout, currentRootId, hoveredId, progress, S])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = {
      kind: 'init',
      type: 'init',
      items: items.map((it) => ({ id: it.id, name: it.name, value: it.value, depth: it.depth, data: it.raw })),
      datas: layout.arcs.map((arc) => ({ name: getSunburstLabel(arc.item), value: arc.value, percent: arc.percent, depth: arc.depth, data: arc.item.raw })),
      value: layout.total,
    }
    runNodeComponentEvent(node, payload, { width: node.width, height: node.height, id: node.id, name: node.name })
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const coords = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    return { x: (event.clientX - rect.left) / S, y: (event.clientY - rect.top) / S }
  }
  const dispatch = (trigger: string, arc: SunburstArc | null, extra: Record<string, unknown> = {}) => {
    const payload: Record<string, unknown> = {
      kind: trigger,
      type: trigger,
      trigger,
      item: arc?.item ?? null,
      data: arc?.item.raw ?? null,
      raw: arc?.item.raw ?? null,
      index: arc?.item.index,
      dataIndex: arc?.item.index,
      depth: arc?.depth,
      rootIndex: arc?.rootIndex,
      seriesIndex: 0,
      seriesName: node.name,
      name: arc ? getSunburstLabel(arc.item) : undefined,
      value: arc?.value,
      percent: arc?.percent,
      oldRootId: currentRootId ?? '',
      newRootId: currentRootId ?? '',
      ...extra,
    }
    runNodeComponentEvent(node, payload, { width: node.width, height: node.height, id: node.id, name: node.name })
    onEvent?.(trigger, payload)
  }
  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const { x, y } = coords(event)
    const arc = findSunburstArcAt(layout, x, y)
    const nextHovered = arc?.item.id ?? null
    if (nextHovered !== hoveredId) setHoveredId(nextHovered)
    if (!arc || !config.toolTipEnabled) {
      setTooltip(null)
      return
    }
    const tip = formatTooltip(node, arc, config)
    setTooltip({ x, y, text: tip.text, width: tip.width, height: tip.height, attrText: tip.attrText })
  }
  const switchRoot = (nextRootId: string | null, arc: SunburstArc | null, extra: Record<string, unknown> = {}) => {
    const oldRootId = currentRootId ?? ''
    const targetItem = findSunburstItem(items, nextRootId)
    setCurrentRootId(nextRootId)
    setHoveredId(null)
    setTooltip(null)
    dispatch('rootChange', arc, {
      ...(targetItem
        ? { data: targetItem.raw, raw: targetItem.raw, item: targetItem, name: getSunburstLabel(targetItem), index: targetItem.index, value: targetItem.value }
        : arc
          ? {}
          : { data: null, raw: null, item: null }),
      oldRootId,
      newRootId: nextRootId ?? '',
      ...extra,
    })
    void onUpdateNode
  }
  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const { x, y } = coords(event)
    const arc = findSunburstArcAt(layout, x, y)
    if (!arc) {
      if (config.clickDrill && currentRootId) {
        const rootItem = findSunburstItem(items, currentRootId)
        switchRoot(rootItem?.parent?.id ?? null, null, { action: 'up' })
      }
      return
    }
    dispatch('clickData', arc)
    if (config.clickDrill && arc.item.children.length > 0 && arc.item.id !== currentRootId) {
      switchRoot(arc.item.id, arc, { action: 'drill' })
    }
  }
  const handleDoubleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    if (!config.clickDrill || !currentRootId) return
    event.preventDefault()
    const { x, y } = coords(event)
    if (!findSunburstArcAt(layout, x, y)) switchRoot(null, null, { action: 'root' })
  }
  const imageUrl = config.toolTipImage.trim()
  const tooltipImage = imageUrl ? images[imageUrl] ?? null : null
  const imageIsUrl = /^(https?:|data:|blob:|\/|\.\/)/i.test(imageUrl)
  const tooltipImageSrc = tooltipImage?.src ?? (imageIsUrl ? imageUrl : undefined)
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
        onMouseLeave={() => { setHoveredId(null); setTooltip(null) }}
        onClick={handleClick}
        onDoubleClick={handleDoubleClick}
        style={{
          width: node.width * S,
          height: node.height * S,
          display: 'block',
          cursor: hoveredId ? String(config.hoverStyle.cursor || 'pointer') : config.clickDrill && currentRootId ? 'pointer' : 'default',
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
            overflow: 'hidden',
          }}
        >
          {tooltipImageSrc ? <img src={tooltipImageSrc} alt="" style={{ display: 'block', maxWidth: 120, maxHeight: 90, marginBottom: 4 }} /> : null}
          {tooltip.text}
          {tooltip.attrText ? <div style={{ marginTop: 3, opacity: 0.85 }}>{tooltip.attrText}</div> : null}
        </div>
      ) : null}
    </div>
  )
}
