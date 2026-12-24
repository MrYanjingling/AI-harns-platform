import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type MouseEvent as ReactMouseEvent } from 'react'

import { runNodeComponentEvent } from './component-event'
import { callListFunction } from './listStyle'
import { applyLiquidEasing } from './liquidStyle'
import { drawTidyTree, type TidyTreeImageMap } from './tidyTreeDraw'
import {
  resolveTidyItemStyle,
  resolveTidyLabelStyle,
  resolveTidyTreeConfig,
  resolveTidyTreeLayout,
  type TidyTreeConfig,
  type TidyTreeItemData,
  type TidyTreeLayoutNode,
  type TidyTreeRecord,
} from './tidyTreeStyle'
import { useTidyTreeImages } from './useTidyTreeImages'

type Hit =
  | { type: 'check'; node: TidyTreeLayoutNode }
  | { type: 'item'; node: TidyTreeLayoutNode }
  | { type: 'label'; node: TidyTreeLayoutNode; text: string }

function num(v: unknown, fallback: number): number {
  const n = Number(v)
  return Number.isFinite(n) ? n : fallback
}
function fontPx(font: string): number {
  const m = /(\d+(?:\.\d+)?)px/.exec(font || '')
  return m ? Math.max(6, Number(m[1]) || 14) : 14
}
function paddingOf(v: unknown): [number, number, number, number] {
  if (!Array.isArray(v)) return [0, 0, 0, 0]
  const p = v.map((x) => num(x, 0))
  if (p.length >= 4) return [p[0]!, p[1]!, p[2]!, p[3]!]
  if (p.length === 2) return [p[0]!, p[1]!, p[0]!, p[1]!]
  if (p.length === 1) return [p[0]!, p[0]!, p[0]!, p[0]!]
  return [0, 0, 0, 0]
}

function labelBox(node: TidyTreeLayoutNode, style: TidyTreeRecord, text: string) {
  const fontSize = fontPx(String(style.font || '14px arial, sans-serif'))
  const pad = paddingOf(style.padding)
  const lines = String(text).split('\n')
  const contentW = Math.max(fontSize, ...lines.map((line) => line.length * fontSize * 0.62))
  const lineH = num(style.lineHeight, 0) > 0 ? num(style.lineHeight, 0) : fontSize * 1.2
  const contentH = lines.length * lineH
  const width = Math.max(num(style.width, 0), contentW) + pad[1]! + pad[3]!
  const height = Math.max(num(style.height, 0), contentH) + pad[0]! + pad[2]!
  const halfW = num(node.itemStyle.width, 8) / 2
  const halfH = num(node.itemStyle.height, 8) / 2
  const pos = String(style.position || 'top')
  const distance = num(style.distance, 5)
  let anchorX = node.x + num(style.offsetX, 0)
  let anchorY = node.y + num(style.offsetY, 0)
  let align: CanvasTextAlign = 'center'
  let baseline: CanvasTextBaseline = 'middle'
  if (pos === 'top') {
    anchorY -= halfH + distance
    baseline = 'bottom'
  } else if (pos === 'bottom') {
    anchorY += halfH + distance
    baseline = 'top'
  } else if (pos === 'left') {
    anchorX -= halfW + distance
    align = 'right'
  } else if (pos === 'right') {
    anchorX += halfW + distance
    align = 'left'
  }
  if (style.align === 'left' || style.align === 'center' || style.align === 'right') align = style.align
  if (style.vAlign === 'top' || style.vAlign === 'middle' || style.vAlign === 'bottom') baseline = style.vAlign === 'middle' ? 'middle' : style.vAlign === 'top' ? 'top' : 'bottom'
  let x = anchorX
  if (align === 'center') x -= width / 2
  else if (align === 'right' || align === 'end') x -= width
  let y = anchorY
  if (baseline === 'middle') y -= height / 2
  else if (baseline === 'bottom') y -= height
  return { x, y, width, height }
}

function formatTidyTooltip(
  node: Node2D,
  item: TidyTreeItemData,
  config: TidyTreeConfig,
  view: Record<string, unknown>,
): { text: string; width?: number; height?: number; attrText: string } {
  let text = item.raw.value === undefined || item.raw.value === null ? item.name : `${item.name}: ${item.value}`
  if (String(config.toolTipFormatter || '').trim()) {
    text = String(config.toolTipFormatter).replace(/\{a\}/g, item.name).replace(/\{b\}/g, item.raw.value === undefined ? '' : String(item.value)).replace(/\{c\}/g, item.name)
  }
  if (String(config.getToolTipFormatter || '').trim()) {
    const custom = callListFunction(String(config.getToolTipFormatter), ['info', 'data', 'view'], [
      { text, content: item.name, label: item.name, value: item.value, data: item.raw },
      item.raw,
      view,
    ])
    if (custom !== undefined && custom !== null) text = String(custom)
  }
  let width: number | undefined
  let height: number | undefined
  if (String(config.getToolTipSize || '').trim()) {
    const custom = callListFunction(String(config.getToolTipSize), ['info', 'data', 'view'], [
      { text, data: item.raw },
      item.raw,
      view,
    ])
    if (Array.isArray(custom) && custom.length >= 2) {
      width = Number(custom[0]) || undefined
      height = Number(custom[1]) || undefined
    } else if (custom && typeof custom === 'object') {
      const rec = custom as { width?: unknown; height?: unknown }
      width = Number(rec.width) || undefined
      height = Number(rec.height) || undefined
    }
  }
  let attrText = ''
  if (String(config.getToolTipAttr || '').trim()) {
    const custom = callListFunction(String(config.getToolTipAttr), ['info', 'data', 'view'], [
      { text, data: item.raw },
      item.raw,
      view,
    ])
    if (typeof custom === 'string') attrText = custom
  }
  void node
  return { text, width, height, attrText }
}

export function TidyTree2DPreview({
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
  const images = useTidyTreeImages(node)
  const config = useMemo(() => resolveTidyTreeConfig(node.widgetConfig ?? {}, node), [node.widgetConfig, node])
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [selectedKeys, setSelectedKeys] = useState<string[]>(() => String(node.selectedOption ?? '').split(',').map((v) => v.trim()).filter(Boolean))
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string; width?: number; height?: number; attrText?: string } | null>(null)
  const [animProgress, setAnimProgress] = useState(1)
  const [dashOffset, setDashOffset] = useState(0)
  const initFiredRef = useRef<string | null>(null)

  const layout = useMemo(() => resolveTidyTreeLayout(node, config, { expanded }), [node, config, expanded])
  const dataAnimKey = useMemo(() => JSON.stringify(node.chartData?.treeItems ?? node.chartData?.pieItems ?? []), [node.chartData])

  useEffect(() => {
    const tr = config.transition ?? {}
    const enabled = tr.enabled !== false
    const duration = Math.max(0, Number(tr.duration) || 0)
    if (!enabled || duration <= 0) {
      setAnimProgress(1)
      return
    }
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
  }, [dataAnimKey, config.transition])

  useEffect(() => {
    if (!config.lineDashAnimateEnable) {
      setDashOffset(0)
      return
    }
    let raf = 0
    let last = typeof performance !== 'undefined' ? performance.now() : Date.now()
    const tick = (now: number) => {
      const dt = Math.max(0, now - last)
      last = now
      const speed = Math.max(0, Number(config.lineDashAnimateSpeed) || 0)
      const dir = config.lineDashDirectionReverse ? -1 : 1
      setDashOffset((prev) => prev + dir * (speed * dt) / 40)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [config.lineDashAnimateEnable, config.lineDashDirectionReverse, config.lineDashAnimateSpeed])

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
    drawTidyTree(ctx, node, images as TidyTreeImageMap, {
      layout,
      expanded,
      hoveredKey,
      selectedKeys,
      progress: animProgress,
      dashOffset,
    })
    ctx.restore()
  }, [node, config, images, layout, expanded, hoveredKey, selectedKeys, animProgress, dashOffset, S])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = {
      kind: 'init',
      type: 'init',
      trigger: 'init',
      data: layout.roots[0]?.raw,
      items: layout.roots.map((r) => r.raw),
      selectedValues: selectedKeys,
      nodeCount: layout.nodes.length,
    }
    runNodeComponentEvent(node, payload, { width: node.width, height: node.height, id: node.id, name: node.name })
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const evaluateDisabled = (item: TidyTreeItemData): boolean => {
    if (item.disabled) return true
    const code = String(config.isDisabled || '').trim()
    if (!code) return false
    const res = callListFunction(code, ['info', 'data', 'view'], [
      { data: item.raw, name: item.name, value: item.value },
      item.raw,
      { width: node.width, height: node.height, id: node.id, name: node.name },
    ])
    return Boolean(res)
  }

  const checkRectFor = (n: TidyTreeLayoutNode) => {
    const style = resolveTidyItemStyle(n.item, config, { isLeaf: n.isLeaf })
    const width = Math.max(0, num(style.width, 8))
    const height = Math.max(0, num(style.height, 8))
    const ci = config.checkIconStyle
    const cw = Math.max(0, num(ci.width, 15))
    const ch = Math.max(0, num(ci.height, 15))
    const dist = num(ci.distance, 5)
    let cx = n.x + num(ci.offsetX, 0)
    let cy = n.y + num(ci.offsetY, 0)
    const pos = String(ci.position || 'left')
    if (pos === 'left') cx = n.x - width / 2 - dist - cw / 2
    else if (pos === 'right') cx = n.x + width / 2 + dist + cw / 2
    else if (pos === 'top') cy = n.y - height / 2 - dist - ch / 2
    else if (pos === 'bottom') cy = n.y + height / 2 + dist + ch / 2
    return { x: cx - cw / 2, y: cy - ch / 2, width: cw, height: ch }
  }

  const findHit = (event: ReactMouseEvent<HTMLCanvasElement>): { hit: Hit | null; x: number; y: number } => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S
    for (let i = layout.nodes.length - 1; i >= 0; i -= 1) {
      const n = layout.nodes[i]!
      if (config.checkMode) {
        const cr = checkRectFor(n)
        if (x >= cr.x && x <= cr.x + cr.width && y >= cr.y && y <= cr.y + cr.height) return { hit: { type: 'check', node: n }, x, y }
      }
      const itemStyle = resolveTidyItemStyle(n.item, config, { isLeaf: n.isLeaf })
      const width = Math.max(0, num(itemStyle.width, 8))
      const height = Math.max(0, num(itemStyle.height, 8))
      if (x >= n.x - width / 2 && x <= n.x + width / 2 && y >= n.y - height / 2 && y <= n.y + height / 2) {
        return { hit: { type: 'item', node: n }, x, y }
      }
      const labelStyle = resolveTidyLabelStyle(n.item, config, { isLeaf: n.isLeaf })
      if (labelStyle.visible) {
        const text = formatTidyLabelText(n.item, labelStyle, node)
        const box = labelBox(n, labelStyle, text)
        if (x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height) {
          return { hit: { type: 'label', node: n, text }, x, y }
        }
      }
    }
    return { hit: null, x, y }
  }

  const formatTidyLabelText = (item: TidyTreeItemData, style: TidyTreeRecord, viewNode: Node2D): string => {
    let text = item.name
    if (String(style.formatter || '').trim()) {
      text = String(style.formatter).replace(/\{a\}/g, item.name).replace(/\{b\}/g, String(item.value)).replace(/\{c\}/g, item.name)
    }
    if (String(style.getFormatter || '').trim()) {
      const custom = callListFunction(String(style.getFormatter), ['info', 'data', 'view'], [
        { text, content: item.name, value: item.value, data: item.raw },
        item.raw,
        { width: viewNode.width, height: viewNode.height, id: viewNode.id, name: viewNode.name },
      ])
      if (custom !== undefined && custom !== null) return String(custom)
    }
    return text
  }

  const dispatch = (trigger: string, payload: Record<string, unknown>) => {
    const body = { kind: trigger, type: trigger, trigger, ...payload }
    runNodeComponentEvent(node, body, { width: node.width, height: node.height, id: node.id, name: node.name })
    onEvent?.(trigger, body)
  }

  const descendantKeys = (n: TidyTreeLayoutNode): string[] => {
    const result: string[] = []
    const stack = [n]
    while (stack.length) {
      const cur = stack.pop()!
      for (const key of cur.childrenKeys) {
        const child = layout.nodeMap.get(key)
        if (child) {
          result.push(key)
          stack.push(child)
        }
      }
    }
    return result
  }

  const toggleCheck = (n: TidyTreeLayoutNode) => {
    const mode = config.checkMode || 'defalut'
    const descendants = descendantKeys(n)
    let affected: string[] = [n.key]
    if (mode === 'children') affected = [n.key, ...n.childrenKeys]
    else if (mode === 'descendant' || mode === 'half') affected = [n.key, ...descendants]
    else if (mode === 'all') affected = layout.nodes.map((item) => item.key)
    const removing = selectedKeys.includes(n.key)
    const nextSet = new Set(selectedKeys)
    if (mode === 'all') {
      if (removing) {
        const ancestorKeys: string[] = []
        let parentKey = n.parentKey
        while (parentKey) {
          ancestorKeys.push(parentKey)
          parentKey = layout.nodeMap.get(parentKey)?.parentKey ?? null
        }
        affected = Array.from(new Set([...affected, ...ancestorKeys]))
      }
      if (removing) for (const key of affected) nextSet.delete(key)
      else for (const key of affected) nextSet.add(key)
    } else if (removing) {
      for (const key of affected) nextSet.delete(key)
    } else {
      for (const key of affected) nextSet.add(key)
    }
    const next = Array.from(nextSet)
    setSelectedKeys(next)
    onUpdateNode?.(node.id, { selectedOption: next.join(',') })
    dispatch('selectionChange', {
      data: n.item.raw,
      dataIndex: layout.nodes.indexOf(n),
      selectedValues: next,
      value: next.join(','),
      checked: !removing,
      checkMode: mode,
      changedKeys: affected,
    })
  }

  const handleMove = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const { hit, x, y } = findHit(event)
    if (!hit) {
      setHoveredKey(null)
      setTooltip(null)
      return
    }
    const n = hit.node
    if (evaluateDisabled(n.item)) {
      setHoveredKey(null)
      setTooltip(null)
      return
    }
    setHoveredKey(n.key)
    if (config.toolTipEnabled) {
      const view = { width: node.width, height: node.height, id: node.id, name: node.name }
      const formatted = formatTidyTooltip(node, n.item, config, view)
      setTooltip({ x, y, ...formatted })
    } else {
      setTooltip(null)
    }
  }

  const handleClick = (event: ReactMouseEvent<HTMLCanvasElement>) => {
    const { hit } = findHit(event)
    if (!hit) return
    const n = hit.node
    if (evaluateDisabled(n.item)) return
    if (hit.type === 'check') {
      if (!config.checkMode) return
      toggleCheck(n)
      return
    }
    const hasChildren = n.item.children.length > 0
    if (hasChildren && config.expandable) {
      setExpanded((prev) => ({ ...prev, [n.key]: !n.expanded }))
    }
    const payload = {
      data: n.item.raw,
      item: n.item.raw,
      dataIndex: layout.nodes.indexOf(n),
      index: layout.nodes.indexOf(n),
      name: n.item.name,
      label: n.item.name,
      value: n.item.value,
      rawValue: n.item.value,
      depth: n.depth,
      parentKey: n.parentKey,
      expanded: hasChildren ? !n.expanded : false,
    }
    dispatch(hit.type === 'label' ? 'clickLabel' : 'clickData', payload)
  }

  const cursor = (() => {
    if (hoveredKey) {
      const hovered = layout.nodeMap.get(hoveredKey)
      if (hovered) {
        if (evaluateDisabled(hovered.item)) return String(config.disabledStyle.cursor || 'not-allowed')
        return String(config.hoverStyle.cursor || 'pointer')
      }
    }
    return 'default'
  })()

  const tipImageKey = String(config.toolTipImage || '').trim()
  const tipImageSrc = tipImageKey
    ? ((images as TidyTreeImageMap)[tipImageKey]?.src || (/^(https?:|data:|blob:|\/|\.\/)/i.test(tipImageKey) ? tipImageKey : ''))
    : ''
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', background: 'transparent' }}>
      <canvas
        ref={canvasRef}
        width={Math.max(1, Math.ceil(node.width * S))}
        height={Math.max(1, Math.ceil(node.height * S))}
        onMouseMove={handleMove}
        onMouseLeave={() => {
          setHoveredKey(null)
          setTooltip(null)
        }}
        onClick={handleClick}
        style={{ width: node.width * S, height: node.height * S, display: 'block', cursor }}
      />
      {tooltip ? (
        <div
          style={{
            position: 'absolute',
            left: tooltip.x * S + 8,
            top: tooltip.y * S + 8,
            zIndex: 20,
            maxWidth: 260,
            width: tooltip.width,
            height: tooltip.height,
            padding: '4px 8px',
            borderRadius: 4,
            background: 'rgba(0,7,38,0.9)',
            border: '1px solid rgba(145,175,255,0.35)',
            color: '#ffffff',
            fontSize: 12 * S,
            pointerEvents: 'none',
            whiteSpace: 'pre-wrap',
          }}
        >
          {tipImageSrc ? (
            <img src={tipImageSrc} alt="" style={{ width: 24, height: 24, objectFit: 'contain', float: 'left', marginRight: 6 }} />
          ) : null}
          <div>{tooltip.text}</div>
          {tooltip.attrText ? <div style={{ marginTop: 2, opacity: 0.85 }}>{tooltip.attrText}</div> : null}
        </div>
      ) : null}
    </div>
  )
}
