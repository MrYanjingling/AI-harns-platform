import type { NodeEventTrigger, Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent, type WheelEvent as ReactWheelEvent } from 'react'

import { paintToBackgroundStyle } from './GradientColorPicker'
import { callListFunction } from './listStyle'
import { iconGroupBuiltinImageDataUri, iconGroupEmptyDataUri, iconGroupLoadingDataUri, isIconGroupImageUrl } from './iconGroupIcons'
import {
  getIconGroupItemData,
  getSelectedIconGroupValues,
  iconGroupTooltipText,
  resolveIconGroupLayout,
  runIconGroupHandleEvent,
  type IconGroupItemData,
  type IconGroupResolvedItem,
} from './iconGroupStyle'

function parseFont(font: string): { fontSize: number; fontFamily: string } {
  const raw = (font || '12px arial, sans-serif').trim()
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  return {
    fontSize: match ? Math.max(6, Number(match[1]) || 12) : 12,
    fontFamily: match ? match[2]!.trim() : raw || 'arial, sans-serif',
  }
}

function DrawItemCanvas({ item, code, node, scale }: { item: IconGroupResolvedItem; code: string; node: Node2D; scale: number }) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas || !code.trim()) return
    const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    const w = Math.max(1, Math.round(item.width * scale))
    const h = Math.max(1, Math.round(item.height * scale))
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const info = {
      rect: { x: 0, y: 0, width: item.width, height: item.height },
      data: item,
      params: {},
      selected: item.selected,
      disabled: item.disabled,
      isHovering: item.hovered,
      isSelected: item.selected,
      isDisabled: item.disabled,
      defaultDraw: () => undefined,
    }
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }
    callListFunction(code, ['g', 'info', 'data', 'view'], [ctx, info, item, view])
  }, [code, item, node, scale])
  return (
    <canvas
      ref={ref}
      width={Math.max(1, Math.ceil(item.width * scale))}
      height={Math.max(1, Math.ceil(item.height * scale))}
      style={{ position: 'absolute', inset: 0, width: item.width * scale, height: item.height * scale, pointerEvents: 'none' }}
    />
  )
}

export function IconGroup2DPreview({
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
  const [scrollX, setScrollX] = useState(0)
  const [scrollY, setScrollY] = useState(0)
  const [scrollHovered, setScrollHovered] = useState(false)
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
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)
  const panRef = useRef<{ active: boolean; lastX: number; lastY: number; moved: boolean }>({ active: false, lastX: 0, lastY: 0, moved: false })
  const autoDirRef = useRef(1)
  const pauseUntilRef = useRef(0)
  const layout = useMemo(() => resolveIconGroupLayout(node, { hoveredKey }), [node, hoveredKey])
  const view = useMemo(() => ({ width: node.width, height: node.height, id: node.id, name: node.name }), [node])
  const { config } = layout
  const allItems = useMemo(() => getIconGroupItemData(node), [node])
  const initFiredRef = useRef<string | null>(null)
  const transitionEasing = (() => {
    const raw = String(config.transition?.easing || 'ease').trim()
    const map: Record<string, string> = { easeIn: 'ease-in', easeOut: 'ease-out', easeInOut: 'ease-in-out', cubicIn: 'cubic-bezier(0.55,0.055,0.675,0.19)', cubicOut: 'cubic-bezier(0.215,0.61,0.355,1)', cubicInOut: 'cubic-bezier(0.645,0.045,0.355,1)' }
    return map[raw] || raw
  })()
  const transitionFrames = Math.max(0, Number(config.transition?.frames) || 0)
  const transitionDuration = Math.max(0, Number(config.transition?.duration) || 0) || (transitionFrames > 0 ? Math.round((transitionFrames * 1000) / 60) : 0)
  const labelFont = parseFont(String(config.labelStyle.font || '12px arial, sans-serif'))
  const labelVisible = Boolean(config.labelStyle.visible)
  const labelColor = String(config.labelStyle.color || 'rgb(0,0,0)')
  const labelAlign = String(config.labelStyle.align || 'left')
  const labelGap = Number(config.labelStyle.iconLabelGap) || 6
  const borderWidth = Math.max(0, Number(config.borderStyle.width) || 0)
  const borderColor = String(config.borderStyle.color || '#ffffff')
  const cornerRadius = Math.max(0, Number(config.borderStyle.cornerRadius) || 0)
  const borderPattern = Array.isArray(config.borderStyle.pattern) ? config.borderStyle.pattern.map(Number).filter((v: number) => Number.isFinite(v) && v > 0) : []
  const scrollbarStyle = config.scrollbarStyle
  const scrollable = Boolean(scrollbarStyle.scrollable)
  const maxScrollY = layout.scrollMaxY
  const maxScrollX = layout.scrollMaxX
  const clampedScrollY = Math.max(0, Math.min(maxScrollY, scrollY))
  const clampedScrollX = Math.max(0, Math.min(maxScrollX, scrollX))
  const showScrollbarV = scrollable && layout.overflowY && maxScrollY > 0
  const showScrollbarH = scrollable && layout.overflowX && maxScrollX > 0
  const scrollbarWidth = Math.max(1, Number(scrollbarStyle.scrollbarWidth) || 4)
  const scrollbarInteractiveSize = Math.max(scrollbarWidth, Number(scrollbarStyle.scrollbarInteractiveSize) || scrollbarWidth)
  const visualScrollbarWidth = scrollbarInteractiveSize > scrollbarWidth && scrollHovered ? scrollbarInteractiveSize : scrollbarWidth
  const scrollbarGap = Math.max(0, Number(scrollbarStyle.scrollbarGap) || 0)
  const scrollbarColorRaw = String(scrollbarStyle.scrollbarColor || 'rgba(23,139,255,0.60)')
  const scrollbarColor = scrollbarStyle.autoHideScrollbar && !scrollHovered ? 'transparent' : scrollbarColorRaw
  const trackStyle = (scrollbarStyle.trackStyle as Record<string, unknown>) || {}
  const trackColor = String(trackStyle.color || 'transparent')
  const scrollbarRadius = Math.max(0, Number(trackStyle.cornerRadius) || scrollbarWidth / 2)
  const trackExtend = Math.max(0, Number(trackStyle.extendSize) || 0)
  const scrollbarPaddingRaw = Array.isArray(scrollbarStyle.padding) ? scrollbarStyle.padding : [0, 0, 0, 0]
  const scrollbarPadding = [0, 1, 2, 3].map((idx) => Math.max(0, Number(scrollbarPaddingRaw[idx]) || 0)) as [number, number, number, number]
  const dispatch = (
    trigger: NodeEventTrigger,
    options: {
      item?: IconGroupItemData | IconGroupResolvedItem | null
      nativeEvent?: unknown
      overrideSelected?: string
      oldValue?: string
      newValue?: string
      extra?: Record<string, unknown>
    } = {},
  ) => {
    const { item, nativeEvent, overrideSelected, oldValue, newValue, extra } = options
    const hasOverride = overrideSelected !== undefined
    const activeNode: Node2D = hasOverride ? { ...node, selectedOption: overrideSelected } : node
    const selectedValues = getSelectedIconGroupValues(activeNode)
    const value = activeNode.selectedOption ?? ''
    const eventObj: Record<string, unknown> = {
      kind: trigger,
      type: trigger,
      trigger,
      item: item ?? null,
      data: item ?? null,
      index: item?.index,
      value,
      selectedValues,
      selectedOption: value,
      oldValue,
      newValue,
      nativeEvent,
      ...(extra ?? {}),
    }
    runIconGroupHandleEvent(activeNode, eventObj as any)
    onEvent?.(trigger, eventObj)
  }

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    dispatch('init', {
      extra: {
        items: allItems,
        selectedValues: getSelectedIconGroupValues(node),
      },
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const emitSelection = (item: IconGroupItemData | IconGroupResolvedItem, event: ReactMouseEvent<HTMLDivElement>) => {
    if (item.disabled) {
      if (Boolean(item.disabledStyle.triggerEvent) || config.disabledStyle.triggerEvent) {
        dispatch('clickData', { item, nativeEvent: event.nativeEvent })
      }
      return
    }
    const previousValues = getSelectedIconGroupValues(node)
    const previousSelected = previousValues.join(',')
    const token = item.name
    const wasSelected = previousValues.includes(token) || item.selected
    let nextValues = [...previousValues]
    if (item.selectable) {
      if (config.multiple) {
        if (wasSelected) nextValues = nextValues.filter((v) => v !== token)
        else nextValues.push(token)
      } else if (wasSelected) {
        nextValues = config.cancelableWhenSingle ? [] : [token]
      } else {
        nextValues = [token]
      }
    }
    const nextSelected = nextValues.join(',')
    if (nextSelected !== previousSelected) {
      onUpdateNode?.(node.id, { selectedOption: nextSelected })
    }
    dispatch('clickData', {
      item,
      nativeEvent: event.nativeEvent,
      overrideSelected: nextSelected,
      oldValue: previousSelected,
      newValue: nextSelected,
    })
    if (nextSelected !== previousSelected) {
      const selectedItems = allItems.filter((entry) => nextValues.includes(entry.name) || nextValues.includes(entry.displayName))
      dispatch('selectionChange', {
        item,
        nativeEvent: event.nativeEvent,
        overrideSelected: nextSelected,
        oldValue: previousSelected,
        newValue: nextSelected,
        extra: {
          selectionKind: nextValues.length === 0 ? 'clear' : wasSelected ? 'remove' : 'set',
          selection: selectedItems,
          firstData: selectedItems[0] ?? null,
          lastData: selectedItems[selectedItems.length - 1] ?? null,
        },
      })
    }
  }

  const computeTooltip = (item: IconGroupResolvedItem, event: ReactMouseEvent<HTMLDivElement>) => {
    if (!config.toolTipEnabled) return
    const text = iconGroupTooltipText(node, item)
    const image = String(config.toolTipImage || '')
    if (!text && !image) return
    const info = {
      data: item,
      item,
      index: item.index,
      label: item.displayName,
      tag: item.tag,
      isSelected: item.selected,
      isDisabled: item.disabled,
      isHovering: true,
      rect: { x: 0, y: 0, width: item.width, height: item.height },
    }
    let width = 0
    let height = 0
    let background = 'rgba(0,7,38,0.9)'
    let color = '#ffffff'
    let tooltipText = text
    if (config.getToolTipSize.trim()) {
      const size = callListFunction(config.getToolTipSize, ['info', 'data', 'view'], [info, item, view])
      if (size && typeof size === 'object') {
        width = Math.max(0, Number((size as Record<string, unknown>).width) || 0)
        height = Math.max(0, Number((size as Record<string, unknown>).height) || 0)
      }
    }
    if (config.getToolTipAttr.trim()) {
      const attr = callListFunction(config.getToolTipAttr, ['info', 'data', 'view'], [info, item, view])
      if (typeof attr === 'string') tooltipText = attr
      else if (attr && typeof attr === 'object' && !Array.isArray(attr)) {
        const rec = attr as Record<string, unknown>
        if (typeof rec.text === 'string') tooltipText = rec.text
        if (typeof rec.background === 'string') background = rec.background
        if (typeof rec.backgroundColor === 'string') background = rec.backgroundColor
        if (typeof rec.color === 'string') color = rec.color
        if (typeof rec.labelColor === 'string') color = rec.labelColor
        if (rec.width !== undefined) width = Math.max(0, Number(rec.width) || 0)
        if (rec.height !== undefined) height = Math.max(0, Number(rec.height) || 0)
      }
    }
    if (!width) width = Math.max(64, Math.min(260, tooltipText.length * 8 + 18))
    if (!height) height = tooltipText ? 30 : Math.max(20, image ? 48 : 0)
    const rootRect = rootRef.current?.getBoundingClientRect()
    const itemRect = event.currentTarget.getBoundingClientRect()
    setTooltip({
      x: rootRect ? itemRect.left - rootRect.left : item.x * S,
      y: rootRect ? itemRect.bottom - rootRect.top + 4 : (item.y + item.height) * S + 4,
      text: tooltipText,
      width,
      height,
      background,
      color,
      image,
    })
  }

  const handleWheel = (event: ReactWheelEvent<HTMLDivElement>) => {
    const scroll = config.scrollbarStyle
    if (!scroll.scrollable || (maxScrollX <= 0 && maxScrollY <= 0)) return
    if (scroll.stopPropagation) event.stopPropagation()
    event.preventDefault()
    const speed = Number(scroll.scrollSpeed) || 1
    const horizontal = maxScrollX > 0 && (maxScrollY <= 0 || event.shiftKey || Math.abs(event.deltaX) > Math.abs(event.deltaY))
    if (horizontal) {
      const delta = (event.deltaX || event.deltaY) * speed
      setScrollX((prev) => Math.max(0, Math.min(maxScrollX, prev + delta)))
    } else {
      const delta = event.deltaY * speed
      setScrollY((prev) => Math.max(0, Math.min(maxScrollY, prev + delta)))
    }
  }

  useEffect(() => {
    const scroll = config.scrollbarStyle
    if (!scroll.scrollable) return
    const auto = scroll.autoScrollStyle as Record<string, unknown> | undefined
    const direction = String(auto?.direction || '')
    if (!direction) return
    const step = Math.max(0, Number(auto?.step) || 1)
    if (step <= 0) return
    const horizontal = direction === 'h'
    const max = horizontal ? maxScrollX : maxScrollY
    if (max <= 0) return
    const animationType = String(auto?.animationType || 'loop')
    const pauseWhenHover = auto?.pauseWhenHover !== false
    let frame = 0
    let last = 0
    let accumulated = 0
    const tick = (now: number) => {
      frame = window.requestAnimationFrame(tick)
      if (last === 0) { last = now; return }
      const dt = Math.min(64, now - last)
      last = now
      if (pauseWhenHover && hoveredKey) return
      if (now < pauseUntilRef.current) return
      accumulated += (dt / 16.6667) * step
      if (accumulated < 1) return
      const delta = Math.floor(accumulated)
      accumulated -= delta
      const setter = horizontal ? setScrollX : setScrollY
      setter((prev) => {
        let next = prev + delta * autoDirRef.current
        if (next >= max) {
          if (animationType === 'loop') next = 0
          else {
            next = max
            if (animationType === 'pingpong') autoDirRef.current = -1
            else pauseUntilRef.current = now + Math.max(0, Number(auto?.pauseDuration) || 0)
          }
        } else if (next <= 0) {
          if (animationType === 'loop') next = max
          else {
            next = 0
            if (animationType === 'pingpong') autoDirRef.current = 1
            else { pauseUntilRef.current = now + Math.max(0, Number(auto?.pauseDuration) || 0); next = max }
          }
        }
        return next
      })
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [config.scrollbarStyle, hoveredKey, maxScrollX, maxScrollY])

  const rootStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    overflow: 'hidden',
    boxSizing: 'border-box',
    borderRadius: cornerRadius * S,
    border: borderWidth > 0 && !borderPattern.length ? `${borderWidth * S}px solid ${borderColor}` : 'none',
    background: 'transparent',
    userSelect: 'none',
    touchAction: scrollbarStyle.pannable ? 'none' : 'auto',
  }
  const backgroundStyle = paintToBackgroundStyle(String(config.background || ''), 'transparent')
  Object.assign(rootStyle, backgroundStyle)
  const hasVisibleItems = layout.items.length > 0
  const loadingStyle = config.loadingStyle
  const emptyStyle = config.emptyStyle
  const loadingSrc = isIconGroupImageUrl(String(loadingStyle.image || '')) ? String(loadingStyle.image) : iconGroupLoadingDataUri()
  const emptyImageValue = String(emptyStyle.image || '')
  const emptySrc = isIconGroupImageUrl(emptyImageValue) ? emptyImageValue : (emptyImageValue ? iconGroupEmptyDataUri() : '')

  return (
    <div
      ref={rootRef}
      style={rootStyle}
      onWheel={handleWheel}
      onMouseEnter={() => setScrollHovered(true)}
      onMouseLeave={() => setScrollHovered(false)}
      onPointerDown={(event) => {
        if (!scrollbarStyle.pannable || (maxScrollX <= 0 && maxScrollY <= 0)) return
        const target = event.target as HTMLElement | null
        if (target?.closest('[data-icon-group-item][draggable="true"]')) return
        panRef.current = { active: true, lastX: event.clientX, lastY: event.clientY, moved: false }
        try { event.currentTarget.setPointerCapture(event.pointerId) } catch { /* ignore */ }
      }}
      onPointerMove={(event) => {
        if (!panRef.current.active) return
        const dx = event.clientX - panRef.current.lastX
        const dy = event.clientY - panRef.current.lastY
        panRef.current.lastX = event.clientX
        panRef.current.lastY = event.clientY
        if (Math.abs(dx) + Math.abs(dy) > 1) panRef.current.moved = true
        if (maxScrollX > 0) setScrollX((prev) => Math.max(0, Math.min(maxScrollX, prev - dx / S)))
        if (maxScrollY > 0) setScrollY((prev) => Math.max(0, Math.min(maxScrollY, prev - dy / S)))
      }}
      onPointerUp={(event) => {
        if (!panRef.current.active) return
        panRef.current.active = false
        try { event.currentTarget.releasePointerCapture(event.pointerId) } catch { /* ignore */ }
      }}
      onPointerCancel={(event) => {
        if (!panRef.current.active) return
        panRef.current.active = false
        try { event.currentTarget.releasePointerCapture(event.pointerId) } catch { /* ignore */ }
      }}
    >
      {config.backgroundImage ? (
        <img src={config.backgroundImage} alt="" draggable={false} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'fill', pointerEvents: 'none', borderRadius: cornerRadius * S }} />
      ) : null}
      {hasVisibleItems ? (
        <div style={{ position: 'absolute', inset: 0, transform: `translate(${-clampedScrollX * S}px, ${-clampedScrollY * S}px)` }}>
          {layout.items.map((item) => {
            const builtinSrc = iconGroupBuiltinImageDataUri(item.effectiveIcon, item.effectiveBlendColor)
            const imageSrc = builtinSrc || (isIconGroupImageUrl(item.effectiveIcon) ? item.effectiveIcon : '')
            const iconBg = item.effectiveIconBackground
            const iconRadius = Math.max(0, Number(item.iconStyle.backgroundCornerRadius) || 0)
            const stateCursor = String(item.stateStyle.cursor || (item.disabled ? 'not-allowed' : config.hoverStyle.cursor || 'pointer'))
            const itemStyle: CSSProperties = {
              position: 'absolute',
              left: item.x * S,
              top: item.y * S,
              width: item.width * S,
              height: item.height * S,
              boxSizing: 'border-box',
              borderRadius: iconRadius * S,
              background: 'transparent',
              ...(iconBg ? paintToBackgroundStyle(iconBg, 'transparent') : {}),
              cursor: stateCursor,
              pointerEvents: 'auto',
              outline: 'none',
              overflow: 'visible',
              border: 'none',
              padding: 0,
              transition: config.transition?.enabled
                ? `background ${transitionDuration}ms ${transitionEasing}, border-color ${transitionDuration}ms ${transitionEasing}, color ${transitionDuration}ms ${transitionEasing}, opacity ${transitionDuration}ms ${transitionEasing}`
                : undefined,
            }
            const label = item.displayName
            return (
              <div
                key={item.key}
                role="button"
                tabIndex={0}
                data-icon-group-item={item.key}
                style={itemStyle}
                draggable={Boolean(item.draggable)}
                onDragStart={(event) => {
                  if (!item.draggable) return
                  setDraggingIndex(item.index)
                  event.dataTransfer.effectAllowed = 'move'
                  event.dataTransfer.setData('text/plain', String(item.index))
                }}
                onDragOver={(event) => {
                  if (!item.droppable) return
                  event.preventDefault()
                  event.dataTransfer.dropEffect = 'move'
                }}
                onDrop={(event) => {
                  if (!item.droppable) return
                  event.preventDefault()
                  if (draggingIndex === null || draggingIndex === item.index) return
                  const wc = (node.widgetConfig ?? {}) as Record<string, any>
                  const rawItems = Array.isArray(wc.items) && wc.items.length > 0 ? [...wc.items] : getIconGroupItemData(node).map((entry) => entry.name)
                  const rawConfig = wc.iconGroupConfig && typeof wc.iconGroupConfig === 'object' ? { ...(wc.iconGroupConfig as Record<string, any>) } : {}
                  const rawProps = Array.isArray(rawConfig.itemProps) ? [...(rawConfig.itemProps as Record<string, any>[])] : []
                  const [movedItem] = rawItems.splice(draggingIndex, 1)
                  rawItems.splice(item.index, 0, movedItem)
                  if (rawProps.length > 0) {
                    while (rawProps.length < rawItems.length) rawProps.push({})
                    const [movedProp] = rawProps.splice(draggingIndex, 1)
                    rawProps.splice(item.index, 0, movedProp ?? {})
                  }
                  setDraggingIndex(null)
                  const nextWidgetConfig = {
                    ...wc,
                    items: rawItems,
                    iconGroupConfig: { ...rawConfig, itemProps: rawProps },
                  } as Node2D['widgetConfig']
                  const nextNode: Node2D = { ...node, widgetConfig: nextWidgetConfig }
                  onUpdateNode?.(node.id, { widgetConfig: nextWidgetConfig })
                  runIconGroupHandleEvent(nextNode, {
                    type: 'drop',
                    kind: 'drop',
                    item,
                    index: item.index,
                    oldValue: String(draggingIndex),
                    newValue: String(item.index),
                    nativeEvent: event.nativeEvent,
                  })
                  onEvent?.('click', {
                    kind: 'drop',
                    type: 'drop',
                    trigger: 'drop',
                    item,
                    index: item.index,
                    oldIndex: draggingIndex,
                    nativeEvent: event.nativeEvent,
                  })
                }}
                onDragEnd={() => setDraggingIndex(null)}
                onMouseEnter={(event) => {
                  if (item.disabled) return
                  setHoveredKey(item.key)
                  dispatch('enterData', { item, nativeEvent: event.nativeEvent })
                  computeTooltip(item, event)
                }}
                onMouseLeave={(event) => {
                  setHoveredKey((prev) => (prev === item.key ? null : prev))
                  setTooltip(null)
                  if (item.disabled) return
                  dispatch('leaveData', { item, nativeEvent: event.nativeEvent })
                }}
                onClick={(event) => {
                  event.stopPropagation()
                  emitSelection(item, event)
                }}
              >
                {imageSrc ? (
                  item.effectiveBlendColor ? (
                    <span
                      style={{
                        display: 'block',
                        width: item.width * S,
                        height: item.height * S,
                        pointerEvents: 'none',
                        borderRadius: iconRadius * S,
                        backgroundColor: item.effectiveBlendColor,
                        WebkitMaskImage: `url("${imageSrc}")`,
                        maskImage: `url("${imageSrc}")`,
                        WebkitMaskRepeat: 'no-repeat',
                        maskRepeat: 'no-repeat',
                        WebkitMaskPosition: 'center',
                        maskPosition: 'center',
                        WebkitMaskSize: 'contain',
                        maskSize: 'contain',
                        mixBlendMode: (item.blendMode || 'normal') as CSSProperties['mixBlendMode'],
                      }}
                    />
                  ) : (
                    <img
                      src={imageSrc}
                      alt=""
                      draggable={false}
                      style={{
                        width: item.width * S,
                        height: item.height * S,
                        objectFit: 'contain',
                        display: 'block',
                        pointerEvents: 'none',
                        borderRadius: iconRadius * S,
                        mixBlendMode: (item.blendMode || 'normal') as CSSProperties['mixBlendMode'],
                      }}
                    />
                  )
                ) : (
                  <span style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', fontSize: Math.min(item.width, item.height) * S * 0.8, color: item.effectiveBlendColor || '#ffba00', pointerEvents: 'none', mixBlendMode: (item.blendMode || 'normal') as CSSProperties['mixBlendMode'] }}>
                    {item.effectiveIcon && !item.effectiveIcon.startsWith('drawing.') ? item.effectiveIcon : '★'}
                  </span>
                )}
                {labelVisible && label ? (
                  <span
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: item.height * S + labelGap * S,
                      width: item.width * S,
                      fontFamily: labelFont.fontFamily,
                      fontSize: labelFont.fontSize * S,
                      lineHeight: `${labelFont.fontSize * S}px`,
                      color: labelColor,
                      textAlign: labelAlign as CSSProperties['textAlign'],
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'clip',
                      pointerEvents: 'none',
                    }}
                  >
                    {label}
                  </span>
                ) : null}
                {config.draw.trim() ? <DrawItemCanvas item={item} code={config.draw} node={node} scale={S} /> : null}
              </div>
            )
          })}
        </div>
      ) : null}
      {!hasVisibleItems && !config.loading ? (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
          {emptySrc ? (
            <img
              src={emptySrc}
              alt=""
              draggable={false}
              style={{
                width: Math.max(1, Number(emptyStyle.width) || 32.5) * S,
                height: Math.max(1, Number(emptyStyle.height) || 33.75) * S,
                objectFit: 'contain',
                transform: `translate(${(Number(emptyStyle.offsetX) || 0) * S}px, ${(Number(emptyStyle.offsetY) || 0) * S}px)`,
              }}
            />
          ) : null}
          {String(emptyStyle.label || '') ? (
            <span
              style={{
                marginTop: 6 + (Number(emptyStyle.offsetY) || 0) * S,
                color: labelColor,
                fontFamily: labelFont.fontFamily,
                fontSize: labelFont.fontSize * S,
                lineHeight: `${labelFont.fontSize * S}px`,
                textAlign: labelAlign as CSSProperties['textAlign'],
              }}
            >
              {String(emptyStyle.label)}
            </span>
          ) : null}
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
      {borderWidth > 0 && borderPattern.length > 0 ? (
        <svg
          viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
          preserveAspectRatio="none"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 40, overflow: 'visible' }}
        >
          <rect
            x={borderWidth / 2}
            y={borderWidth / 2}
            width={Math.max(0, node.width - borderWidth)}
            height={Math.max(0, node.height - borderWidth)}
            rx={cornerRadius}
            ry={cornerRadius}
            fill="none"
            stroke={borderColor}
            strokeWidth={borderWidth}
            strokeDasharray={borderPattern.join(' ')}
          />
        </svg>
      ) : null}
      {showScrollbarV ? (() => {
        const top = scrollbarPadding[0] * S
        const right = (scrollbarGap + scrollbarPadding[1]) * S
        const trackHeight = Math.max(1, (node.height - scrollbarPadding[0] - scrollbarPadding[2]) * S + trackExtend * S * 2)
        const viewportHeight = Math.max(1, node.height - scrollbarPadding[0] - scrollbarPadding[2])
        const thumbHeight = Math.max(visualScrollbarWidth, trackHeight * (viewportHeight / Math.max(viewportHeight, layout.contentHeight)))
        const maxTravel = Math.max(0, trackHeight - thumbHeight)
        return (
          <div
            style={{
              position: 'absolute',
              right,
              top: top - trackExtend * S,
              width: visualScrollbarWidth * S,
              height: trackHeight,
              borderRadius: scrollbarRadius * S,
              background: trackColor,
              pointerEvents: 'none',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: visualScrollbarWidth * S,
                height: thumbHeight,
                borderRadius: scrollbarRadius * S,
                background: scrollbarColor,
                transform: `translateY(${maxScrollY > 0 ? (clampedScrollY / maxScrollY) * maxTravel : 0}px)`,
              }}
            />
          </div>
        )
      })() : null}
      {showScrollbarH ? (() => {
        const left = scrollbarPadding[3] * S
        const bottom = (scrollbarGap + scrollbarPadding[2]) * S
        const trackWidth = Math.max(1, (node.width - scrollbarPadding[1] - scrollbarPadding[3]) * S + trackExtend * S * 2)
        const viewportWidth = Math.max(1, node.width - scrollbarPadding[1] - scrollbarPadding[3])
        const thumbWidth = Math.max(visualScrollbarWidth, trackWidth * (viewportWidth / Math.max(viewportWidth, layout.contentWidth)))
        const maxTravel = Math.max(0, trackWidth - thumbWidth)
        return (
          <div
            style={{
              position: 'absolute',
              left: left - trackExtend * S,
              bottom,
              height: visualScrollbarWidth * S,
              width: trackWidth,
              borderRadius: scrollbarRadius * S,
              background: trackColor,
              pointerEvents: 'none',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: visualScrollbarWidth * S,
                width: thumbWidth,
                borderRadius: scrollbarRadius * S,
                background: scrollbarColor,
                transform: `translateX(${maxScrollX > 0 ? (clampedScrollX / maxScrollX) * maxTravel : 0}px)`,
              }}
            />
          </div>
        )
      })() : null}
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
            padding: '4px 8px',
            boxSizing: 'border-box',
            fontSize: 12 * S,
            zIndex: 20,
            pointerEvents: 'none',
            whiteSpace: 'pre-wrap',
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
