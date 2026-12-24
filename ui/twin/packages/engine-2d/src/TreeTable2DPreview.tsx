import type { NodeEventTrigger, Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type UIEvent as ReactUIEvent } from 'react'

import { paintToBackgroundStyle } from './GradientColorPicker'
import { SliderDrawCanvas } from './sliderDraw'
import { callListFunction } from './listStyle'
import {
  getTreeTableSelectedKeys,
  resolveTreeTableLayout,
  runTreeTableHandleEvent,
  treeTableCellTextRect,
  type TreeTableCellButton,
  type TreeTableColumn,
  type TreeTableResolvedCell,
  type TreeTableResolvedHeadCell,
  type TreeTableResolvedRow,
} from './treeTableStyle'

function isUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}

function bgCss(value: string | undefined): CSSProperties {
  const raw = (value ?? '').trim()
  if (!raw || raw === 'transparent') return {}
  return paintToBackgroundStyle(raw, 'transparent')
}

function CheckView({
  state,
  width,
  height,
  checkIcon,
  uncheckIcon,
  halfIcon,
  disabled,
}: {
  state: 'checked' | 'unchecked' | 'indeterminate'
  width: number
  height: number
  checkIcon: string
  uncheckIcon: string
  halfIcon: string
  disabled?: boolean
}) {
  const raw = (state === 'checked' ? checkIcon : state === 'indeterminate' ? halfIcon : uncheckIcon).trim()
  const image = isUrl(raw) && !raw.startsWith('drawing.') ? raw : ''
  const style: CSSProperties = { width, height, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, opacity: disabled ? 0.55 : 1, pointerEvents: 'none' }
  if (image) return <span style={style}><img src={image} alt="" draggable={false} style={{ width, height, objectFit: 'contain', display: 'block' }} /></span>
  if (raw && !raw.startsWith('drawing.')) return <span style={{ ...style, color: '#ffffff', fontSize: Math.max(8, Math.min(width, height) * 0.8) }}>{raw}</span>
  const size = Math.max(6, Math.min(width, height))
  const radius = (size * 1.5) / 14
  const active = state !== 'unchecked'
  return (
    <span style={style}>
      <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ display: 'block' }}>
        <rect x="0.5" y="0.5" width="13" height="13" rx={radius} fill={active ? (disabled ? '#64748b' : '#5BB5F9') : '#ffffff'} stroke={active ? '#589EF8' : '#e4e7ed'} strokeWidth={active ? 0.8 : 1} />
        {state === 'checked' ? <path d="M11.31 4.12L5.56 9.88 4.12 8.44 2.69 7" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="butt" strokeLinejoin="miter" /> : null}
        {state === 'indeterminate' ? <path d="M3 7H11" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" /> : null}
      </svg>
    </span>
  )
}

function iconElement(src: string, color: string, size: number): React.ReactNode {
  const raw = (src ?? '').trim()
  if (!raw) return null
  if (isUrl(raw)) return <img src={raw} alt="" draggable={false} style={{ width: size, height: size, objectFit: 'contain', display: 'block', pointerEvents: 'none' }} />
  if (raw.startsWith('drawing.')) return null
  return <span style={{ color, fontSize: Math.max(8, size * 0.85), lineHeight: 1, pointerEvents: 'none' }}>{raw}</span>
}

function CellView({
  row,
  cell,
  config,
  scale,
  customDraw,
}: {
  row: TreeTableResolvedRow
  cell: TreeTableResolvedCell
  config: ReturnType<typeof resolveTreeTableLayout>['config']
  scale: number
  customDraw?: React.ReactNode
}) {
  const S = scale
  const col = cell.column
  const textRect = treeTableCellTextRect(row, cell, config)
  const rowY = row.rect.y
  const align = cell.align
  const labelStyle: CSSProperties = {
    position: 'absolute',
    left: textRect.x * S,
    top: (textRect.y - rowY) * S,
    width: Math.max(1, textRect.width) * S,
    height: Math.max(1, textRect.height) * S,
    display: 'flex',
    alignItems: 'center',
    justifyContent: align === 'center' ? 'center' : align === 'right' ? 'flex-end' : 'flex-start',
    color: cell.labelColor,
    fontFamily: cell.labelFont.fontFamily,
    fontSize: cell.labelFont.fontSize * S,
    fontWeight: cell.labelFont.fontWeight === 'bold' ? 700 : 400,
    fontStyle: cell.labelFont.fontStyle,
    lineHeight: `${Math.max(1, cell.lineHeight) * S}px`,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: cell.textOverflow === 'ellipsis' ? 'ellipsis' : 'clip',
    textDecoration: cell.textDecoration || undefined,
    textShadow: cell.shadowColor || cell.shadowBlur
      ? `${cell.shadowOffsetX * S}px ${cell.shadowOffsetY * S}px ${cell.shadowBlur * S}px ${cell.shadowColor || 'transparent'}`
      : undefined,
    pointerEvents: 'none',
    boxSizing: 'border-box',
  }
  const padding = col.padding
  const cellStyle: CSSProperties = {
    position: 'absolute',
    left: cell.x * S,
    top: 0,
    width: cell.width * S,
    height: row.height * S,
    boxSizing: 'border-box',
    overflow: 'hidden',
    pointerEvents: 'auto',
  }
  if (cell.backgroundImage) {
    cellStyle.backgroundImage = `url("${cell.backgroundImage}")`
    cellStyle.backgroundSize = '100% 100%'
    cellStyle.backgroundRepeat = 'no-repeat'
  }
  if (cell.renderType === 'check') {
    return (
      <div style={cellStyle}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <CheckView
            state={cell.checkState}
            width={Number(config.checkIconStyle.width || 15) * S}
            height={Number(config.checkIconStyle.height || 15) * S}
            checkIcon={String(config.checkIconStyle.checkIcon || '')}
            uncheckIcon={String(config.checkIconStyle.uncheckIcon || '')}
            halfIcon={String(config.checkIconStyle.halfCheckIcon || 'drawing.halfCheck')}
            disabled={row.disabled}
          />
        </div>
      </div>
    )
  }
  if (cell.renderType === 'image') {
    const raw = String(cell.rawValue ?? cell.renderImage ?? '')
    return (
      <div style={cellStyle}>
        {isUrl(raw) ? <img src={raw} alt="" draggable={false} style={{ position: 'absolute', inset: 2 * S, width: Math.max(1, cell.width - 4) * S - 4 * S, height: Math.max(1, row.height - 4) * S, objectFit: col.imageStretch === 'uniform' ? 'contain' : 'fill', pointerEvents: 'none' }} /> : null}
        {customDraw}
      </div>
    )
  }
  if (cell.renderType === 'dragger') {
    const raw = String(config.rowDragStyle.cellIconStyle?.icon || '')
    const w = Number(config.rowDragStyle.cellIconStyle?.width) || 16
    const h = Number(config.rowDragStyle.cellIconStyle?.height) || 16
    return (
      <div style={cellStyle}>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: cell.labelColor }}>
          {iconElement(raw, cell.labelColor, Math.max(w, h) * S)}
        </div>
      </div>
    )
  }
  if (cell.renderType === 'tag') {
    const tagStyle = config.tagGroupStyle
    const colors = Array.isArray(tagStyle.colors) && tagStyle.colors.length > 0 ? tagStyle.colors : ['rgb(105,193,242)']
    const tagPad = Array.isArray(tagStyle.padding) ? tagStyle.padding.map((v: unknown) => Number(v) || 0) : [2, 4]
    const padT = tagPad[0] ?? 2
    const padR = tagPad[1] ?? 4
    const padB = tagPad[2] ?? padT
    const padL = tagPad[3] ?? padR
    const radius = Number(tagStyle.cornerRadius) || Number(tagStyle.cornerRadius?.[0]) || 0
    const hGap = Number(tagStyle.hGap) || 4
    const vGap = Number(tagStyle.vGap) || 4
    return (
      <div style={{ ...cellStyle, display: 'flex', flexWrap: 'wrap', alignContent: 'center', gap: `${vGap * S}px ${hGap * S}px`, padding: `${row.height * 0.12}px ${padding[1] * S}px 0 ${padding[3] * S}px`, pointerEvents: 'auto' }}>
        {cell.tags.map((tag, idx) => (
          <span
            key={idx}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              padding: `${padT * S}px ${padR * S}px ${padB * S}px ${padL * S}px`,
              borderRadius: radius * S,
              background: String(colors[idx % colors.length] ?? colors[0]),
              color: '#ffffff',
              fontSize: 11 * S,
              lineHeight: 1.2,
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            {tag}
          </span>
        ))}
      </div>
    )
  }
  if (cell.renderType === 'button') {
    return <div style={cellStyle} />
  }
  return (
    <div style={cellStyle}>
      <span style={labelStyle}>{cell.text}</span>
      {customDraw}
    </div>
  )
}

function parseEditorOption(raw: unknown): Record<string, unknown> {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw as Record<string, unknown>
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw) as unknown
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed as Record<string, unknown> : {}
    } catch {
      return {}
    }
  }
  return {}
}

function TableHeadView({
  layout,
  scale,
  node,
  view,
  onClickHead,
  onClickHeadCheck,
}: {
  layout: ReturnType<typeof resolveTreeTableLayout>
  scale: number
  node: Node2D
  view: unknown
  onClickHead: (head: TreeTableResolvedHeadCell, event: ReactMouseEvent<HTMLDivElement>) => void
  onClickHeadCheck: (head: TreeTableResolvedHeadCell, event: ReactMouseEvent<HTMLSpanElement>) => void
}) {
  const S = scale
  const { config, headCells, headHeight, filterHeight } = layout
  const headRowsHeight = Math.max(0, headHeight - filterHeight)
  const singleHeadH = config.headVisible ? headRowsHeight / (headCells.some((c) => c.column === undefined) && config.headVisible ? 2 : 1) : 0
  const headStyle: CSSProperties = {
    position: 'sticky',
    top: 0,
    zIndex: 5,
    width: Math.max(layout.contentWidth, layout.viewportWidth) * S,
    height: headHeight * S,
    flexShrink: 0,
    ...bgCss(config.headBackground),
    backgroundSize: '100% 100%',
  }
  if (config.headBackgroundImage) {
    headStyle.backgroundImage = `url("${config.headBackgroundImage}")`
    headStyle.backgroundSize = '100% 100%'
  }
  const colLineW = Math.max(0, Number(config.columnLineStyle.width) || 0)
  const colLineColor = String(config.columnLineStyle.color || 'rgba(138,204,255,0.2)')
  return (
    <div style={headStyle} data-tree-table-head="1">
      {config.headVisible
        ? headCells.map((head, idx) => {
            const col = head.column
            const isLeaf = Boolean(col)
            const headStyle: CSSProperties = {
              position: 'absolute',
              left: head.x * S,
              top: head.y * S,
              width: head.width * S,
              height: head.height * S,
              boxSizing: 'border-box',
              borderBottom: config.rowLineStyle.headBottomLineWidth && Number(config.rowLineStyle.headBottomLineWidth) > 0 && isLeaf ? `${Number(config.rowLineStyle.headBottomLineWidth) * S}px solid ${String(config.rowLineStyle.headBottomLineColor || 'transparent')}` : undefined,
              borderRight: colLineW > 0 && col && !col.ignoreColumnLine ? `${colLineW * S}px solid ${colLineColor}` : undefined,
              cursor: col?.sortable ? 'pointer' : 'default',
              overflow: 'hidden',
              ...bgCss(head.background),
            }
            if (head.backgroundImage) {
              headStyle.backgroundImage = `url("${head.backgroundImage}")`
              headStyle.backgroundSize = '100% 100%'
            }
            const textStyle: CSSProperties = {
              position: 'absolute',
              left: 4 * S,
              right: 4 * S,
              top: 0,
              bottom: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: head.align === 'center' ? 'center' : head.align === 'right' ? 'flex-end' : 'flex-start',
              color: head.labelColor,
              fontFamily: head.labelFont.fontFamily,
              fontSize: head.labelFont.fontSize * S,
              fontWeight: head.labelFont.fontWeight === 'bold' ? 700 : 400,
              fontStyle: head.labelFont.fontStyle,
              lineHeight: `${Math.max(1, head.lineHeight) * S}px`,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: head.textOverflow === 'ellipsis' ? 'ellipsis' : 'clip',
              textShadow: head.shadowColor ? `0 0 4px ${head.shadowColor}` : undefined,
              pointerEvents: 'none',
            }
            const sortWidth = head.sortRect ? head.sortRect.width * S : 0
            const filterWidth = head.filterRect ? head.filterRect.width * S : 0
            if (sortWidth > 0) textStyle.right = (16 + sortWidth + filterWidth) * S
            else if (filterWidth > 0) textStyle.right = (16 + filterWidth) * S
            return (
              <div key={`head-${idx}`} style={headStyle} onClick={(event) => onClickHead(head, event)} data-tree-table-head-cell={col?.key ?? head.group}>
                <span style={textStyle}>{head.text}</span>
                {head.sortRect && col?.sortable ? (() => {
                  const sortStyle = config.sortIconStyle
                  const raw = col.sortOrder === 'asc'
                    ? String(sortStyle.ascIcon || '')
                    : col.sortOrder === 'desc'
                      ? String(sortStyle.descIcon || '')
                      : String(sortStyle.icon || '')
                  const fallback = col.sortOrder === 'asc' ? '▲' : col.sortOrder === 'desc' ? '▼' : '↕'
                  const iconColor = col.sortOrder ? String(sortStyle.activeColor || '#5bb5f9') : String(sortStyle.color || 'rgba(255,255,255,0.65)')
                  const src = raw && !raw.startsWith('drawing.') ? raw : ''
                  return (
                    <span
                      style={{
                        position: 'absolute',
                        left: head.sortRect.x * S + (Number(sortStyle.offsetX) || 0) * S,
                        top: head.sortRect.y * S + (Number(sortStyle.offsetY) || 0) * S,
                        width: head.sortRect.width * S,
                        height: head.sortRect.height * S,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: iconColor,
                        fontSize: Math.max(8, head.sortRect.width * S * 0.7),
                        lineHeight: 1,
                        pointerEvents: 'auto',
                        cursor: 'pointer',
                      }}
                      data-tree-table-sort="1"
                    >
                      {src ? (isUrl(src) ? <img src={src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <span>{src}</span>) : fallback}
                    </span>
                  )
                })() : null}
                {head.filterRect && (col?.filter || col?.headFilterRowEnabled) ? (() => {
                  const filterStyle = config.filterIconStyle
                  const raw = String(col.headFilterRowEnabled && filterStyle.activeIcon ? filterStyle.activeIcon : filterStyle.icon || '')
                  const src = raw && !raw.startsWith('drawing.') ? raw : ''
                  return (
                    <span
                      style={{
                        position: 'absolute',
                        left: head.filterRect.x * S + (Number(filterStyle.offsetX) || 0) * S,
                        top: head.filterRect.y * S + (Number(filterStyle.offsetY) || 0) * S,
                        width: head.filterRect.width * S,
                        height: head.filterRect.height * S,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: col.headFilterRowEnabled ? String(filterStyle.activeColor || filterStyle.color || 'rgba(255,255,255,0.6)') : String(filterStyle.color || 'rgba(255,255,255,0.6)'),
                        fontSize: Math.max(8, head.filterRect.width * S * 0.7),
                        lineHeight: 1,
                        pointerEvents: 'none',
                      }}
                    >
                      {src ? (isUrl(src) ? <img src={src} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <span>{src}</span>) : '▽'}
                    </span>
                  )
                })() : null}
                {head.checkRect && col ? (
                  <span
                    style={{ position: 'absolute', left: head.checkRect.x * S, top: head.checkRect.y * S, pointerEvents: 'auto', cursor: 'pointer' }}
                    onClick={(event) => onClickHeadCheck(head, event)}
                  >
                    <CheckView
                      state={head.checkState}
                      width={head.checkRect.width * S}
                      height={head.checkRect.height * S}
                      checkIcon={String(config.checkIconStyle.checkIcon || '')}
                      uncheckIcon={String(config.checkIconStyle.uncheckIcon || '')}
                      halfIcon={String(config.checkIconStyle.halfCheckIcon || 'drawing.halfCheck')}
                    />
                  </span>
                ) : null}
                {col?.drawHeadCell?.trim() ? (
                  <SliderDrawCanvas
                    code={col.drawHeadCell}
                    info={{ columnData: col, column: col, columnIndex: layout.columns.findIndex((c) => c.key === col.key), rect: { x: 0, y: 0, width: head.width, height: head.height }, params: config }}
                    data={node}
                    view={view}
                  />
                ) : null}
              </div>
            )
          })
        : null}
      {filterHeight > 0 ? (
        <div style={{ position: 'absolute', left: 0, top: headRowsHeight * S, width: '100%', height: filterHeight * S, background: String(config.headFilterRowStyle.background || 'rgba(15,23,42,0.85)'), borderTop: '1px solid rgba(138,204,255,0.2)' }}>
          {layout.columns.filter((c) => c.visible !== false).map((col, idx) => {
            const x = layout.columnWidths.slice(0, idx).reduce((sum, w) => sum + w, 0)
            const w = layout.columnWidths[idx] ?? 0
            return (
              <div key={`filter-${col.key}`} style={{ position: 'absolute', left: x * S + 4 * S, top: 4 * S, width: Math.max(10, w * S - 8 * S), height: Math.max(10, filterHeight * S - 8 * S), borderRadius: 3 * S, background: 'rgba(2,6,23,0.8)', border: '1px solid rgb(51,65,85)' }} />
            )
          })}
        </div>
      ) : null}
      {singleHeadH > 0 && config.headVisible && colLineW > 0 && !config.columnLineStyle.hideInHead
        ? layout.columns.filter((c) => c.visible !== false && !c.ignoreColumnLine).map((col, idx) => {
            const edge = layout.columnWidths.slice(0, idx + 1).reduce((sum, w) => sum + w, 0)
            return <span key={`hl-${col.key}`} style={{ position: 'absolute', left: edge * S - colLineW * S / 2, top: 0, width: colLineW * S, height: headRowsHeight * S, background: colLineColor, pointerEvents: 'none' }} />
          })
        : null}
    </div>
  )
}

export function TreeTable2DPreview({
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
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const [hoveredKey, setHoveredKey] = useState<string | null>(null)
  const [focusedKey, setFocusedKey] = useState<string | null>(null)
  const [expandedOverride, setExpandedOverride] = useState<Record<string, boolean>>({})
  const [sortState, setSortState] = useState<{ columnKey: string; order: 'asc' | 'desc' } | null>(null)
  const [editing, setEditing] = useState<{ rowKey: string; columnKey: string; value: string } | null>(null)
  const [scrollHovered, setScrollHovered] = useState(false)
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
  const initFiredRef = useRef<string | null>(null)
  const scrollTopRef = useRef(false)
  const scrollBottomRef = useRef(false)
  const layout = useMemo(() => resolveTreeTableLayout(node, { hoveredKey, focusedKey, expandedOverride, sortState }), [node, hoveredKey, focusedKey, expandedOverride, sortState])
  const { config, rows, columns, visibleRows } = layout
  const view = layout.view

  const dispatch = (
    trigger: NodeEventTrigger,
    options: {
      row?: TreeTableResolvedRow
      head?: TreeTableResolvedHeadCell
      cell?: TreeTableResolvedCell
      column?: TreeTableColumn
      button?: TreeTableCellButton
      nativeEvent?: unknown
      overrideSelected?: string
      extra?: Record<string, unknown>
    } = {},
  ) => {
    const { row, head, cell, column, button, nativeEvent, overrideSelected, extra } = options
    const activeNode: Node2D = overrideSelected !== undefined ? { ...node, selectedOption: overrideSelected } : node
    const value = overrideSelected !== undefined ? overrideSelected : (node.selectedOption ?? '')
    const selectedValues = overrideSelected !== undefined
      ? overrideSelected.split(',').map((v) => v.trim()).filter(Boolean)
      : getTreeTableSelectedKeys(node, rows)
    const col = column ?? cell?.column ?? head?.column
    const rowIndex = row?.index ?? -1
    const columnIndex = col ? layout.columns.findIndex((c) => c.key === col.key) : -1
    const eventObj: Record<string, unknown> = {
      kind: trigger,
      type: trigger,
      trigger,
      rowData: row?.row,
      data: row?.row,
      row: row?.row,
      index: rowIndex,
      rowIndex,
      columnData: col,
      column: col,
      columnIndex,
      cellUI: cell ? { rect: { x: cell.x, y: cell.y, width: cell.width, height: cell.height } } : undefined,
      cell: cell,
      button,
      head: head,
      selectedOption: value,
      selectedValues,
      value,
      nativeEvent,
      ...(extra ?? {}),
    }
    runTreeTableHandleEvent(activeNode, eventObj as any)
    onEvent?.(trigger, eventObj)
  }

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    setExpandedOverride({})
    setSortState(null)
    dispatch('init', {
      extra: {
        rows: rows,
        columns,
        selectedValues: getTreeTableSelectedKeys(node, rows),
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  useEffect(() => {
    if (!editing) return
    const el = scrollRef.current
    if (!el) return
    // keep editor mounted; no special scroll adjustment needed for simple inline editing
  }, [editing])

  const emitSelect = (
    row: TreeTableResolvedRow,
    column: TreeTableColumn | undefined,
    cell: TreeTableResolvedCell | undefined,
    event: ReactMouseEvent<Element>,
    options: { toggleOnlyCheck?: boolean } = {},
  ) => {
    if (config.checkMode && config.checkIconStyle.triggerByIcon) {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-tree-table-check]')) return
    }
    if (row.disabled && !boolConfigTriggerEvent(config.disabledStyle.triggerEvent)) {
      dispatch('clickData', { row, column, cell, nativeEvent: event.nativeEvent })
      return
    }
    if (row.disabled) return
    const previousKeys = getTreeTableSelectedKeys(node, rows)
    const previousSelected = previousKeys.join(',')
    const key = row.key
    const wasSelected = previousKeys.includes(key) || row.selected
    const checkMode = config.checkMode
    let nextKeys = [...previousKeys]
    let nextSelected = previousSelected
    if (checkMode) {
      const mode = String(checkMode)
      const affected: string[] = []
      const rowDepth = row.depth
      const collectDescendants = (r: TreeTableResolvedRow) => {
        affected.push(r.key)
        for (const child of visibleRows) {
          if (child.key !== r.key && child.depth > rowDepth && child.flat.parentKey === r.key) collectDescendants(child)
        }
      }
      // Use the full flat hierarchy via visible/all rows for deterministic selection.
      const allKeysBelow = (parentKey: string): string[] => {
        const out: string[] = []
        const visit = (list: typeof rows): void => {
          for (const r of list) {
            if (r.parentKey === parentKey) {
              out.push(r.key)
              visit(r.children)
            } else if (r.children.length > 0) visit(r.children)
          }
        }
        // flat normalized rows keep children recursively; find by keys via helper below
        const visitRoot = (list: typeof rows, inside: boolean): void => {
          for (const r of list) {
            const matches = inside || r.key === parentKey
            if (matches) {
              out.push(r.key)
              const addChildren = (chip: typeof rows) => chip.forEach((c) => { out.push(c.key); if (c.children.length) addChildren(c.children) })
              addChildren(r.children)
            } else if (r.children.length) visitRoot(r.children, false)
          }
        }
        visitRoot(rows, false)
        void visit
        return out
      }
      if (mode === 'all') {
        nextKeys = wasSelected ? [] : rows.flatMap((r) => collectRowKeys(r))
      } else if (mode === 'children') {
        affected.push(key)
        const target = findRow(rows, key)
        if (target) target.children.forEach((c) => affected.push(c.key))
        if (wasSelected) nextKeys = nextKeys.filter((v) => !affected.includes(v))
        else for (const t of affected) if (!nextKeys.includes(t)) nextKeys.push(t)
      } else if (mode === 'descendant' || mode === 'half') {
        affected.push(key, ...allKeysBelow(key))
        affected.push(...collectDescendantKeys(rows, key))
        if (wasSelected) nextKeys = nextKeys.filter((v) => !affected.includes(v))
        else for (const t of affected) if (!nextKeys.includes(t)) nextKeys.push(t)
      } else {
        if (wasSelected) nextKeys = nextKeys.filter((v) => v !== key)
        else nextKeys.push(key)
        void collectDescendants
      }
      nextSelected = Array.from(new Set(nextKeys)).join(',')
    } else if (wasSelected) {
      nextSelected = config.clearWhenHitBlank ? '' : nextSelected
    } else {
      nextSelected = key
    }
    setFocusedKey(row.key)
    if (nextSelected !== previousSelected) {
      onUpdateNode?.(node.id, { selectedOption: nextSelected })
      const selectedItems = rows.flatMap((r) => flattenRowList(r)).filter((r) => nextSelected.split(',').includes(r.key))
      dispatch('selectionChange', {
        row,
        column,
        cell,
        nativeEvent: event.nativeEvent,
        overrideSelected: nextSelected,
        extra: {
          selectionKind: selectedItems.length === 0 ? 'clear' : wasSelected ? 'remove' : 'set',
          selection: selectedItems,
          firstData: selectedItems[0] ?? null,
          lastData: selectedItems[selectedItems.length - 1] ?? null,
        },
      })
    }
    dispatch('clickData', { row, column, cell, nativeEvent: event.nativeEvent, overrideSelected: nextSelected, extra: { onCheck: Boolean(checkMode) } })
    if (cell && column) {
      dispatch('clickCell', { row, column, cell, nativeEvent: event.nativeEvent, overrideSelected: nextSelected, extra: { cellValue: cell.rawValue } })
    }
    void options
  }

  const computeTooltip = (row: TreeTableResolvedRow, event: ReactMouseEvent<HTMLDivElement>) => {
    if (!config.toolTipEnabled) return
    const info = {
      rowData: row.row,
      data: row.row,
      index: row.index,
      rowIndex: row.index,
      isHovering: true,
      isSelected: row.selected,
      isDisabled: row.disabled,
      rect: { x: 0, y: row.rect.y, width: row.rect.width, height: row.height },
    }
    let text = row.row.toolTip || ''
    if (config.toolTip.trim()) {
      text = config.toolTip.replace(/\{value\}/g, row.row.displayName).replace(/\{a\}/g, row.row.displayName).replace(/\{tag\}/g, row.row.tag)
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
        if (typeof rec.background === 'string') background = rec.background
        if (typeof rec.color === 'string') color = rec.color
        if (rec.width) width = Math.max(0, Number(rec.width) || 0)
        if (rec.height) height = Math.max(0, Number(rec.height) || 0)
      }
    }
    if (!text && !config.toolTipImage) {
      setTooltip(null)
      return
    }
    if (!width) width = Math.max(64, Math.min(260, text.length * 8 + 18))
    if (!height) height = text ? 30 : Math.max(20, config.toolTipImage ? 48 : 0)
    const rootRect = rootRef.current?.getBoundingClientRect()
    const itemRect = event.currentTarget.getBoundingClientRect()
    setTooltip({
      x: rootRect ? itemRect.left - rootRect.left : 12,
      y: rootRect ? itemRect.bottom - rootRect.top + 6 : 20,
      text,
      width,
      height,
      background,
      color,
      image: config.toolTipImage || '',
    })
  }

  const handleHeadClick = (head: TreeTableResolvedHeadCell, event: ReactMouseEvent<HTMLDivElement>) => {
    event.stopPropagation()
    const col = head.column
    const target = event.target as HTMLElement | null
    const sortByIconOnly = Boolean(config.sortIconStyle.triggerByIcon)
    const canTriggerSort = !sortByIconOnly || Boolean(target?.closest('[data-tree-table-sort]'))
    let nextSort = sortState
    if (col?.sortable && canTriggerSort) {
      const orders = Array.isArray(col.sortOrders) && col.sortOrders.length ? col.sortOrders : ['', 'asc', 'desc']
      const currentOrder = sortState?.columnKey === col.key ? sortState.order : ''
      const idx = orders.indexOf(currentOrder)
      const nextOrder = orders[(idx + 1) % orders.length] ?? ''
      nextSort = nextOrder ? { columnKey: col.key, order: nextOrder as 'asc' | 'desc' } : null
      setSortState(nextSort)
    }
    dispatch('clickHead', {
      head,
      column: col,
      nativeEvent: event.nativeEvent,
      extra: { sortOrder: nextSort?.columnKey === col?.key ? nextSort?.order : undefined, oldSortOrder: col?.sortOrder },
    })
  }

  const handleCellClick = (
    row: TreeTableResolvedRow,
    cell: TreeTableResolvedCell,
    event: ReactMouseEvent<HTMLDivElement>,
  ) => {
    event.stopPropagation()
    if (cell.renderType === 'button') return
    if (cell.column.editorTrigger === 'click' && !row.disabled) startEditing(row, cell)
    emitSelect(row, cell.column, cell, event)
  }

  const handleRowClick = (row: TreeTableResolvedRow, event: ReactMouseEvent<HTMLDivElement>) => {
    event.stopPropagation()
    emitSelect(row, undefined, undefined, event)
  }

  const handleBlankClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement | null
    if (target?.closest('[data-tree-table-row], [data-tree-table-head]')) return
    if (!config.clearWhenHitBlank || !onUpdateNode) return
    if ((node.selectedOption ?? '') === '') return
    const previous = node.selectedOption ?? ''
    onUpdateNode(node.id, { selectedOption: '' })
    dispatch('selectionChange', {
      nativeEvent: event.nativeEvent,
      overrideSelected: '',
      extra: { selectionKind: 'clear', selection: [], firstData: null, lastData: null, previousSelectedOption: previous },
    })
  }

  const toggleExpand = (row: TreeTableResolvedRow, event: ReactMouseEvent<HTMLSpanElement>) => {
    event.stopPropagation()
    if (!row.hasChildren) return
    const nextExpanded = !row.expanded
    setExpandedOverride((prev) => ({ ...prev, [row.key]: nextExpanded }))
    dispatch(nextExpanded ? 'expand' : 'collapse', {
      row,
      nativeEvent: event.nativeEvent,
      extra: { expanded: nextExpanded },
    })
    dispatch('clickData', { row, nativeEvent: event.nativeEvent, extra: { onExpand: true, expanded: nextExpanded } })
  }

  const toggleHeadCheck = (head: TreeTableResolvedHeadCell, event: ReactMouseEvent<HTMLSpanElement>) => {
    event.stopPropagation()
    const allKeys = rows.flatMap((r) => collectRowKeys(r))
    const nextSelected = head.checkState === 'checked' ? '' : allKeys.join(',')
    if (!onUpdateNode) return
    onUpdateNode(node.id, { selectedOption: nextSelected })
    const selectedRows = rows.flatMap((r) => flattenRowList(r)).filter((r) => allKeys.includes(r.key) && nextSelected.split(',').includes(r.key))
    dispatch('selectionChange', {
      head,
      nativeEvent: event.nativeEvent,
      overrideSelected: nextSelected,
      extra: {
        selectionKind: nextSelected ? 'set' : 'clear',
        selection: selectedRows,
        firstData: selectedRows[0] ?? null,
        lastData: selectedRows[selectedRows.length - 1] ?? null,
      },
    })
    dispatch('clickHead', { head, column: head.column, nativeEvent: event.nativeEvent, overrideSelected: nextSelected, extra: { checkAll: nextSelected !== '' } })
  }

  const handleScroll = (event: ReactUIEvent<HTMLDivElement>) => {
    const el = event.currentTarget
    const atTop = el.scrollTop <= 0.5
    const atBottom = el.scrollHeight > el.clientHeight + 1 && el.scrollTop + el.clientHeight >= el.scrollHeight - 1
    if (atTop && !scrollTopRef.current) {
      dispatch('scrollToTop', { nativeEvent: event.nativeEvent, extra: { scrollTop: el.scrollTop, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight } })
    }
    if (atBottom && !scrollBottomRef.current) {
      dispatch('scrollToBottom', { nativeEvent: event.nativeEvent, extra: { scrollTop: el.scrollTop, scrollHeight: el.scrollHeight, clientHeight: el.clientHeight } })
    }
    scrollTopRef.current = atTop
    scrollBottomRef.current = atBottom
  }

  const updateCellValue = (rowKey: string, col: TreeTableColumn, value: string) => {
    if (!onUpdateNode) return
    const wc = (node.widgetConfig ?? {}) as Record<string, any>
    const rawCfg = wc.treeTableConfig && typeof wc.treeTableConfig === 'object' ? { ...wc.treeTableConfig } : {}
    const rawRows = Array.isArray(rawCfg.rows) ? [...rawCfg.rows] : []
    const findAndPatch = (list: any[]): boolean => {
      for (let i = 0; i < list.length; i += 1) {
        const rec = list[i]
        if (!rec || typeof rec !== 'object') continue
        const key = String(rec.tag ?? rec.id ?? rec.key ?? rec.name ?? rec.displayName ?? '')
        if (key === rowKey) {
          const next = { ...rec }
          const cells = Array.isArray(rec.cells) ? [...rec.cells] : []
          const ci = layout.columns.findIndex((c) => c.key === col.key || c.name === col.name)
          if (ci >= 0) cells[ci] = value
          next.cells = cells
          next.values = { ...(rec.values ?? {}), [col.name]: value }
          list[i] = next
          return true
        }
        if (Array.isArray(rec.children) && findAndPatch(rec.children)) return true
      }
      return false
    }
    if (rawRows.length > 0) {
      findAndPatch(rawRows)
      onUpdateNode(node.id, { widgetConfig: { ...wc, treeTableConfig: { ...rawCfg, rows: rawRows } } as Node2D['widgetConfig'] })
      return
    }
    const sourceRows = rows
    const patchTree = (list: typeof sourceRows): boolean => {
      for (let i = 0; i < list.length; i += 1) {
        const r = list[i]!
        if (r.key === rowKey) {
          const cells = [...r.cells]
          const ci = layout.columns.findIndex((c) => c.key === col.key || c.name === col.name)
          if (ci >= 0) cells[ci] = value
          r.cells = cells
          r.values = { ...r.values, [col.name]: value }
          return true
        }
        if (patchTree(r.children)) return true
      }
      return false
    }
    patchTree(sourceRows)
    onUpdateNode(node.id, { widgetConfig: { ...wc, treeTableConfig: { ...rawCfg, rows: stripRowsForStorage(sourceRows) } } as Node2D['widgetConfig'] })
  }

  const startEditing = (row: TreeTableResolvedRow, cell: TreeTableResolvedCell) => {
    const col = cell.column
    if (row.disabled || !col.editable) return
    let editable = Boolean(col.editable)
    if (col.isEditable.trim()) {
      const custom = callListFunction(col.isEditable, ['info', 'data', 'view'], [{ type: col.valueType, column: col, columnData: col, rowData: row.row, data: row.row }, node, view])
      if (custom !== undefined) editable = Boolean(custom)
    }
    if (!editable) return
    if (col.editorTrigger === 'none') return
    if (col.editorTrigger === 'click') {
      setEditing({ rowKey: row.key, columnKey: col.key, value: String(cell.rawValue ?? '') })
    }
  }

  const commitEditing = () => {
    if (!editing) return
    const col = layout.columns.find((c) => c.key === editing.columnKey)
    if (col) updateCellValue(editing.rowKey, col, editing.value)
    setEditing(null)
  }

  const handleButtonClick = (
    row: TreeTableResolvedRow,
    cell: TreeTableResolvedCell,
    button: TreeTableCellButton,
    event: ReactMouseEvent<HTMLButtonElement>,
  ) => {
    event.stopPropagation()
    if (row.disabled || button.disabled) return
    dispatch('clickButton', { row, cell, column: cell.column, button, nativeEvent: event.nativeEvent, extra: { cellValue: cell.rawValue } })
  }

  const reorderTableRow = (sourceKey: string, targetKey: string, after: boolean) => {
    if (!onUpdateNode || sourceKey === targetKey) return
    const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
    const rawCfg = wc.treeTableConfig && typeof wc.treeTableConfig === 'object' && !Array.isArray(wc.treeTableConfig)
      ? { ...(wc.treeTableConfig as Record<string, unknown>) }
      : {}
    if (!Array.isArray(rawCfg.rows)) return
    const clone = JSON.parse(JSON.stringify(rawCfg.rows)) as Record<string, unknown>[]
    const keyOf = (rec: Record<string, unknown>, index: number): string => String(
      rec.tag ?? rec.id ?? rec.key ?? rec.name ?? rec.displayName ?? rec.label ?? rec.title
      ?? (Array.isArray(rec.cells) ? rec.cells[0] : '') ?? `Row ${index + 1}`,
    )
    const findPath = (list: Record<string, unknown>[], key: string, prefix: number[] = []): number[] | null => {
      for (let idx = 0; idx < list.length; idx += 1) {
        const rec = list[idx]
        if (!rec || typeof rec !== 'object') continue
        if (keyOf(rec, idx) === key) return [...prefix, idx]
        const children = Array.isArray(rec.children) ? rec.children as Record<string, unknown>[] : null
        if (children) {
          const found = findPath(children, key, [...prefix, idx])
          if (found) return found
        }
      }
      return null
    }
    const sourcePath = findPath(clone, sourceKey)
    if (!sourcePath) return
    const targetInitialPath = findPath(clone, targetKey)
    if (!targetInitialPath) return
    if (targetInitialPath.length > sourcePath.length && sourcePath.every((v, i) => targetInitialPath[i] === v)) return
    const detach = (list: Record<string, unknown>[], path: number[], depth = 0): Record<string, unknown> | null => {
      const idx = path[depth]
      if (idx === undefined || idx < 0 || idx >= list.length) return null
      if (depth === path.length - 1) return list.splice(idx, 1)[0] ?? null
      const rec = list[idx]
      if (!rec || typeof rec !== 'object') return null
      if (!Array.isArray(rec.children)) rec.children = []
      return detach(rec.children as Record<string, unknown>[], path, depth + 1)
    }
    const moved = detach(clone, sourcePath)
    if (!moved) return
    const targetPath = findPath(clone, targetKey)
    if (!targetPath) return
    const insert = (list: Record<string, unknown>[], path: number[], depth = 0): boolean => {
      const idx = path[depth]
      if (idx === undefined || idx < 0 || idx >= list.length) return false
      if (depth === path.length - 1) {
        list.splice(after ? idx + 1 : idx, 0, moved)
        return true
      }
      const rec = list[idx]
      if (!rec || typeof rec !== 'object') return false
      if (!Array.isArray(rec.children)) rec.children = []
      return insert(rec.children as Record<string, unknown>[], path, depth + 1)
    }
    if (!insert(clone, targetPath)) return
    onUpdateNode(node.id, {
      widgetConfig: { ...wc, treeTableConfig: { ...rawCfg, rows: clone } } as Node2D['widgetConfig'],
    })
  }

  const borderW = Math.max(0, Number(config.borderStyle.width) || 0)
  const borderRadius = Math.max(0, Number(config.borderStyle.cornerRadius) || 0)
  const bodyBg = String(config.bodyBackground || 'transparent')
  const contentWidth = Math.max(layout.contentWidth, layout.viewportWidth)
  const innerHeight = Math.max(layout.headHeight + layout.contentHeight, layout.viewportHeight)
  const scrollbarStyle = config.scrollbarStyle
  const scrollable = scrollbarStyle.scrollable !== false
  const scrollDomId = `ttable-scroll-${String(node.id ?? '').replace(/[^a-zA-Z0-9_-]/g, '') || 'node'}`
  const scrollThumbColor = scrollbarStyle.autoHideScrollbar && !scrollHovered ? 'transparent' : String(scrollbarStyle.scrollbarColor || 'rgba(255,255,255,0.1)')
  const scrollPaddingRaw = Array.isArray(scrollbarStyle.padding) ? scrollbarStyle.padding : [0, 0, 0, 0]
  const scrollPadding = [0, 1, 2, 3].map((idx) => Math.max(0, Number(scrollPaddingRaw[idx]) || 0)) as [number, number, number, number]
  const scrollExtra = Math.max(0, Number(scrollbarStyle.scrollbarGap) || 0, Math.max(0, (Number(scrollbarStyle.scrollbarInteractiveSize) || 0) - (Number(scrollbarStyle.scrollbarWidth) || 4)))
  const scrollbarCss = `.${scrollDomId}::-webkit-scrollbar{width:${Math.max(1, (Number(scrollbarStyle.scrollbarWidth) || 4) * S)}px;height:${Math.max(1, (Number(scrollbarStyle.scrollbarWidth) || 4) * S)}px}.${scrollDomId}::-webkit-scrollbar-thumb{background:${scrollThumbColor};border-radius:${Math.max(2, ((Number(scrollbarStyle.scrollbarWidth) || 4) * S) / 2)}px}.${scrollDomId}::-webkit-scrollbar-track{background:transparent}`
  const emptyRaw = String(config.emptyStyle.image || '')
  const emptyLabel = String(config.emptyStyle.label || '')
  const emptyIsUrl = isUrl(emptyRaw)
  const rootStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    border: borderW > 0 ? `${borderW * S}px ${String(config.borderStyle.pattern?.length ? 'dashed' : 'solid')} ${String(config.borderStyle.color || '#ffffff')}` : undefined,
    borderRadius: borderRadius * S,
    background: node.fill && node.fill !== 'transparent' ? node.fill : 'transparent',
    overflow: 'hidden',
    userSelect: 'none',
    fontFamily: String(config.labelStyle.font || '14px arial, sans-serif').replace(/^\d+(?:\.\d+)?px\s*/, '') || 'arial, sans-serif',
  }
  const scrollStyle: CSSProperties = {
    position: 'absolute',
    inset: 0,
    overflowX: scrollable ? 'auto' : 'hidden',
    overflowY: scrollable ? 'auto' : 'hidden',
    paddingTop: scrollPadding[0] * S,
    paddingRight: (scrollPadding[1] + scrollExtra) * S,
    paddingBottom: scrollPadding[2] * S,
    paddingLeft: scrollPadding[3] * S,
    scrollbarWidth: scrollbarStyle.scrollbarWidthAbsolute ? 'auto' : (Number(scrollbarStyle.scrollbarWidth) || 4) <= 4 ? 'thin' : 'auto',
    scrollbarColor: `${scrollThumbColor} transparent`,
    scrollBehavior: scrollbarStyle.momentumScroll ? 'smooth' : 'auto',
    overscrollBehavior: 'contain',
    touchAction: scrollbarStyle.pannable ? 'pan-y' : 'none',
    transition: config.transition?.enabled ? `all ${Number(config.transition.duration) || 0}ms ${String(config.transition.easing || 'ease')}` : undefined,
  }
  const colLineW = Math.max(0, Number(config.columnLineStyle.width) || 0)
  const colLineColor = String(config.columnLineStyle.color || 'rgba(138,204,255,0.2)')
  const colLinePattern = Array.isArray(config.columnLineStyle.pattern) ? config.columnLineStyle.pattern.map((v) => Number(v) * S) : []
  const rowLineW = Math.max(0, Number(config.rowLineStyle.width) || 0)
  const rowLineColor = String(config.rowLineStyle.color || 'rgba(138,204,255,0.2)')
  const rowLinePattern = Array.isArray(config.rowLineStyle.pattern) ? config.rowLineStyle.pattern.map((v) => Number(v) * S) : []
  const rowLineOffset = (Number(config.rowLineStyle.dashOffset) || 0) * S
  const defaultCheckIcon = String(config.checkIconStyle.checkIcon || '')
  const defaultUncheckIcon = String(config.checkIconStyle.uncheckIcon || '')
  const defaultHalfIcon = String(config.checkIconStyle.halfCheckIcon || 'drawing.halfCheck')
  const checkW = Number(config.checkIconStyle.width) || 15
  const checkH = Number(config.checkIconStyle.height) || 15

  return (
    <div ref={rootRef} style={rootStyle} onClick={handleBlankClick}>
      <style>{scrollbarCss}</style>
      <div
        ref={scrollRef}
        className={scrollDomId}
        style={scrollStyle}
        onScroll={handleScroll}
        onMouseEnter={() => setScrollHovered(true)}
        onMouseLeave={() => setScrollHovered(false)}
      >
        <div style={{ position: 'relative', width: contentWidth * S, minWidth: '100%', height: innerHeight * S, minHeight: '100%', background: bodyBg }}>
          <TableHeadView layout={{ ...layout, contentWidth: layout.contentWidth }} scale={S} node={node} view={view} onClickHead={handleHeadClick} onClickHeadCheck={toggleHeadCheck} />
          {visibleRows.map((row) => {
            const rowTop = (layout.headHeight + row.rect.y) * S
            const rowFocused = focusedKey === row.key
            const rowCanDrag = !row.disabled && (Boolean(config.rowDragStyle.rowDraggable) || (() => {
              if (!config.rowDragStyle.isDraggable.trim()) return false
              const info = { rowData: row.row, data: row.row, index: row.index, isHovering: row.hovered, isSelected: row.selected, isDisabled: row.disabled }
              const raw = callListFunction(config.rowDragStyle.isDraggable, ['info', 'data', 'view'], [info, node, view])
              return typeof raw === 'string' ? !['', 'false', '0', 'no', 'off'].includes(raw.toLowerCase()) : Boolean(raw)
            })())
            const rowCanDrop = !row.disabled && (Boolean(config.rowDragStyle.droppable) || (() => {
              if (!config.rowDragStyle.isDroppable.trim()) return false
              const info = { rowData: row.row, data: row.row, index: row.index, isHovering: row.hovered, isSelected: row.selected, isDisabled: row.disabled }
              const raw = callListFunction(config.rowDragStyle.isDroppable, ['info', 'data', 'view'], [info, node, view])
              return typeof raw === 'string' ? !['', 'false', '0', 'no', 'off'].includes(raw.toLowerCase()) : Boolean(raw)
            })())
            const rowDragging = draggingRowKey === row.key
            const rowStyle: CSSProperties = {
              position: 'absolute',
              left: 0,
              top: rowTop,
              width: row.rect.width * S,
              height: row.height * S,
              boxSizing: 'border-box',
              borderRadius: row.rowClipRadius * S,
              overflow: 'hidden',
              opacity: rowDragging ? Math.max(0, Math.min(1, Number(config.rowDragStyle.draggingRowOpacity) || 0.5)) : 1,
              cursor: row.disabled
                ? String(config.disabledStyle.cursor || 'not-allowed')
                : rowFocused
                  ? String(config.focusStyle?.cursor || 'pointer')
                  : rowCanDrag
                    ? String(config.rowDragStyle.cursor || 'move')
                    : row.hovered
                      ? String(config.hoverStyle.cursor || 'pointer')
                      : row.selected
                        ? String(config.selectStyle.cursor || 'pointer')
                        : 'pointer',
              ...bgCss(row.background),
              backgroundSize: '100% 100%',
              ...(row.backgroundImage ? { backgroundImage: `url("${row.backgroundImage}")`, backgroundSize: '100% 100%', backgroundRepeat: 'no-repeat' } : {}),
              ...(config.transition?.enabled ? { transition: `background ${Number(config.transition.duration) || 0}ms ${String(config.transition.easing || 'ease')}` } : {}),
            }
            return (
              <div
                key={`${row.key}-${row.index}`}
                data-tree-table-row={row.key}
                draggable={rowCanDrag}
                style={rowStyle}
                onDragStart={(event) => {
                  if (!rowCanDrag) return
                  setDraggingRowKey(row.key)
                  event.dataTransfer.effectAllowed = 'move'
                  try { event.dataTransfer.setData('text/plain', row.key) } catch { /* ignore */ }
                }}
                onDragEnd={() => {
                  setDraggingRowKey(null)
                  setDropTarget(null)
                }}
                onDragOver={(event) => {
                  if (!draggingRowKey || !rowCanDrop || draggingRowKey === row.key) return
                  event.preventDefault()
                  const rect = event.currentTarget.getBoundingClientRect()
                  const after = event.clientY > rect.top + rect.height / 2
                  if (dropTarget?.key !== row.key || dropTarget.after !== after) setDropTarget({ key: row.key, after })
                }}
                onDrop={(event) => {
                  if (!draggingRowKey || !rowCanDrop || draggingRowKey === row.key) return
                  event.preventDefault()
                  const after = event.clientY > event.currentTarget.getBoundingClientRect().top + row.height * S / 2
                  reorderTableRow(draggingRowKey, row.key, after)
                  setDraggingRowKey(null)
                  setDropTarget(null)
                }}
                onMouseEnter={(event) => {
                  setHoveredKey(row.key)
                  computeTooltip(row, event)
                  dispatch('enterData', { row, nativeEvent: event.nativeEvent })
                }}
                onMouseLeave={(event) => {
                  setHoveredKey(null)
                  setTooltip(null)
                  dispatch('leaveData', { row, nativeEvent: event.nativeEvent })
                }}
                onClick={(event) => handleRowClick(row, event)}
                onDoubleClick={(event) => {
                  event.stopPropagation()
                  dispatch('doubleClickData', { row, nativeEvent: event.nativeEvent })
                  const cell = row.cells.find((c) => c.column.editorTrigger === 'doubleClick' && c.column.editable)
                  if (cell) startEditing(row, cell)
                }}
              >
                {config.drawRowBackground.trim() ? (
                  <SliderDrawCanvas
                    code={config.drawRowBackground}
                    info={{ rowData: row.row, data: row.row, index: row.index, rect: { x: 0, y: 0, width: row.rect.width, height: row.height }, params: config }}
                    data={node}
                    view={view}
                  />
                ) : null}
                {rowLineW > 0 ? (
                  <svg
                    width="100%"
                    height={Math.max(1, rowLineW * S)}
                    style={{ position: 'absolute', left: 0, bottom: 0, overflow: 'visible', pointerEvents: 'none' }}
                  >
                    <line
                      x1={0}
                      y1={(rowLineW * S) / 2}
                      x2="100%"
                      y2={(rowLineW * S) / 2}
                      stroke={rowLineColor}
                      strokeWidth={rowLineW * S}
                      strokeDasharray={rowLinePattern.length ? rowLinePattern.join(' ') : undefined}
                      strokeDashoffset={rowLinePattern.length ? rowLineOffset : undefined}
                      strokeLinecap={String(config.rowLineStyle.cap || 'butt') as 'butt' | 'round' | 'square'}
                    />
                  </svg>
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
                      background: String(config.rowDragStyle.dropLineColor || 'rgba(0,106,255,0.70)'),
                      pointerEvents: 'none',
                      zIndex: 30,
                    }}
                  />
                ) : null}
                {row.linkLines.map((line, li) => {
                  const [x1 = 0, y1 = 0, x2 = 0, y2 = 0] = line.points
                  const isVertical = Math.abs(x2 - x1) < 0.01
                  const style: CSSProperties = isVertical
                    ? {
                        position: 'absolute',
                        left: x1 * S - 0.5,
                        top: (y1 - row.rect.y) * S,
                        width: 1,
                        height: (y2 - y1) * S,
                        borderLeft: `1px ${line.dash?.length ? 'dashed' : 'solid'} ${line.stroke}`,
                        pointerEvents: 'none',
                      }
                    : {
                        position: 'absolute',
                        left: x1 * S,
                        top: (y1 - row.rect.y) * S,
                        width: (x2 - x1) * S,
                        height: 0,
                        borderTop: `1px ${line.dash?.length ? 'dashed' : 'solid'} ${line.stroke}`,
                        pointerEvents: 'none',
                      }
                  return <span key={`link-${li}`} style={style} />
                })}
                {row.checkRect ? (
                  <span
                    data-tree-table-check="1"
                    style={{ position: 'absolute', left: row.checkRect.x * S, top: (row.checkRect.y - row.rect.y) * S, pointerEvents: 'auto', cursor: row.disabled ? 'not-allowed' : 'pointer' }}
                    onClick={(event) => {
                      event.stopPropagation()
                      emitSelect(row, row.cells[0]?.column, row.cells[0], event)
                    }}
                  >
                    <CheckView state={row.checkState} width={checkW * S} height={checkH * S} checkIcon={defaultCheckIcon} uncheckIcon={defaultUncheckIcon} halfIcon={defaultHalfIcon} disabled={row.disabled} />
                  </span>
                ) : null}
                {row.expandRect ? (
                  <span
                    data-tree-table-expand={row.key}
                    style={{
                      position: 'absolute',
                      left: row.expandRect.x * S,
                      top: (row.expandRect.y - row.rect.y) * S,
                      width: row.expandRect.width * S,
                      height: row.expandRect.height * S,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      pointerEvents: 'auto',
                      cursor: 'pointer',
                      transform: `rotate(${row.expanded ? 0 : Number(config.expandIconStyle.collapseRotation || Math.PI / 2)}rad)`,
                    }}
                    onClick={(event) => toggleExpand(row, event)}
                  >
                    {row.loading
                      ? iconElement(String(config.expandIconStyle.loadingIcon || ''), String(config.expandIconStyle.color || '#5bb5f9'), row.expandRect.width * S)
                      : iconElement(String(config.expandIconStyle.expandIcon || 'drawing.triangle'), String(config.expandIconStyle.color || '#5bb5f9'), row.expandRect.width * S) || (
                          <svg width={row.expandRect.width * S} height={row.expandRect.height * S} viewBox="0 0 12 12" aria-hidden="true" style={{ pointerEvents: 'none' }}>
                            <polygon points="6,2.2 10,9 2,9" fill={String(config.expandIconStyle.color || '#5bb5f9')} />
                          </svg>
                        )}
                  </span>
                ) : null}
                {row.iconRect ? (
                  <span style={{ position: 'absolute', left: row.iconRect.x * S, top: (row.iconRect.y - row.rect.y) * S, width: row.iconRect.width * S, height: row.iconRect.height * S, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                    {iconElement(String(row.row.rowIcon || row.row.icon || config.columnIconStyle.icon || ''), row.labelColor, row.iconRect.width * S)}
                  </span>
                ) : null}
                {row.cells.map((cell) => {
                  const editingCell = editing && editing.rowKey === row.key && editing.columnKey === cell.column.key
                  const customDraw = null
                  return (
                    <div
                      key={`${row.key}-cell-${cell.columnIndex}`}
                      data-tree-table-cell={cell.column.key}
                      style={{ position: 'absolute', left: cell.x * S, top: 0, width: cell.width * S, height: row.height * S, borderRight: colLineW > 0 && !colLinePattern.length && !cell.column.ignoreColumnLine && cell.columnIndex < layout.columns.length - 1 ? `${colLineW * S}px solid ${colLineColor}` : undefined, boxSizing: 'border-box', pointerEvents: 'auto' }}
                      onClick={(event) => handleCellClick(row, cell, event)}
                      onDoubleClick={(event) => {
                        event.stopPropagation()
                        dispatch('doubleClickData', { row, cell, column: cell.column, nativeEvent: event.nativeEvent })
                        startEditing(row, cell)
                      }}
                    >
                      {editingCell ? (() => {
                        const editorOpt = parseEditorOption(cell.column.editorOption)
                        return (
                        <input
                          autoFocus
                          className={String(cell.column.editorClass || '').trim() || undefined}
                          value={editing?.value ?? ''}
                          placeholder={typeof editorOpt.placeholder === 'string' ? editorOpt.placeholder : ''}
                          maxLength={Number.isFinite(Number(editorOpt.maxLength)) && Number(editorOpt.maxLength) > 0 ? Number(editorOpt.maxLength) : undefined}
                          onChange={(e) => setEditing((prev) => (prev ? { ...prev, value: e.target.value } : prev))}
                          onBlur={commitEditing}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitEditing()
                            if (e.key === 'Escape') setEditing(null)
                          }}
                          onClick={(e) => e.stopPropagation()}
                          style={{ position: 'absolute', inset: 2 * S, width: Math.max(10, cell.width * S - 4 * S), height: Math.max(10, row.height * S - 4 * S), borderRadius: 3 * S, border: '1px solid #38bdf8', background: 'rgba(2,6,23,0.92)', color: '#e2e8f0', fontSize: Math.max(10, Number(cell.column.labelFont?.match?.(/(\d+(?:\.\d+)?)px/)?.[1] ?? 14) * S), padding: `0 ${4 * S}px`, outline: 'none', zIndex: 2 }}
                        />
                        )
                      })() : null}
                      <CellView row={row} cell={cell} config={config} scale={S} customDraw={customDraw} />
                      {cell.column.drawCell.trim() ? (
                        <SliderDrawCanvas
                          code={cell.column.drawCell}
                          info={{ rowData: row.row, data: row.row, columnData: cell.column, column: cell.column, rowIndex: row.index, columnIndex: cell.columnIndex, rect: { x: 0, y: 0, width: cell.width, height: row.height }, params: config }}
                          data={node}
                          view={view}
                        />
                      ) : null}
                      {colLineW > 0 && colLinePattern.length > 0 && !cell.column.ignoreColumnLine && cell.columnIndex < layout.columns.length - 1 ? (
                        <svg width={Math.max(1, colLineW * S)} height="100%" style={{ position: 'absolute', right: 0, top: 0, overflow: 'visible', pointerEvents: 'none' }}>
                          <line
                            x1={(colLineW * S) / 2}
                            y1={0}
                            x2={(colLineW * S) / 2}
                            y2="100%"
                            stroke={colLineColor}
                            strokeWidth={colLineW * S}
                            strokeDasharray={colLinePattern.join(' ')}
                            strokeDashoffset={(Number(config.columnLineStyle.dashOffset) || 0) * S}
                            strokeLinecap={String(config.columnLineStyle.cap || 'butt') as 'butt' | 'round' | 'square'}
                          />
                        </svg>
                      ) : null}
                      {cell.renderType === 'button' ? (
                        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', gap: (Number(cell.column.buttonStyle?.gap) || 6) * S, paddingLeft: cell.column.padding[3] * S, paddingRight: cell.column.padding[1] * S, pointerEvents: 'none' }}>
                          {cell.buttons.map((btn, idx) => (
                            <button
                              key={idx}
                              type="button"
                              disabled={Boolean(btn.disabled || row.disabled)}
                              onClick={(event) => handleButtonClick(row, cell, btn, event)}
                              style={{
                                pointerEvents: 'auto',
                                height: Math.max(12, Number(btn.height) || Number(cell.column.buttonStyle?.height) || 24) * S,
                                minWidth: Math.max(24, Number(btn.width) || Number(cell.column.buttonStyle?.width) || 60) * S,
                                padding: `0 ${6 * S}px`,
                                borderRadius: 3 * S,
                                border: '1px solid rgba(91,181,249,0.5)',
                                background: String(btn.background || 'rgba(91,181,249,0.2)'),
                                color: String(btn.labelColor || '#ffffff'),
                                fontSize: 12 * S,
                                opacity: btn.disabled || row.disabled ? 0.5 : 1,
                                cursor: btn.disabled || row.disabled ? 'not-allowed' : 'pointer',
                                whiteSpace: 'nowrap',
                                display: 'inline-flex',
                                alignItems: 'center',
                                gap: 4 * S,
                              }}
                            >
                              {btn.label}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            )
          })}
          {config.drawBottomPainter.trim() ? (
            <SliderDrawCanvas
              code={config.drawBottomPainter}
              info={{ rect: { x: 0, y: layout.bodyTop, width: layout.viewportWidth, height: Math.max(1, layout.viewportHeight - layout.bodyTop) }, params: config }}
              data={node}
              view={view}
              style={{ inset: 'auto', left: 0, top: layout.bodyTop * S, width: layout.viewportWidth * S, height: Math.max(1, layout.viewportHeight - layout.bodyTop) * S }}
            />
          ) : null}
          {config.drawTopPainter.trim() ? (
            <SliderDrawCanvas
              code={config.drawTopPainter}
              info={{ rect: { x: 0, y: layout.bodyTop, width: layout.viewportWidth, height: Math.max(1, layout.viewportHeight - layout.bodyTop) }, params: config }}
              data={node}
              view={view}
              style={{ inset: 'auto', left: 0, top: layout.bodyTop * S, width: layout.viewportWidth * S, height: Math.max(1, layout.viewportHeight - layout.bodyTop) * S }}
            />
          ) : null}
          {config.loading ? (
            <div style={{ position: 'absolute', inset: 0, zIndex: 10, background: String(config.loadingStyle.background || 'rgba(0,0,0,0.2)'), display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              {isUrl(String(config.loadingStyle.image || '')) ? (
                <img src={String(config.loadingStyle.image)} alt="" draggable={false} style={{ width: (Number(config.loadingStyle.width) || 64) * S, height: (Number(config.loadingStyle.height) || 64) * S, objectFit: 'contain' }} />
              ) : (
                <span style={{ color: '#cbd5e1', fontSize: 14 * S }}>加载中…</span>
              )}
            </div>
          ) : null}
          {visibleRows.length === 0 && !config.loading ? (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, pointerEvents: 'none' }}>
              {emptyIsUrl ? (
                <img src={emptyRaw} alt="" draggable={false} style={{ width: (Number(config.emptyStyle.width) || 130) * S, height: (Number(config.emptyStyle.height) || 135) * S, objectFit: 'contain', transform: `translate(${(Number(config.emptyStyle.offsetX) || 0) * S}px, ${(Number(config.emptyStyle.offsetY) || 0) * S}px)` }} />
              ) : emptyRaw.startsWith('drawing.') ? (
                <svg width={(Number(config.emptyStyle.width) || 130) * S} height={(Number(config.emptyStyle.height) || 135) * S} viewBox="0 0 130 135" aria-hidden="true">
                  <rect x="21" y="27" width="88" height="76" rx="10" fill="none" stroke="rgba(99,164,255,0.45)" strokeWidth="1.2" />
                  <polyline points="36,78 55,58 72,74 94,48" fill="none" stroke="rgba(99,164,255,0.55)" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
                  <line x1="36" y1="92" x2="94" y2="92" stroke="rgba(99,164,255,0.28)" strokeWidth="1" strokeLinecap="round" />
                </svg>
              ) : null}
              {emptyLabel ? <span style={{ color: String(config.labelStyle.color || '#ffffff'), fontSize: 14 * S }}>{emptyLabel}</span> : null}
            </div>
          ) : null}
        </div>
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

function boolConfigTriggerEvent(value: unknown): boolean {
  return value === true || value === 'true'
}

function flattenRowList(row: NonNullable<ReturnType<typeof resolveTreeTableLayout>['rows'][number]>): typeof row[] {
  return [row, ...row.children.flatMap((child) => flattenRowList(child))]
}

function collectRowKeys(row: NonNullable<ReturnType<typeof resolveTreeTableLayout>['rows'][number]>): string[] {
  return [row.key, ...row.children.flatMap((child) => collectRowKeys(child))]
}

function findRow(
  rows: NonNullable<ReturnType<typeof resolveTreeTableLayout>['rows']>,
  key: string,
): NonNullable<ReturnType<typeof resolveTreeTableLayout>['rows'][number]> | null {
  for (const row of rows) {
    if (row.key === key) return row
    const found = findRow(row.children, key)
    if (found) return found
  }
  return null
}

function collectDescendantKeys(
  rows: NonNullable<ReturnType<typeof resolveTreeTableLayout>['rows']>,
  key: string,
): string[] {
  const target = findRow(rows, key)
  return target ? target.children.flatMap((child) => collectRowKeys(child)) : []
}

function stripRowsForStorage(rows: NonNullable<ReturnType<typeof resolveTreeTableLayout>['rows']>): Array<Record<string, unknown>> {
  return rows.map((row) => ({
    displayName: row.displayName,
    name: row.name,
    tag: row.tag,
    cells: row.cells,
    values: row.values,
    ...(row.children.length ? { children: stripRowsForStorage(row.children) } : {}),
    ...(row.expand ? { expand: true } : {}),
    ...(row.lazy ? { lazy: true } : {}),
    ...(row.disabled ? { disabled: true } : {}),
    ...(row.visible === false ? { visible: false } : {}),
    ...(row.checkState ? { checkState: row.checkState } : {}),
  }))
}
