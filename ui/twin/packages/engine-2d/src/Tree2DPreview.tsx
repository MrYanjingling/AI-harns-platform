import type { NodeEventTrigger, Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type DragEvent as ReactDragEvent, type MouseEvent as ReactMouseEvent, type ReactNode, type UIEvent as ReactUIEvent } from 'react'

import { callListFunction } from './listStyle'
import { SliderDrawCanvas } from './sliderDraw'
import {
  getTreeItemDescendants,
  getTreeItems,
  resolveTreeLayout,
  runTreeHandleEvent,
  treeItemsToStorage,
  treeSelectedKeys,
  treeRowFunctionInfo,
  type TreeResolvedRow,
} from './treeStyle'

function isUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}

function rawIsBuiltinIcon(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return !value || value.startsWith('drawing.')
}

function paintColor(value: unknown, fallback: string): string {
  const raw = String(value ?? '').trim()
  return raw || fallback
}

function DefaultCheckIcon({
  state,
  width,
  height,
  disabled,
}: {
  state: TreeResolvedRow['checkState']
  width: number
  height: number
  disabled: boolean
}) {
  const size = Math.max(6, Math.min(width, height))
  const radius = (size * 1.5) / 14
  const active = state !== 'unchecked'
  const stroke = disabled ? '#e4e7ed' : active ? '#589EF8' : '#e4e7ed'
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ flexShrink: 0, display: 'block' }}>
      <rect x="0.5" y="0.5" width="13" height="13" rx={radius} stroke={stroke} strokeWidth={active ? 0.8 : 1} fill={active ? '#5BB5F9' : '#ffffff'} />
      {state === 'checked' ? (
        <path d="M11.31 4.12L5.56 9.88 4.12 8.44 2.69 7" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="butt" strokeLinejoin="miter" />
      ) : state === 'indeterminate' ? (
        <path d="M3 7H11" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
      ) : null}
    </svg>
  )
}

function CheckIcon({
  row,
  checkIcon,
  uncheckIcon,
  halfCheckIcon,
  scale,
}: {
  row: TreeResolvedRow
  checkIcon: string
  uncheckIcon: string
  halfCheckIcon: string
  scale: number
}) {
  const rect = row.checkRect
  if (!rect) return null
  const raw = (row.checkState === 'checked' ? checkIcon : row.checkState === 'indeterminate' ? halfCheckIcon : uncheckIcon).trim()
  const width = rect.width * scale
  const height = rect.height * scale
  const isImage = isUrl(raw) && !rawIsBuiltinIcon(raw)
  return (
    <span
      data-tree-check="1"
      style={{
        position: 'absolute',
        left: rect.x * scale,
        top: rect.y * scale,
        width,
        height,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
        pointerEvents: 'auto',
        cursor: 'pointer',
      }}
    >
      {isImage ? (
        <img src={raw} alt="" draggable={false} style={{ width, height, objectFit: 'contain', display: 'block', pointerEvents: 'none' }} />
      ) : rawIsBuiltinIcon(raw) || raw === 'drawing.check' || raw === 'drawing.uncheck' || raw === 'drawing.halfCheck' ? (
        <DefaultCheckIcon state={row.checkState} width={width} height={height} disabled={row.disabled} />
      ) : (
        <span style={{ color: row.labelColor, fontSize: Math.max(8, Math.min(width, height) * 0.8), lineHeight: 1 }}>{raw}</span>
      )}
    </span>
  )
}

function TreeExpandIcon({
  row,
  expandIcon,
  loadingIcon,
  rotation,
  color,
  scale,
}: {
  row: TreeResolvedRow
  expandIcon: string
  loadingIcon: string
  rotation: number
  color: string
  scale: number
}) {
  const rect = row.expandRect
  if (!rect) return null
  const raw = (row.item.loading ? loadingIcon : expandIcon).trim()
  const width = rect.width * scale
  const height = rect.height * scale
  const degree = (rotation * 180) / Math.PI
  const isImage = isUrl(raw) && !rawIsBuiltinIcon(raw)
  return (
    <span
      data-tree-expand="1"
      style={{
        position: 'absolute',
        left: rect.x * scale,
        top: rect.y * scale,
        width,
        height,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'auto',
      }}
    >
      {isImage ? (
        <img
          src={raw}
          alt=""
          draggable={false}
          style={{
            width,
            height,
            objectFit: 'contain',
            display: 'block',
            transform: `rotate(${row.expanded ? 0 : degree - Math.PI / 2}rad)`,
          }}
        />
      ) : rawIsBuiltinIcon(raw) ? (
        <svg
          width={width}
          height={height}
          viewBox="0 0 12 12"
          style={{ overflow: 'visible', transform: `rotate(${degree}rad)`, pointerEvents: 'none' }}
          aria-hidden="true"
        >
          <polygon points="6,2.2 10,9 2,9" fill={color} />
        </svg>
      ) : (
        <span style={{ color, fontSize: Math.max(8, Math.min(width, height) * 0.85), lineHeight: 1, pointerEvents: 'none' }}>{raw}</span>
      )}
    </span>
  )
}

function RowIcon({ row, scale, mask, maskColor }: { row: TreeResolvedRow; scale: number; mask?: boolean; maskColor?: string }) {
  if (!row.icon) return null
  const { x, y, width, height } = row.iconRect
  const raw = row.icon.trim()
  if (isUrl(raw)) {
    if (mask) {
      return (
        <span
          style={{
            position: 'absolute',
            left: x * scale,
            top: y * scale,
            width: width * scale,
            height: height * scale,
            backgroundColor: maskColor || row.labelColor,
            WebkitMaskImage: `url("${raw}")`,
            maskImage: `url("${raw}")`,
            WebkitMaskRepeat: 'no-repeat',
            maskRepeat: 'no-repeat',
            WebkitMaskPosition: 'center',
            maskPosition: 'center',
            WebkitMaskSize: 'contain',
            maskSize: 'contain',
            pointerEvents: 'none',
          }}
        />
      )
    }
    return (
      <img
        src={raw}
        alt=""
        draggable={false}
        style={{
          position: 'absolute',
          left: x * scale,
          top: y * scale,
          width: width * scale,
          height: height * scale,
          objectFit: 'contain',
          pointerEvents: 'none',
          filter: row.iconBlend && row.iconBlend !== 'rgba(0,0,0,0)' ? `drop-shadow(0 0 1px ${row.iconBlend})` : undefined,
        }}
      />
    )
  }
  if (rawIsBuiltinIcon(raw)) return null
  return (
    <span
      style={{
        position: 'absolute',
        left: x * scale,
        top: y * scale,
        width: width * scale,
        height: height * scale,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: row.labelColor,
        fontSize: Math.max(8, Math.min(width, height) * scale * 0.85),
        lineHeight: 1,
        pointerEvents: 'none',
      }}
    >
      {raw}
    </span>
  )
}

function BadgeView({ row, scale }: { row: TreeResolvedRow; scale: number }) {
  return (
    <>
      {row.badgeRects.map((rect, idx) => {
        const raw = String(rect.badge.icon ?? '').trim()
        const hasImage = isUrl(raw)
        const bodyColor = String(rect.badge.bodyColor ?? '').trim()
        const rotation = Number(rect.badge.rotation) || 0
        if (!raw && !bodyColor) return null
        return (
          <span
            key={idx}
            style={{
              position: 'absolute',
              left: rect.x * scale,
              top: rect.y * scale,
              width: rect.width * scale,
              height: rect.height * scale,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              borderRadius: (rect.height * scale) / 2,
              background: bodyColor || 'transparent',
              transform: rotation ? `rotate(${rotation}rad)` : undefined,
              pointerEvents: 'none',
              overflow: 'hidden',
            }}
          >
            {hasImage ? (
              <img src={raw} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
            ) : raw ? (
              <span style={{ color: '#ffffff', fontSize: Math.max(8, Math.min(rect.width, rect.height) * scale * 0.7), lineHeight: 1, whiteSpace: 'nowrap' }}>{raw}</span>
            ) : null}
          </span>
        )
      })}
    </>
  )
}

type RichEntry = {
  name: string
  text: string
  color: string
  font: string
  fontSize: number
  fontWeight: string
  fontStyle: string
  background: string
}

function parseRichEntries(rich: unknown): RichEntry[] {
  if (!Array.isArray(rich)) return []
  return rich.map((entry) => {
    if (typeof entry === 'string') return { name: '', text: entry, color: '', font: '', fontSize: 0, fontWeight: '', fontStyle: '', background: '' }
    const rec = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
    const font = String(rec.font ?? '')
    const fontMatch = /(\d+(?:\.\d+)?)px/.exec(font)
    return {
      name: String(rec.name ?? ''),
      text: rec.text !== undefined ? String(rec.text) : rec.content !== undefined ? String(rec.content) : '',
      color: String(rec.color ?? rec.labelColor ?? ''),
      font,
      fontSize: Number(rec.fontSize) || (fontMatch ? Number(fontMatch[1]) : 0),
      fontWeight: rec.bold === true || String(rec.fontWeight ?? '') === 'bold' ? '700' : String(rec.fontWeight ?? ''),
      fontStyle: rec.italic === true || String(rec.fontStyle ?? '') === 'italic' ? 'italic' : String(rec.fontStyle ?? ''),
      background: String(rec.background ?? rec.backgroundColor ?? ''),
    }
  })
}

function richEntryStyle(entry: RichEntry, S: number): CSSProperties {
  return {
    color: entry.color || undefined,
    fontFamily: entry.font ? entry.font.replace(/^[^ ]+\s+/, '') : undefined,
    fontSize: entry.fontSize ? entry.fontSize * S : undefined,
    fontWeight: entry.fontWeight || undefined,
    fontStyle: entry.fontStyle || undefined,
    background: entry.background || undefined,
    borderRadius: entry.background ? 2 * S : undefined,
    padding: entry.background ? `0 ${2 * S}px` : undefined,
  }
}

function renderRichLabel(text: string, rich: unknown, S: number): ReactNode {
  const entries = parseRichEntries(rich)
  if (entries.length === 0) return text
  const named = new Map<string, RichEntry>()
  for (const entry of entries) if (entry.name) named.set(entry.name, entry)
  const tokenRe = /\{([A-Za-z0-9_-]+)\|([^}]*)\}/g
  const parts: ReactNode[] = []
  let lastIndex = 0
  let matched = false
  let match: RegExpExecArray | null
  while ((match = tokenRe.exec(text))) {
    matched = true
    if (match.index > lastIndex) parts.push(text.slice(lastIndex, match.index))
    const entry = named.get(match[1]!)
    parts.push(<span key={`r-${match.index}`} style={entry ? richEntryStyle(entry, S) : undefined}>{match[2]}</span>)
    lastIndex = match.index + match[0].length
  }
  if (matched) {
    if (lastIndex < text.length) parts.push(text.slice(lastIndex))
    return <>{parts}</>
  }
  const own = entries.filter((entry) => entry.text)
  if (own.length > 0) return <>{own.map((entry, idx) => <span key={`rt-${idx}`} style={richEntryStyle(entry, S)}>{entry.text}</span>)}</>
  return text
}

function parseSelectedTokens(node: Node2D): string[] {
  return String(node.selectedOption ?? '').split(',').map((v) => v.trim()).filter(Boolean)
}

export function Tree2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
}) {
  const S = scale || 1
  const rootRef = useRef<HTMLDivElement | null>(null)
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [focusedKey, setFocusedKey] = useState<string | null>(null)
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({})
  const [tooltip, setTooltip] = useState<{
    x: number
    y: number
    text: string
    width: number
    height: number
    background: string
    color: string
    image: string
  } | null>(null)
  const [editing, setEditing] = useState<{ index: number; value: string } | null>(null)
  const [dragIndex, setDragIndex] = useState<number | null>(null)
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null)
  const [dragOverAfter, setDragOverAfter] = useState(false)
  const [scrollHovered, setScrollHovered] = useState(false)
  const wc = useMemo(() => (node.widgetConfig ?? {}) as Record<string, unknown>, [node.widgetConfig])
  const config = useMemo(() => resolveTreeLayout(node).config, [node])
  const editorOption = useMemo<Record<string, unknown>>(() => {
    const raw = String(config.editorOption ?? '').trim()
    if (!raw) return {}
    try {
      const parsed = JSON.parse(raw) as unknown
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : {}
    } catch {
      return {}
    }
  }, [config.editorOption])
  const items = useMemo(() => getTreeItems(node), [node])
  const layout = useMemo(
    () => resolveTreeLayout(node, { hoveredKey, focusedKey, expandedMap }),
    [node, hoveredKey, focusedKey, expandedMap],
  )
  const view = useMemo(() => ({ width: node.width, height: node.height, id: node.id, name: node.name }), [node])
  const initFiredRef = useRef<string | null>(null)
  const scrollAtTopRef = useRef(false)
  const scrollAtBottomRef = useRef(false)

  const dispatchTreeEvent = (
    trigger: NodeEventTrigger,
    options: {
      row?: TreeResolvedRow
      nativeEvent?: unknown
      overrideSelected?: string
      extra?: Record<string, unknown>
    } = {},
  ) => {
    const { row, nativeEvent, overrideSelected, extra } = options
    const hasOverride = overrideSelected !== undefined
    const activeNode: Node2D = hasOverride ? { ...node, selectedOption: overrideSelected } : node
    const value = hasOverride ? overrideSelected : (node.selectedOption ?? '')
    const selectedValues = hasOverride
      ? overrideSelected.split(',').map((v) => v.trim()).filter(Boolean)
      : treeSelectedKeys(node, items)
    const parentData = row?.item.parent
      ? items.find((it) => (it.tag || it.name || it.displayName) === row.item.parent) ?? null
      : null
    const eventObj: Record<string, unknown> = {
      kind: trigger,
      type: trigger,
      trigger,
      rowData: row?.item,
      data: row?.item,
      item: row?.item,
      index: row?.index,
      level: row?.level,
      parentData,
      expanded: row?.expanded,
      value,
      selectedValues,
      selectedOption: value,
      nativeEvent,
      ...(extra ?? {}),
    }
    runTreeHandleEvent(activeNode, eventObj as any)
    onEvent?.(trigger, eventObj)
  }

  useEffect(() => {
    setExpandedMap({})
    setEditing(null)
  }, [node.id])

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    dispatchTreeEvent('init', {
      extra: {
        items,
        selectedValues: treeSelectedKeys(node, items),
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const handlePreviewScroll = (event: ReactUIEvent<HTMLDivElement>) => {
    const el = event.currentTarget
    const atTop = el.scrollTop <= 0.5
    const atBottom = el.scrollHeight > el.clientHeight + 1 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1
    if (atTop && !scrollAtTopRef.current) {
      dispatchTreeEvent('scrollToTop', {
        nativeEvent: event.nativeEvent,
        extra: { scrollTop: el.scrollTop, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight },
      })
    }
    if (atBottom && !scrollAtBottomRef.current) {
      dispatchTreeEvent('scrollToBottom', {
        nativeEvent: event.nativeEvent,
        extra: { scrollTop: el.scrollTop, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight },
      })
    }
    scrollAtTopRef.current = atTop
    scrollAtBottomRef.current = atBottom
  }

  const saveItems = (nextItems: typeof items, patch?: Partial<Node2D>) => {
    if (!onUpdateNode) return
    const stored = treeItemsToStorage(nextItems)
    const rawCfg = wc.treeConfig && typeof wc.treeConfig === 'object' && !Array.isArray(wc.treeConfig)
      ? { ...(wc.treeConfig as Record<string, unknown>) }
      : {}
    onUpdateNode(node.id, {
      ...(patch ?? {}),
      widgetConfig: {
        ...wc,
        items: stored.items,
        treeConfig: { ...rawCfg, itemProps: stored.itemProps },
      } as Node2D['widgetConfig'],
    })
  }

  const emitSelect = (row: TreeResolvedRow, event: ReactMouseEvent<HTMLDivElement>) => {
    if (config.checkMode && config.checkIconStyle.triggerByIcon) {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-tree-check]')) return
    }
    if (row.isSeparator || row.isTitle || row.disabled || !row.selectable) {
      if (row.disabled && Boolean(config.disabledStyle.triggerEvent)) {
        dispatchTreeEvent('clickData', { row, nativeEvent: event.nativeEvent, extra: { onCheck: Boolean(config.checkMode) } })
      }
      return
    }
    if (!onUpdateNode) return
    setFocusedKey(row.key)
    const tokens = parseSelectedTokens(node)
    const previousSelected = tokens.join(',')
    const key = row.key || row.item.name || row.item.displayName
    let nextTokens = [...tokens]
    const checkMode = config.checkMode
    if (checkMode) {
      const mode = String(checkMode)
      let affected: number[] = [row.index]
      if (mode === 'all') {
        affected = items.map((_, idx) => idx)
      } else if (mode === 'children') {
        affected = [row.index]
        for (let i = row.index + 1; i < items.length; i += 1) {
          const level = Number(items[i]!.level) || 0
          if (level <= row.level) break
          if (level === row.level + 1) affected.push(i)
        }
      } else if (mode === 'descendant' || mode === 'half') {
        affected = [row.index, ...getTreeItemDescendants(items, row.index)]
      }
      const affectedTokens = Array.from(new Set(affected
        .map((idx) => items[idx])
        .filter((it): it is NonNullable<typeof it> => Boolean(it))
        .map((it) => it.tag || it.name || it.displayName)))
      const allSelected = affectedTokens.length > 0 && affectedTokens.every((token) =>
        nextTokens.some((sel) => sel === token
          || items.some((it) => [it.tag, it.name, it.displayName].includes(sel) && (it.tag || it.name || it.displayName) === token)),
      )
      if (allSelected) {
        nextTokens = nextTokens.filter((sel) => !affectedTokens.includes(sel) && !affected.some((idx) => {
          const it = items[idx]
          return Boolean(it && [it.tag, it.name, it.displayName].includes(sel))
        }))
      } else {
        for (const token of affectedTokens) {
          if (!nextTokens.includes(token)) nextTokens.push(token)
        }
      }
    } else {
      const wasSelected = row.selected || nextTokens.some((sel) => sel === key)
      if (wasSelected) {
        nextTokens = config.clearWhenHitBlank ? [] : nextTokens
      } else {
        nextTokens = [key]
      }
    }
    const nextSelected = nextTokens.join(',')
    onUpdateNode(node.id, { selectedOption: nextSelected })
    dispatchTreeEvent('clickData', {
      row,
      nativeEvent: event.nativeEvent,
      overrideSelected: nextSelected,
      extra: { onCheck: Boolean(checkMode) },
    })
    if (nextSelected !== previousSelected) {
      const matchedSelection = items.filter((item) => nextTokens.some((tokenValue) =>
        [item.tag, item.name, item.displayName].includes(tokenValue) || (item.tag || item.name || item.displayName) === tokenValue,
      ))
      dispatchTreeEvent('selectionChange', {
        row,
        nativeEvent: event.nativeEvent,
        overrideSelected: nextSelected,
        extra: {
          selectionKind: nextTokens.length === 0 ? 'clear' : nextTokens.length > tokens.length ? 'append' : 'remove',
          selection: matchedSelection,
          firstData: matchedSelection[0] ?? null,
          lastData: matchedSelection[matchedSelection.length - 1] ?? null,
        },
      })
    }
  }

  const toggleExpand = (row: TreeResolvedRow, event: ReactMouseEvent<Element>) => {
    event.stopPropagation()
    if (!row.hasChildren) return
    const nextExpanded = !row.expanded
    setExpandedMap((prev) => ({ ...prev, [row.expandKey]: nextExpanded }))
    dispatchTreeEvent(nextExpanded ? 'expand' : 'collapse', {
      row,
      nativeEvent: event.nativeEvent,
      extra: { expanded: nextExpanded, isExpanded: nextExpanded },
    })
  }

  const clearOnBlank = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!config.clearWhenHitBlank || !onUpdateNode) return
    const target = event.target as HTMLElement | null
    if (target?.closest('[data-tree-row]')) return
    if ((node.selectedOption ?? '') === '') return
    onUpdateNode(node.id, { selectedOption: '' })
    dispatchTreeEvent('selectionChange', {
      nativeEvent: event.nativeEvent,
      overrideSelected: '',
      extra: {
        selectionKind: 'clear',
        selection: [],
        firstData: null,
        lastData: null,
      },
    })
  }

  const computeTooltip = (row: TreeResolvedRow, event: ReactMouseEvent<HTMLDivElement>) => {
    if (!config.toolTipEnabled) return
    const info = treeRowFunctionInfo(row, true)
    let text = row.item.toolTip || ''
    if (config.toolTip.trim()) {
      text = config.toolTip.replace(/\{value\}/g, row.item.name).replace(/\{a\}/g, row.text).replace(/\{tag\}/g, row.item.tag)
    }
    if (config.toolTipFormatterCode.trim()) {
      const custom = callListFunction(config.toolTipFormatterCode, ['info', 'data', 'view'], [info, node, view])
      if (custom !== undefined && custom !== null) text = String(custom)
    }
    let width = 0
    let height = 0
    let background = 'rgba(15,23,42,0.94)'
    let color = '#e2e8f0'
    if (config.toolTipSizeCode.trim()) {
      const size = callListFunction(config.toolTipSizeCode, ['info', 'data', 'view'], [info, node, view])
      if (size && typeof size === 'object') {
        width = Math.max(0, Number((size as Record<string, unknown>).width) || 0)
        height = Math.max(0, Number((size as Record<string, unknown>).height) || 0)
      }
    }
    if (config.toolTipAttrCode.trim()) {
      const attr = callListFunction(config.toolTipAttrCode, ['info', 'data', 'view'], [info, node, view])
      if (typeof attr === 'string') text = attr
      else if (attr && typeof attr === 'object' && !Array.isArray(attr)) {
        const rec = attr as Record<string, unknown>
        if (typeof rec.text === 'string') text = rec.text
        if (rec.background || rec.backgroundColor) background = paintColor(rec.background ?? rec.backgroundColor, background)
        if (rec.color || rec.labelColor) color = paintColor(rec.color ?? rec.labelColor, color)
        if (rec.width) width = Math.max(0, Number(rec.width) || 0)
        if (rec.height) height = Math.max(0, Number(rec.height) || 0)
      }
    }
    if (!text && !config.toolTipImage) return
    if (!width) width = Math.max(64, Math.min(260, text.length * 8 + 18))
    if (!height) height = text ? 30 : Math.max(20, config.toolTipImage ? 48 : 0)
    const rootRect = rootRef.current?.getBoundingClientRect()
    const itemRect = event.currentTarget.getBoundingClientRect()
    setTooltip({
      x: rootRect ? itemRect.left - rootRect.left : (row.labelRect.x + 12) * S,
      y: rootRect ? itemRect.bottom - rootRect.top + 6 : (row.y + row.height + 6) * S,
      text,
      width,
      height,
      background,
      color,
      image: config.toolTipImage,
    })
  }

  const startEdit = (row: TreeResolvedRow) => {
    if (!row.editable) return
    setEditing({ index: row.index, value: row.item.displayName })
  }

  const commitEdit = (value: string) => {
    if (!editing) return
    const idx = editing.index
    setEditing(null)
    if (!onUpdateNode || !items[idx]) return
    const nextItems = items.map((item, i) => {
      if (i !== idx) return item
      return {
        ...item,
        displayName: value,
        name: item.name === item.displayName ? value : item.name,
        tag: item.tag === item.displayName ? value : item.tag,
      }
    })
    saveItems(nextItems)
  }

  const handleDrop = (target: TreeResolvedRow, event: ReactDragEvent<HTMLDivElement>, after = false) => {
    event.preventDefault()
    const from = dragIndex
    setDragIndex(null)
    setDragOverIndex(null)
    setDragOverAfter(false)
    if (from === null || from === target.index || !items[from]) return
    const block = getTreeItemDescendants(items, from)
    if (target.index > from && target.index <= block[block.length - 1]!) return
    if (block.includes(target.index)) return
    const movingIndices = [from, ...block]
    const moving = movingIndices.map((idx) => items[idx]!).filter(Boolean)
    const remaining = items.filter((_, idx) => !movingIndices.includes(idx))
    let insertAt = remaining.findIndex((it) =>
      (it.tag || it.name || it.displayName) === (target.item.tag || target.item.name || target.item.displayName)
      && it.displayName === target.item.displayName)
    if (insertAt < 0) insertAt = remaining.length
    else if (after && insertAt < remaining.length) insertAt += 1
    const nextItems = [...remaining.slice(0, insertAt), ...moving, ...remaining.slice(insertAt)]
    saveItems(nextItems)
    runTreeHandleEvent({ ...node }, {
      type: 'drop',
      kind: 'drop',
      nativeEvent: event.nativeEvent,
      item: target.item,
      index: target.index,
    })
    onEvent?.('click')
  }

  const borderWidth = Math.max(0, Number(config.borderStyle.width) || 0)
  const borderColor = String(config.borderStyle.color || '#ffffff')
  const borderRadius = Math.max(0, Number(config.borderStyle.cornerRadius) || 0)
  const scroll = config.scrollbarStyle
  const scrollable = Boolean(scroll.scrollable)
  const scrollPaddingRaw = Array.isArray(scroll.padding) ? scroll.padding : [0, 0, 0, 0]
  const scrollPadding = [0, 1, 2, 3].map((idx) => Math.max(0, Number(scrollPaddingRaw[idx]) || 0)) as [number, number, number, number]
  const scrollExtra = Math.max(0, Number(scroll.scrollbarGap) || 0, Math.max(0, (Number(scroll.scrollbarInteractiveSize) || 0) - (Number(scroll.scrollbarWidth) || 4)))
  const contentHeight = Math.max(layout.contentHeight + scrollPadding[0] + scrollPadding[2], layout.rows.length === 0 ? node.height : 0)
  const contentWidth = Math.max(node.width - scrollPadding[1] - scrollPadding[3], layout.width)
  const scrollDomId = `tree-scroll-${String(node.id ?? '').replace(/[^a-zA-Z0-9_-]/g, '') || 'node'}`
  const scrollThumbColor = scroll.autoHideScrollbar && !scrollHovered ? 'transparent' : String(scroll.scrollbarColor || 'rgba(255,255,255,0.1)')
  const scrollbarCss = `.${scrollDomId}::-webkit-scrollbar{width:${Math.max(1, (Number(scroll.scrollbarWidth) || 4) * S)}px;height:${Math.max(1, (Number(scroll.scrollbarWidth) || 4) * S)}px}.${scrollDomId}::-webkit-scrollbar-thumb{background:${scrollThumbColor};border-radius:${Math.max(2, ((Number(scroll.scrollbarWidth) || 4) * S) / 2)}px}.${scrollDomId}::-webkit-scrollbar-track{background:transparent}`
  const transitionStyle: CSSProperties = config.transition.enabled
    ? {
        transitionProperty: 'background, background-color, color, opacity, transform, border-color',
        transitionDuration: `${Math.max(0, Number(config.transition.duration) || 0)}ms`,
        transitionTimingFunction: String((() => {
          const raw = String(config.transition.easing || 'ease').trim()
          const map: Record<string, string> = { easeIn: 'ease-in', easeOut: 'ease-out', easeInOut: 'ease-in-out', cubicIn: 'cubic-bezier(0.55,0.055,0.675,0.19)', cubicOut: 'cubic-bezier(0.215,0.61,0.355,1)', cubicInOut: 'cubic-bezier(0.645,0.045,0.355,1)' }
          return map[raw] || raw
        })()),
      }
    : {}
  const emptyRaw = String(config.emptyStyle.image || '')
  const emptyImage = isUrl(emptyRaw) ? emptyRaw : ''
  const emptyIsBuiltin = !emptyImage && emptyRaw.startsWith('drawing.')
  const emptyLabel = String(config.emptyStyle.label || '')

  if (config.loading) {
    const loadingRaw = String(config.loadingStyle.image ?? '').trim()
    const loadingW = Math.max(1, Number(config.loadingStyle.width) || 64) * S
    const loadingH = Math.max(1, Number(config.loadingStyle.height) || 64) * S
    const loadingOffsetX = (Number(config.loadingStyle.offsetX) || 0) * S
    const loadingOffsetY = (Number(config.loadingStyle.offsetY) || 0) * S
    return (
      <div
        ref={rootRef}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: String(config.loadingStyle.background || 'rgba(28,37,48,0.80)'),
          borderRadius: (borderRadius || node.cornerRadius || 0) * S,
          overflow: 'hidden',
        }}
      >
        {isUrl(loadingRaw) ? (
          <img
            src={loadingRaw}
            alt=""
            draggable={false}
            style={{
              width: loadingW,
              height: loadingH,
              marginLeft: loadingOffsetX,
              marginTop: loadingOffsetY,
              objectFit: 'contain',
              pointerEvents: 'none',
            }}
          />
        ) : (
          <svg
            width={loadingW}
            height={loadingH}
            viewBox="0 0 64 64"
            style={{ marginLeft: loadingOffsetX, marginTop: loadingOffsetY, overflow: 'visible', pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <circle cx="32" cy="32" r="22" fill="none" stroke="rgba(91,181,249,0.18)" strokeWidth="5" />
            <path d="M32 10 A22 22 0 0 1 51.05 21" fill="none" stroke="#5bb5f9" strokeWidth="5" strokeLinecap="round">
              <animateTransform attributeName="transform" type="rotate" from="0 32 32" to="360 32 32" dur="0.9s" repeatCount="indefinite" />
            </path>
            <path d="M54 32 A22 22 0 0 1 43 51.05" fill="none" stroke="#5bb5f9" strokeWidth="5" strokeLinecap="round" opacity="0.65">
              <animateTransform attributeName="transform" type="rotate" from="0 32 32" to="360 32 32" dur="0.9s" repeatCount="indefinite" />
            </path>
            <path d="M32 54 A22 22 0 0 1 12.95 43" fill="none" stroke="#5bb5f9" strokeWidth="5" strokeLinecap="round" opacity="0.35">
              <animateTransform attributeName="transform" type="rotate" from="0 32 32" to="360 32 32" dur="0.9s" repeatCount="indefinite" />
            </path>
          </svg>
        )}
      </div>
    )
  }

  const expandIcon = String(config.expandIconStyle.expandIcon || 'drawing.triangle')
  const loadingIcon = String(config.expandIconStyle.loadingIcon || 'drawing.loading')
  const expandColor = String(config.expandIconStyle.color || config.selectStyle.labelColor || config.labelStyle.color || '#63a4ff')
  const linkVisible = Boolean(config.linkLineStyle.visible)
  const rowDraggable = Boolean(config.rowDragStyle.rowDraggable)
  const evaluateDragFlag = (row: TreeResolvedRow, codeKey: 'isDraggable' | 'isDroppable', fallback: boolean) => {
    const code = String(config.rowDragStyle[codeKey] || '').trim()
    if (!code) return fallback
    const info = treeRowFunctionInfo(row, row.hovered)
    const result = callListFunction(code, ['info', 'data', 'view'], [info, node, view])
    return result === undefined ? fallback : Boolean(result)
  }
  const canDragRow = (row: TreeResolvedRow) => !row.disabled && rowDraggable && evaluateDragFlag(row, 'isDraggable', true)
  const canDropRow = (row: TreeResolvedRow) => !row.disabled && evaluateDragFlag(row, 'isDroppable', Boolean(config.rowDragStyle.droppable))

  return (
    <div
      ref={rootRef}
      className={scrollDomId}
      onClick={clearOnBlank}
      onScroll={handlePreviewScroll}
      onMouseEnter={() => setScrollHovered(true)}
      onMouseLeave={() => setScrollHovered(false)}
      onDragOver={(event) => {
        if (rowDraggable) event.preventDefault()
      }}
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        background: node.fill && node.fill !== 'transparent' ? node.fill : 'transparent',
        border: borderWidth > 0 ? `${borderWidth * S}px solid ${borderColor}` : undefined,
        borderRadius: (borderRadius || node.cornerRadius || 0) * S,
        overflowX: scrollable ? 'auto' : 'hidden',
        overflowY: scrollable ? 'auto' : 'hidden',
        paddingTop: scrollPadding[0] * S,
        paddingRight: (scrollPadding[1] + scrollExtra) * S,
        paddingBottom: scrollPadding[2] * S,
        paddingLeft: scrollPadding[3] * S,
        scrollbarWidth: scroll.scrollbarWidthAbsolute ? 'auto' : (Number(scroll.scrollbarWidth) || 4) <= 4 ? 'thin' : 'auto',
        scrollbarColor: `${scrollThumbColor} transparent`,
        scrollBehavior: scroll.momentumScroll ? 'smooth' : 'auto',
        overscrollBehavior: 'contain',
        touchAction: scroll.pannable ? 'pan-y' : 'none',
        userSelect: 'none',
      }}
    >
      <style>{scrollbarCss}</style>
      <div
        style={{
          position: 'relative',
          width: contentWidth * S,
          minWidth: '100%',
          height: contentHeight * S,
          minHeight: '100%',
          boxSizing: 'border-box',
        }}
      >
        {layout.rows.length === 0 ? (
          <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, pointerEvents: 'none' }}>
            {emptyImage ? (
              <img
                src={emptyImage}
                alt=""
                draggable={false}
                style={{
                  width: (Number(config.emptyStyle.width) || 130) * S,
                  height: (Number(config.emptyStyle.height) || 135) * S,
                  objectFit: 'contain',
                  transform: `translate(${(Number(config.emptyStyle.offsetX) || 0) * S}px, ${(Number(config.emptyStyle.offsetY) || 0) * S}px)`,
                  maxWidth: '80%',
                  maxHeight: '70%',
                }}
              />
            ) : emptyIsBuiltin ? (
              <svg
                width={(Number(config.emptyStyle.width) || 130) * S}
                height={(Number(config.emptyStyle.height) || 135) * S}
                viewBox="0 0 130 135"
                style={{ transform: `translate(${(Number(config.emptyStyle.offsetX) || 0) * S}px, ${(Number(config.emptyStyle.offsetY) || 0) * S}px)`, maxWidth: '80%', maxHeight: '70%' }}
                aria-hidden="true"
              >
                <rect x="21" y="27" width="88" height="76" rx="10" fill="none" stroke="rgba(99,164,255,0.45)" strokeWidth="1.2" />
                <polyline points="36,78 55,58 72,74 94,48" fill="none" stroke="rgba(99,164,255,0.55)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                <line x1="36" y1="92" x2="94" y2="92" stroke="rgba(99,164,255,0.28)" strokeWidth="1" strokeLinecap="round" />
              </svg>
            ) : null}
            {emptyLabel ? (
              <span style={{ color: String(config.labelStyle.color || '#ffffff'), fontFamily: rowFontFamily(config.labelStyle.font), fontSize: rowFontSize(config.labelStyle.font) * S }}>{emptyLabel}</span>
            ) : null}
          </div>
        ) : null}
        {linkVisible && config.linkLineStyle.color ? (
          <svg
            width={contentWidth * S}
            height={contentHeight * S}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible', zIndex: 1 }}
            aria-hidden="true"
          >
            {layout.rows.flatMap((row) => row.linkLines.map((line, li) => {
              const [x1, y1, x2, y2] = line.points
              const dash = line.dash?.length ? line.dash.join(' ') : undefined
              return (
                <line
                  key={`${row.key}-${row.index}-link-${li}`}
                  x1={(x1 ?? 0) * S}
                  y1={(y1 ?? 0) * S}
                  x2={(x2 ?? 0) * S}
                  y2={(y2 ?? 0) * S}
                  stroke={line.stroke}
                  strokeWidth={line.strokeWidth * S}
                  strokeLinecap={line.cap}
                  strokeDasharray={dash}
                />
              )
            }))}
          </svg>
        ) : null}
        {layout.rows.map((row) => {
          const bgStyle: CSSProperties = row.background
            ? /gradient\(/i.test(row.background)
              ? { backgroundImage: row.background }
              : { backgroundColor: row.background }
            : {}
          if (row.backgroundImage) {
            bgStyle.backgroundImage = `url("${row.backgroundImage}")`
            bgStyle.backgroundSize = '100% 100%'
            bgStyle.backgroundRepeat = 'no-repeat'
          }
          const cursor = row.disabled
            ? String(config.disabledStyle.cursor || 'not-allowed')
            : row.focused
              ? String(config.focusStyle.cursor || 'pointer')
              : row.hovered
                ? String(config.hoverStyle.cursor || 'pointer')
                : row.selected
                  ? String(config.selectStyle.cursor || 'pointer')
                  : 'pointer'
          const padding = config.rowPadding
          const isEditing = editing && editing.index === row.index
          return (
            <div
              key={`${row.key}-${row.index}`}
              data-tree-row={row.key}
              tabIndex={row.selectable && !row.disabled ? 0 : -1}
              onFocus={() => setFocusedKey(row.key)}
              onBlur={() => setFocusedKey((prev) => (prev === row.key ? null : prev))}
              draggable={canDragRow(row)}
              onDragStart={(event) => {
                if (!canDragRow(row)) return
                setDragIndex(row.index)
                event.dataTransfer.effectAllowed = 'move'
              }}
              onDragEnd={() => {
                setDragIndex(null)
                setDragOverIndex(null)
                setDragOverAfter(false)
              }}
              onDragOver={(event) => {
                if (dragIndex === null || !canDropRow(row)) return
                event.preventDefault()
                const rect = event.currentTarget.getBoundingClientRect()
                const after = event.clientY > rect.top + rect.height / 2
                if (dragOverIndex !== row.index) setDragOverIndex(row.index)
                if (dragOverAfter !== after) setDragOverAfter(after)
              }}
              onDrop={(event) => {
                if (!canDropRow(row)) return
                handleDrop(row, event, dragOverAfter)
              }}
              onDoubleClick={(event) => {
                event.stopPropagation()
                if (!row.isSeparator && !row.isTitle && !row.disabled) {
                  dispatchTreeEvent('doubleClickData', { row, nativeEvent: event.nativeEvent })
                }
                if (!Boolean(config.expandIconStyle.triggerByIcon) && row.hasChildren) {
                  toggleExpand(row, event)
                  return
                }
                startEdit(row)
              }}
              onMouseEnter={(event) => {
                if (!row.isSeparator && !row.isTitle) {
                  setHoveredKey(row.key)
                  computeTooltip(row, event)
                  dispatchTreeEvent('enterData', { row, nativeEvent: event.nativeEvent })
                }
              }}
              onMouseLeave={(event) => {
                if (!row.isSeparator && !row.isTitle) {
                  dispatchTreeEvent('leaveData', { row, nativeEvent: event.nativeEvent })
                }
                setHoveredKey(null)
                setTooltip(null)
              }}
              onClick={(event) => {
                event.stopPropagation()
                const target = event.target as HTMLElement | null
                if (target?.closest('[data-tree-expand]')) {
                  if (row.hasChildren) toggleExpand(row, event)
                  return
                }
                if (!Boolean(config.expandIconStyle.triggerByIcon) && row.hasChildren) {
                  toggleExpand(row, event)
                  return
                }
                emitSelect(row, event)
              }}
              style={{
                position: 'absolute',
                left: 0,
                top: row.y * S,
                width: row.width * S,
                height: row.height * S,
                boxSizing: 'border-box',
                borderRadius: row.rowClipRadius * S,
                overflow: 'hidden',
                outline: 'none',
                cursor: canDragRow(row) ? String(config.rowDragStyle.cursor || 'move') : cursor,
                opacity: dragIndex === row.index ? Math.max(0, Math.min(1, Number(config.rowDragStyle.draggingRowOpacity) || 0.5)) : 1,
                ...transitionStyle,
                ...bgStyle,
                ...(dragOverIndex === row.index
                  ? dragOverAfter
                    ? { boxShadow: `inset 0 -${Math.max(1, 2 * S)}px 0 ${String(config.rowDragStyle.dropLineColor || '#006aff')}` }
                    : { boxShadow: `inset 0 ${Math.max(1, 2 * S)}px 0 ${String(config.rowDragStyle.dropLineColor || '#006aff')}` }
                  : {}),
              }}
            >
              {config.drawRowBackground.trim() ? (
                <SliderDrawCanvas code={config.drawRowBackground} info={treeRowFunctionInfo(row, false)} data={node} view={view} />
              ) : null}
              {row.separatorLine ? (
                <svg
                  width={Math.max(1, row.separatorLine.width * S)}
                  height={Math.max(1, row.separatorLine.strokeWidth * S)}
                  style={{
                    position: 'absolute',
                    left: row.separatorLine.x * S,
                    top: (row.separatorLine.y - row.y) * S - (row.separatorLine.strokeWidth * S) / 2,
                    overflow: 'visible',
                    pointerEvents: 'none',
                  }}
                >
                  <line
                    x1={0}
                    y1={(row.separatorLine.strokeWidth * S) / 2}
                    x2={row.separatorLine.width * S}
                    y2={(row.separatorLine.strokeWidth * S) / 2}
                    stroke={row.separatorLine.color}
                    strokeWidth={Math.max(0, row.separatorLine.strokeWidth * S)}
                    strokeDasharray={row.separatorLine.pattern.length ? row.separatorLine.pattern.map((v) => v * S).join(' ') : undefined}
                    strokeDashoffset={(Number((config.separatorStyle as Record<string, unknown>).dashOffset) || 0) * S}
                    strokeLinecap={row.separatorLine.cap as 'butt' | 'round' | 'square'}
                  />
                </svg>
              ) : (
                <>
                  <TreeExpandIcon
                    row={row}
                    expandIcon={expandIcon}
                    loadingIcon={loadingIcon}
                    rotation={row.expanded
                      ? Number(config.expandIconStyle.expandRotation ?? 3.14159)
                      : Number(config.expandIconStyle.collapseRotation ?? 1.5708)}
                    color={expandColor}
                    scale={S}
                  />
                  <CheckIcon
                    row={row}
                    checkIcon={String(config.checkIconStyle.checkIcon || '')}
                    uncheckIcon={String(config.checkIconStyle.uncheckIcon || '')}
                    halfCheckIcon={String(config.checkIconStyle.halfCheckIcon || 'drawing.halfCheck')}
                    scale={S}
                  />
                  <RowIcon row={row} scale={S} mask={Boolean(config.iconStyle.mask)} maskColor={String(config.iconStyle.iconBlend || row.labelColor)} />
                  {isEditing ? (
                    <input
                      autoFocus
                      className={String(config.editorClass || '').trim() || undefined}
                      value={editing!.value}
                      placeholder={typeof editorOption.placeholder === 'string' ? editorOption.placeholder : ''}
                      maxLength={Number.isFinite(Number(editorOption.maxLength)) && Number(editorOption.maxLength) > 0 ? Number(editorOption.maxLength) : undefined}
                      onChange={(event) => setEditing({ index: row.index, value: event.target.value })}
                      onBlur={(event) => commitEdit(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') commitEdit(editing!.value)
                        else if (event.key === 'Escape') setEditing(null)
                      }}
                      onClick={(event) => event.stopPropagation()}
                      style={{
                        position: 'absolute',
                        left: row.labelRect.x * S,
                        top: row.labelRect.y * S,
                        width: Math.max(24, row.labelRect.width * S),
                        height: row.labelRect.height * S,
                        boxSizing: 'border-box',
                        borderRadius: 3,
                        border: '1px solid #38bdf8',
                        background: '#020617',
                        color: row.labelColor,
                        fontFamily: row.labelFont.fontFamily,
                        fontSize: row.labelFont.fontSize * S,
                        padding: '0 4px',
                      }}
                    />
                  ) : row.text ? (
                    <span
                      style={{
                        position: 'absolute',
                        left: row.labelRect.x * S,
                        top: row.labelRect.y * S,
                        width: row.labelRect.width * S,
                        height: row.labelRect.height * S,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: row.labelAlign === 'center' ? 'center' : row.labelAlign === 'right' ? 'flex-end' : 'flex-start',
                        textAlign: row.labelAlign,
                        color: row.labelColor,
                        fontFamily: row.labelFont.fontFamily,
                        fontSize: row.labelFont.fontSize * S,
                        fontWeight: row.labelFont.fontWeight === 'bold' ? 700 : 400,
                        fontStyle: row.labelFont.fontStyle,
                        lineHeight: `${Math.max(1, row.labelLineHeight) * S}px`,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: row.labelOverflow === 'ellipsis' ? 'ellipsis' : 'clip',
                        textShadow: row.labelShadow.color || row.labelShadow.blur
                          ? `${row.labelShadow.offsetX * S}px ${row.labelShadow.offsetY * S}px ${row.labelShadow.blur * S}px ${row.labelShadow.color || 'transparent'}`
                          : undefined,
                        paddingRight: (padding[1] || 0) * S,
                        boxSizing: 'border-box',
                        pointerEvents: 'none',
                      }}
                    >
                      {renderRichLabel(row.text, config.labelStyle.rich, S)}
                    </span>
                  ) : null}
                  <BadgeView row={row} scale={S} />
                  {config.drawRow.trim() ? (
                    <SliderDrawCanvas code={config.drawRow} info={treeRowFunctionInfo(row, false)} data={node} view={view} />
                  ) : null}
                </>
              )}
            </div>
          )
        })}
        {layout.rowLineWidth > 0 && config.rowLineStyle.color
          ? layout.rows.slice(0, -1).map((row) => {
              const width = layout.rowLineWidth * S
              const pattern = Array.isArray(config.rowLineStyle.pattern) ? config.rowLineStyle.pattern.map((v) => Number(v) * S) : []
              return (
                <svg
                  key={`row-line-${row.key}-${row.index}`}
                  width={Math.max(1, row.width * S)}
                  height={Math.max(1, width)}
                  style={{ position: 'absolute', left: 0, top: (row.y + row.height) * S, overflow: 'visible', pointerEvents: 'none' }}
                >
                  <line
                    x1={0}
                    y1={width / 2}
                    x2={row.width * S}
                    y2={width / 2}
                    stroke={String(config.rowLineStyle.color)}
                    strokeWidth={width}
                    strokeDasharray={pattern.length ? pattern.join(' ') : undefined}
                    strokeDashoffset={(Number(config.rowLineStyle.dashOffset) || 0) * S}
                    strokeLinecap={String(config.rowLineStyle.cap || 'butt') as 'butt' | 'round' | 'square'}
                  />
                </svg>
              )
            })
          : null}
        {config.drawBottomPainter.trim() ? (
          <SliderDrawCanvas
            code={config.drawBottomPainter}
            info={{ rect: { x: 0, y: 0, width: contentWidth, height: contentHeight }, layout }}
            data={node}
            view={view}
          />
        ) : null}
        {config.drawTopPainter.trim() ? (
          <SliderDrawCanvas
            code={config.drawTopPainter}
            info={{ rect: { x: 0, y: 0, width: contentWidth, height: contentHeight }, layout }}
            data={node}
            view={view}
          />
        ) : null}
      </div>
      {tooltip ? (
        <div
          style={{
            position: 'absolute',
            left: tooltip.x,
            top: tooltip.y,
            minWidth: tooltip.width,
            minHeight: tooltip.height,
            maxWidth: 320,
            background: tooltip.background,
            color: tooltip.color,
            borderRadius: 4,
            padding: 6,
            boxSizing: 'border-box',
            fontSize: 12,
            zIndex: 20,
            pointerEvents: 'none',
            boxShadow: '0 4px 12px rgba(0,0,0,0.35)',
          }}
        >
          {tooltip.image ? (
            <img src={tooltip.image} alt="" draggable={false} style={{ maxWidth: 120, maxHeight: 80, objectFit: 'contain', display: 'block', marginBottom: tooltip.text ? 4 : 0 }} />
          ) : null}
          {tooltip.text ? <span>{tooltip.text}</span> : null}
        </div>
      ) : null}
    </div>
  )
}

function rowFontSize(font: unknown): number {
  const match = /(\d+(?:\.\d+)?)px/.exec(String(font ?? ''))
  return match ? Number(match[1]) || 14 : 14
}
function rowFontFamily(font: unknown): string {
  const match = /\d+(?:\.\d+)?px\s+(.+)/.exec(String(font ?? ''))
  return match ? match[1]!.trim() : 'arial, sans-serif'
}
