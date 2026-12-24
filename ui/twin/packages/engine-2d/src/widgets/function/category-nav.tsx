import type Konva from 'konva'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Circle, Group, Image as KonvaImage, Line, Rect, Shape, Text } from 'react-konva'

import { runNodeComponentEvent } from '../../component-event'
import { parsePaint } from '../../GradientColorPicker'
import {
  CATEGORY_FALLBACK_COLUMN_STYLE,
  categoryFontStyle,
  createDefaultCategoryData,
  normalizeCategoryColumnStyle,
  normalizeCategoryData,
  normalizeCategorySelection,
  parseCategoryFont,
  resolveCategoryConfig,
  type CategoryColumnStyle,
  type CategoryDataNode,
  type CategoryFontParts,
} from '../../categoryStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

type StyleObj = Record<string, any>

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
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

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v))
}

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\/|\.\/)/i.test(value.trim())
}

function solidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color?.trim() || fallback
}

function mergeStyle(...items: unknown[]): StyleObj {
  return items.reduce<StyleObj>((acc, item) => ({ ...acc, ...asRecord(item) }), {})
}

function makeDataApi(node: CategoryDataNode) {
  return {
    ...node,
    getDisplayName: () => node.displayName,
    getName: () => node.id,
    getId: () => node.id,
    getTag: () => node.tag,
    getIcon: () => node.icon,
    s: (key: string) => (node as any)[key],
    a: (key: string) => (node as any)[key],
  }
}

function formatTemplate(raw: string, api: Record<string, any>, rawText: string): string {
  const values: Record<string, string> = {
    a: rawText,
    value: rawText,
    data: rawText,
    displayName: api.displayName ?? rawText,
    name: api.displayName ?? rawText,
    tag: api.tag ?? '',
    id: api.id ?? '',
    label: api.displayName ?? rawText,
    0: rawText,
    1: api.displayName ?? rawText,
  }
  return raw.replace(/\{\{?\s*([A-Za-z0-9_]+|0)\s*\}?\}/g, (match, key) => {
    if (key in values) return values[key] ?? ''
    return match
  })
}

function makeRawCtx(context: unknown): CanvasRenderingContext2D | null {
  const c = context as { _context?: CanvasRenderingContext2D; canvas?: { getContext?: (kind: string) => CanvasRenderingContext2D } } | null
  if (c?._context) return c._context
  const node = (context as { canvas?: { getContext?: (kind: string) => CanvasRenderingContext2D } } | null)?.canvas
  if (node && typeof node.getContext === 'function') {
    try {
      return node.getContext('2d')
    } catch {
      return null
    }
  }
  return null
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
    console.warn('[category-nav] function failed:', error)
    return undefined
  }
}

let measureCanvas: HTMLCanvasElement | null = null
function measureText(text: string, font: CategoryFontParts): number {
  if (typeof document === 'undefined') return text.length * font.fontSize * 0.58
  try {
    measureCanvas ??= document.createElement('canvas')
    const ctx = measureCanvas.getContext('2d')
    if (!ctx) return text.length * font.fontSize * 0.58
    const prefix = [font.fontStyle === 'italic' ? 'italic' : '', font.fontWeight === 'bold' ? 'bold' : '']
      .filter(Boolean)
      .join(' ')
    ctx.font = `${prefix ? `${prefix} ` : ''}${font.fontSize}px ${font.fontFamily}`
    return ctx.measureText(text).width
  } catch {
    return text.length * font.fontSize * 0.58
  }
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

function CategoryIconView({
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

type ItemGeometry = {
  node: CategoryDataNode
  depth: number
  x: number
  y: number
  width: number
  height: number
  labelText: string
  labelStyle: StyleObj
  iconStyle: StyleObj
  labelFont: CategoryFontParts
  labelLineHeight: number
  labelColor: string
  icon: string
  iconVisible: boolean
  labelVisible: boolean
  contentWidth: number
  iconWidth: number
  iconHeight: number
}

type RowLayout = {
  root: CategoryDataNode
  y: number
  height: number
  levels: Array<{
    depth: number
    column: CategoryColumnStyle
    width: number
    x: number
    items: ItemGeometry[]
  }>
}

const ALIGN_FACTOR: Record<string, number> = { left: 0, center: 0.5, right: 1 }
const VALIGN_FACTOR: Record<string, number> = { top: 0, middle: 0.5, bottom: 1 }

function CategoryNavCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, mode, commonProps, updateNode, onNodeEvent, canvasScale = 1 } = ctx
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = useMemo(() => resolveCategoryConfig(wc), [wc])
  const data = useMemo(
    () => normalizeCategoryData(wc.categoryData ?? wc.items, createDefaultCategoryData()),
    [wc.categoryData, wc.items],
  )
  const fnCache = useRef<Map<string, Function | null>>(new Map())
  const viewApi = { width: w, height: h }
  const selectedFromNode = useMemo(
    () => normalizeCategorySelection(node.selectedOption, data),
    [node.selectedOption, data],
  )
  const [selectedIds, setSelectedIds] = useState<string[]>(selectedFromNode)
  const selectedKey = selectedFromNode.join(',')
  useEffect(() => {
    setSelectedIds(selectedFromNode)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedKey, data])
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [scrollX, setScrollX] = useState(0)
  const [scrollY, setScrollY] = useState(0)
  const [hoverRoot, setHoverRoot] = useState(false)
  const dragRef = useRef<{ startX: number; startY: number; startScrollX: number; startScroll: number } | null>(null)

  const tree = useMemo(() => {
    const byId = new Map(data.map((item) => [item.id, item]))
    const children = new Map<string, CategoryDataNode[]>()
    const roots: CategoryDataNode[] = []
    for (const item of data) {
      if (item.parentId && byId.has(item.parentId) && item.parentId !== item.id) {
        const arr = children.get(item.parentId) ?? []
        arr.push(item)
        children.set(item.parentId, arr)
      } else {
        roots.push(item)
      }
    }
    const findMaxDepth = (nodes: CategoryDataNode[], depth: number, seen: Set<string>): number => {
      let max = depth
      for (const item of nodes) {
        if (seen.has(item.id)) continue
        seen.add(item.id)
        const next = children.get(item.id) ?? []
        if (next.length > 0) max = Math.max(max, findMaxDepth(next, depth + 1, seen))
      }
      return max
    }
    const maxDepth = roots.length > 0 ? findMaxDepth(roots, 0, new Set()) : 0
    return { roots, children, maxDepth }
  }, [data])
  const columnCount = Math.max(1, tree.maxDepth + 1, config.columnStyle?.length ?? 0)

  const columnStyles = useMemo(() => {
    const list: CategoryColumnStyle[] = []
    for (let d = 0; d < columnCount; d++) {
      const raw = config.columnStyle?.[d]
      list.push(
        raw
          ? normalizeCategoryColumnStyle(raw)
          : { ...CATEGORY_FALLBACK_COLUMN_STYLE },
      )
    }
    return list
  }, [config.columnStyle, columnCount])

  const resolvedWidths = useMemo(() => {
    const widths = columnStyles.map(() => 0)
    const visibleColumnCount = columnStyles.filter((col) => col.visible).length
    const gaps = Math.max(0, visibleColumnCount - 1) * Math.max(0, num(config.hGap, 25))
    const available = Math.max(0, w - gaps)
    let fixedSum = 0
    let fractionSum = 0
    columnStyles.forEach((col, idx) => {
      if (!col.visible) return
      const width = col.width
      if (width > 1) {
        fixedSum += width
        widths[idx] = width
      } else {
        fractionSum += width
        widths[idx] = width
      }
    })
    const remain = Math.max(0, available - fixedSum)
    columnStyles.forEach((col, idx) => {
      if (!col.visible) {
        widths[idx] = 0
        return
      }
      if (col.width <= 1) {
        widths[idx] = fractionSum > 0 ? (col.width / fractionSum) * remain : 0
      }
    })
    return widths
  }, [columnStyles, columnCount, config.hGap, w])

  const rows = useMemo(() => {
    const result: RowLayout[] = []
    const hGap = Math.max(0, num(config.hGap, 25))
    const vGap = Math.max(0, num(config.vGap, 30))
    const paddingTop = Math.max(0, num(config.paddingTop, 5))
    let rowY = paddingTop
    const firstRootId = tree.roots[0]?.id
    void firstRootId
    const buildLevels = (root: CategoryDataNode) => {
      const levelsData: Array<{ depth: number; nodes: CategoryDataNode[] }> = []
      let current: CategoryDataNode[] = [root]
      let depth = 0
      const seen = new Set<string>()
      while (current.length > 0 && depth <= tree.maxDepth) {
        levelsData.push({ depth, nodes: current })
        const source = current.find((item) => selectedSet.has(item.id) && item.childVisible !== false) ?? current.find((item) => item.childVisible !== false)
        if (!source || seen.has(source.id)) break
        seen.add(source.id)
        current = tree.children.get(source.id) ?? []
        depth++
      }
      return levelsData
    }

    for (const root of tree.roots) {
      const levelsData = buildLevels(root)
      while (levelsData.length < columnCount) {
        levelsData.push({ depth: levelsData.length, nodes: [] })
      }
      let rowHeight = 0
      const levelDraft: Array<{
        depth: number
        column: CategoryColumnStyle
        width: number
        x: number
        items: ItemGeometry[]
        blockWidth: number
        blockHeight: number
      }> = []
      let xCursor = 0
      for (const level of levelsData) {
        const column = columnStyles[level.depth] ?? { ...CATEGORY_FALLBACK_COLUMN_STYLE }
        const colWidth = resolvedWidths[level.depth] ?? 0
        if (!column.visible) continue
        const colX = xCursor
        xCursor += colWidth + hGap
        const itemDrafts: Array<{
          node: CategoryDataNode
          width: number
          height: number
          labelText: string
          labelStyle: StyleObj
          iconStyle: StyleObj
          labelFont: CategoryFontParts
          labelLineHeight: number
          labelColor: string
          icon: string
          iconVisible: boolean
          labelVisible: boolean
          contentWidth: number
          iconWidth: number
          iconHeight: number
        }> = []
        for (const item of level.nodes) {
          const labelStyle = mergeStyle(config.labelStyle, item.labelStyle)
          const iconStyle = mergeStyle(config.iconStyle, item.iconStyle)
          const labelFont = parseCategoryFont(textOf(labelStyle.font, '14px arial, sans-serif'), 14)
          const labelVisible = bool(labelStyle.visible, true)
          const iconVisible = bool(iconStyle.visible, true)
          const icon = textOf(item.icon, '') || textOf(iconStyle.icon, 'drawing.circle')
          const iconWidth = Math.max(1, num(iconStyle.width, 10))
          const iconHeight = Math.max(1, num(iconStyle.height, 10))
          const labelText = item.displayName
          const labelLineHeight = Math.max(1, num(labelStyle.lineHeight, 24))
          const labelWidth = labelVisible ? measureText(labelText, labelFont) : 0
          const showIcon = iconVisible && Boolean(icon)
          const contentWidth =
            (showIcon ? iconWidth : 0) +
            (labelVisible ? labelWidth : 0) +
            (showIcon && labelVisible ? Math.max(0, num(column.iconLabelGap, 0)) : 0)
          const itemWidth =
            (column.itemWidth > 0 ? column.itemWidth : contentWidth) + Math.max(0, num(column.areaXExtend, 0))
          const itemHeight =
            (column.itemHeight > 0 ? column.itemHeight : labelLineHeight) +
            Math.max(0, num(column.areaYExtend, 0))
          itemDrafts.push({
            node: item,
            width: Math.max(1, itemWidth),
            height: Math.max(1, itemHeight),
            labelText,
            labelStyle,
            iconStyle,
            labelFont,
            labelLineHeight,
            labelColor: textOf(labelStyle.color, 'rgb(130,138,161)'),
            icon,
            iconVisible,
            labelVisible,
            contentWidth,
            iconWidth,
            iconHeight,
          })
        }
        // Flow layout in column width
        const gapH = Math.max(0, num(column.itemHGap, 0))
        const gapV = Math.max(0, num(column.itemVGap, 0))
        let lineX = 0
        let lineY = 0
        let lineHeight = 0
        let blockWidth = 0
        let blockHeight = 0
        const positioned: Array<{ draft: any; relX: number; relY: number }> = []
        for (const draft of itemDrafts) {
          if (lineX > 0 && lineX + draft.width > colWidth + 0.001) {
            lineX = 0
            lineY += lineHeight + gapV
            lineHeight = 0
          }
          positioned.push({ draft, relX: lineX, relY: lineY })
          blockWidth = Math.max(blockWidth, lineX + draft.width)
          lineX += draft.width + gapH
          lineHeight = Math.max(lineHeight, draft.height)
          blockHeight = Math.max(blockHeight, lineY + draft.height)
        }
        rowHeight = Math.max(rowHeight, blockHeight)
        levelDraft.push({
          depth: level.depth,
          column,
          width: colWidth,
          x: colX,
          items: [],
          blockWidth,
          blockHeight,
          // store positioned separately via cast below
        } as any)
        ;(levelDraft[levelDraft.length - 1] as any).positioned = positioned
      }

      const levels = levelDraft.map((level) => {
        const positioned = (level as any).positioned as Array<{
          draft: any
          relX: number
          relY: number
        }>
        const dx = (level.width - level.blockWidth) * (ALIGN_FACTOR[level.column.align] ?? 0)
        const dy = (rowHeight - level.blockHeight) * (VALIGN_FACTOR[level.column.vAlign] ?? 0)
        const items: ItemGeometry[] = positioned.map(({ draft, relX, relY }) => ({
          node: draft.node,
          depth: level.depth,
          x: level.x + dx + relX,
          y: rowY + dy + relY,
          width: draft.width,
          height: draft.height,
          labelText: draft.labelText,
          labelStyle: draft.labelStyle,
          iconStyle: draft.iconStyle,
          labelFont: draft.labelFont,
          labelLineHeight: draft.labelLineHeight,
          labelColor: draft.labelColor,
          icon: draft.icon,
          iconVisible: draft.iconVisible,
          labelVisible: draft.labelVisible,
          contentWidth: draft.contentWidth,
          iconWidth: draft.iconWidth,
          iconHeight: draft.iconHeight,
        }))
        return { depth: level.depth, column: level.column, width: level.width, x: level.x, items }
      })
      result.push({ root, y: rowY, height: Math.max(1, rowHeight), levels })
      rowY += rowHeight + vGap
    }
    return result
  }, [tree, columnStyles, resolvedWidths, config.hGap, config.vGap, config.paddingTop, selectedSet])

  const contentHeight =
    rows.reduce((sum, row) => sum + row.height, 0) +
    Math.max(0, rows.length - 1) * Math.max(0, num(config.vGap, 30)) +
    Math.max(0, num(config.paddingTop, 5)) +
    Math.max(0, num(config.paddingBottom, 5))
  const contentWidth = rows.reduce(
    (maxRow, row) =>
      Math.max(
        maxRow,
        row.levels.reduce(
          (maxLevel, level) => (level.column.visible ? Math.max(maxLevel, level.x + level.width) : maxLevel),
          0,
        ),
      ),
    0,
  )
  const scrollCfg = mergeStyle(config.scrollbarStyle)
  const scrollable = bool(scrollCfg.scrollable, true)
  const maxScroll = scrollable ? Math.max(0, contentHeight - h) : 0
  const maxScrollX = scrollable ? Math.max(0, contentWidth - w) : 0
  const effectiveScrollY = clamp(scrollY, 0, maxScroll)
  const effectiveScrollX = clamp(scrollX, 0, maxScrollX)
  useEffect(() => {
    if (scrollY > maxScroll) setScrollY(maxScroll)
  }, [scrollY, maxScroll])
  useEffect(() => {
    if (scrollX > maxScrollX) setScrollX(maxScrollX)
  }, [scrollX, maxScrollX])

  // reset scroll on data change
  const dataKey = data.map((d) => `${d.id}:${d.parentId ?? ''}:${d.displayName}`).join('|')
  const lastDataKey = useRef('')
  useEffect(() => {
    if (lastDataKey.current === '') {
      lastDataKey.current = dataKey
      return
    }
    if (lastDataKey.current !== dataKey) {
      lastDataKey.current = dataKey
      setScrollX(0)
      setScrollY(0)
    }
  }, [dataKey])

  // auto scroll
  useEffect(() => {
    const auto = asRecord(scrollCfg.autoScrollStyle)
    const direction = textOf(auto.direction, '')
    if (
      !scrollable ||
      (direction !== 'v' &&
        direction !== 'vertical' &&
        direction !== 'h' &&
        direction !== 'horizontal')
    ) {
      return
    }
    if (bool(auto.pauseWhenHover, true) && (hoverId !== null || hoverRoot)) return
    const horizontal = direction === 'h' || direction === 'horizontal'
    const limit = horizontal ? maxScrollX : maxScroll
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
          } else {
            target = Math.min(limit, target + walkDistance)
          }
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
  }, [scrollCfg.autoScrollStyle, scrollable, maxScroll, maxScrollX, hoverId, hoverRoot])

  const itemById = useMemo(() => {
    const map = new Map<string, ItemGeometry>()
    for (const row of rows) {
      for (const level of row.levels) {
        for (const item of level.items) map.set(item.node.id, item)
      }
    }
    return map
  }, [rows])

  const setSelection = (nextIds: string[]) => {
    setSelectedIds(nextIds)
    updateNode?.({ selectedOption: nextIds.join(',') })
  }

  const fireCategoryEvent = (event: Record<string, any>) => {
    runNodeComponentEvent(node, event, viewApi as unknown as Record<string, unknown>)
  }

  const fireClickEvent = (item: CategoryDataNode, selected: boolean) => {
    const dataApi = makeDataApi(item)
    const event = {
      kind: 'clickData',
      type: 'clickData',
      data: dataApi,
      rowData: dataApi,
      selected,
    }
    fireCategoryEvent(event)
    onNodeEvent?.(node.id, 'click')
  }

  const handleItemClick = (item: ItemGeometry, column: CategoryColumnStyle) => {
    if (mode !== 'preview') return
    const itemNode = item.node
    const disabled = Boolean(itemNode.disabled || node.disabled)
    const wasSelected = selectedSet.has(itemNode.id)
    if (disabled || !column.selectable) {
      const trigger = !disabled || bool(config.disabledStyle?.triggerEvent, false)
      if (trigger) fireClickEvent(itemNode, wasSelected)
      return
    }
    const siblings = itemNode.parentId ? tree.children.get(itemNode.parentId) ?? [] : []
    const selectedCount = itemNode.parentId
      ? siblings.reduce((count, sibling) => count + (selectedSet.has(sibling.id) ? 1 : 0), 0)
      : wasSelected
        ? 1
        : 0
    if (!column.cancelableWhenSingle && selectedCount === 1 && wasSelected) {
      return
    }
    const next = new Set(selectedIds)
    if (!column.multiple && !wasSelected && itemNode.parentId) {
      siblings.forEach((sibling) => next.delete(sibling.id))
    }
    if (wasSelected) next.delete(itemNode.id)
    else next.add(itemNode.id)
    const nextIds = Array.from(next)
    setSelection(nextIds)
    fireClickEvent(itemNode, !wasSelected)
  }

  const handleItemHover = (
    item: ItemGeometry,
    column: CategoryColumnStyle,
    event: Konva.KonvaEventObject<MouseEvent>,
  ) => {
    if (mode !== 'preview') return
    if (hoverId !== item.node.id) setHoverId(item.node.id)
    const disabled = Boolean(item.node.disabled || node.disabled)
    const stage = event.target.getStage()
    if (disabled) {
      if (stage) stage.container().style.cursor = textOf(config.disabledStyle?.cursor, 'not-allowed') || 'not-allowed'
      return
    }
    if (!column.selectable) {
      if (stage) stage.container().style.cursor = 'default'
      return
    }
    if (stage) stage.container().style.cursor = textOf(config.hoverStyle?.cursor, 'pointer') || 'pointer'
  }

  const renderItem = (item: ItemGeometry, column: CategoryColumnStyle): ReactNode => {
    const itemNode = item.node
    const isDisabled = Boolean(itemNode.disabled || node.disabled)
    const isSelected = selectedSet.has(itemNode.id)
    const isHover = hoverId === itemNode.id && !isDisabled && column.selectable
    const stateKey = isDisabled ? 'disabledStyle' : isSelected ? 'selectStyle' : isHover ? 'hoverStyle' : ''
    const stateConfig = stateKey ? asRecord(config[stateKey]) : {}
    const stateColumns = Array.isArray(stateConfig.column) ? stateConfig.column : []
    const stateColumn = asRecord(stateColumns[item.depth])
    const itemBackground = (stateKey ? textOf(stateColumn.itemBackground, '') : '') || textOf(column.itemBackground, '')
    const baseLabelColor = textOf(item.labelStyle.color, 'rgb(130,138,161)')
    const labelColor = stateColumn.labelColor
      ? textOf(stateColumn.labelColor, baseLabelColor)
      : baseLabelColor
    const drawBgCode = textOf(stateColumn.drawItemBackground, '')
    const iconW = item.iconWidth
    const iconH = item.iconHeight
    const showIcon = item.iconVisible && Boolean(item.icon)
    const gap = showIcon && item.labelVisible ? Math.max(0, num(column.iconLabelGap, 0)) : 0
    const contentX = (item.width - item.contentWidth) / 2
    const labelWidth = item.labelVisible ? Math.max(1, measureText(item.labelText, item.labelFont)) : 0
    const labelX = contentX + (showIcon ? iconW + gap : 0)
    const radius = Math.max(0, num(column.itemCornerRadius, 0))
    return (
      <Group
        key={`item-${itemNode.id}`}
        x={item.x}
        y={item.y}
        listening={mode === 'preview'}
        onMouseEnter={(e) => handleItemHover(item, column, e)}
        onMouseLeave={(e) => {
          if (hoverId === itemNode.id) setHoverId(null)
          if (mode === 'preview') {
            const stage = e.target.getStage()
            if (stage) stage.container().style.cursor = 'default'
          }
        }}
        onClick={(e) => {
          if (mode !== 'preview') return
          e.cancelBubble = true
          handleItemClick(item, column)
        }}
      >
        <Rect width={item.width} height={item.height} fill="transparent" listening />
        {drawBgCode.trim() ? (
          <Shape
            width={item.width}
            height={item.height}
            listening={false}
            sceneFunc={(context) => {
              const rawCtx = makeRawCtx(context)
              if (!rawCtx) return
              try {
                const fn = compileUserFunction(fnCache.current, drawBgCode, ['g', 'info', 'data', 'view'])
                if (fn) {
                  const info = {
                    rect: { x: 0, y: 0, width: item.width, height: item.height },
                    data: makeDataApi(itemNode),
                    depth: item.depth,
                  }
                  fn(rawCtx, info, makeDataApi(itemNode), viewApi)
                }
              } catch (error) {
                console.warn('[category-nav] drawItemBackground failed:', error)
              }
            }}
          />
        ) : itemBackground ? (
          <Rect
            x={0}
            y={0}
            width={item.width}
            height={item.height}
            cornerRadius={radius}
            {...paintToKonvaProps(itemBackground, 0, 0, item.width, item.height, 'rgba(184,203,255,0.05)')}
            listening={false}
          />
        ) : null}
        {num(column.itemBorderWidth, 0) > 0 && textOf(column.itemBorderColor, '') ? (
          <Rect
            x={0}
            y={0}
            width={item.width}
            height={item.height}
            cornerRadius={radius}
            stroke={solidColor(textOf(column.itemBorderColor, ''), 'rgba(201,221,255,0.10)')}
            strokeWidth={Math.max(0.1, num(column.itemBorderWidth, 1))}
            listening={false}
          />
        ) : null}
        {showIcon ? (
          <Group x={contentX} y={(item.height - iconH) / 2} listening={false}>
            <CategoryIconView icon={item.icon} width={iconW} height={iconH} color={labelColor} />
          </Group>
        ) : null}
        {item.labelVisible ? (
          <Text
            x={labelX}
            y={0}
            width={Math.max(1, labelWidth)}
            height={item.height}
            text={item.labelText}
            fill={labelColor}
            fontFamily={item.labelFont.fontFamily}
            fontSize={item.labelFont.fontSize}
            fontStyle={categoryFontStyle(item.labelFont)}
            align="center"
            verticalAlign="middle"
            wrap="none"
            listening={false}
          />
        ) : null}
      </Group>
    )
  }

  const rowNodes: ReactNode[] = []
  const lineNodes: ReactNode[] = []
  const hGap = Math.max(0, num(config.hGap, 25))
  const lineWidth = Math.max(0, num(config.columnLineWidth, 2))
  const lineColor = textOf(config.columnLineColor, 'linear-gradient(180deg, rgb(61,168,255) 0%, rgb(120,87,250) 100%)')
  const lineSplit = bool(config.columnLineSplit, true)
  const firstRootId = tree.roots[0]?.id

  rows.forEach((row) => {
    const items: ReactNode[] = []
    const levelsVisible = row.levels.filter((level) => level.column.visible && level.items.length > 0)
    levelsVisible.forEach((level) => {
      level.items.forEach((item) => items.push(renderItem(item, level.column)))
    })
    if (lineWidth > 0) {
      let xCursor = 0
      // Recompute column cursor following visible columns to place separators
      const visibleLevels = row.levels.filter((level) => level.column.visible)
      let x = 0
      visibleLevels.forEach((level, idx) => {
        x += resolvedWidths[level.depth] ?? 0
        const next = visibleLevels[idx + 1]
        if (!next) return
        const gap = hGap
        const lineX = x + gap / 2 - lineWidth / 2
        if (lineSplit) {
          lineNodes.push(
            <Rect
              key={`line-${row.root.id}-${level.depth}`}
              x={lineX}
              y={row.y}
              width={lineWidth}
              height={row.height}
              {...paintToKonvaProps(lineColor, lineX, row.y, lineWidth, row.height, 'rgb(61,168,255)')}
              listening={false}
            />,
          )
        } else if (row.root.id === firstRootId) {
          const lineHeight = Math.max(row.height, h - row.y)
          lineNodes.push(
            <Rect
              key={`line-${row.root.id}-${level.depth}`}
              x={lineX}
              y={row.y}
              width={lineWidth}
              height={lineHeight}
              {...paintToKonvaProps(lineColor, lineX, row.y, lineWidth, lineHeight, 'rgb(61,168,255)')}
              listening={false}
            />,
          )
        }
        x += gap
      })
      void xCursor
    }
    rowNodes.push(
      <Group key={`row-${row.root.id}`}>
        {items}
      </Group>,
    )
  })

  // scrollbar
  const scrollbarNodes: ReactNode[] = []
  const autoHide = bool(scrollCfg.autoHideScrollbar, false)
  const showBar = !autoHide || hoverRoot || hoverId !== null
  const rawBarWidth = Math.max(1, num(scrollCfg.scrollbarWidth, 4))
  const barW = Math.max(1, scrollCfg.scrollbarWidthAbsolute ? rawBarWidth / Math.max(0.05, canvasScale || 1) : rawBarWidth)
  const gap = Math.max(0, num(scrollCfg.scrollbarGap, 0))
  const padding = Array.isArray(scrollCfg.padding) ? scrollCfg.padding : [0, 0, 0, 0]
  const padTop = num(padding[0], 0)
  const padRight = num(padding[1], 0)
  const padBottom = num(padding[2], 0)
  const padLeft = num(padding[3], 0)
  const track = asRecord(scrollCfg.trackStyle)
  const trackColor = textOf(track.color, '')
  const extend = Math.max(0, num(track.extendSize, 0))
  const trackRadius = Math.max(0, num(track.cornerRadius, 0))
  if (scrollable && showBar && maxScroll > 0) {
    const x = w - gap - padRight - barW
    const viewH = Math.max(8, h - padTop - padBottom)
    const thumbH = Math.max(16, (viewH / Math.max(viewH, contentHeight)) * viewH)
    const thumbY = padTop + (viewH - Math.min(viewH, thumbH)) * (maxScroll > 0 ? effectiveScrollY / maxScroll : 0)
    if (trackColor) {
      scrollbarNodes.push(
        <Rect
          key="category-scroll-track-v"
          x={x - (trackColor ? extend : 0)}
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
        key="category-scroll-thumb-v"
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
          key="category-scroll-track-h"
          x={padLeft}
          y={y - (trackColor ? extend : 0)}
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
        key="category-scroll-thumb-h"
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

  // tooltip
  let tooltipNode: ReactNode = null
  if (mode === 'preview' && bool(config.toolTipEnabled, true) && hoverId) {
    const hoveredItem = itemById.get(hoverId)
    const hoveredNode = data.find((item) => item.id === hoverId)
    if (hoveredItem && hoveredNode) {
      const rawLabel = hoveredItem.labelText
      const dataApi = makeDataApi(hoveredNode)
      const template = textOf(config.toolTipFormatter, '{a}') || '{a}'
      let text = formatTemplate(template, dataApi, rawLabel)
      const getFormatterCode = textOf(config.getToolTipFormatter, '')
      if (getFormatterCode.trim()) {
        const info = { value: rawLabel, data: dataApi, rowData: dataApi, label: rawLabel }
        const result = callUserFunction(fnCache.current, getFormatterCode, ['info', 'data', 'view'], [info, dataApi, viewApi])
        if (result !== undefined && result !== null) text = formatTemplate(String(result), dataApi, rawLabel)
      }
      const tooltipInfo = { value: rawLabel, data: dataApi, rowData: dataApi, label: rawLabel, toolTip: text, ...hoveredItem }
      let bg = 'rgba(15,23,42,0.92)'
      let fg = '#cbd5e1'
      let border = '#475569'
      let size = { width: Math.max(50, Math.min(w - 8, text.length * 8 + 16)), height: 26 }
      const attrCode = textOf(config.getToolTipAttr, '')
      if (attrCode.trim()) {
        const result = callUserFunction(fnCache.current, attrCode, ['info', 'data', 'view'], [tooltipInfo, dataApi, viewApi])
        if (result && typeof result === 'object') {
          const rec = result as Record<string, unknown>
          if (typeof rec.background === 'string' && rec.background) bg = rec.background
          if (typeof rec.color === 'string' && rec.color) fg = rec.color
          if (typeof rec.borderColor === 'string' && rec.borderColor) border = rec.borderColor
        }
      }
      const sizeCode = textOf(config.getToolTipSize, '')
      if (sizeCode.trim()) {
        const result = callUserFunction(fnCache.current, sizeCode, ['info', 'data', 'view'], [tooltipInfo, dataApi, viewApi])
        if (result && typeof result === 'object') {
          const rec = result as Record<string, unknown>
          const sw = Number(rec.width)
          const sh = Number(rec.height)
          if (Number.isFinite(sw) && sw > 0) size.width = sw
          if (Number.isFinite(sh) && sh > 0) size.height = sh
        }
      }
      const tx = clamp(hoveredItem.x + hoveredItem.width + 6 - effectiveScrollX, 0, Math.max(0, w - size.width - 4))
      const ty = clamp(hoveredItem.y + hoveredItem.height + 4 - effectiveScrollY, 0, Math.max(0, h - size.height - 4))
      const tooltipImage = textOf(config.toolTipImage, '')
      tooltipNode = (
        <Group x={tx} y={ty} listening={false}>
          <Rect
            width={size.width}
            height={size.height}
            cornerRadius={4}
            fill={bg}
            stroke={border}
            strokeWidth={1}
            shadowColor="rgba(0,0,0,0.45)"
            shadowBlur={6}
            shadowOffsetY={2}
          />
          {tooltipImage ? (
            <Group x={6} y={(size.height - 14) / 2}>
              <CategoryIconView icon={tooltipImage} width={14} height={14} color={fg} />
            </Group>
          ) : null}
          <Text
            x={tooltipImage ? 26 : 8}
            y={0}
            width={Math.max(8, size.width - (tooltipImage ? 34 : 16))}
            height={size.height}
            text={text}
            fill={fg}
            fontSize={Math.max(8, Math.min(14, size.height * 0.5))}
            verticalAlign="middle"
            wrap="none"
            ellipsis
          />
        </Group>
      )
    }
  }

  const startPan = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (
      mode !== 'preview' ||
      !scrollable ||
      (maxScroll <= 0 && maxScrollX <= 0) ||
      !bool(scrollCfg.pannable, true) ||
      e.evt.button !== 0
    ) {
      return
    }
    e.cancelBubble = true
    const startX = e.evt.clientX
    const startY = e.evt.clientY
    const startScrollX = effectiveScrollX
    const startScroll = effectiveScrollY
    const scale = Math.max(0.05, canvasScale || 1)
    dragRef.current = { startX, startY, startScrollX, startScroll }
    const onMove = (ev: MouseEvent) => {
      const drag = dragRef.current
      if (!drag) return
      const deltaX = (ev.clientX - drag.startX) / scale
      const deltaY = (ev.clientY - drag.startY) / scale
      setScrollX(clamp(drag.startScrollX - deltaX, 0, maxScrollX))
      setScrollY(clamp(drag.startScroll - deltaY, 0, maxScroll))
    }
    const onUp = () => {
      dragRef.current = null
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={Math.max(1, w)}
        height={Math.max(1, h)}
        fill="transparent"
        onMouseEnter={() => setHoverRoot(true)}
        onMouseLeave={(e) => {
          setHoverRoot(false)
          setHoverId(null)
          if (mode === 'preview') {
            const stage = e.target.getStage()
            if (stage) stage.container().style.cursor = 'default'
          }
        }}
        onMouseDown={startPan}
        onWheel={(e) => {
          if (!scrollable || (maxScroll <= 0 && maxScrollX <= 0)) return
          e.evt.preventDefault()
          if (bool(scrollCfg.stopPropagation, false)) e.cancelBubble = true
          const speed = Math.max(0.01, num(scrollCfg.scrollSpeed, 1))
          const deltaX = Number(e.evt.deltaX || 0)
          const deltaY = Number(e.evt.deltaY || 0)
          const horizontal = e.evt.shiftKey || Math.abs(deltaX) > Math.abs(deltaY)
          if (horizontal && maxScrollX > 0) {
            setScrollX((prev) => clamp(prev + (deltaX || deltaY) / speed, 0, maxScrollX))
          } else if (maxScroll > 0) {
            setScrollY((prev) => clamp(prev + deltaY / speed, 0, maxScroll))
          }
        }}
      />
      <Group clipFunc={(context) => {
        context.beginPath()
        context.rect(0, 0, Math.max(1, w), Math.max(1, h))
      }}>
        <Group x={-effectiveScrollX} y={-effectiveScrollY}>
          {rowNodes}
          {lineNodes}
        </Group>
      </Group>
      {scrollbarNodes}
      {tooltipNode}
    </Group>
  )
}

export const categoryNavWidget: WidgetDefinition = {
  type: 'category-nav',
  label: '分类导航',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 400, height: 200 },
  dataEditorKind: 'category-nav-tree',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="3" y="5" width="8" height="7" rx="1.5" fill="currentColor" fillOpacity="0.8" />
      <rect x="3" y="16" width="8" height="7" rx="1.5" fill="currentColor" fillOpacity="0.8" />
      <rect x="14" y="5" width="11" height="7" rx="1.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.1" />
      <rect x="14" y="16" width="11" height="7" rx="1.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <CategoryNavCanvas {...ctx} />,
}
