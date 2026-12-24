import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { runNodeComponentEvent } from './component-event'
import { callListFunction } from './listStyle'
import { drawSankeyChart, findSankeyHit, type SankeyHover, type SankeyImageMap } from './sankeyChartDraw'
import { resolveSankeyChartConfig, resolveSankeyLayout } from './sankeyChartStyle'
import { useSankeyChartImages } from './useSankeyChartImages'

interface SankeyTooltipState {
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

function formatTokens(template: string, tokens: string[]): string {
  return template.replace(/\{([a-d])\}/g, (whole, key: string) => {
    const idx = key.charCodeAt(0) - 97
    return idx >= 0 && idx < tokens.length ? String(tokens[idx] ?? '') : whole
  })
}

export function SankeyChart2DPreview({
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
  const images = useSankeyChartImages(node)
  const config = useMemo(() => resolveSankeyChartConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const [dragOffsets, setDragOffsets] = useState<Record<string, { x: number; y: number }>>({})
  const layout = useMemo(() => resolveSankeyLayout(node, config, dragOffsets), [node, config, dragOffsets])
  const [hover, setHover] = useState<SankeyHover>(null)
  const [tooltip, setTooltip] = useState<SankeyTooltipState | null>(null)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const selectedRef = useRef(selected)
  selectedRef.current = selected
  const [progress, setProgress] = useState(1)
  const [flowProgress, setFlowProgress] = useState(0.5)
  const initFiredRef = useRef<string | null>(null)
  const lastHoverKeyRef = useRef('')
  const hoverRef = useRef<SankeyHover>(null)
  hoverRef.current = hover
  const suppressClickRef = useRef(false)
  const dragRef = useRef({
    active: false,
    nodeName: '',
    startX: 0,
    startY: 0,
    baseX: 0,
    baseY: 0,
    moved: false,
  })
  const view = useMemo(() => ({ width: node.width, height: node.height, id: node.id, name: node.name }), [node.width, node.height, node.id, node.name])
  const dataKey = useMemo(() => JSON.stringify({ n: node.chartData?.sankeyNodes ?? [], l: config.links ?? [], c: config }), [node.chartData?.sankeyNodes, config])

  useEffect(() => {
    setHover(null)
    setTooltip(null)
    setSelected(new Set())
    selectedRef.current = new Set()
    setDragOffsets({})
    setProgress(1)
    setFlowProgress(0.5)
    lastHoverKeyRef.current = ''
    hoverRef.current = null
    dragRef.current.active = false
    suppressClickRef.current = false
  }, [node.id])

  useEffect(() => {
    const tr = config.transition ?? {}
    if (tr.enabled === false || !(Number(tr.duration) > 0)) {
      setProgress(1)
      return
    }
    let raf = 0
    const duration = Number(tr.duration)
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
    setProgress(0)
    const tick = (now: number) => {
      const p = Math.min(1, Math.max(0, (now - start) / duration))
      setProgress(p)
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [dataKey, config.transition])

  useEffect(() => {
    if (!config.flowAnimateEnable) {
      setFlowProgress(0.5)
      return
    }
    const duration = Math.max(1, Number(config.flowAnimateDuration) || 5000)
    let raf = 0
    const start = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const tick = (now: number) => {
      setFlowProgress(((now - start) % duration) / duration)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [config.flowAnimateEnable, config.flowAnimateDuration])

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
    drawSankeyChart(ctx, node, layout, config, images, { progress, hover, selected, flowProgress })
    ctx.restore()
  }, [node, layout, config, images, progress, hover, selected, flowProgress, S])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = {
      kind: 'init',
      type: 'init',
      trigger: 'init',
      nodes: layout.nodes.map((n) => ({ name: n.name, value: n.value, depth: n.depth })),
      links: layout.links.map((l) => ({ source: l.source, target: l.target, value: l.value })),
    }
    runNodeComponentEvent(node, payload, view)
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const dispatch = (trigger: string, payload: Record<string, unknown>) => {
    const body = { kind: trigger, type: trigger, trigger, ...payload }
    runNodeComponentEvent(node, body, view)
    onEvent?.(trigger, body)
  }

  const hoverKey = (h: SankeyHover) => {
    if (!h) return ''
    if (h.type === 'edge') return `edge:${h.link?.index ?? ''}`
    return `${h.type}:${h.node?.name ?? ''}`
  }

  const payloadFor = (h: SankeyHover): Record<string, unknown> => {
    if (h?.type === 'edge' && h.link) {
      return {
        data: h.link.raw,
        edge: h.link.raw,
        source: h.link.source,
        target: h.link.target,
        sourceName: h.link.source,
        targetName: h.link.target,
        value: h.link.value,
        index: h.link.index,
        dataIndex: h.link.index,
        type: 'edge',
      }
    }
    if (h?.node) {
      return {
        data: h.node.raw,
        node: h.node.raw,
        name: h.node.name,
        label: h.node.name,
        displayName: h.node.name,
        value: h.node.value,
        index: h.node.index,
        dataIndex: h.node.index,
        type: h.type,
      }
    }
    return {}
  }

  const localPoint = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect()
    return { x: (e.clientX - r.left) / S, y: (e.clientY - r.top) / S }
  }

  const buildTooltip = (hit: SankeyHover, x: number, y: number): SankeyTooltipState | null => {
    if (!hit || !config.toolTipEnabled) return null
    let info: Record<string, unknown>
    let dataArg: unknown
    let defaultTemplate: string
    let tokens: string[]
    if (hit.type === 'edge' && hit.link) {
      const link = hit.link
      info = {
        type: 'edge',
        data: link.raw,
        edge: link.raw,
        sourceData: link.sourceNode.raw,
        targetData: link.targetNode.raw,
        source: link.source,
        target: link.target,
        sourceName: link.source,
        targetName: link.target,
        value: link.value,
        index: link.index,
      }
      dataArg = link.sourceNode.raw
      defaultTemplate = '{a} → {b}: {c}'
      tokens = [link.source, link.target, String(link.value)]
    } else if (hit.node) {
      const nodeHit = hit.node
      info = {
        type: hit.type,
        data: nodeHit.raw,
        node: nodeHit.raw,
        name: nodeHit.name,
        value: nodeHit.value,
        index: nodeHit.index,
      }
      dataArg = nodeHit.raw
      defaultTemplate = '{a}: {b}'
      tokens = [nodeHit.name, String(nodeHit.value)]
    } else return null
    let template = config.toolTipFormatter || defaultTemplate
    const code = String(config.getToolTipFormatter || '').trim()
    if (code) {
      const custom = callListFunction(code, ['info', 'data', 'view'], [info, dataArg, view])
      if (custom !== undefined && custom !== null) template = String(custom)
    }
    const text = formatTokens(template, tokens)
    if (!text.trim()) return null
    const tooltipInfo = { ...info, text, toolTip: text, label: text }
    let size: { width?: number; height?: number } = {}
    if (String(config.getToolTipSize || '').trim()) {
      const raw = callListFunction(String(config.getToolTipSize), ['info', 'data', 'view'], [tooltipInfo, dataArg, view])
      size = resolveSize(raw)
    }
    let attrText = ''
    if (String(config.getToolTipAttr || '').trim()) {
      const attr = callListFunction(String(config.getToolTipAttr), ['info', 'data', 'view'], [tooltipInfo, dataArg, view])
      attrText = formatAttrText(attr)
    }
    return { x, y, text, ...size, attrText, image: String(config.toolTipImage || '').trim() || undefined }
  }

  const move = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    const point = localPoint(e)
    if (dragRef.current.active) {
      const dx = point.x - dragRef.current.startX
      const dy = point.y - dragRef.current.startY
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragRef.current.moved = true
      const name = dragRef.current.nodeName
      setDragOffsets((prev) => ({
        ...prev,
        [name]: { x: dragRef.current.baseX + dx, y: dragRef.current.baseY + dy },
      }))
      setTooltip(null)
      return
    }
    const hit = findSankeyHit(layout, node.height, point.x, point.y, config)
    const key = hoverKey(hit)
    if (key !== lastHoverKeyRef.current) {
      if (lastHoverKeyRef.current && hoverRef.current) dispatch('leaveData', payloadFor(hoverRef.current))
      if (hit) dispatch('enterData', payloadFor(hit))
      lastHoverKeyRef.current = key
    }
    setHover(hit)
    setTooltip(buildTooltip(hit, point.x, point.y))
  }

  const handleMouseDown = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    if (!config.draggable) return
    const point = localPoint(e)
    const hit = findSankeyHit(layout, node.height, point.x, point.y, config)
    if (!hit || hit.type !== 'node' || !hit.node) return
    const name = hit.node.name
    const base = dragOffsets[name] ?? { x: 0, y: 0 }
    dragRef.current = {
      active: true,
      nodeName: name,
      startX: point.x,
      startY: point.y,
      baseX: base.x,
      baseY: base.y,
      moved: false,
    }
    suppressClickRef.current = false
    setTooltip(null)
  }

  const handleMouseUp = () => {
    if (!dragRef.current.active) return
    suppressClickRef.current = dragRef.current.moved
    dragRef.current.active = false
  }

  const handleLeave = () => {
    if (dragRef.current.active) {
      suppressClickRef.current = dragRef.current.moved
      dragRef.current.active = false
    }
    if (hoverRef.current) dispatch('leaveData', payloadFor(hoverRef.current))
    setHover(null)
    setTooltip(null)
    lastHoverKeyRef.current = ''
  }

  const click = (e: ReactMouseEvent<HTMLCanvasElement>) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    const point = localPoint(e)
    const hit = findSankeyHit(layout, node.height, point.x, point.y, config)
    if (!hit) return
    const payload = payloadFor(hit)
    if (hit.type === 'edge') {
      dispatch('clickEdge', payload)
      return
    }
    if (hit.type === 'label') dispatch('clickLabel', payload)
    else dispatch('clickData', payload)
    if ((config.selectMode === 'single' || config.selectMode === 'multiple') && hit.node) {
      const name = hit.node.name
      const current = selectedRef.current
      let next: Set<string>
      let nowSelected: boolean
      if (config.selectMode === 'single') {
        if (current.has(name)) {
          if (config.cancelableWhenSingle !== false) {
            next = new Set()
            nowSelected = false
          } else {
            next = new Set([name])
            nowSelected = true
          }
        } else {
          next = new Set([name])
          nowSelected = true
        }
      } else if (current.has(name)) {
        next = new Set(current)
        next.delete(name)
        nowSelected = false
      } else {
        next = new Set(current)
        next.add(name)
        nowSelected = true
      }
      selectedRef.current = next
      setSelected(next)
      dispatch('selectionChange', { ...payload, selected: nowSelected })
    }
  }

  const tooltipImage = tooltip?.image
    ? (images as SankeyImageMap)[tooltip.image]?.src ??
      (/^(https?:|data:|blob:|\/|\.\/)/i.test(tooltip.image) ? tooltip.image : undefined)
    : undefined
  const cursor = dragRef.current.active
    ? 'grabbing'
    : hover
      ? String(config.hoverStyle.cursor || 'pointer')
      : config.draggable
        ? 'grab'
        : 'default'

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
        onMouseMove={move}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleLeave}
        onClick={click}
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
            pointerEvents: 'none',
            padding: '4px 8px',
            borderRadius: 4,
            background: 'rgba(0,85,204,0.7)',
            color: 'rgb(232,242,255)',
            fontSize: 12 * S,
            whiteSpace: 'pre-wrap',
          }}
        >
          {tooltipImage ? <img src={tooltipImage} alt="" style={{ display: 'block', maxWidth: 120, maxHeight: 90, marginBottom: 4 }} /> : null}
          {tooltip.text}
          {tooltip.attrText ? <div style={{ marginTop: 2, opacity: 0.85 }}>{tooltip.attrText}</div> : null}
        </div>
      ) : null}
    </div>
  )
}
