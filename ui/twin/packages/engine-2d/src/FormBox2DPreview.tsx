import type { NodeEventTrigger, Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type WheelEvent as ReactWheelEvent } from 'react'

import { paintToBackgroundStyle } from './GradientColorPicker'
import { formBoxLoadingDataUri, isFormBoxImageUrl, resolveFormBoxLayout, runFormBoxHandleEvent } from './formBoxStyle'

export function FormBox2DPreview({
  node,
  scale = 1,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
}) {
  const S = scale || 1
  const layout = useMemo(() => resolveFormBoxLayout(node), [node])
  const { config } = layout
  const [hovered, setHovered] = useState<{ row: number; col: number } | null>(null)
  const [scrollY, setScrollY] = useState(0)
  const [hoverRoot, setHoverRoot] = useState(false)
  const [hoverThumb, setHoverThumb] = useState(false)
  const [dragging, setDragging] = useState<{ startY: number; startScroll: number } | null>(null)
  const initFiredRef = useRef<string | null>(null)
  const loadingStyle = config.loadingStyle
  const loadingSrc = isFormBoxImageUrl(String(loadingStyle.image || '')) ? String(loadingStyle.image) : formBoxLoadingDataUri()
  const maxScroll = layout.scrollMaxY
  const clampedScrollY = Math.max(0, Math.min(maxScroll, scrollY))
  const showScrollbar = maxScroll > 0.5 && (!config.autoHideScrollbar || hoverRoot || dragging !== null)
  const barWidth = config.scrollbarWidthAbsolute ? config.scrollbarWidth : config.scrollbarWidth * S
  const scrollbarPadding = config.padding
  const track = config.trackStyle
  const trackColor = String(track.color || '')
  const trackRadius = Math.max(0, Number(track.cornerRadius) || config.scrollbarWidth / 2) * S
  const extend = Math.max(0, Number(track.extendSize) || 0) * S
  const trackHeight = Math.max(1, node.height - scrollbarPadding[0] - scrollbarPadding[2]) * S
  const thumbHeight = Math.max(config.scrollbarWidth, node.height * (layout.innerHeight / Math.max(layout.innerHeight, layout.contentHeight))) * S
  const thumbColor = String(config.scrollbarColor || '#0097f7')
  const activeScrollStyle = dragging ? config.pressedStyle : hoverThumb ? config.hoverStyle : {}
  const activeThumbColor = String(activeScrollStyle.color || '') || thumbColor
  const activeThumbRadius = Math.max(0, Number(activeScrollStyle.cornerRadius) || config.scrollbarWidth / 2) * S
  const activeThumbExtend = Math.max(0, Number(activeScrollStyle.extendSize) || 0) * S
  const trackX = (node.width - scrollbarPadding[1] - config.scrollbarGap - config.scrollbarWidth) * S
  const trackY = scrollbarPadding[0] * S
  const rootStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    boxSizing: 'border-box',
    background: 'transparent',
    userSelect: 'none',
    cursor: config.pannable && maxScroll > 0 ? (dragging ? 'grabbing' : 'grab') : undefined,
  }

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    const payload = { kind: 'init', type: 'init', columns: config.layoutColumnNum, rows: layout.rows, value: config.value }
    runFormBoxHandleEvent(node, payload)
    onEvent?.('init', payload)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const cellAt = (event: ReactMouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / S
    const y = (event.clientY - rect.top) / S + clampedScrollY
    return layout.cells.find((item) => x >= item.x && x <= item.x + item.width && y >= item.y && y <= item.y + item.height) ?? null
  }

  const handleClick = (event: ReactMouseEvent<HTMLDivElement>) => {
    const cell = cellAt(event)
    const payload = {
      kind: 'click',
      type: 'click',
      columns: config.layoutColumnNum,
      rows: layout.rows,
      row: cell?.row,
      col: cell?.col,
      cell: cell ? { row: cell.row, col: cell.col, x: cell.x, y: cell.y, width: cell.width, height: cell.height } : null,
      value: config.value,
      nativeEvent: event.nativeEvent,
    }
    runFormBoxHandleEvent(node, payload)
    onEvent?.('click', payload)
  }

  const handleMove = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (dragging && config.pannable) {
      const delta = (event.clientY - dragging.startY) / S
      setScrollY(Math.max(0, Math.min(maxScroll, dragging.startScroll - delta)))
    }
    const cell = cellAt(event)
    const next = cell ? { row: cell.row, col: cell.col } : null
    setHovered((prev) => (prev?.row === next?.row && prev?.col === next?.col ? prev : next))
  }

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    if (maxScroll <= 0) return
    event.preventDefault()
    const delta = event.deltaY * (Number(config.scrollSpeed) || 1)
    setScrollY((prev) => Math.max(0, Math.min(maxScroll, prev + delta)))
  }

  const handleMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (!config.pannable || maxScroll <= 0) return
    setDragging({ startY: event.clientY, startScroll: clampedScrollY })
  }

  const handleMouseUp = () => setDragging(null)

  return (
    <div
      style={rootStyle}
      onClick={handleClick}
      onMouseMove={handleMove}
      onMouseLeave={() => { setHovered(null); setHoverRoot(false); setHoverThumb(false); setDragging(null) }}
      onMouseEnter={() => setHoverRoot(true)}
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onWheel={handleWheel}
    >
      <div style={{ position: 'absolute', inset: 0, transform: `translateY(${-clampedScrollY * S}px)` }}>
        {layout.cells.map((cell) => {
          const isMatch = hovered?.row === cell.row && hovered?.col === cell.col
          const style: CSSProperties = {
            position: 'absolute',
            left: cell.x * S,
            top: cell.y * S,
            width: Math.max(1, cell.width) * S,
            height: Math.max(1, cell.height) * S,
            boxSizing: 'border-box',
            borderRadius: config.gridCornerRadius * S,
            pointerEvents: 'none',
            ...paintToBackgroundStyle(isMatch ? String(config.matchBackground || '') : String(config.gridBackground || ''), 'transparent'),
          }
          return <div key={`${cell.row}:${cell.col}`} style={style} />
        })}
      </div>
      {showScrollbar ? (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {trackColor ? (
            <div
              style={{
                position: 'absolute',
                left: trackX - extend,
                top: trackY - extend,
                width: barWidth + extend * 2,
                height: trackHeight + extend * 2,
                borderRadius: trackRadius,
                ...paintToBackgroundStyle(trackColor, 'transparent'),
              }}
            />
          ) : null}
          <div
            onMouseEnter={() => setHoverThumb(true)}
            onMouseLeave={() => setHoverThumb(false)}
            style={{
              position: 'absolute',
              left: trackX - activeThumbExtend,
              top: trackY + (maxScroll > 0 ? (clampedScrollY / maxScroll) * Math.max(0, trackHeight - thumbHeight) : 0) - activeThumbExtend,
              width: barWidth + activeThumbExtend * 2,
              height: Math.min(trackHeight, thumbHeight) + activeThumbExtend * 2,
              borderRadius: activeThumbRadius,
              pointerEvents: 'auto',
              ...paintToBackgroundStyle(activeThumbColor, '#0097f7'),
            }}
          />
        </div>
      ) : null}
      {config.loading ? (
        <div style={{ position: 'absolute', inset: 0, background: String(loadingStyle.background || 'rgba(28,37,48,0.80)'), display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          <img
            src={loadingSrc}
            alt=""
            draggable={false}
            style={{
              width: Math.max(1, Number(loadingStyle.width) || 64) * S,
              height: Math.max(1, Number(loadingStyle.height) || 64) * S,
              objectFit: 'contain',
              transform: `translate(${(Number(loadingStyle.offsetX) || 0) * S}px, ${(Number(loadingStyle.offsetY) || 0) * S}px)`,
            }}
          />
        </div>
      ) : null}
    </div>
  )
}
