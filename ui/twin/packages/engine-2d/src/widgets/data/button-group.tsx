import type Konva from 'konva'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Circle, Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import {
  buttonGroupFontStyle,
  buttonGroupItemKey,
  buttonGroupItemMatches,
  type ButtonGroupConfig,
  type ButtonGroupDataNode,
  type ButtonGroupFontParts,
  createDefaultButtonGroupData,
  normalizeButtonGroupData,
  parseButtonGroupFont,
  resolveButtonGroupConfig,
  resolveButtonGroupSelectedKeys,
} from '../../buttonGroupStyle'
import { runNodeComponentEvent } from '../../component-event'
import { parsePaint } from '../../GradientColorPicker'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

type StyleObj = Record<string, any>
interface ItemGeometry {
  node: ButtonGroupDataNode
  index: number
  x: number
  y: number
  width: number
  height: number
  labelStyle: StyleObj
  iconStyle: StyleObj
  borderStyle: StyleObj
  labelFont: ButtonGroupFontParts
  labelVisible: boolean
  labelText: string
  labelWidth: number
  labelHeight: number
  lineHeight: number
  vGap: number
  contentWidth: number
  contentHeight: number
  showIcon: boolean
  icon: string
  iconWidth: number
  iconHeight: number
  iconGap: number
}

function asRecord(value: unknown): StyleObj {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as StyleObj) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}
function textOf(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}
function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}
function mergeStyle(...items: unknown[]): StyleObj {
  return items.reduce<StyleObj>((acc, item) => ({ ...acc, ...asRecord(item) }), {})
}
function solidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color?.trim() || fallback
}
function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\/|\.\/)/i.test(value.trim())
}
function normalizePadding(value: unknown): [number, number, number, number] {
  if (Array.isArray(value)) {
    const n = value.map((v) => num(v, 0))
    return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 0]
  }
  const n = num(value, 0)
  return [n, n, n, n]
}

function compileUserFunction(
  cache: Map<string, Function | null>,
  code: string | undefined,
  argNames: string[],
): Function | null {
  const trimmed = (code ?? '').trim()
  if (!trimmed) return null
  const key = `${argNames.join(',')}|${trimmed}`
  if (cache.has(key)) return cache.get(key) ?? null
  let fn: Function | null = null
  try {
    const expr = new Function(`return (${trimmed})`)()
    if (typeof expr === 'function') fn = expr
  } catch {
    // fall back to function body
  }
  if (!fn) {
    try {
      fn = new Function(...argNames, trimmed)
    } catch {
      fn = null
    }
  }
  cache.set(key, fn)
  return fn
}
function callUserFunction(
  cache: Map<string, Function | null>,
  code: string | undefined,
  argNames: string[],
  args: unknown[],
): any {
  const fn = compileUserFunction(cache, code, argNames)
  if (!fn) return undefined
  try {
    return fn(...args)
  } catch (error) {
    console.warn('[button-group] function failed:', error)
    return undefined
  }
}

let measureCanvas: HTMLCanvasElement | null = null
function measureText(text: string, font: ButtonGroupFontParts, letterGap = 0): number {
  const line = text.split('\n')[0] ?? ''
  if (!line) return 0
  let width: number
  if (typeof document === 'undefined') {
    width = line.length * font.fontSize * 0.58
  } else {
    try {
      measureCanvas ??= document.createElement('canvas')
      const ctx = measureCanvas.getContext('2d')
      if (!ctx) width = line.length * font.fontSize * 0.58
      else {
        ctx.font = `${font.fontStyle === 'italic' ? 'italic ' : ''}${font.fontWeight === 'bold' ? 'bold ' : ''}${font.fontSize}px ${font.fontFamily}`
        width = ctx.measureText(line).width
      }
    } catch {
      width = line.length * font.fontSize * 0.58
    }
  }
  return Math.max(0, width + Math.max(0, letterGap) * Math.max(0, line.length - 1))
}
function maxLineWidth(text: string, font: ButtonGroupFontParts, letterGap = 0): number {
  return text.split('\n').reduce((max, line) => Math.max(max, measureText(line, font, letterGap)), 0)
}

function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw || raw.startsWith('drawing.') || !isImageUrl(raw)) {
      setImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = raw
    return () => {
      alive = false
    }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}

function ButtonGroupIcon({
  icon,
  width,
  height,
  color,
}: {
  icon: string
  width: number
  height: number
  color: string
}) {
  const raw = (icon ?? '').trim()
  const img = useHtmlImage(raw.startsWith('drawing.') ? '' : raw)
  if (img) {
    const scale = Math.min(width / img.naturalWidth, height / img.naturalHeight)
    const dw = img.naturalWidth * scale
    const dh = img.naturalHeight * scale
    return (
      <KonvaImage
        image={img}
        x={(width - dw) / 2}
        y={(height - dh) / 2}
        width={dw}
        height={dh}
        listening={false}
      />
    )
  }
  const key = raw.replace(/^drawing\./i, '').toLowerCase()
  if (key === 'circle' || key === 'oval') {
    return (
      <Circle
        x={width / 2}
        y={height / 2}
        radius={Math.max(1, Math.min(width, height) * 0.38)}
        fill={solidColor(color, '#8290a3')}
        listening={false}
      />
    )
  }
  if (key === 'triangle' || key === 'triangletransparent') {
    return (
      <Line
        points={[width * 0.2, height * 0.78, width * 0.5, height * 0.2, width * 0.8, height * 0.78]}
        closed
        fill={solidColor(color, '#8290a3')}
        listening={false}
      />
    )
  }
  return (
    <Rect
      x={width * 0.16}
      y={height * 0.16}
      width={width * 0.68}
      height={height * 0.68}
      cornerRadius={Math.min(3, width * 0.14)}
      stroke={solidColor(color, '#8290a3')}
      strokeWidth={1.2}
      listening={false}
    />
  )
}

function makeDataApi(node: ButtonGroupDataNode) {
  return {
    ...node,
    getDisplayName: () => node.displayName,
    getName: () => node.name ?? node.id,
    getId: () => node.id,
    getIcon: () => node.icon,
    getToolTip: () => node.toolTip ?? '',
    s: (key: string) => (node as any)[key],
    a: (key: string) => (node as any)[key],
  }
}

function formatTemplate(raw: string, item: ButtonGroupDataNode, api: Record<string, any>, rawText: string): string {
  const values: Record<string, string> = {
    a: rawText,
    name: item.name ?? item.displayName,
    displayName: item.displayName,
    value: item.value ?? item.displayName,
    id: item.id,
  }
  return raw.replace(/\{([a-zA-Z0-9_]+)(?:\|([^}]*))?\}/g, (_m, key: string, fallback?: string) => {
    if (values[key] !== undefined) return values[key]
    const v = api[key]
    if (v !== undefined && v !== null) return String(v)
    return fallback ?? ''
  })
}

function itemStateKey(
  selected: boolean,
  hovered: boolean,
  active: boolean,
  disabled: boolean,
): string {
  if (disabled) return 'disabledStyle'
  if (selected) {
    if (active) return 'selectActiveStyle'
    if (hovered) return 'selectHoverStyle'
    return 'selectStyle'
  }
  if (active) return 'activeStyle'
  if (hovered) return 'hoverStyle'
  return ''
}

function cornerRadiusForItem(
  radius: number,
  index: number,
  count: number,
  vertical: boolean,
  useSegmented: boolean,
): number | number[] {
  if (!useSegmented || count <= 1) return radius
  if (vertical) {
    if (index === 0) return [radius, radius, 0, 0]
    if (index === count - 1) return [0, 0, radius, radius]
    return 0
  }
  if (index === 0) return [radius, 0, 0, radius]
  if (index === count - 1) return [0, radius, radius, 0]
  return 0
}

function ItemBackgroundImage({
  src,
  width,
  height,
  cornerRadius,
}: {
  src: string
  width: number
  height: number
  cornerRadius: number | number[]
}) {
  const image = useItemImage(src)
  if (!image) return null
  return (
    <KonvaImage
      image={image}
      width={width}
      height={height}
      cornerRadius={cornerRadius}
      listening={false}
    />
  )
}

function ButtonGroupCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, mode, commonProps, updateNode, onNodeEvent } = ctx
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = useMemo(() => resolveButtonGroupConfig(wc), [wc]) as ButtonGroupConfig
  const data = useMemo(
    () => normalizeButtonGroupData(wc.buttonGroupData ?? node.options, createDefaultButtonGroupData()),
    [wc.buttonGroupData, node.options],
  )
  const fnCache = useRef<Map<string, Function | null>>(new Map())
  const momentumRef = useRef<{ raf: number; vx: number; vy: number }>({ raf: 0, vx: 0, vy: 0 })
  const tipLeaveTimerRef = useRef<number | null>(null)
  const viewApi = { width: w, height: h }
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)
  const [scrollX, setScrollX] = useState(0)
  const [scrollY, setScrollY] = useState(0)
  useEffect(
    () => () => {
      if (momentumRef.current.raf) cancelAnimationFrame(momentumRef.current.raf)
      if (tipLeaveTimerRef.current) window.clearTimeout(tipLeaveTimerRef.current)
    },
    [],
  )
  const [hoverRoot, setHoverRoot] = useState(false)
  const dragRef = useRef<{ startX: number; startY: number; startScrollX: number; startScrollY: number; moved: boolean } | null>(null)

  const valueMode = bool(config.valueMode, false)
  const selectedKeys = useMemo(
    () => resolveButtonGroupSelectedKeys(node.selectedOption, data, valueMode),
    [node.selectedOption, data, valueMode],
  )
  const isItemSelected = (item: ButtonGroupDataNode) =>
    selectedKeys.some((token) => buttonGroupItemMatches(item, token, valueMode))

  const computed = useMemo(() => {
    const padding = normalizePadding(config.padding)
    const [padTop, padRight, padBottom, padLeft] = padding
    const drafts: Array<{
      node: ButtonGroupDataNode
      index: number
      width: number
      height: number
      labelStyle: StyleObj
      iconStyle: StyleObj
      borderStyle: StyleObj
      labelFont: ButtonGroupFontParts
      labelVisible: boolean
      labelText: string
      labelWidth: number
      labelHeight: number
      lineHeight: number
      vGap: number
      contentWidth: number
      contentHeight: number
      showIcon: boolean
      icon: string
      iconWidth: number
      iconHeight: number
      iconGap: number
    }> = []
    data.forEach((item, index) => {
      if (item.visible === false) return
      const labelStyle = mergeStyle(config.labelStyle, item.labelStyle)
      const iconStyle = mergeStyle(config.iconStyle, item.iconStyle)
      const borderStyle = mergeStyle(config.borderStyle, item.borderStyle)
      const labelVisible = bool(labelStyle.visible, true)
      const labelText = item.displayName || item.name || ''
      const labelFont = parseButtonGroupFont(textOf(labelStyle.font, '14px arial, sans-serif'), 14)
      const lineHeightRaw = num(labelStyle.lineHeight, 0)
      const lineHeight = lineHeightRaw > 0 ? lineHeightRaw : Math.max(1, Math.round(labelFont.fontSize * 1.2))
      const vGap = num(labelStyle.vGap, 0)
      const letterGap = num(labelStyle.letterGap, 0)
      const lines = Math.max(1, labelText.split('\n').length)
      const labelWidth = labelVisible ? maxLineWidth(labelText, labelFont, letterGap) : 0
      const labelHeight = labelVisible ? lines * lineHeight + Math.max(0, lines - 1) * vGap : 0
      const icon = item.icon || textOf(iconStyle.icon, '')
      const showIcon = Boolean(icon)
      const iconWidth = Math.max(1, num(iconStyle.width, 14))
      const iconHeight = Math.max(1, num(iconStyle.height, 14))
      const iconGap = showIcon && labelVisible ? Math.max(0, num(iconStyle.gap, 0)) : 0
      const contentWidth = (showIcon ? iconWidth : 0) + (labelVisible ? labelWidth : 0) + iconGap
      const contentHeight = Math.max(showIcon ? iconHeight : 0, labelVisible ? labelHeight : 0)
      const fixedW = num(config.layoutStyle?.width, 0)
      const fixedH = num(config.layoutStyle?.height, 0)
      const itemWidth = fixedW > 0 && fixedH > 0 ? fixedW : contentWidth + padLeft + padRight
      const itemHeight = fixedW > 0 && fixedH > 0 ? fixedH : contentHeight + padTop + padBottom
      drafts.push({
        node: item,
        index,
        width: Math.max(1, itemWidth),
        height: Math.max(1, itemHeight),
        labelStyle,
        iconStyle,
        borderStyle,
        labelFont,
        labelVisible,
        labelText,
        labelWidth,
        labelHeight,
        lineHeight,
        vGap,
        contentWidth,
        contentHeight,
        showIcon,
        icon,
        iconWidth,
        iconHeight,
        iconGap,
      })
    })

    const boxDirection = textOf(config.layoutStyle?.boxDirection, '')
    if (boxDirection) {
      const hGap = Math.max(0, num(config.layoutStyle?.hGap, 0))
      const vGap = Math.max(0, num(config.layoutStyle?.vGap, 0))
      const vertical = boxDirection.startsWith('top') || boxDirection.startsWith('bottom')
      const reverse =
        boxDirection.startsWith('right') ||
        boxDirection.startsWith('bottom') ||
        boxDirection.startsWith('bottom-right') ||
        boxDirection.startsWith('top-right')
      let cursorX = 0
      let cursorY = 0
      let lineHeight = 0
      let maxWidth = 0
      const placed: Array<{ draft: (typeof drafts)[number]; x: number; y: number }> = []
      if (vertical) {
        for (const draft of drafts) {
          if (cursorY > 0 && cursorY + draft.height > h + 0.001) {
            cursorX += lineHeight + hGap
            cursorY = 0
            lineHeight = 0
          }
          placed.push({ draft, x: cursorX, y: cursorY })
          cursorY += draft.height + vGap
          lineHeight = Math.max(lineHeight, draft.width)
          maxWidth = Math.max(maxWidth, cursorX + draft.width)
        }
      } else {
        for (const draft of drafts) {
          if (cursorX > 0 && cursorX + draft.width > w + 0.001) {
            cursorY += lineHeight + vGap
            cursorX = 0
            lineHeight = 0
          }
          placed.push({ draft, x: cursorX, y: cursorY })
          cursorX += draft.width + hGap
          lineHeight = Math.max(lineHeight, draft.height)
        }
      }
      const contentMaxX = placed.reduce((m, p) => Math.max(m, p.x + p.draft.width), 0)
      const contentMaxY = placed.reduce((m, p) => Math.max(m, p.y + p.draft.height), 0)
      const shiftX = reverse ? Math.max(0, w - contentMaxX) : 0
      const shiftY = reverse ? Math.max(0, h - contentMaxY) : 0
      const items: ItemGeometry[] = placed.map(({ draft, x, y }) => ({
        node: draft.node,
        index: draft.index,
        x: x + shiftX,
        y: y + shiftY,
        width: draft.width,
        height: draft.height,
        labelStyle: draft.labelStyle,
        iconStyle: draft.iconStyle,
        borderStyle: draft.borderStyle,
        labelFont: draft.labelFont,
        labelVisible: draft.labelVisible,
        labelText: draft.labelText,
        labelWidth: draft.labelWidth,
        labelHeight: draft.labelHeight,
        lineHeight: draft.lineHeight,
        vGap: draft.vGap,
        contentWidth: draft.contentWidth,
        contentHeight: draft.contentHeight,
        showIcon: draft.showIcon,
        icon: draft.icon,
        iconWidth: draft.iconWidth,
        iconHeight: draft.iconHeight,
        iconGap: draft.iconGap,
      }))
      return { items, contentWidth: contentMaxX, contentHeight: contentMaxY, segmented: false, horizontal: !vertical }
    }

    const vertical = bool(config.vertical, false)
    const gap = Math.max(0, num(config.gap, 0))
    const items: ItemGeometry[] = []
    if (vertical) {
      const maxWidth = drafts.reduce((m, d) => Math.max(m, d.width), 0)
      const totalHeight = drafts.reduce((sum, d) => sum + d.height, 0) + Math.max(0, drafts.length - 1) * gap
      const groupAlign = textOf(config.groupAlign, 'left')
      const groupVAlign = textOf(config.groupVAlign, 'top')
      const startX = groupAlign === 'center' ? (w - maxWidth) / 2 : groupAlign === 'right' ? w - maxWidth : 0
      const startY = groupVAlign === 'middle' ? (h - totalHeight) / 2 : groupVAlign === 'bottom' ? h - totalHeight : 0
      let y = startY
      for (const draft of drafts) {
        items.push({
          node: draft.node,
          index: draft.index,
          x: startX,
          y,
          width: maxWidth,
          height: draft.height,
          labelStyle: draft.labelStyle,
          iconStyle: draft.iconStyle,
          borderStyle: draft.borderStyle,
          labelFont: draft.labelFont,
          labelVisible: draft.labelVisible,
          labelText: draft.labelText,
          labelWidth: draft.labelWidth,
          labelHeight: draft.labelHeight,
          lineHeight: draft.lineHeight,
          vGap: draft.vGap,
          contentWidth: draft.contentWidth,
          contentHeight: draft.contentHeight,
          showIcon: draft.showIcon,
          icon: draft.icon,
          iconWidth: draft.iconWidth,
          iconHeight: draft.iconHeight,
          iconGap: draft.iconGap,
        })
        y += draft.height + gap
      }
      return {
        items,
        contentWidth: Math.max(maxWidth, startX + maxWidth),
        contentHeight: Math.max(totalHeight, startY + totalHeight),
        segmented: gap === 0,
        horizontal: false,
      }
    }
    const maxHeight = drafts.reduce((m, d) => Math.max(m, d.height), 0)
    const totalWidth = drafts.reduce((sum, d) => sum + d.width, 0) + Math.max(0, drafts.length - 1) * gap
    const groupAlign = textOf(config.groupAlign, 'left')
    const groupVAlign = textOf(config.groupVAlign, 'top')
    const startX = groupAlign === 'center' ? (w - totalWidth) / 2 : groupAlign === 'right' ? w - totalWidth : 0
    const startY = groupVAlign === 'middle' ? (h - maxHeight) / 2 : groupVAlign === 'bottom' ? h - maxHeight : 0
    let x = startX
    for (const draft of drafts) {
      items.push({
        node: draft.node,
        index: draft.index,
        x,
        y: startY,
        width: draft.width,
        height: maxHeight,
        labelStyle: draft.labelStyle,
        iconStyle: draft.iconStyle,
        borderStyle: draft.borderStyle,
        labelFont: draft.labelFont,
        labelVisible: draft.labelVisible,
        labelText: draft.labelText,
        labelWidth: draft.labelWidth,
        labelHeight: draft.labelHeight,
        lineHeight: draft.lineHeight,
        vGap: draft.vGap,
        contentWidth: draft.contentWidth,
        contentHeight: draft.contentHeight,
        showIcon: draft.showIcon,
        icon: draft.icon,
        iconWidth: draft.iconWidth,
        iconHeight: draft.iconHeight,
        iconGap: draft.iconGap,
      })
      x += draft.width + gap
    }
    return {
      items,
      contentWidth: Math.max(totalWidth, startX + totalWidth),
      contentHeight: Math.max(maxHeight, startY + maxHeight),
      segmented: gap === 0,
      horizontal: true,
    }
  }, [data, config, w, h])

  const scrollCfg = asRecord(config.scrollbarStyle)
  const scrollable = bool(scrollCfg.scrollable, true)
  const contentWidth = Math.max(0, computed.contentWidth)
  const contentHeight = Math.max(0, computed.contentHeight)
  const maxScrollX = scrollable ? Math.max(0, contentWidth - w) : 0
  const maxScrollY = scrollable ? Math.max(0, contentHeight - h) : 0
  const effectiveScrollX = clamp(scrollX, 0, maxScrollX)
  const effectiveScrollY = clamp(scrollY, 0, maxScrollY)

  useEffect(() => {
    if (scrollX > maxScrollX) setScrollX(maxScrollX)
  }, [scrollX, maxScrollX])
  useEffect(() => {
    if (scrollY > maxScrollY) setScrollY(maxScrollY)
  }, [scrollY, maxScrollY])
  const dataKey = data.map((d) => `${d.id}:${d.displayName}:${d.visible ?? ''}:${d.disabled ?? ''}`).join('|')
  useEffect(() => {
    setScrollX(0)
    setScrollY(0)
  }, [dataKey, config.layoutStyle?.boxDirection, config.vertical, config.gap])

  useEffect(() => {
    const auto = asRecord(scrollCfg.autoScrollStyle)
    const direction = textOf(auto.direction, '')
    if (!scrollable || (direction !== 'v' && direction !== 'vertical' && direction !== 'h' && direction !== 'horizontal')) return
    if (bool(auto.pauseWhenHover, true) && (hoverId !== null || hoverRoot)) return
    const horizontal = direction === 'h' || direction === 'horizontal'
    const limit = horizontal ? maxScrollX : maxScrollY
    if (limit <= 0) return
    const step = Math.max(0.1, num(auto.step, 1))
    const animationType = textOf(auto.animationType, 'loop')
    const walkDistance = Math.max(1, num(auto.walkDistance, 20))
    const pauseDuration = Math.max(0, num(auto.pauseDuration, 1000))
    const apply = horizontal ? setScrollX : setScrollY
    let pos = clamp(horizontal ? effectiveScrollX : effectiveScrollY, 0, limit)
    let directionSign = 1
    let target = Math.min(limit, pos + walkDistance)
    let pauseUntil = 0
    const interval = window.setInterval(() => {
      const now = Date.now()
      if (now < pauseUntil) return
      if (animationType === 'walk-stop') {
        pos = Math.min(target, pos + step)
        apply(pos)
        if (pos >= target) {
          if (target >= limit) {
            pos = 0
            target = Math.min(limit, walkDistance)
            apply(0)
          } else target = Math.min(limit, target + walkDistance)
          pauseUntil = now + pauseDuration
        }
        return
      }
      if (animationType === 'pingpong') {
        pos += directionSign * step
        if (pos >= limit) {
          pos = limit
          directionSign = -1
        } else if (pos <= 0) {
          pos = 0
          directionSign = 1
        }
        apply(pos)
        return
      }
      pos += step
      if (pos > limit) pos = 0
      apply(pos)
    }, 16)
    return () => window.clearInterval(interval)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scrollCfg.autoScrollStyle, scrollable, maxScrollX, maxScrollY, hoverId, hoverRoot])

  const hoveredItem = hoverId ? computed.items.find((item) => item.node.id === hoverId) ?? null : null

  const callHandleEvent = (event: Record<string, any>) => {
    runNodeComponentEvent(node, event, viewApi as unknown as Record<string, unknown>)
  }

  const fireClickEvent = (item: ButtonGroupDataNode, selected: boolean, disabled: boolean, rect?: { x: number; y: number; width: number; height: number }) => {
    const dataApi = makeDataApi(item)
    const event = {
      nativeEvent: undefined,
      kind: 'click',
      type: 'click',
      buttonData: dataApi,
      data: dataApi,
      label: item.displayName,
      selected,
      disabled,
      rect,
    }
    callHandleEvent(event)
    onNodeEvent?.(node.id, 'click')
  }

  const fireChangeEvent = (oldValue: string[], newValue: string[]) => {
    const event = {
      kind: 'change',
      type: 'change',
      oldValue,
      newValue,
      data: newValue.map((key) => makeDataApi(data.find((d) => buttonGroupItemMatches(d, key, valueMode)) ?? data[0]!)).filter(Boolean),
    }
    callHandleEvent(event)
    onNodeEvent?.(node.id, 'valueChange')
  }

  const syncCheckedData = (keys: string[]) => {
    const nextData = data.map((item) => {
      const checked = keys.some((key) => buttonGroupItemMatches(item, key, valueMode))
      if (item.checked === checked) return item
      return { ...item, checked }
    })
    return {
      ...wc,
      buttonGroupData: nextData,
      options: nextData.map((item) => item.displayName),
    }
  }

  const selectItem = (item: ButtonGroupDataNode) => {
    const currentTokens = selectedKeys.slice()
    const key = buttonGroupItemKey(item, valueMode)
    const wasSelected = isItemSelected(item)
    const multiple = bool(config.multiple, false)
    const cancelable = bool(config.cancelableWhenSingle, false)
    let nextKeys: string[]
    if (multiple) {
      nextKeys = wasSelected
        ? currentTokens.filter((token) => !buttonGroupItemMatches(item, token, valueMode))
        : [...currentTokens, key]
    } else if (wasSelected) {
      nextKeys = cancelable ? [] : currentTokens
    } else {
      nextKeys = [key]
    }
    const oldValue = currentTokens.slice()
    const newValue = nextKeys.slice()
    const changed = oldValue.join('\u0001') !== newValue.join('\u0001')
    if (changed) {
      updateNode?.({
        selectedOption: nextKeys.join(','),
        widgetConfig: syncCheckedData(nextKeys) as Node2DWidgetConfig,
      })
      fireChangeEvent(oldValue, newValue)
    }
  }

  const handleItemClick = (item: ItemGeometry) => {
    if (mode !== 'preview') return
    const disabled = Boolean(config.disabled || item.node.disabled)
    const selected = isItemSelected(item.node)
    if (disabled) {
      if (bool(config.disabledStyle?.triggerEvent, false)) {
        fireClickEvent(item.node, selected, true, { x: item.x, y: item.y, width: item.width, height: item.height })
      }
      return
    }
    const selectableCode = textOf(config.isSelectable, '')
    if (selectableCode.trim()) {
      const info = {
        rect: { x: item.x, y: item.y, width: item.width, height: item.height },
        data: makeDataApi(item.node),
        disabled,
        selected,
      }
      const result = callUserFunction(fnCache.current, selectableCode, ['info', 'data', 'view'], [info, makeDataApi(item.node), viewApi])
      if (result === false) return
    }
    if (bool(config.checkMode, true)) selectItem(item.node)
    fireClickEvent(item.node, selected, false, { x: item.x, y: item.y, width: item.width, height: item.height })
  }

  const stageRef = useRef<Konva.Stage | null>(null)
  const setCursor = (value: string) => {
    if (mode !== 'preview') return
    const stage = stageRef.current
    if (stage) stage.container().style.cursor = value
  }
  const getStageFromEvent = (e: Konva.KonvaEventObject<MouseEvent>): Konva.Stage | null => {
    const stage = e.target.getStage()
    if (stage) stageRef.current = stage
    return stage
  }

  const startPan = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (
      mode !== 'preview' ||
      !scrollable ||
      (maxScrollX <= 0 && maxScrollY <= 0) ||
      !bool(scrollCfg.pannable, true) ||
      e.evt.button !== 0
    ) {
      return
    }
    const stage = getStageFromEvent(e)
    const scale = stage ? stage.scaleX() || 1 : 1
    dragRef.current = {
      startX: e.evt.clientX,
      startY: e.evt.clientY,
      startScrollX: effectiveScrollX,
      startScrollY: effectiveScrollY,
      moved: false,
    }
    const onMove = (ev: MouseEvent) => {
      const drag = dragRef.current
      if (!drag) return
      const dx = ev.clientX - drag.startX
      const dy = ev.clientY - drag.startY
      if (Math.abs(dx) + Math.abs(dy) > 3) drag.moved = true
      setScrollX(clamp(drag.startScrollX - dx / Math.max(0.05, scale), 0, maxScrollX))
      setScrollY(clamp(drag.startScrollY - dy / Math.max(0.05, scale), 0, maxScrollY))
    }
    const onUp = () => {
      dragRef.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const items: ItemGeometry[] = computed.items
  const renderItem = (item: ItemGeometry) => {
    const itemNode = item.node
    const disabled = Boolean(config.disabled || itemNode.disabled)
    const selected = BoolSelected(isItemSelected(itemNode), bool(config.checkMode, true))
    const hovered = hoverId === itemNode.id && !disabled
    const active = activeId === itemNode.id && !disabled
    const stateKey = itemStateKey(selected, hovered, active, disabled)
    const stateStyle = stateKey ? mergeStyle(config[stateKey], itemNode[stateKey]) : {}
    const pickColor = (base: string, prop: string, itemProp?: string): string => {
      const direct = itemProp ? (itemNode as Record<string, any>)[itemProp] : undefined
      if (typeof direct === 'string' && direct.trim()) return direct
      const fromState = stateStyle[prop]
      if (typeof fromState === 'string' && fromState.trim()) return stateStyle[prop]
      return base
    }
    const background = pickColor(textOf(itemNode.background, textOf(config.background, '')), 'background')
    const backgroundImage =
      textOf(stateStyle.backgroundImage, '') ||
      textOf(itemNode.backgroundImage, '') ||
      textOf(config.backgroundImage, '')
    const borderColor = pickColor(textOf(item.borderStyle.color, '#ffffff'), 'borderColor', 'borderColor')
    const borderWidth = Math.max(0, num(item.borderStyle.width, 0))
    const borderPattern = Array.isArray(item.borderStyle.pattern)
      ? item.borderStyle.pattern.map((v: unknown) => num(v, 0)).filter((v: number) => v > 0)
      : []
    const borderCap = (['butt', 'round', 'square'].includes(textOf(item.borderStyle.cap, 'butt'))
      ? textOf(item.borderStyle.cap, 'butt')
      : 'butt') as 'butt' | 'round' | 'square'
    const borderJoin = (['miter', 'round', 'bevel'].includes(textOf(item.borderStyle.join, 'round'))
      ? textOf(item.borderStyle.join, 'round')
      : 'round') as 'miter' | 'round' | 'bevel'
    const radius = Math.max(0, num(item.borderStyle.cornerRadius, 0))
    const segmented = computed.segmented
    const cornerRadius = cornerRadiusForItem(radius, item.index, data.length, !computed.horizontal, segmented)
    const scale = Math.max(0.01, num(stateStyle.scale, 1))
    const labelColor = pickColor(
      textOf(item.labelStyle.color, 'rgb(255,255,255)'),
      'labelColor',
      'labelColor',
    )
    const labelFont = item.labelFont
    const stateFont = textOf(stateStyle.font, '')
    const effectiveFont = stateFont ? parseButtonGroupFont(stateFont, labelFont.fontSize) : labelFont
    const labelShadowColor = pickColor(
      textOf(item.labelStyle.shadowColor, ''),
      'labelShadowColor',
      'labelShadowColor',
    )
    const labelDecoration = textOf(stateStyle.labelDecoration, '') || textOf(item.labelStyle.decoration, '')
    const labelStrokeColor = textOf(item.labelStyle.strokeColor, '')
    const labelStrokeWidth = Math.max(0, num(item.labelStyle.strokeWidth, 0))
    const shadowBlur = Math.max(0, num(item.labelStyle.shadowBlur, 0))
    const shadowOffsetX = num(item.labelStyle.shadowOffsetX, 0)
    const shadowOffsetY = num(item.labelStyle.shadowOffsetY, 0)
    const labelOffsetX = num(item.labelStyle.offsetX, 0)
    const labelOffsetY = num(item.labelStyle.offsetY, 0)
    const icon = textOf(stateStyle.icon, '') || item.icon
    const iconColor = pickColor(textOf(item.iconStyle.color, '#ffffff'), 'iconColor', 'iconColor')
    const iconPosition = (['left', 'right', 'top', 'bottom'].includes(textOf(item.iconStyle.position, 'left'))
      ? textOf(item.iconStyle.position, 'left')
      : 'left') as 'left' | 'right' | 'top' | 'bottom'
    const iconOffsetX = num(item.iconStyle.offsetX, 0)
    const iconOffsetY = num(item.iconStyle.offsetY, 0)
    const labelAlign = (['left', 'center', 'right'].includes(textOf(item.labelStyle.align, 'center'))
      ? textOf(item.labelStyle.align, 'center')
      : 'center') as 'left' | 'center' | 'right'
    const showIcon = Boolean(icon)
    const totalContentW = (showIcon ? item.iconWidth : 0) + (item.labelVisible ? item.labelWidth : 0) + item.iconGap
    const totalContentH = Math.max(showIcon ? item.iconHeight : 0, item.labelVisible ? item.labelHeight : 0)
    const startX = (item.width - totalContentW) / 2
    const startY = (item.height - totalContentH) / 2
    let iconX = startX + iconOffsetX
    let iconY = startY + (totalContentH - item.iconHeight) / 2 + iconOffsetY
    let labelX = startX
    let labelY = startY + (totalContentH - item.labelHeight) / 2
    if (showIcon) {
      if (iconPosition === 'left') {
        labelX = startX + item.iconWidth + item.iconGap
      } else if (iconPosition === 'right') {
        iconX = startX + totalContentW - item.iconWidth
        labelX = startX
      } else if (iconPosition === 'top') {
        labelX = startX
        labelY = startY + item.iconHeight + item.iconGap
      } else {
        iconX = startX + (totalContentW - item.iconWidth) / 2
        iconY = startY + totalContentH - item.iconHeight + iconOffsetY
        labelX = startX
        labelY = startY
      }
    }
    if (labelAlign === 'center') labelX = startX + (totalContentW - item.labelWidth) / 2
    else if (labelAlign === 'right') labelX = startX + totalContentW - item.labelWidth
    labelX += labelOffsetX
    labelY += labelOffsetY
    const imageUrl = backgroundImage.trim()
    const bgPaint = paintToKonvaProps(background, 0, 0, item.width, item.height, 'rgba(0,0,0,0)')
    const borderDash = borderPattern.length > 0 ? borderPattern : undefined
    const content = (
      <Group
        x={item.width / 2}
        y={item.height / 2}
        scaleX={scale}
        scaleY={scale}
        offsetX={item.width / 2}
        offsetY={item.height / 2}
      >
        <Rect
          width={item.width}
          height={item.height}
          cornerRadius={cornerRadius}
          {...bgPaint}
        />
        <ItemBackgroundImage src={imageUrl} width={item.width} height={item.height} cornerRadius={cornerRadius} />
        {borderWidth > 0 ? (
          <Rect
            x={borderWidth / 2}
            y={borderWidth / 2}
            width={Math.max(0, item.width - borderWidth)}
            height={Math.max(0, item.height - borderWidth)}
            cornerRadius={cornerRadius}
            stroke={solidColor(borderColor, '#ffffff')}
            strokeWidth={borderWidth}
            dash={borderDash}
            dashOffset={num(item.borderStyle.dashOffset, 0)}
            lineCap={borderCap}
            lineJoin={borderJoin}
            listening={false}
          />
        ) : null}
        {showIcon ? (
          <Group x={iconX} y={iconY} listening={false}>
            <ButtonGroupIcon icon={icon} width={item.iconWidth} height={item.iconHeight} color={iconColor} />
          </Group>
        ) : null}
        {item.labelVisible && item.labelText ? (
          <Text
            x={labelX}
            y={labelY}
            width={Math.max(1, item.labelWidth)}
            height={Math.max(1, item.labelHeight)}
            text={item.labelText}
            fill={labelColor}
            fontFamily={effectiveFont.fontFamily}
            fontSize={effectiveFont.fontSize}
            fontStyle={buttonGroupFontStyle(effectiveFont)}
            align={labelAlign}
            verticalAlign="middle"
            lineHeight={Math.max(0.1, item.lineHeight / Math.max(1, effectiveFont.fontSize))}
            wrap="none"
            letterSpacing={Math.max(0, num(item.labelStyle.letterGap, 0))}
            textDecoration={labelDecoration || undefined}
            stroke={labelStrokeWidth > 0 ? labelStrokeColor : undefined}
            strokeWidth={labelStrokeWidth}
            fillAfterStrokeEnabled
            shadowColor={labelShadowColor || undefined}
            shadowBlur={labelShadowColor ? shadowBlur : 0}
            shadowOffsetX={shadowOffsetX}
            shadowOffsetY={shadowOffsetY}
            listening={false}
          />
        ) : null}
      </Group>
    )
    return (
      <Group
        key={`${itemNode.id}-${item.index}`}
        x={item.x}
        y={item.y}
        listening={mode === 'preview'}
        onMouseEnter={(e) => {
          if (mode !== 'preview') return
          setHoverId(itemNode.id)
          if (disabled) setCursor(textOf(config.disabledStyle?.cursor, 'not-allowed') || 'not-allowed')
          else {
            const hoverCursor = textOf(stateStyle.cursor, '') || textOf(config.hoverStyle?.cursor, 'pointer')
            setCursor(hoverCursor || 'pointer')
          }
          if (e.target.getStage()) stageRef.current = e.target.getStage()
        }}
        onMouseLeave={() => {
          if (mode !== 'preview') return
          if (hoverId === itemNode.id) setHoverId(null)
          if (activeId === itemNode.id) setActiveId(null)
          setCursor('default')
        }}
        onMouseDown={(e) => {
          if (mode !== 'preview' || disabled) return
          setActiveId(itemNode.id)
          if (e.target.getStage()) stageRef.current = e.target.getStage()
        }}
        onMouseUp={() => {
          if (mode !== 'preview') return
          if (activeId === itemNode.id) setActiveId(null)
        }}
        onClick={(e) => {
          if (mode !== 'preview') return
          e.cancelBubble = true
          handleItemClick(item)
        }}
      >
        {content}
      </Group>
    )
  }

  const scrollbarNodes: ReactNode[] = []
  const autoHide = bool(scrollCfg.autoHideScrollbar, false)
  const showBar = !autoHide || hoverRoot || hoverId !== null
  const rawBarWidth = Math.max(1, num(scrollCfg.scrollbarWidth, 6))
  const interactiveSize = Math.max(0, num(scrollCfg.scrollbarInteractiveSize, 0))
  const barW = Math.max(
    1,
    bool(scrollCfg.scrollbarWidthAbsolute, false)
      ? rawBarWidth / Math.max(0.05, ctx.canvasScale || 1)
      : rawBarWidth,
    interactiveSize,
  )
  const gap = Math.max(0, num(scrollCfg.scrollbarGap, 0))
  const [padTop, padRight, padBottom, padLeft] = normalizePadding(scrollCfg.padding)
  const track = asRecord(scrollCfg.trackStyle)
  const trackColor = textOf(track.color, '')
  const trackRadius = Math.max(0, num(track.cornerRadius, 0))
  const extend = Math.max(0, num(track.extendSize, 0))
  if (scrollable && showBar && maxScrollY > 0) {
    const x = w - gap - padRight - barW
    const viewH = Math.max(8, h - padTop - padBottom)
    const thumbH = Math.max(16, (viewH / Math.max(viewH, contentHeight)) * viewH)
    const thumbY = padTop + (viewH - Math.min(viewH, thumbH)) * (maxScrollY > 0 ? effectiveScrollY / maxScrollY : 0)
    if (trackColor) {
      scrollbarNodes.push(
        <Rect
          key="bg-scroll-track-v"
          x={x - extend}
          y={padTop}
          width={barW + extend * 2}
          height={viewH}
          cornerRadius={trackRadius || barW / 2}
          {...paintToKonvaProps(trackColor, x - extend, padTop, barW + extend * 2, viewH, 'rgba(0,0,0,0)')}
          listening={false}
        />,
      )
    }
    scrollbarNodes.push(
      <Rect
        key="bg-scroll-thumb-v"
        x={x}
        y={thumbY}
        width={barW}
        height={Math.min(viewH, thumbH)}
        cornerRadius={trackRadius || barW / 2}
        {...paintToKonvaProps(textOf(scrollCfg.scrollbarColor, ''), x, thumbY, barW, thumbH, 'rgba(23,139,255,0.60)')}
        listening={false}
      />,
    )
  }
  if (scrollable && showBar && maxScrollX > 0) {
    const y = h - gap - padBottom - barW
    const viewW = Math.max(8, w - padLeft - padRight)
    const thumbW = Math.max(16, (viewW / Math.max(viewW, contentWidth)) * viewW)
    const thumbX = padLeft + (viewW - Math.min(viewW, thumbW)) * (maxScrollX > 0 ? effectiveScrollX / maxScrollX : 0)
    if (trackColor) {
      scrollbarNodes.push(
        <Rect
          key="bg-scroll-track-h"
          x={padLeft}
          y={y - extend}
          width={viewW}
          height={barW + extend * 2}
          cornerRadius={trackRadius || barW / 2}
          {...paintToKonvaProps(trackColor, padLeft, y - extend, viewW, barW + extend * 2, 'rgba(0,0,0,0)')}
          listening={false}
        />,
      )
    }
    scrollbarNodes.push(
      <Rect
        key="bg-scroll-thumb-h"
        x={thumbX}
        y={y}
        width={Math.min(viewW, thumbW)}
        height={barW}
        cornerRadius={trackRadius || barW / 2}
        {...paintToKonvaProps(textOf(scrollCfg.scrollbarColor, ''), thumbX, y, thumbW, barW, 'rgba(23,139,255,0.60)')}
        listening={false}
      />,
    )
  }

  let tooltipNode: ReactNode = null
  const pop = asRecord(config.popoverStyle)
  const popTrigger = textOf(pop.trigger, 'hover')
  if (mode === 'preview' && hoveredItem && popTrigger !== '') {
    const item = hoveredItem
    const rawTip = textOf(item.node.toolTip, '')
    const popImage = textOf(pop.image, '').trim()
    const showTooltipContent = bool(config.toolTipEnabled, true) && Boolean(rawTip.trim())
    if (showTooltipContent || popImage) {
      const info = {
        data: makeDataApi(item.node),
        label: item.node.displayName,
        disabled: Boolean(config.disabled || item.node.disabled),
        selected: isItemSelected(item.node),
      }
      const api = makeDataApi(item.node)
      let text = rawTip
      const formatterCode = textOf(config.getToolTipFormatter, '')
      const formatted = formatterCode.trim()
        ? callUserFunction(fnCache.current, formatterCode, ['info', 'data', 'view'], [info, api, viewApi])
        : undefined
      if (typeof formatted === 'string') text = formatted
      else if (textOf(config.toolTipFormatter, '').trim()) {
        text = formatTemplate(textOf(config.toolTipFormatter, ''), item.node, api, rawTip)
      }
      const attrCode = textOf(config.getToolTipAttr, '')
      const attr = attrCode.trim()
        ? asRecord(callUserFunction(fnCache.current, attrCode, ['info', 'data', 'view'], [info, api, viewApi]))
        : {}
      const sizeCode = textOf(config.getToolTipSize, '')
      const size = sizeCode.trim()
        ? asRecord(callUserFunction(fnCache.current, sizeCode, ['info', 'data', 'view'], [info, api, viewApi]))
        : {}
      const font = '12px arial, sans-serif'
      const tipImage = popImage || (showTooltipContent ? textOf(config.toolTipImage, '').trim() : '')
      const tipPadding = tipImage ? 28 : 16
      const textWidth = showTooltipContent ? measureText(text, parseButtonGroupFont(font, 12)) : 0
      const boxW = Math.max(18, num(pop.width, 0) > 0 ? num(pop.width, 0) : showTooltipContent ? num(size.width, textWidth + tipPadding + 4) : 32)
      const boxH = Math.max(18, num(pop.height, 0) > 0 ? num(pop.height, 0) : showTooltipContent ? num(size.height, 24) : 32)
      const distance = Math.max(0, num(pop.distance, 6))
      const anchorX = item.x - effectiveScrollX
      const anchorY = item.y - effectiveScrollY
      const placement = textOf(pop.placement, 'top')
      let tx = clamp(anchorX + item.width / 2 - boxW / 2, 0, Math.max(0, w - boxW))
      let ty = clamp(anchorY - boxH - distance, 0, Math.max(0, h - boxH))
      if (placement === 'bottom') ty = clamp(anchorY + item.height + distance, 0, Math.max(0, h - boxH))
      else if (placement === 'left') {
        tx = clamp(anchorX - boxW - distance, 0, Math.max(0, w - boxW))
        ty = clamp(anchorY + item.height / 2 - boxH / 2, 0, Math.max(0, h - boxH))
      } else if (placement === 'right') {
        tx = clamp(anchorX + item.width + distance, 0, Math.max(0, w - boxW))
        ty = clamp(anchorY + item.height / 2 - boxH / 2, 0, Math.max(0, h - boxH))
      } else if (placement === 'topLeft') {
        tx = clamp(anchorX, 0, Math.max(0, w - boxW))
        ty = clamp(anchorY - boxH - distance, 0, Math.max(0, h - boxH))
      } else if (placement === 'topRight') {
        tx = clamp(anchorX + item.width - boxW, 0, Math.max(0, w - boxW))
        ty = clamp(anchorY - boxH - distance, 0, Math.max(0, h - boxH))
      } else if (placement === 'rightTop') {
        tx = clamp(anchorX + item.width + distance, 0, Math.max(0, w - boxW))
        ty = clamp(anchorY, 0, Math.max(0, h - boxH))
      } else if (placement === 'rightBottom') {
        tx = clamp(anchorX + item.width + distance, 0, Math.max(0, w - boxW))
        ty = clamp(anchorY + item.height - boxH, 0, Math.max(0, h - boxH))
      } else if (placement === 'bottomRight') {
        tx = clamp(anchorX + item.width - boxW, 0, Math.max(0, w - boxW))
        ty = clamp(anchorY + item.height + distance, 0, Math.max(0, h - boxH))
      } else if (placement === 'bottomLeft') {
        tx = clamp(anchorX, 0, Math.max(0, w - boxW))
        ty = clamp(anchorY + item.height + distance, 0, Math.max(0, h - boxH))
      } else if (placement === 'leftBottom') {
        tx = clamp(anchorX - boxW - distance, 0, Math.max(0, w - boxW))
        ty = clamp(anchorY + item.height - boxH, 0, Math.max(0, h - boxH))
      } else if (placement === 'leftTop') {
        tx = clamp(anchorX - boxW - distance, 0, Math.max(0, w - boxW))
        ty = clamp(anchorY, 0, Math.max(0, h - boxH))
      }
      const bg = textOf(attr.background, 'rgba(0,7,38,0.90)')
      const color = textOf(attr.color, '#ffffff')
      const border = textOf(attr.borderColor, 'rgba(91,181,249,0.5)')
      tooltipNode = (
        <Group x={tx} y={ty} listening={false}>
          <Rect width={boxW} height={boxH} cornerRadius={Math.min(4, boxH / 4)} fill={bg} stroke={border} strokeWidth={1} />
          {tipImage ? (
            <Group x={8} y={(boxH - 14) / 2}>
              <ItemBackgroundImage src={tipImage} width={14} height={14} cornerRadius={0} />
            </Group>
          ) : null}
          <Text
            x={tipImage ? 26 : 8}
            y={0}
            width={Math.max(1, boxW - (tipImage ? 34 : 16))}
            height={boxH}
            text={text}
            fill={color}
            fontFamily="arial, sans-serif"
            fontSize={Math.min(14, Math.max(8, boxH * 0.5))}
            align="left"
            verticalAlign="middle"
            wrap="none"
            ellipsis
          />
        </Group>
      )
    }
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={Math.max(1, w)}
        height={Math.max(1, h)}
        fill="transparent"
        onMouseEnter={() => {
          if (tipLeaveTimerRef.current) {
            window.clearTimeout(tipLeaveTimerRef.current)
            tipLeaveTimerRef.current = null
          }
          setHoverRoot(true)
        }}
        onMouseLeave={(e) => {
          setHoverRoot(false)
          const pop = asRecord(config.popoverStyle)
          if (textOf(pop.trigger, 'hover') === 'hover' && pop.hideLater !== false) {
            if (tipLeaveTimerRef.current) window.clearTimeout(tipLeaveTimerRef.current)
            tipLeaveTimerRef.current = window.setTimeout(() => {
              setHoverId(null)
              setActiveId(null)
              tipLeaveTimerRef.current = null
            }, 160)
          } else {
            setHoverId(null)
            setActiveId(null)
          }
          if (mode === 'preview' && e.target.getStage()) e.target.getStage()!.container().style.cursor = 'default'
        }}
        onMouseDown={startPan}
        onWheel={(e) => {
          if (!scrollable || (maxScrollX <= 0 && maxScrollY <= 0)) return
          e.evt.preventDefault()
          if (bool(scrollCfg.stopPropagation, false)) e.cancelBubble = true
          const speed = Math.max(0.01, num(scrollCfg.scrollSpeed, 1))
          const dx = Number(e.evt.deltaX || 0)
          const dy = Number(e.evt.deltaY || 0)
          const horizontal = e.evt.shiftKey || Math.abs(dx) > Math.abs(dy)
          const vx = horizontal ? (dx || dy) / speed : 0
          const vy = horizontal ? 0 : dy / speed
          if (bool(scrollCfg.momentumScroll, true)) {
            const state = momentumRef.current
            state.vx += vx * 0.45
            state.vy += vy * 0.45
            if (!state.raf) {
              const tick = () => {
                state.vx *= 0.9
                state.vy *= 0.9
                if (Math.abs(state.vx) < 0.2 && Math.abs(state.vy) < 0.2) {
                  state.vx = 0
                  state.vy = 0
                  state.raf = 0
                  return
                }
                if (Math.abs(state.vx) >= 0.2 && maxScrollX > 0) setScrollX((prev) => clamp(prev + state.vx, 0, maxScrollX))
                if (Math.abs(state.vy) >= 0.2 && maxScrollY > 0) setScrollY((prev) => clamp(prev + state.vy, 0, maxScrollY))
                state.raf = requestAnimationFrame(tick)
              }
              state.raf = requestAnimationFrame(tick)
            }
          } else if (horizontal && maxScrollX > 0) {
            setScrollX((prev) => clamp(prev + vx, 0, maxScrollX))
          } else if (maxScrollY > 0) {
            setScrollY((prev) => clamp(prev + vy, 0, maxScrollY))
          }
        }}
      />
      <Group
        clipFunc={(context) => {
          context.beginPath()
          context.rect(0, 0, Math.max(1, w), Math.max(1, h))
        }}
      >
        <Group x={-effectiveScrollX} y={-effectiveScrollY}>
          {items.map((item) => renderItem(item))}
        </Group>
      </Group>
      {scrollbarNodes}
      {tooltipNode}
    </Group>
  )
}

function BoolSelected(selected: boolean, checkMode: boolean): boolean {
  return checkMode && selected
}

function useItemImage(src: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!src || !isImageUrl(src)) {
      setImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = src
    return () => {
      alive = false
    }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}

type Node2DWidgetConfig = NonNullable<WidgetCanvasContext['node']['widgetConfig']>

export const buttonGroupWidget: WidgetDefinition = {
  type: 'button-group',
  label: '按钮组',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'button-group-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}>
      <rect x="3" y="9" width="7" height="10" rx="1.5" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.3" />
      <rect x="10.5" y="9" width="7" height="10" rx="1.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.3" />
      <rect x="18" y="9" width="7" height="10" rx="1.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.3" />
    </svg>
  ),
  renderCanvas: (ctx) => <ButtonGroupCanvas {...ctx} />,
}
