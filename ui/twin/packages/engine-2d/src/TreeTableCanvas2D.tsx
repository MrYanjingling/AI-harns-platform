import { useEffect, useMemo, useState } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Shape, Text } from 'react-konva'

import { getCachedHtmlImage } from './ExtendedWidgets2D'
import { parsePaint } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import type { WidgetCanvasContext } from './widgets/types'
import {
  getTreeTableSelectedKeys,
  resolveTreeTableLayout,
  runTreeTableHandleEvent,
  treeTableCellTextRect,
  type TreeTableResolvedCell,
  type TreeTableResolvedHeadCell,
  type TreeTableResolvedRow,
} from './treeTableStyle'
import type { TableConfig } from './tableStyle'

function isUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}

function useCachedImage(src: string | undefined): HTMLImageElement | null {
  const raw = (src ?? '').trim()
  const [image, setImage] = useState<HTMLImageElement | null>(() => (isUrl(raw) ? getCachedHtmlImage(raw) : null))
  useEffect(() => {
    if (!raw || !isUrl(raw)) {
      setImage(null)
      return
    }
    const cached = getCachedHtmlImage(raw)
    if (cached) {
      setImage(cached)
      return
    }
    let alive = true
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => alive && setImage(img)
    img.onerror = () => alive && setImage(null)
    img.src = raw
    return () => { alive = false }
  }, [raw])
  return image
}

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function paintToRectProps(background: string, width: number, height: number): Record<string, unknown> {
  const raw = (background ?? '').trim()
  if (!raw || raw === 'transparent' || raw === 'rgba(0,0,0,0)') return { fill: 'transparent' }
  const paint = parsePaint(raw, 'transparent')
  if (paint.type === 'color') return { fill: paint.color }
  const stops: Array<number | string> = []
  for (const stop of paint.stops) stops.push(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const len = (Math.abs(dx) * width + Math.abs(dy) * height) / 2
    return {
      fillLinearGradientStartPoint: { x: width / 2 - dx * len, y: height / 2 - dy * len },
      fillLinearGradientEndPoint: { x: width / 2 + dx * len, y: height / 2 + dy * len },
      fillLinearGradientColorStops: stops,
    }
  }
  return {
    fillRadialGradientStartPoint: { x: (width * paint.cx) / 100, y: (height * paint.cy) / 100 },
    fillRadialGradientEndPoint: { x: width / 2, y: height / 2 },
    fillRadialGradientStartRadius: 0,
    fillRadialGradientEndRadius: Math.max(width, height) * 0.75,
    fillRadialGradientColorStops: stops,
  }
}

function dashedProps(pattern: unknown, dashOffset = 0): { dash?: number[]; dashOffset?: number } {
  if (!Array.isArray(pattern)) return {}
  const dash = pattern.map((v) => Number(v)).filter((v) => Number.isFinite(v) && v > 0)
  if (dash.length === 0) return {}
  return { dash, dashOffset }
}

function DrawLayer({
  width,
  height,
  x = 0,
  y = 0,
  code,
  info,
  data,
  view,
}: {
  width: number
  height: number
  x?: number
  y?: number
  code: string
  info: Record<string, unknown>
  data: unknown
  view: Record<string, unknown>
}) {
  if (!code.trim()) return null
  return (
    <Shape
      x={x}
      y={y}
      width={Math.max(1, width)}
      height={Math.max(1, height)}
      listening={false}
      sceneFunc={(shapeCtx) => {
        callListFunction(code, ['g', 'info', 'data', 'view'], [rawCtx(shapeCtx), info, data, view])
      }}
    />
  )
}

function CheckMark({
  x,
  y,
  width,
  height,
  state,
  checkIcon,
  uncheckIcon,
  halfIcon,
  disabled,
}: {
  x: number
  y: number
  width: number
  height: number
  state: 'checked' | 'unchecked' | 'indeterminate'
  checkIcon: string
  uncheckIcon: string
  halfIcon: string
  disabled?: boolean
}) {
  const raw = (state === 'checked' ? checkIcon : state === 'indeterminate' ? halfIcon : uncheckIcon).trim()
  const img = useCachedImage(isUrl(raw) && !raw.startsWith('drawing.') ? raw : undefined)
  if (img) return <KonvaImage image={img} x={x} y={y} width={width} height={height} opacity={disabled ? 0.55 : 1} listening={false} />
  if (raw && !raw.startsWith('drawing.') && !isUrl(raw)) {
    return <Text x={x} y={y} width={width} height={height} text={raw} fill="#ffffff" fontSize={Math.max(8, Math.min(width, height) * 0.8)} align="center" verticalAlign="middle" listening={false} />
  }
  const w = width
  const h = height
  const active = state !== 'unchecked'
  const fill = active ? (disabled ? '#64748b' : '#5BB5F9') : '#ffffff'
  const stroke = active ? '#589EF8' : '#e4e7ed'
  return (
    <Group x={x} y={y} opacity={disabled ? 0.55 : 1} listening={false}>
      <Rect width={w} height={h} cornerRadius={Math.min(3, (w * 1.5) / 14)} fill={fill} stroke={stroke} strokeWidth={active ? 0.8 : 1} />
      {state === 'checked' ? (
        <Line
          points={[w * (11.31 / 14), h * (4.12 / 14), w * (5.56 / 14), h * (9.88 / 14), w * (4.12 / 14), h * (8.44 / 14), w * (2.69 / 14), h * (7 / 14)]}
          stroke="#ffffff"
          strokeWidth={1.2}
          lineCap="butt"
          lineJoin="miter"
        />
      ) : state === 'indeterminate' ? (
        <Line points={[w * 0.22, h * 0.5, w * 0.78, h * 0.5]} stroke="#ffffff" strokeWidth={1.4} lineCap="round" />
      ) : null}
    </Group>
  )
}

function IconView({
  src,
  x,
  y,
  width,
  height,
  color,
}: {
  src: string
  x: number
  y: number
  width: number
  height: number
  color: string
}) {
  const raw = (src ?? '').trim()
  const img = useCachedImage(isUrl(raw) ? raw : undefined)
  if (img) return <KonvaImage image={img} x={x} y={y} width={width} height={height} listening={false} />
  if (!raw || raw.startsWith('drawing.')) return null
  return <Text x={x} y={y} width={width} height={height} text={raw} fill={color} fontSize={Math.max(8, Math.min(width, height) * 0.85)} align="center" verticalAlign="middle" listening={false} />
}

function ExpandMark({
  row,
  x,
  y,
  width,
  height,
  color,
  rotation,
}: {
  row: TreeTableResolvedRow
  x: number
  y: number
  width: number
  height: number
  color: string
  rotation: number
}) {
  const raw = String(row.row.loading ? 'drawing.loading' : 'drawing.triangle')
  void raw
  const cx = x + width / 2
  const cy = y + height / 2
  return (
    <Group x={cx} y={cy} rotation={row.expanded ? 0 : rotation} listening={false}>
      <Line points={[0, -height / 2, width / 2, height / 2, -width / 2, height / 2]} closed fill={color} />
    </Group>
  )
}

function CellContent({
  row,
  cell,
  view,
  node,
  config,
  rowY,
}: {
  row: TreeTableResolvedRow
  cell: TreeTableResolvedRow['cells'][number]
  view: Record<string, unknown>
  node: WidgetCanvasContext['node']
  config: TableConfig
  rowY: number
}) {
  const relY = cell.y - row.rect.y + rowY
  const textRect = treeTableCellTextRect(row, cell, config)
  const trY = textRect.y - row.rect.y + rowY
  const col = cell.column
  if (cell.renderType === 'button') {
    const style = (col.buttonStyle ?? {}) as Record<string, unknown>
    const defaultW = Math.max(24, Number(style.width) || 60)
    const defaultH = Math.max(12, Number(style.height) || 24)
    const gap = Math.max(0, Number(style.gap) || 6)
    let bx = cell.x + col.padding[3]
    return (
      <>
        {cell.buttons.map((btn, idx) => {
          const bw = Math.min(cell.width - col.padding[1] - col.padding[3], Math.max(defaultW, Number(btn.width) || defaultW))
          const bh = Math.max(12, Number(btn.height) || defaultH)
          const by = relY + (row.height - bh) / 2
          const x = bx
          bx += bw + gap
          return (
            <Group key={idx} opacity={btn.disabled || row.disabled ? 0.5 : 1} listening={false}>
              <Rect x={x} y={by} width={bw} height={bh} cornerRadius={3} fill={String(btn.background || 'rgba(91,181,249,0.2)')} stroke="rgba(91,181,249,0.5)" strokeWidth={1} />
              <Text x={x} y={by} width={bw} height={bh} text={btn.label} fill={String(btn.labelColor || '#ffffff')} fontSize={12} align="center" verticalAlign="middle" ellipsis wrap="none" />
            </Group>
          )
        })}
        {col.drawCell ? <DrawLayer x={cell.x} y={relY} width={cell.width} height={row.height} code={col.drawCell} info={{ rowData: row.row, data: row.row, columnData: col, rowIndex: row.index, columnIndex: cell.columnIndex, rect: { x: cell.x, y: relY, width: cell.width, height: row.height } }} data={node} view={view} /> : null}
      </>
    )
  }
  if (cell.renderType === 'tag') {
    const tagStyle = config.tagGroupStyle
    const colors = Array.isArray(tagStyle.colors) && tagStyle.colors.length > 0 ? tagStyle.colors : ['rgb(105,193,242)']
    const pad = Array.isArray(tagStyle.padding) ? tagStyle.padding.map((v: unknown) => Number(v) || 0) : [2, 4]
    const padR = pad[1] ?? 4
    const padL = pad[3] ?? padR
    const radius = Number(tagStyle.cornerRadius) || Number(tagStyle.cornerRadius?.[0]) || 0
    const hGap = Number(tagStyle.hGap) || 4
    let tx = textRect.x
    return (
      <>
        {cell.tags.map((tag, idx) => {
          const tagW = Math.max(18, tag.length * 8 + padL + padR)
          const tagH = 18
          const ty = trY + (Math.max(1, textRect.height) - tagH) / 2
          const x = tx
          tx += tagW + hGap
          if (x > cell.x + cell.width) return null
          return (
            <Group key={idx} listening={false}>
              <Rect x={x} y={ty} width={tagW} height={tagH} cornerRadius={radius} fill={String(colors[idx % colors.length] ?? colors[0])} />
              <Text x={x + padL} y={ty} width={Math.max(1, tagW - padL - padR)} height={tagH} text={tag} fill="#ffffff" fontSize={11} verticalAlign="middle" ellipsis wrap="none" />
            </Group>
          )
        })}
      </>
    )
  }
  if (cell.renderType === 'check') {
    return (
      <CheckMark
        x={cell.x + (cell.width - Number(config.checkIconStyle.width || 15)) / 2}
        y={relY + (row.height - Number(config.checkIconStyle.height || 15)) / 2}
        width={Number(config.checkIconStyle.width) || 15}
        height={Number(config.checkIconStyle.height) || 15}
        state={cell.checkState}
        checkIcon={String(config.checkIconStyle.checkIcon || '')}
        uncheckIcon={String(config.checkIconStyle.uncheckIcon || '')}
        halfIcon={String(config.checkIconStyle.halfCheckIcon || 'drawing.halfCheck')}
        disabled={row.disabled}
      />
    )
  }
  if (cell.renderType === 'image') {
    const raw = String(cell.rawValue ?? cell.renderImage ?? '')
    if (!raw) return null
    const image = isUrl(raw) ? <IconView src={raw} x={cell.x + 2} y={relY + 2} width={Math.max(1, cell.width - 4)} height={Math.max(1, row.height - 4)} color={cell.labelColor} /> : null
    return (
      <>
        {image}
        {col.drawCell ? <DrawLayer x={cell.x} y={relY} width={cell.width} height={row.height} code={col.drawCell} info={{ rowData: row.row, data: row.row, columnData: col, rowIndex: row.index, columnIndex: cell.columnIndex, rect: { x: cell.x, y: relY, width: cell.width, height: row.height } }} data={node} view={view} /> : null}
      </>
    )
  }
  if (cell.renderType === 'dragger') {
    const raw = String(config.rowDragStyle.cellIconStyle?.icon || 'drawing.rowDragger')
    const w = Number(config.rowDragStyle.cellIconStyle?.width) || 16
    const h = Number(config.rowDragStyle.cellIconStyle?.height) || 16
    return <IconView src={raw} x={cell.x + (cell.width - w) / 2} y={relY + (row.height - h) / 2} width={w} height={h} color={cell.labelColor} />
  }
  const fontStyle = [cell.labelFont.fontWeight === 'bold' ? 'bold' : '', cell.labelFont.fontStyle === 'italic' ? 'italic' : ''].filter(Boolean).join(' ') || 'normal'
  return (
    <>
      <Text
        x={textRect.x}
        y={trY}
        width={Math.max(1, textRect.width)}
        height={Math.max(1, textRect.height)}
        text={cell.text}
        fill={cell.labelColor}
        fontFamily={cell.labelFont.fontFamily}
        fontSize={cell.labelFont.fontSize}
        fontStyle={fontStyle}
        align={cell.align}
        verticalAlign="middle"
        wrap="none"
        ellipsis={cell.textOverflow === 'ellipsis'}
        textDecoration={cell.textDecoration || undefined}
        lineHeight={Math.max(1, cell.lineHeight) / Math.max(1, cell.labelFont.fontSize)}
        shadowColor={cell.shadowColor || undefined}
        shadowBlur={cell.shadowBlur || 0}
        shadowOffsetX={cell.shadowOffsetX || 0}
        shadowOffsetY={cell.shadowOffsetY || 0}
        listening={false}
      />
      {col.drawCell ? (
        <DrawLayer
          x={cell.x}
          y={relY}
          width={cell.width}
          height={row.height}
          code={col.drawCell}
          info={{ rowData: row.row, data: row.row, columnData: col, rowIndex: row.index, columnIndex: cell.columnIndex, rect: { x: cell.x, y: relY, width: cell.width, height: row.height } }}
          data={node}
          view={view}
        />
      ) : null}
    </>
  )
}

function HeadContent({
  head,
  config,
  xOffset,
  yOffset,
}: {
  head: TreeTableResolvedHeadCell
  config: TableConfig
  xOffset: number
  yOffset: number
}) {
  const x = head.x + xOffset
  const y = head.y + yOffset
  const fontStyle = [head.labelFont.fontWeight === 'bold' ? 'bold' : '', head.labelFont.fontStyle === 'italic' ? 'italic' : ''].filter(Boolean).join(' ') || 'normal'
  const sortColor = head.column?.sortOrder ? String(config.sortIconStyle.activeColor || config.sortIconStyle.color || '#5bb5f9') : String(config.sortIconStyle.color || 'rgba(255,255,255,0.65)')
  return (
    <>
      {head.checkRect ? (
        <CheckMark
          x={x + (head.checkRect.x - head.x)}
          y={y + (head.checkRect.y - head.y)}
          width={head.checkRect.width}
          height={head.checkRect.height}
          state={head.checkState}
          checkIcon={String(config.checkIconStyle.checkIcon || '')}
          uncheckIcon={String(config.checkIconStyle.uncheckIcon || '')}
          halfIcon={String(config.checkIconStyle.halfCheckIcon || 'drawing.halfCheck')}
        />
      ) : null}
      <Text
        x={x + 4}
        y={y}
        width={Math.max(1, head.width - 8 - (head.column?.sortable ? 20 : 0) - (head.column?.filter ? 20 : 0))}
        height={Math.max(1, head.height)}
        text={head.text}
        fill={head.labelColor}
        fontFamily={head.labelFont.fontFamily}
        fontSize={head.labelFont.fontSize}
        fontStyle={fontStyle}
        align={head.align}
        verticalAlign="middle"
        wrap="none"
        ellipsis={head.textOverflow === 'ellipsis'}
        lineHeight={Math.max(1, head.lineHeight) / Math.max(1, head.labelFont.fontSize)}
        shadowColor={head.shadowColor || undefined}
        shadowBlur={Number(config.labelStyle.headLabelShadowBlur) || 0}
        listening={false}
      />
      {head.sortRect && head.column?.sortable ? (
        <Text
          x={x + (head.sortRect.x - head.x)}
          y={y + (head.sortRect.y - head.y)}
          width={head.sortRect.width}
          height={head.sortRect.height}
          text={head.column.sortOrder === 'asc' ? '▲' : head.column.sortOrder === 'desc' ? '▼' : '↕'}
          fill={sortColor}
          fontSize={Math.max(8, Math.min(head.sortRect.width, head.sortRect.height) * 0.75)}
          align="center"
          verticalAlign="middle"
          listening={false}
        />
      ) : null}
      {head.filterRect && (head.column?.filter || head.column?.headFilterRowEnabled) ? (
        <Text
          x={x + (head.filterRect.x - head.x)}
          y={y + (head.filterRect.y - head.y)}
          width={head.filterRect.width}
          height={head.filterRect.height}
          text="▽"
          fill={String(config.filterIconStyle.color || 'rgba(255,255,255,0.6)')}
          fontSize={Math.max(8, Math.min(head.filterRect.width, head.filterRect.height) * 0.75)}
          align="center"
          verticalAlign="middle"
          listening={false}
        />
      ) : null}
    </>
  )
}

export function TreeTableCanvas2D(ctx: WidgetCanvasContext) {
  const { node, w, h, commonProps, mode, isGray, updateNode } = ctx
  const [hoveredKey, setHoveredKey] = useState<string | undefined>(undefined)
  const [expandedOverride, setExpandedOverride] = useState<Record<string, boolean>>({})
  const [sortState, setSortState] = useState<{ columnKey: string; order: 'asc' | 'desc' } | undefined>(undefined)
  const [scrollTop, setScrollTop] = useState(0)
  const [scrollLeft, setScrollLeft] = useState(0)

  useEffect(() => {
    if (mode !== 'preview') {
      setHoveredKey(undefined)
    }
  }, [mode])

  const layout = useMemo(
    () =>
      resolveTreeTableLayout(node, {
        hoveredKey: mode === 'preview' ? hoveredKey : undefined,
        expandedOverride,
        sortState,
        scrollTop,
        scrollLeft,
      }),
    [node, mode, hoveredKey, expandedOverride, sortState, scrollTop, scrollLeft],
  )
  const { config } = layout
  const isDisabled = Boolean(node.disabled)
  const borderW = Math.max(0, Number(config.borderStyle.width) || 0)
  const borderColor = String(config.borderStyle.color || '#ffffff')
  const borderRadius = Math.max(0, Number(config.borderStyle.cornerRadius) || 0)
  const borderDash = dashedProps(config.borderStyle.pattern, Number(config.borderStyle.dashOffset) || 0)
  const bodyBg = String(config.bodyBackground || 'transparent')
  const headH = Math.max(0, layout.headHeight - layout.filterHeight)
  const bodyTop = layout.bodyTop
  const viewportW = Math.max(1, w - borderW * 2)
  const viewportH = Math.max(1, h - borderW * 2)
  const bodyHeight = Math.max(1, viewportH - layout.headHeight)
  const emptyImage = useCachedImage(String(config.emptyStyle.image || ''))
  const loadingImage = useCachedImage(String(config.loadingStyle.image || ''))
  const scrollColor = String(config.scrollbarStyle.scrollbarColor || 'rgba(255,255,255,0.1)')
  const scrollW = Math.max(0, Number(config.scrollbarStyle.scrollbarWidth) || 4)
  const colLineW = Math.max(0, Number(config.columnLineStyle.width) || 0)
  const colLineColor = String(config.columnLineStyle.color || 'rgba(138,204,255,0.2)')
  const rowLineW = Math.max(0, Number(config.rowLineStyle.width) || 0)
  const rowLineColor = String(config.rowLineStyle.color || 'rgba(138,204,255,0.2)')
  const headBottomLineW = Math.max(0, Number(config.rowLineStyle.headBottomLineWidth) || 0)
  const headBottomLineColor = String(config.rowLineStyle.headBottomLineColor || '')
  const rootFill = ctx.effectiveFill && ctx.effectiveFill !== 'transparent' ? ctx.effectiveFill : 'transparent'
  const view = layout.view
  const totalContentW = layout.contentWidth
  const colEdges: number[] = []
  let cursor = 0
  for (const width of layout.columnWidths) {
    cursor += width
    colEdges.push(cursor)
  }
  const onHitClick = (e: { cancelBubble?: boolean; evt?: { shiftKey?: boolean; ctrlKey?: boolean; metaKey?: boolean; clientX?: number; clientY?: number } }) => {
    const handler = commonProps.onClick as ((evt: unknown) => void) | undefined
    if (handler) handler(e)
  }
  const maxScrollTop = Math.max(0, layout.contentHeight - layout.headHeight - bodyHeight)
  const maxScrollLeft = Math.max(0, layout.contentWidth - viewportW)

  const handleRowCellActivate = (
    kind: 'clickData' | 'doubleClickData',
    row: TreeTableResolvedRow,
    cell?: TreeTableResolvedCell,
    nativeEvent?: unknown,
  ) => {
    if (mode !== 'preview' || isDisabled || row.disabled) return
    if (kind === 'clickData' && row.flat.selectable) {
      const currentKeys = getTreeTableSelectedKeys(node, layout.rows)
      const isMulti = Boolean(config.checkMode)
      let nextKeys: string[]
      if (isMulti) {
        nextKeys = currentKeys.includes(row.key)
          ? currentKeys.filter((k) => k !== row.key)
          : [...currentKeys, row.key]
      } else {
        nextKeys = [row.key]
      }
      updateNode?.({
        selectedOption: nextKeys.join(','),
        widgetConfig: {
          ...(node.widgetConfig ?? {}),
          selectedRowIndex: row.index,
        },
      })
    }
    runTreeTableHandleEvent(node, {
      type: kind,
      kind,
      nativeEvent,
      row: row.row,
      rowData: row.row,
      column: cell?.column,
      columnData: cell?.column,
      rowIndex: row.index,
      columnIndex: cell?.columnIndex,
      cell,
      value: cell ? String(cell.text ?? '') : row.key,
    })
  }

  void isGray
  void headH

  return (
    <Group
      {...commonProps}
      onWheel={(e) => {
        const wheelCommon = commonProps.onWheel as ((evt: unknown) => void) | undefined
        wheelCommon?.(e)
        if (mode !== 'preview' || config.scrollbarStyle.scrollable === false) return
        const dy = e.evt.deltaY || 0
        const dx = e.evt.deltaX || 0
        if (maxScrollTop > 0 && dy) {
          e.evt.preventDefault()
          e.cancelBubble = true
          setScrollTop((prev) => Math.max(0, Math.min(maxScrollTop, prev + dy)))
        } else if (maxScrollLeft > 0 && (dx || (e.evt.shiftKey && dy))) {
          e.evt.preventDefault()
          e.cancelBubble = true
          setScrollLeft((prev) => Math.max(0, Math.min(maxScrollLeft, prev + (dx || dy))))
        }
      }}
    >
      <Rect
        width={w}
        height={h}
        fill="rgba(0,0,0,0.001)"
        listening
        onClick={(e) => {
          e.cancelBubble = true
          onHitClick(e)
        }}
      />
      <Rect
        width={w}
        height={h}
        cornerRadius={borderRadius}
        fill={rootFill}
        stroke={borderW > 0 ? borderColor : undefined}
        strokeWidth={borderW}
        {...borderDash}
        listening={false}
      />
      {bodyBg !== 'transparent' && bodyBg !== 'rgba(0,0,0,0)' ? (
        <Rect x={borderW} y={borderW + layout.headHeight} width={viewportW} height={bodyHeight} fill={bodyBg} listening={false} />
      ) : null}
      {config.headVisible ? (
        <Group>
          <Rect
            x={borderW}
            y={borderW}
            width={viewportW}
            height={layout.headHeight}
            {...paintToRectProps(String(config.headBackground || 'transparent'), viewportW, layout.headHeight)}
            listening={false}
          />
          {config.headBackgroundImage ? <IconView src={String(config.headBackgroundImage)} x={borderW} y={borderW} width={viewportW} height={layout.headHeight} color="#ffffff" /> : null}
          {layout.headCells.map((head, idx) => {
            const hx = borderW + head.x
            const hy = borderW + head.y
            const img = head.backgroundImage ? <IconView src={head.backgroundImage} x={hx} y={hy} width={head.width} height={head.height} color="#ffffff" /> : null
            const canSortHead = mode === 'preview' && !isDisabled && Boolean(head.column?.sortable)
            return (
              <Group
                key={`head-${idx}`}
                listening={canSortHead}
                onClick={(e) => {
                  if (!canSortHead || !head.column) return
                  e.cancelBubble = true
                  onHitClick(e)
                  const colKey = head.column.key || head.column.name
                  const nextOrder: 'asc' | 'desc' | undefined =
                    sortState?.columnKey === colKey
                      ? sortState.order === 'asc'
                        ? 'desc'
                        : undefined
                      : 'asc'
                  setSortState(nextOrder ? { columnKey: colKey, order: nextOrder } : undefined)
                  runTreeTableHandleEvent(node, {
                    type: 'sortChange',
                    kind: 'sortChange',
                    column: head.column,
                    columnData: head.column,
                    columnIndex: layout.columns.indexOf(head.column),
                    value: nextOrder ?? '',
                    order: nextOrder ?? '',
                  })
                }}
              >
                {canSortHead ? <Rect x={hx} y={hy} width={head.width} height={head.height} fill="rgba(0,0,0,0.001)" /> : null}
                {img}
                <HeadContent head={head} config={config} xOffset={borderW} yOffset={borderW} />
                {head.column?.drawHeadCell ? (
                  <DrawLayer
                    x={hx}
                    y={hy}
                    width={head.width}
                    height={head.height}
                    code={head.column.drawHeadCell}
                    info={{ columnData: head.column, column: head.column, columnIndex: head.column ? layout.columns.indexOf(head.column) : 0, rect: { x: hx, y: hy, width: head.width, height: head.height }, params: config }}
                    data={node}
                    view={view}
                  />
                ) : null}
              </Group>
            )
          })}
          {layout.filterHeight > 0 ? (
            <Group x={borderW} y={borderW + layout.headHeight - layout.filterHeight} listening={false}>
              <Rect width={viewportW} height={layout.filterHeight} fill={String(config.headFilterRowStyle.background || 'rgba(15,23,42,0.85)')} />
              {layout.columns.filter((c) => c.visible !== false).map((col, idx) => {
                const x = idx === 0 ? 0 : colEdges[idx - 1] ?? 0
                const cw = layout.columnWidths[idx] ?? 0
                return (
                  <Group key={`filter-${col.key}`} x={x}>
                    <Rect x={4} y={4} width={Math.max(10, cw - 8)} height={Math.max(10, layout.filterHeight - 8)} cornerRadius={3} fill="rgba(2,6,23,0.8)" stroke="rgba(51,65,85,1)" strokeWidth={1} />
                    <Text x={8} y={4} width={Math.max(8, cw - 16)} height={Math.max(10, layout.filterHeight - 8)} text={col.filter ? '' : ''} fill={String(config.headFilterRowStyle.color || '#99a4ff')} fontSize={10} verticalAlign="middle" ellipsis />
                  </Group>
                )
              })}
            </Group>
          ) : null}
          {config.headVisible && colLineW > 0 && !config.columnLineStyle.hideInHead
            ? colEdges.slice(0, -1).map((edge, idx) => (
                <Line
                  key={`col-head-${idx}`}
                  points={[borderW + edge, borderW, borderW + edge, borderW + layout.headHeight]}
                  stroke={colLineColor}
                  strokeWidth={colLineW}
                  lineCap={String(config.columnLineStyle.cap || 'butt') as 'butt' | 'round' | 'square'}
                  {...dashedProps(config.columnLineStyle.pattern, Number(config.columnLineStyle.dashOffset) || 0)}
                  listening={false}
                />
              ))
            : null}
          {headBottomLineW > 0 && headBottomLineColor ? (
            <Line points={[borderW, borderW + layout.headHeight, borderW + viewportW, borderW + layout.headHeight]} stroke={headBottomLineColor} strokeWidth={headBottomLineW} listening={false} />
          ) : null}
        </Group>
      ) : null}
      <Group clipX={borderW} clipY={bodyTop} clipWidth={viewportW} clipHeight={bodyHeight}>
        {config.drawBottomPainter ? (
          <DrawLayer width={viewportW} height={bodyHeight} code={config.drawBottomPainter} info={{ rect: { x: 0, y: bodyTop, width: viewportW, height: bodyHeight }, params: config }} data={node} view={view} />
        ) : null}
        {layout.visibleRows.map((row) => {
          const rowY = bodyTop + row.rect.y - layout.scrollTop
          if (rowY > bodyTop + bodyHeight || rowY + row.height < bodyTop) return null
          const clipAndDraw = true
          const bgProps = paintToRectProps(row.background || 'transparent', row.rect.width, row.height)
          return (
            <Group
              key={`${row.key}-${row.index}`}
              listening={mode === 'preview' && !isDisabled}
              onMouseEnter={() => {
                if (mode !== 'preview' || isDisabled) return
                setHoveredKey(row.key)
                runTreeTableHandleEvent(node, {
                  type: 'enterData',
                  kind: 'enterData',
                  row: row.row,
                  rowData: row.row,
                  rowIndex: row.index,
                })
              }}
              onMouseLeave={() => {
                if (mode !== 'preview' || isDisabled) return
                setHoveredKey((prev) => (prev === row.key ? undefined : prev))
                runTreeTableHandleEvent(node, {
                  type: 'leaveData',
                  kind: 'leaveData',
                  row: row.row,
                  rowData: row.row,
                  rowIndex: row.index,
                })
              }}
            >
              <Rect
                x={0}
                y={rowY}
                width={Math.max(1, totalContentW)}
                height={row.height}
                cornerRadius={row.rowClipRadius}
                {...(clipAndDraw && row.background && row.background !== 'transparent' ? bgProps : { fill: 'rgba(0,0,0,0.001)' })}
                onClick={(e) => {
                  if (mode !== 'preview') return
                  e.cancelBubble = true
                  onHitClick(e)
                  handleRowCellActivate('clickData', row, row.cells[0], e.evt)
                }}
                onDblClick={(e) => {
                  if (mode !== 'preview') return
                  e.cancelBubble = true
                  ;(commonProps.onDblClick as ((evt: unknown) => void) | undefined)?.(e)
                  handleRowCellActivate('doubleClickData', row, row.cells[0], e.evt)
                }}
              />
              {row.backgroundImage ? <IconView src={row.backgroundImage} x={0} y={rowY} width={totalContentW} height={row.height} color="#ffffff" /> : null}
              {row.linkLines.map((line, li) => {
                const pts = line.points.map((v, idx) => (idx % 2 === 1 ? rowY + (v - row.rect.y) : v))
                return <Line key={`link-${li}`} points={pts} stroke={line.stroke} strokeWidth={line.strokeWidth} lineCap={line.cap as 'butt' | 'round' | 'square'} dash={line.dash} listening={false} />
              })}
              {row.expandRect ? (
                <Group
                  onClick={(e) => {
                    if (mode !== 'preview' || isDisabled) return
                    e.cancelBubble = true
                    const nextExpanded = !row.expanded
                    setExpandedOverride((prev) => ({ ...prev, [row.key]: nextExpanded }))
                    runTreeTableHandleEvent(node, {
                      type: nextExpanded ? 'expand' : 'collapse',
                      kind: nextExpanded ? 'expand' : 'collapse',
                      row: row.row,
                      rowData: row.row,
                      rowIndex: row.index,
                    })
                  }}
                >
                  <Rect
                    x={row.expandRect.x - 4}
                    y={rowY + (row.expandRect.y - row.rect.y) - 4}
                    width={row.expandRect.width + 8}
                    height={row.expandRect.height + 8}
                    fill="rgba(0,0,0,0.001)"
                  />
                  <ExpandMark row={row} x={row.expandRect.x} y={rowY + (row.expandRect.y - row.rect.y)} width={row.expandRect.width} height={row.expandRect.height} color={String(config.expandIconStyle.color || config.labelStyle.color || '#5bb5f9')} rotation={Number(config.expandIconStyle.collapseRotation ?? 1.5708)} />
                </Group>
              ) : null}
              {row.checkRect ? (
                <CheckMark
                  x={row.checkRect.x}
                  y={rowY + (row.checkRect.y - row.rect.y)}
                  width={row.checkRect.width}
                  height={row.checkRect.height}
                  state={row.checkState}
                  checkIcon={String(config.checkIconStyle.checkIcon || '')}
                  uncheckIcon={String(config.checkIconStyle.uncheckIcon || '')}
                  halfIcon={String(config.checkIconStyle.halfCheckIcon || 'drawing.halfCheck')}
                  disabled={row.disabled}
                />
              ) : null}
              {row.iconRect ? <IconView src={String(row.row.rowIcon || row.row.icon || config.columnIconStyle.icon || '')} x={row.iconRect.x} y={rowY + (row.iconRect.y - row.rect.y)} width={row.iconRect.width} height={row.iconRect.height} color={row.labelColor} /> : null}
              {row.cells.map((cell) => (
                <Group
                  key={`${row.key}-cell-${cell.columnIndex}`}
                  listening={mode === 'preview' && !isDisabled}
                  onClick={(e) => {
                    if (mode !== 'preview') return
                    e.cancelBubble = true
                    onHitClick(e)
                    handleRowCellActivate('clickData', row, cell, e.evt)
                  }}
                  onDblClick={(e) => {
                    if (mode !== 'preview') return
                    e.cancelBubble = true
                    ;(commonProps.onDblClick as ((evt: unknown) => void) | undefined)?.(e)
                    handleRowCellActivate('doubleClickData', row, cell, e.evt)
                  }}
                >
                  <Rect x={cell.x} y={rowY} width={cell.width} height={row.height} fill="rgba(0,0,0,0.001)" />
                  {cell.backgroundImage ? <IconView src={cell.backgroundImage} x={cell.x} y={rowY} width={cell.width} height={row.height} color="#ffffff" /> : null}
                  <CellContent row={row} cell={cell} view={view} node={node} config={config} rowY={rowY} />
                </Group>
              ))}
              {config.columnLineStyle.throughBody && colLineW > 0
                ? colEdges.slice(0, -1).map((edge, idx) => (
                    <Line
                      key={`col-body-${idx}`}
                      points={[edge, rowY, edge, rowY + row.height]}
                      stroke={colLineColor}
                      strokeWidth={colLineW}
                      lineCap={String(config.columnLineStyle.cap || 'butt') as 'butt' | 'round' | 'square'}
                      {...dashedProps(config.columnLineStyle.pattern, Number(config.columnLineStyle.dashOffset) || 0)}
                    />
                  ))
                : null}
              {rowLineW > 0
                ? <Line points={[0, rowY + row.height + rowLineW / 2, totalContentW, rowY + row.height + rowLineW / 2]} stroke={rowLineColor} strokeWidth={rowLineW} lineCap={String(config.rowLineStyle.cap || 'butt') as 'butt' | 'round' | 'square'} {...dashedProps(config.rowLineStyle.pattern, Number(config.rowLineStyle.dashOffset) || 0)} />
                : null}
              {config.drawRowBackground ? (
                <DrawLayer
                  x={0}
                  y={rowY}
                  width={totalContentW}
                  height={row.height}
                  code={config.drawRowBackground}
                  info={{ rowData: row.row, data: row.row, index: row.index, isHovering: row.hovered, isSelected: row.selected, isDisabled: row.disabled, rect: { x: 0, y: rowY, width: totalContentW, height: row.height }, params: config }}
                  data={node}
                  view={view}
                />
              ) : null}
            </Group>
          )
        })}
        {config.drawTopPainter ? (
          <DrawLayer width={viewportW} height={bodyHeight} code={config.drawTopPainter} info={{ rect: { x: 0, y: bodyTop, width: viewportW, height: bodyHeight }, params: config }} data={node} view={view} />
        ) : null}
        {colLineW > 0 && !config.columnLineStyle.throughBody
          ? layout.visibleRows.map((row) => {
              const rowY = bodyTop + row.rect.y - layout.scrollTop
              return colEdges.slice(0, -1).map((edge, idx) => (
                <Line
                  key={`col-body-${row.index}-${idx}`}
                  points={[edge, rowY, edge, rowY + row.height]}
                  stroke={colLineColor}
                  strokeWidth={colLineW}
                  lineCap={String(config.columnLineStyle.cap || 'butt') as 'butt' | 'round' | 'square'}
                  {...dashedProps(config.columnLineStyle.pattern, Number(config.columnLineStyle.dashOffset) || 0)}
                  listening={false}
                />
              ))
            })
          : null}
      </Group>
      {layout.visibleRows.length === 0 && !config.loading ? (
        <Group listening={false}>
          {emptyImage ? (
            <KonvaImage
              image={emptyImage}
              x={w / 2 - (Number(config.emptyStyle.width) || 130) / 2 + (Number(config.emptyStyle.offsetX) || 0)}
              y={h / 2 - (Number(config.emptyStyle.height) || 135) / 2 + (Number(config.emptyStyle.offsetY) || 0)}
              width={Number(config.emptyStyle.width) || 130}
              height={Number(config.emptyStyle.height) || 135}
            />
          ) : null}
          {config.emptyStyle.label ? (
            <Text
              x={0}
              y={emptyImage ? h / 2 + (Number(config.emptyStyle.height) || 135) / 2 + 8 : h / 2 - 8}
              width={w}
              text={String(config.emptyStyle.label)}
              fill={String(config.labelStyle.color || '#ffffff')}
              fontSize={14}
              align="center"
            />
          ) : null}
        </Group>
      ) : null}
      {config.loading ? (
        <Group listening={false}>
          <Rect width={w} height={h} fill={String(config.loadingStyle.background || 'rgba(0,0,0,0.2)')} cornerRadius={borderRadius} />
          {loadingImage ? (
            <KonvaImage image={loadingImage} x={w / 2 - (Number(config.loadingStyle.width) || 64) / 2} y={h / 2 - (Number(config.loadingStyle.height) || 64) / 2} width={Number(config.loadingStyle.width) || 64} height={Number(config.loadingStyle.height) || 64} />
          ) : (
            <Text width={w} height={h} align="center" verticalAlign="middle" text="加载中…" fill="#cbd5e1" fontSize={14} />
          )}
        </Group>
      ) : null}
      {layout.scrollbarVertical && scrollW > 0 ? (
        <Group listening={false}>
          <Rect x={w - borderW - scrollW - 2} y={bodyTop} width={scrollW} height={bodyHeight} cornerRadius={scrollW / 2} fill="rgba(255,255,255,0.06)" />
          <Rect
            x={w - borderW - scrollW - 2}
            y={bodyTop}
            width={scrollW}
            height={Math.max(20, (bodyHeight * bodyHeight) / Math.max(1, layout.contentHeight - layout.headHeight))}
            cornerRadius={scrollW / 2}
            fill={scrollColor}
          />
        </Group>
      ) : null}
      {layout.scrollbarHorizontal && scrollW > 0 ? (
        <Group listening={false}>
          <Rect x={borderW} y={h - borderW - scrollW - 2} width={viewportW} height={scrollW} cornerRadius={scrollW / 2} fill="rgba(255,255,255,0.06)" />
          <Rect
            x={borderW}
            y={h - borderW - scrollW - 2}
            width={Math.max(20, (viewportW * viewportW) / Math.max(1, layout.contentWidth))}
            height={scrollW}
            cornerRadius={scrollW / 2}
            fill={scrollColor}
          />
        </Group>
      ) : null}
    </Group>
  )
}
