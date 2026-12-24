import type { NodeEventTrigger, Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type ReactNode, type UIEvent as ReactUIEvent } from 'react'

import {
  callListFunction,
  getListItems,
  getSelectedListKeys,
  resolveListConfig,
  resolveListLayout,
  listItemMatchesToken,
  listItemsToStorage,
  runListHandleEvent,
  type ListResolvedRow,
} from './listStyle'
import { SliderDrawCanvas } from './sliderDraw'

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

function DefaultCheckIcon({ checked, width, height, disabled }: { checked: boolean; width: number; height: number; disabled: boolean }) {
  const size = Math.max(6, Math.min(width, height))
  const radius = (size * 1.5) / 14
  const stroke = disabled ? '#e4e7ed' : checked ? '#589EF8' : '#e4e7ed'
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ flexShrink: 0, display: 'block' }}>
      <rect x="0.5" y="0.5" width="13" height="13" rx={radius} stroke={stroke} strokeWidth={checked ? 0.8 : 1} fill={checked ? '#5BB5F9' : '#ffffff'} />
      {checked ? (
        <path d="M11.31 4.12L5.56 9.88 4.12 8.44 2.69 7" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="butt" strokeLinejoin="miter" />
      ) : null}
    </svg>
  )
}

function CheckIcon({
  row,
  checkIcon,
  uncheckIcon,
  scale,
}: {
  row: ListResolvedRow
  checkIcon: string
  uncheckIcon: string
  scale: number
}) {
  const rect = row.checkRect
  if (!rect) return null
  const raw = (row.selected ? checkIcon : uncheckIcon).trim()
  const width = rect.width * scale
  const height = rect.height * scale
  const isImage = isUrl(raw) && !rawIsBuiltinIcon(raw)
  return (
    <span
      data-list-check="1"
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
      ) : rawIsBuiltinIcon(raw) || raw === 'drawing.check' || raw === 'drawing.uncheck' ? (
        <DefaultCheckIcon checked={row.selected} width={width} height={height} disabled={row.disabled} />
      ) : (
        <span style={{ color: row.labelColor, fontSize: Math.max(8, Math.min(width, height) * 0.8), lineHeight: 1 }}>{raw}</span>
      )}
    </span>
  )
}

function RowIcon({ row, scale, mask, maskColor }: { row: ListResolvedRow; scale: number; mask?: boolean; maskColor?: string }) {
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

function BadgeView({ row, scale }: { row: ListResolvedRow; scale: number }) {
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
    if (typeof entry === 'string') {
      return { name: '', text: entry, color: '', font: '', fontSize: 0, fontWeight: '', fontStyle: '', background: '' }
    }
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
  for (const entry of entries) {
    if (entry.name) named.set(entry.name, entry)
  }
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
  const ownText = entries.filter((entry) => entry.text)
  if (ownText.length > 0) {
    return <>{ownText.map((entry, idx) => <span key={`rt-${idx}`} style={richEntryStyle(entry, S)}>{entry.text}</span>)}</>
  }
  return text
}

export function List2DPreview({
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
  const [scrollHovered, setScrollHovered] = useState(false)
  const [editingKey, setEditingKey] = useState<string | null>(null)
  const [editingValue, setEditingValue] = useState('')
  const [draggingRowKey, setDraggingRowKey] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<{ key: string; after: boolean } | null>(null)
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
  const wc = useMemo(() => (node.widgetConfig ?? {}) as Record<string, unknown>, [node.widgetConfig])
  const config = useMemo(() => resolveListConfig(wc, false), [wc])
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
  const layout = useMemo(() => resolveListLayout(node, { hoveredKey, focusedKey }), [node, hoveredKey, focusedKey])
  const items = useMemo(() => getListItems(node, false), [node])
  const view = useMemo(() => ({ width: node.width, height: node.height, id: node.id, name: node.name }), [node])
  const initFiredRef = useRef<string | null>(null)
  const scrollAtTopRef = useRef(false)
  const scrollAtBottomRef = useRef(false)

  const dispatchListEvent = (
    trigger: NodeEventTrigger,
    options: {
      row?: ListResolvedRow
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
      : getSelectedListKeys(node, items)
    const eventObj: Record<string, unknown> = {
      kind: trigger,
      type: trigger,
      trigger,
      rowData: row?.item,
      data: row?.item,
      item: row?.item,
      index: row?.index,
      value,
      selectedValues,
      selectedOption: value,
      nativeEvent,
      ...(extra ?? {}),
    }
    runListHandleEvent(activeNode, eventObj as any)
    onEvent?.(trigger, eventObj)
  }

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    dispatchListEvent('init', {
      extra: {
        items,
        selectedValues: getSelectedListKeys(node, items),
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const handlePreviewScroll = (event: ReactUIEvent<HTMLDivElement>) => {
    const el = event.currentTarget
    const atTop = el.scrollTop <= 0.5
    const atBottom = el.scrollHeight > el.clientHeight + 1 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1
    if (atTop && !scrollAtTopRef.current) {
      dispatchListEvent('scrollToTop', {
        nativeEvent: event.nativeEvent,
        extra: { scrollTop: el.scrollTop, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight },
      })
    }
    if (atBottom && !scrollAtBottomRef.current) {
      dispatchListEvent('scrollToBottom', {
        nativeEvent: event.nativeEvent,
        extra: { scrollTop: el.scrollTop, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight },
      })
    }
    scrollAtTopRef.current = atTop
    scrollAtBottomRef.current = atBottom
  }

  const emitSelect = (row: ListResolvedRow, event: ReactMouseEvent<HTMLDivElement | HTMLButtonElement>) => {
    if (config.checkMode && config.checkIconStyle.triggerByIcon) {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-list-check]')) return
    }
    if (row.isSeparator || row.isTitle || row.disabled || !row.selectable) {
      if (row.disabled && Boolean(config.disabledStyle.triggerEvent)) {
        dispatchListEvent('clickData', { row, nativeEvent: event.nativeEvent, extra: { onCheck: Boolean(config.checkMode) } })
      }
      return
    }
    if (!onUpdateNode) return
    setFocusedKey(row.key)
    const previousTokens = getSelectedListKeys(node, items)
    const previousSelected = previousTokens.join(',')
    const token = row.key || row.item.name || row.item.displayName
    const wasSelected = previousTokens.includes(row.key) || row.selected
    let nextTokens = [...previousTokens]
    if (config.checkMode) {
      if (wasSelected) nextTokens = nextTokens.filter((v) => v !== row.key)
      else nextTokens.push(token)
    } else if (wasSelected) {
      nextTokens = config.clearWhenHitBlank ? [] : nextTokens
    } else {
      nextTokens = [token]
    }
    const nextSelected = nextTokens.join(',')
    const patch: Partial<Node2D> = { selectedOption: nextSelected }
    onUpdateNode(node.id, patch)
    dispatchListEvent('clickData', {
      row,
      nativeEvent: event.nativeEvent,
      overrideSelected: nextSelected,
      extra: { onCheck: Boolean(config.checkMode) },
    })
    if (nextSelected !== previousSelected) {
      const matchedSelection = items.filter((item) => nextTokens.some((tokenValue) =>
        listItemMatchesToken(item, tokenValue) || (item.tag || item.name || item.displayName) === tokenValue,
      ))
      dispatchListEvent('selectionChange', {
        row,
        nativeEvent: event.nativeEvent,
        overrideSelected: nextSelected,
        extra: {
          selectionKind: nextTokens.length === 0 ? 'clear' : wasSelected ? 'remove' : 'set',
          selection: matchedSelection,
          firstData: matchedSelection[0] ?? null,
          lastData: matchedSelection[matchedSelection.length - 1] ?? null,
        },
      })
    }
  }

  const clearOnBlank = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!config.clearWhenHitBlank || !onUpdateNode) return
    const target = event.target as HTMLElement | null
    if (target?.closest('[data-row-key]')) return
    if ((node.selectedOption ?? '') === '') return
    onUpdateNode(node.id, { selectedOption: '' })
    dispatchListEvent('selectionChange', {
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

  const rowEditable = (row: ListResolvedRow): boolean => {
    if (row.isSeparator || row.isTitle || row.disabled) return false
    if (!config.isEditable.trim()) return false
    const info = {
      rowData: row.item,
      data: row.item,
      index: row.index,
      isHovering: row.hovered,
      isSelected: row.selected,
      isFocused: Boolean(row.focused),
      isDisabled: row.disabled,
      isSeparator: row.isSeparator,
      isTitle: row.isTitle,
    }
    const raw = callListFunction(config.isEditable, ['info', 'data', 'view'], [info, node, view])
    if (typeof raw === 'string') return !['', 'false', '0', 'no', 'off'].includes(raw.toLowerCase())
    return Boolean(raw)
  }

  const rowDraggable = (row: ListResolvedRow): boolean => {
    if (row.isSeparator || row.isTitle) return false
    if (config.rowDragStyle.rowDraggable) return true
    if (!config.rowDragStyle.isDraggable.trim()) return false
    const info = { rowData: row.item, data: row.item, index: row.index, isHovering: row.hovered, isSelected: row.selected, isDisabled: row.disabled }
    const raw = callListFunction(config.rowDragStyle.isDraggable, ['info', 'data', 'view'], [info, node, view])
    if (typeof raw === 'string') return !['', 'false', '0', 'no', 'off'].includes(raw.toLowerCase())
    return Boolean(raw)
  }

  const rowDroppable = (row: ListResolvedRow): boolean => {
    if (row.isSeparator || row.isTitle) return false
    if (config.rowDragStyle.droppable) return true
    if (!config.rowDragStyle.isDroppable.trim()) return false
    const info = { rowData: row.item, data: row.item, index: row.index, isHovering: row.hovered, isSelected: row.selected, isDisabled: row.disabled }
    const raw = callListFunction(config.rowDragStyle.isDroppable, ['info', 'data', 'view'], [info, node, view])
    if (typeof raw === 'string') return !['', 'false', '0', 'no', 'off'].includes(raw.toLowerCase())
    return Boolean(raw)
  }

  const commitInlineEdit = (row: ListResolvedRow) => {
    const value = editingValue.trim()
    setEditingKey(null)
    if (!value || value === row.item.displayName || !onUpdateNode) return
    const nextItems = items.map((item, idx) => (idx === row.index ? { ...item, displayName: value } : item))
    const stored = listItemsToStorage(nextItems)
    const wcNow = (node.widgetConfig ?? {}) as Record<string, unknown>
    const rawCfg = wcNow.listConfig && typeof wcNow.listConfig === 'object' && !Array.isArray(wcNow.listConfig)
      ? { ...(wcNow.listConfig as Record<string, unknown>) }
      : {}
    onUpdateNode(node.id, {
      widgetConfig: {
        ...wcNow,
        items: stored.items,
        listConfig: { ...rawCfg, itemProps: stored.itemProps },
      } as Node2D['widgetConfig'],
    })
  }

  const reorderRow = (sourceIndex: number, targetIndex: number, after: boolean) => {
    if (!onUpdateNode) return
    if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return
    const next = [...items]
    const [moved] = next.splice(sourceIndex, 1)
    if (!moved) return
    let insertAt = after ? targetIndex + 1 : targetIndex
    if (sourceIndex < insertAt) insertAt -= 1
    insertAt = Math.max(0, Math.min(next.length, insertAt))
    next.splice(insertAt, 0, moved)
    const stored = listItemsToStorage(next)
    const wcNow = (node.widgetConfig ?? {}) as Record<string, unknown>
    const rawCfg = wcNow.listConfig && typeof wcNow.listConfig === 'object' && !Array.isArray(wcNow.listConfig)
      ? { ...(wcNow.listConfig as Record<string, unknown>) }
      : {}
    onUpdateNode(node.id, {
      widgetConfig: {
        ...wcNow,
        items: stored.items,
        listConfig: { ...rawCfg, itemProps: stored.itemProps },
      } as Node2D['widgetConfig'],
    })
  }

  const computeTooltip = (row: ListResolvedRow, event: ReactMouseEvent<HTMLDivElement>) => {
    if (!config.toolTipEnabled) return
    const info = {
      rowData: row.item,
      data: row.item,
      index: row.index,
      isHovering: true,
      isSelected: row.selected,
      isDisabled: row.disabled,
      isSeparator: row.isSeparator,
      isTitle: row.isTitle,
      rect: { x: 0, y: 0, width: row.width, height: row.height },
    }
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
  const scrollDomId = `list-scroll-${String(node.id ?? '').replace(/[^a-zA-Z0-9_-]/g, '') || 'node'}`
  const scrollThumbColor = scroll.autoHideScrollbar && !scrollHovered
    ? 'transparent'
    : String(scroll.scrollbarColor || 'rgba(255,255,255,0.1)')
  const scrollbarCss = `.${scrollDomId}::-webkit-scrollbar{width:${Math.max(1, (Number(scroll.scrollbarWidth) || 4) * S)}px;height:${Math.max(1, (Number(scroll.scrollbarWidth) || 4) * S)}px}.${scrollDomId}::-webkit-scrollbar-thumb{background:${scrollThumbColor};border-radius:${Math.max(2, ((Number(scroll.scrollbarWidth) || 4) * S) / 2)}px}.${scrollDomId}::-webkit-scrollbar-track{background:transparent}`
  const transitionEasing = (() => {
    const raw = String(config.transition.easing || 'ease').trim()
    const map: Record<string, string> = {
      linear: 'linear',
      ease: 'ease',
      easeIn: 'ease-in',
      easeOut: 'ease-out',
      easeInOut: 'ease-in-out',
      cubicIn: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)',
      cubicOut: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
      cubicInOut: 'cubic-bezier(0.645, 0.045, 0.355, 1)',
    }
    return map[raw] || raw
  })()
  const transitionDuration = Math.max(0, Number(config.transition.duration) || 0)
  const transitionStyle: CSSProperties = config.transition.enabled
    ? {
        transitionProperty: 'background, background-color, color, opacity, transform, border-color',
        transitionDuration: `${transitionDuration}ms`,
        transitionTimingFunction: transitionEasing,
        transform: config.transition.frames > 0 ? undefined : undefined,
      }
    : {}
  const emptyImageRaw = String(config.emptyStyle.image || '').trim()
  const emptyImage = isUrl(emptyImageRaw) ? emptyImageRaw : ''
  const emptyBuiltin = !emptyImage && emptyImageRaw === 'drawing.emptyList'
  const emptyLabel = String(config.emptyStyle.label || '')

  if (config.loading) {
    const loadingRaw = String(config.loadingStyle.image ?? '').trim()
    const loadingWidth = Math.max(1, Number(config.loadingStyle.width) || 64) * S
    const loadingHeight = Math.max(1, Number(config.loadingStyle.height) || 64) * S
    const loadingOffsetX = (Number(config.loadingStyle.offsetX) || 0) * S
    const loadingOffsetY = (Number(config.loadingStyle.offsetY) || 0) * S
    const loadingIsUrl = isUrl(loadingRaw)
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
        {loadingIsUrl ? (
          <img
            src={loadingRaw}
            alt=""
            draggable={false}
            style={{
              width: loadingWidth,
              height: loadingHeight,
              marginLeft: loadingOffsetX,
              marginTop: loadingOffsetY,
              objectFit: 'contain',
              pointerEvents: 'none',
            }}
          />
        ) : (
          <svg
            width={loadingWidth}
            height={loadingHeight}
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

  return (
    <div
      ref={rootRef}
      className={scrollDomId}
      onClick={clearOnBlank}
      onScroll={handlePreviewScroll}
      onMouseEnter={() => setScrollHovered(true)}
      onMouseLeave={() => setScrollHovered(false)}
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
            ) : emptyBuiltin ? (
              <svg
                width={(Number(config.emptyStyle.width) || 130) * S}
                height={(Number(config.emptyStyle.height) || 135) * S}
                viewBox="0 0 130 135"
                fill="none"
                aria-hidden="true"
                style={{
                  transform: `translate(${(Number(config.emptyStyle.offsetX) || 0) * S}px, ${(Number(config.emptyStyle.offsetY) || 0) * S}px)`,
                  maxWidth: '80%',
                  maxHeight: '70%',
                }}
              >
                <rect x="26" y="18" width="78" height="98" rx="8" stroke="rgba(145,175,255,0.35)" strokeWidth="2" fill="rgba(91,181,249,0.06)" />
                <line x1="42" y1="44" x2="88" y2="44" stroke="rgba(145,175,255,0.35)" strokeWidth="3" strokeLinecap="round" />
                <line x1="42" y1="64" x2="88" y2="64" stroke="rgba(145,175,255,0.28)" strokeWidth="3" strokeLinecap="round" />
                <line x1="42" y1="84" x2="74" y2="84" stroke="rgba(145,175,255,0.22)" strokeWidth="3" strokeLinecap="round" />
              </svg>
            ) : null}
            {emptyLabel ? (
              <span style={{ color: String(config.labelStyle.color || '#ffffff'), fontFamily: rowFontFamily(config.labelStyle.font), fontSize: rowFontSize(config.labelStyle.font) * S }}>{emptyLabel}</span>
            ) : null}
          </div>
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
          const draggable = rowDraggable(row)
          const droppable = rowDroppable(row)
          const editing = editingKey === row.key
          const rowInfo = {
            rowData: row.item,
            data: row.item,
            index: row.index,
            isHovering: row.hovered,
            isSelected: row.selected,
            isFocused: Boolean(row.focused),
            isDisabled: row.disabled,
            isSeparator: row.isSeparator,
            isTitle: row.isTitle,
            rect: { x: 0, y: 0, width: row.width, height: row.height },
          }
          const cursor = row.disabled
            ? String(config.disabledStyle.cursor || 'not-allowed')
            : row.focused
              ? String(config.focusStyle.cursor || 'pointer')
              : draggable
                ? String(config.rowDragStyle.cursor || 'move')
                : row.hovered
                  ? String(config.hoverStyle.cursor || 'pointer')
                  : row.selected
                    ? String(config.selectStyle.cursor || 'pointer')
                    : 'pointer'
          const padding = config.rowPadding
          const draggingOpacity = draggingRowKey === row.key
            ? Math.max(0, Math.min(1, Number(config.rowDragStyle.draggingRowOpacity) || 0.5))
            : 1
          return (
            <div
              key={`${row.key}-${row.index}`}
              data-row-key={row.key}
              tabIndex={row.selectable && !row.disabled ? 0 : -1}
              draggable={draggable}
              onFocus={() => setFocusedKey(row.key)}
              onBlur={() => setFocusedKey((prev) => (prev === row.key ? null : prev))}
              onDragStart={(event) => {
                if (!draggable) return
                setDraggingRowKey(row.key)
                event.dataTransfer.effectAllowed = 'move'
                try {
                  event.dataTransfer.setData('text/plain', row.key)
                } catch {
                  // ignore
                }
              }}
              onDragEnd={() => {
                setDraggingRowKey(null)
                setDropTarget(null)
              }}
              onDragOver={(event) => {
                if (!draggingRowKey || !droppable || draggingRowKey === row.key) return
                event.preventDefault()
                event.dataTransfer.dropEffect = 'move'
                const rect = event.currentTarget.getBoundingClientRect()
                const after = event.clientY > rect.top + rect.height / 2
                setDropTarget({ key: row.key, after })
              }}
              onDragLeave={() => {
                setDropTarget((prev) => (prev?.key === row.key ? null : prev))
              }}
              onDrop={(event) => {
                if (!draggingRowKey || !droppable || draggingRowKey === row.key) return
                event.preventDefault()
                const sourceRow = layout.rows.find((item) => item.key === draggingRowKey)
                const after = event.clientY > event.currentTarget.getBoundingClientRect().top + row.height * S / 2
                if (sourceRow) reorderRow(sourceRow.index, row.index, after)
                setDraggingRowKey(null)
                setDropTarget(null)
              }}
              onMouseEnter={(event) => {
                if (!row.isSeparator && !row.isTitle) {
                  setHoveredKey(row.key)
                  computeTooltip(row, event)
                  dispatchListEvent('enterData', { row, nativeEvent: event.nativeEvent })
                }
              }}
              onMouseLeave={(event) => {
                if (!row.isSeparator && !row.isTitle) {
                  dispatchListEvent('leaveData', { row, nativeEvent: event.nativeEvent })
                }
                setHoveredKey(null)
                setTooltip(null)
              }}
              onClick={(event) => {
                event.stopPropagation()
                if (editing) return
                emitSelect(row, event)
              }}
              onDoubleClick={(event) => {
                event.stopPropagation()
                if (!row.isSeparator && !row.isTitle && !row.disabled) {
                  if (rowEditable(row)) {
                    setEditingKey(row.key)
                    setEditingValue(row.item.displayName || row.item.name || '')
                  }
                  dispatchListEvent('doubleClickData', { row, nativeEvent: event.nativeEvent })
                }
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
                cursor: editing ? 'text' : cursor,
                opacity: draggingOpacity,
                ...transitionStyle,
                ...bgStyle,
              }}
            >
              {config.drawRowBackground.trim() ? (
                <SliderDrawCanvas code={config.drawRowBackground} info={rowInfo} data={node} view={view} />
              ) : null}
              {dropTarget?.key === row.key && draggingRowKey !== row.key ? (
                <span
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    top: dropTarget.after ? 'auto' : 0,
                    bottom: dropTarget.after ? 0 : 'auto',
                    height: Math.max(1, 2 * S),
                    background: String(config.rowDragStyle.dropLineColor || 'rgb(63,131,255)'),
                    pointerEvents: 'none',
                    zIndex: 30,
                  }}
                />
              ) : null}
              {row.separatorLine ? (
                <svg
                  width={Math.max(1, row.separatorLine.width * S)}
                  height={Math.max(1, row.separatorLine.strokeWidth * S)}
                  style={{
                    position: 'absolute',
                    left: row.separatorLine.x * S,
                    top: row.separatorLine.y * S - (row.separatorLine.strokeWidth * S) / 2,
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
                  <CheckIcon
                    row={row}
                    checkIcon={String(config.checkIconStyle.checkIcon || '')}
                    uncheckIcon={String(config.checkIconStyle.uncheckIcon || '')}
                    scale={S}
                  />
                  <RowIcon
                    row={row}
                    scale={S}
                    mask={Boolean(config.iconStyle.mask)}
                    maskColor={String(config.iconStyle.iconBlend || row.labelColor)}
                  />
                  {editing ? (
                    <input
                      autoFocus
                      className={String(config.editorClass || '').trim() || undefined}
                      value={editingValue}
                      placeholder={typeof editorOption.placeholder === 'string' ? editorOption.placeholder : ''}
                      maxLength={Number.isFinite(Number(editorOption.maxLength)) && Number(editorOption.maxLength) > 0 ? Number(editorOption.maxLength) : undefined}
                      onPointerDown={(event) => event.stopPropagation()}
                      onClick={(event) => event.stopPropagation()}
                      onDoubleClick={(event) => event.stopPropagation()}
                      onChange={(event) => setEditingValue(event.target.value)}
                      onBlur={() => commitInlineEdit(row)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') {
                          event.preventDefault()
                          commitInlineEdit(row)
                        } else if (event.key === 'Escape') {
                          event.preventDefault()
                          setEditingKey(null)
                        }
                      }}
                      style={{
                        position: 'absolute',
                        left: row.labelRect.x * S,
                        top: row.labelRect.y * S,
                        width: row.labelRect.width * S,
                        height: row.labelRect.height * S,
                        boxSizing: 'border-box',
                        color: row.labelColor,
                        fontFamily: row.labelFont.fontFamily,
                        fontSize: row.labelFont.fontSize * S,
                        fontWeight: row.labelFont.fontWeight === 'bold' ? 700 : 400,
                        fontStyle: row.labelFont.fontStyle,
                        lineHeight: `${Math.max(1, row.labelLineHeight) * S}px`,
                        background: 'rgba(15,23,42,0.85)',
                        border: `1px solid rgba(91,181,249,0.6)`,
                        borderRadius: 2 * S,
                        padding: `0 ${4 * S}px`,
                        outline: 'none',
                        pointerEvents: 'auto',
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
                    <SliderDrawCanvas code={config.drawRow} info={rowInfo} data={node} view={view} />
                  ) : null}
                </>
              )}
            </div>
          )
        })}
        {layout.rowLineWidth > 0 && config.rowLineStyle.color
          ? layout.rows.slice(0, -1).map((row) => {
              const pattern = Array.isArray(config.rowLineStyle.pattern) ? config.rowLineStyle.pattern.map((v) => Number(v) * S) : []
              const lineWidth = layout.rowLineWidth * S
              return (
                <svg
                  key={`row-line-${row.key}-${row.index}`}
                  width={Math.max(1, row.width * S)}
                  height={Math.max(1, lineWidth)}
                  style={{
                    position: 'absolute',
                    left: 0,
                    top: (row.y + row.height) * S,
                    overflow: 'visible',
                    pointerEvents: 'none',
                  }}
                >
                  <line
                    x1={0}
                    y1={lineWidth / 2}
                    x2={row.width * S}
                    y2={lineWidth / 2}
                    stroke={String(config.rowLineStyle.color)}
                    strokeWidth={lineWidth}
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
