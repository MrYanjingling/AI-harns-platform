import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { applyChartThemeClass } from './chartCommon'
import { runNodeComponentEvent } from './component-event'
import { callListFunction } from './listStyle'
import { drawTreeMap, type TreeMapImageMap } from './treeMapDraw'
import { findLayoutNodeAt, layoutTreeMapNested, layoutTreeMapNormal, squarify, type TreeMapRect } from './treeMapLayout'
import { getTreeMapItems, getTreeMapVisibleItems, resolveTreeMapConfig, type TreeMapItemData } from './treeMapStyle'
import { useTreeMapImages } from './useTreeMapImages'

export function TreeMapPreview({ node, scale = 1, onEvent }: { node: Node2D; scale?: number; onUpdateNode?: (id: string, patch: Partial<Node2D>) => void; onEvent?: (trigger: any, eventData?: Record<string, unknown>) => void }) {
  const S = scale || 1
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const images = useTreeMapImages(node)
  const config = useMemo(() => resolveTreeMapConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const items = useMemo(() => getTreeMapItems(node, config), [node, config])
  const visibleRoots = useMemo(() => getTreeMapVisibleItems(items), [items])
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string; image?: HTMLImageElement | null; width?: number; height?: number } | null>(null)
  const [layerRoots, setLayerRoots] = useState<TreeMapItemData[]>([])
  const [layerItems, setLayerItems] = useState<TreeMapItemData[] | null>(null)
  const [layerOpacity, setLayerOpacity] = useState(1)
  const layerAnimRef = useRef(0)
  const initFiredRef = useRef<string | null>(null)
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const layerKey = `${node.id}:${node.width}:${node.height}`
  const layerKeyRef = useRef(layerKey)
  useEffect(() => {
    if (layerKeyRef.current === layerKey) return
    layerKeyRef.current = layerKey
    setLayerRoots([])
    setLayerItems(null)
  }, [layerKey])
  const activeLayerItems = layerItems ?? visibleRoots
  const layoutRect = useMemo<TreeMapRect>(() => {
    const p = config.padding
    const pt = p[0] ?? 0, pr = p[1] ?? pt, pb = p[2] ?? pt, pl = p[3] ?? pr
    return { x: pl, y: pt, width: Math.max(0, node.width - pl - pr), height: Math.max(0, node.height - pt - pb) }
  }, [node.width, node.height, config])
  const layerContentRect = useMemo<TreeMapRect>(() => {
    const pathH = config.treeMapType === 'layered' ? Math.max(0, Number(config.layeredStyle.pathHeight) || 0) : 0
    return { x: layoutRect.x, y: layoutRect.y + pathH, width: layoutRect.width, height: Math.max(0, layoutRect.height - pathH) }
  }, [layoutRect, config])
  const layerRectMap = useMemo(() => config.treeMapType === 'layered' ? squarify(activeLayerItems, layerContentRect) : new Map<TreeMapItemData, TreeMapRect>(), [config.treeMapType, activeLayerItems, layerContentRect])
  const layoutRoots = useMemo(() => {
    if (config.treeMapType === 'nested') return layoutTreeMapNested(visibleRoots, layoutRect, config)
    if (config.treeMapType === 'normal') return layoutTreeMapNormal(visibleRoots, layoutRect)
    return []
  }, [config, visibleRoots, layoutRect])
  const layerOptions = useMemo(() => config.treeMapType === 'layered' ? { items: activeLayerItems, roots: layerRoots, layerOpacity } : {}, [config.treeMapType, activeLayerItems, layerRoots, layerOpacity])
  const animateLayer = () => {
    const duration = Math.max(0, Number(config.layeredStyle.switchTime) || 0)
    if (duration <= 0) { setLayerOpacity(1); return }
    cancelAnimationFrame(layerAnimRef.current)
    setLayerOpacity(0)
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const tick = () => {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      const p = Math.min(1, (now - start) / duration)
      setLayerOpacity(p)
      if (p < 1) layerAnimRef.current = requestAnimationFrame(tick)
    }
    layerAnimRef.current = requestAnimationFrame(tick)
  }
  useEffect(() => () => cancelAnimationFrame(layerAnimRef.current), [])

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
    applyChartThemeClass(canvas, config.themeClass)
    ctx.save()
    ctx.scale(S, S)
    drawTreeMap(ctx, node, images as TreeMapImageMap, { hoveredIndex, layer: layerOptions })
    ctx.restore()
  }, [node, config, images, hoveredIndex, layerOptions, S])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = { kind: 'init', type: 'init', data: visibleRoots.map((it) => ({ name: it.name, value: it.value, raw: it.raw })), seriesIndex: 0 }
    runNodeComponentEvent(node, payload, view)
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const findItemAt = (x: number, y: number): TreeMapItemData | null => {
    if (x < 0 || y < 0 || x > node.width || y > node.height) return null
    if (config.treeMapType === 'layered') {
      for (const item of activeLayerItems) {
        const r = layerRectMap.get(item)
        if (r && x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height) return item
      }
      return null
    }
    const layoutNode = findLayoutNodeAt(layoutRoots, x, y, true)
    return layoutNode?.item ?? null
  }
  const dispatchClick = (item: TreeMapItemData) => {
    const payload: Record<string, unknown> = {
      kind: 'clickData', type: 'clickData', trigger: 'clickData',
      data: item.raw, raw: item.raw, item, dataItem: item.raw,
      index: item.index, seriesIndex: 0, name: item.name, value: item.value,
      parentName: item.parent?.name ?? '', tag: item.tag,
      rect: undefined,
    }
    runNodeComponentEvent(node, payload, view)
    onEvent?.('clickData', payload)
  }
  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    const item = findItemAt(x, y)
    setHoveredIndex(item?.index ?? null)
    if (!item || !config.toolTipEnabled) { setTooltip(null); return }
    let info: Record<string, unknown> = { name: item.name, value: item.value, data: item.raw }
    if (config.getToolTipAttr.trim()) {
      const attr = callListFunction(config.getToolTipAttr, ['info', 'data', 'view'], [info, node, view])
      if (attr && typeof attr === 'object' && !Array.isArray(attr)) info = { ...info, ...(attr as Record<string, unknown>) }
      else if (typeof attr === 'string' && attr.trim()) info = { ...info, text: attr }
    }
    let text = typeof info.text === 'string' && info.text
      ? info.text
      : config.toolTipFormatter
        ? config.toolTipFormatter.replace(/\{a\}/g, item.name).replace(/\{b\}/g, String(item.value))
        : `${item.name}: ${item.value}`
    if (config.getToolTipFormatter.trim()) {
      const custom = callListFunction(config.getToolTipFormatter, ['info', 'data', 'view'], [info, node, view])
      if (custom !== undefined && custom !== null) text = String(custom)
    }
    let width: number | undefined
    let height: number | undefined
    if (config.getToolTipSize.trim()) {
      const size = callListFunction(config.getToolTipSize, ['info', 'data', 'view'], [info, node, view])
      if (Array.isArray(size)) { width = Number(size[0]) || undefined; height = Number(size[1]) || undefined }
      else if (size && typeof size === 'object') {
        const r = size as Record<string, unknown>
        width = Number(r.width) || Number(r.w) || undefined
        height = Number(r.height) || Number(r.h) || undefined
      }
    }
    const image = config.toolTipImage ? images[config.toolTipImage] ?? null : null
    setTooltip({ x, y, text, image, width, height })
  }
  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    if (config.treeMapType === 'layered') {
      const pathH = Math.max(0, Number(config.layeredStyle.pathHeight) || 0)
      if (layerRoots.length > 0 && x >= layoutRect.x && x <= layoutRect.x + layoutRect.width && y >= layoutRect.y && y < layoutRect.y + pathH) {
        const nextRoots = layerRoots.slice(0, -1)
        setLayerRoots(nextRoots)
        const parent = nextRoots[nextRoots.length - 1]
        setLayerItems(parent ? parent.children.filter((c) => c.visible) : null)
        animateLayer()
        return
      }
    }
    const item = findItemAt(x, y)
    if (!item) return
    dispatchClick(item)
    if (config.treeMapType === 'layered') {
      const children = item.children.filter((c) => c.visible)
      if (children.length > 0) {
        setLayerRoots([...layerRoots, item])
        setLayerItems(children)
        animateLayer()
      }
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
        onMouseLeave={() => { setHoveredIndex(null); setTooltip(null) }}
        onClick={handleClick}
        style={{ width: node.width * S, height: node.height * S, display: 'block', cursor: hoveredIndex !== null ? String(config.hoverStyle.cursor || 'pointer') : 'default' }}
      />
      {tooltip ? (
        <div style={{ position: 'absolute', left: tooltip.x * S + 8, top: tooltip.y * S + 8, zIndex: 20, maxWidth: 220, width: tooltip.width, height: tooltip.height, padding: '4px 8px', borderRadius: 4, background: 'rgba(0,7,38,0.9)', color: '#ffffff', fontSize: 12 * S, pointerEvents: 'none', whiteSpace: 'pre-wrap', overflow: 'hidden' }}>
          {tooltip.image?.src ? <img src={tooltip.image.src} alt="" style={{ display: 'block', maxWidth: 120, maxHeight: 90, marginBottom: 4 }} /> : null}
          {tooltip.text}
        </div>
      ) : null}
    </div>
  )
}
