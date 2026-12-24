import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { runNodeComponentEvent } from './component-event'
import { applyLiquidEasing } from './liquidStyle'
import { drawCirclePack, getCirclePackTooltipText, type CirclePackImageMap } from './circlePackDraw'
import { getCirclePackItems, getCirclePackLabel, resolveCirclePackConfig, resolveCirclePackLayout, type CirclePackItemData } from './circlePackStyle'
import { useCirclePackImages } from './useCirclePackImages'
import { callListFunction } from './listStyle'

export function CirclePack2DPreview({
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
  const images = useCirclePackImages(node)
  const config = useMemo(() => resolveCirclePackConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const items = useMemo(() => getCirclePackItems(node, config), [node, config])
  const [focusRoot, setFocusRoot] = useState<CirclePackItemData | null>(null)
  const [hovered, setHovered] = useState<CirclePackItemData | null>(null)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string; image?: HTMLImageElement | null; width?: number; height?: number } | null>(null)
  const [animProgress, setAnimProgress] = useState(1)
  const initFiredRef = useRef<string | null>(null)
  const lastHoverKeyRef = useRef('')
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const activeRoot = useMemo(() => {
    if (!focusRoot) return null
    const queue = [...items]
    while (queue.length > 0) {
      const current = queue.shift()!
      if (current.id === focusRoot.id) return current
      for (const child of current.children) queue.push(child)
    }
    return null
  }, [focusRoot, items])
  const layout = useMemo(() => resolveCirclePackLayout(node, config, items, activeRoot), [node, config, items, activeRoot])

  const dataKey = useMemo(() => JSON.stringify({ id: node.id, w: node.width, h: node.height, items: node.chartData?.circlePackItems ?? node.chartData?.pieItems ?? [], cfg: config }), [node.id, node.width, node.height, node.chartData, config])
  useEffect(() => {
    const tr = config.transition ?? {}
    const enabled = tr.enabled !== false
    const duration = Math.max(0, Number(tr.duration) || 0)
    if (!enabled || duration <= 0) { setAnimProgress(1); return }
    let raf = 0
    const started = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const frames = Math.max(0, Number(tr.frames) || 0)
    const easing = String(tr.easing || '')
    setAnimProgress(0)
    const tick = (now: number) => {
      let ratio = Math.min(1, Math.max(0, (now - started) / duration))
      if (frames > 0) ratio = Math.min(1, Math.round(ratio * frames) / frames)
      setAnimProgress(applyLiquidEasing(easing, ratio))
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
    ctx.clearRect(0, 0, node.width, node.height)
    drawCirclePack(ctx, node, layout, config, images as CirclePackImageMap, { progress: animProgress, hovered })
    ctx.restore()
  }, [node, layout, config, images, hovered, animProgress, S])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = { kind: 'init', type: 'init', trigger: 'init', data: layout.roots.map((it) => ({ name: it.name, value: it.value, percent: it.percent, raw: it.raw })), seriesIndex: 0 }
    runNodeComponentEvent(node, payload, view)
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const findItemAt = (x: number, y: number): CirclePackItemData | null => {
    for (let i = layout.flat.length - 1; i >= 0; i -= 1) {
      const item = layout.flat[i]!
      if (item.r > 0 && Math.hypot(x - item.x, y - item.y) <= item.r) return item
    }
    return null
  }
  const dispatch = (trigger: string, payload: Record<string, unknown>) => {
    const body = { kind: trigger, type: trigger, trigger, ...payload }
    runNodeComponentEvent(node, body, view)
    onEvent?.(trigger, body)
  }
  const itemPayload = (item: CirclePackItemData) => ({
    data: item.raw,
    raw: item.raw,
    dataItem: item.raw,
    item,
    name: getCirclePackLabel(item),
    value: item.value,
    percent: item.percent,
    index: item.index,
    seriesIndex: 0,
    depth: item.depth,
    path: item.path,
    parentName: item.parent ? getCirclePackLabel(item.parent) : '',
  })
  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    const item = findItemAt(x, y)
    setHovered(item)
    const key = item ? item.id : ''
    if (key !== lastHoverKeyRef.current) {
      if (lastHoverKeyRef.current) {
        const old = layout.flat.find((it) => it.id === lastHoverKeyRef.current)
        if (old) dispatch('leaveData', itemPayload(old))
      }
      if (item) dispatch('enterData', itemPayload(item))
      lastHoverKeyRef.current = key
    }
    if (!item || !config.toolTipEnabled) { setTooltip(null); return }
    const text = getCirclePackTooltipText(node, item, config)
    let width: number | undefined
    let height: number | undefined
    if (config.getToolTipSize.trim()) {
      const size = callListFunction(config.getToolTipSize, ['info', 'data', 'view'], [{ name: getCirclePackLabel(item), value: item.value, percent: item.percent, data: item.raw }, node, view])
      if (Array.isArray(size)) { width = Number(size[0]) || undefined; height = Number(size[1]) || undefined }
      else if (size && typeof size === 'object') {
        const r = size as Record<string, unknown>
        width = Number(r.width) || Number(r.w) || undefined
        height = Number(r.height) || Number(r.h) || undefined
      }
    }
    setTooltip({ x, y, text, image: config.toolTipImage ? images[config.toolTipImage] ?? null : null, width, height })
  }
  const handleLeave = () => {
    if (lastHoverKeyRef.current) {
      const old = layout.flat.find((it) => it.id === lastHoverKeyRef.current)
      if (old) dispatch('leaveData', itemPayload(old))
      lastHoverKeyRef.current = ''
    }
    setHovered(null)
    setTooltip(null)
  }
  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    const item = findItemAt(x, y)
    if (item) {
      dispatch('clickData', itemPayload(item))
      if (config.clickDrill) {
        setFocusRoot(item)
        dispatch('rootChange', { root: item.raw, data: item.raw, name: getCirclePackLabel(item), path: item.path })
      }
      return
    }
    if (config.clickDrill && activeRoot) {
      const parent = activeRoot.parent
      setFocusRoot(parent)
      dispatch('rootChange', { root: parent?.raw ?? null, data: parent?.raw ?? null, name: parent ? getCirclePackLabel(parent) : '', path: parent?.path ?? [] })
    }
  }

  return (
    <div className={config.themeClass || undefined} data-theme-class={config.themeClass || undefined} style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      <canvas
        ref={canvasRef}
        className={config.themeClass || undefined}
        data-theme-class={config.themeClass || undefined}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseLeave={handleLeave}
        onClick={handleClick}
        style={{ width: node.width * S, height: node.height * S, display: 'block', cursor: hovered ? (config.clickDrill ? 'pointer' : 'default') : 'default' }}
      />
      {tooltip ? (
        <div
          style={{
            position: 'absolute', left: tooltip.x * S + 8, top: tooltip.y * S + 8, zIndex: 20, maxWidth: 240, width: tooltip.width, height: tooltip.height,
            padding: '4px 8px', borderRadius: 4, background: 'rgba(0,7,38,0.9)', color: '#ffffff', fontSize: 12 * S, pointerEvents: 'none', whiteSpace: 'pre-wrap', overflow: 'hidden',
          }}
        >
          {tooltip.image?.src ? <img src={tooltip.image.src} alt="" style={{ display: 'block', maxWidth: 120, maxHeight: 90, marginBottom: 4 }} /> : null}
          {tooltip.text}
        </div>
      ) : null}
    </div>
  )
}
