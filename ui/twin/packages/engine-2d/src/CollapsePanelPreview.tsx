import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Node2D, NodeEventTrigger } from '@twin-studio/schema'

import {
  DEFAULT_COLLAPSE_AUTO_SCROLL_STYLE,
  DEFAULT_COLLAPSE_TRACK_STYLE,
  applyCollapseExpandedFlags,
  buildCollapseNodeKey,
  collapseImageIsUrl,
  normalizeCollapseSpacing,
  parseCollapseFont,
  resolveCollapseBodyHeight,
  resolveCollapseDataModel,
  resolveCollapseExpandedKeys,
  resolveCollapseStateIcons,
  resolveCollapseStyles,
  runCollapseFunction,
  type CollapseDataNode,
  type CollapseIconItem,
  type ResolvedCollapseStyles,
} from './collapseStyle'
import { runNodeComponentEvent } from './component-event'

function fontCss(font: string): CSSProperties {
  const parts = parseCollapseFont(font)
  return {
    fontFamily: parts.fontFamily,
    fontSize: `${parts.fontSize}px`,
    fontWeight: parts.fontWeight === 'bold' ? 700 : 400,
    fontStyle: parts.fontStyle,
  }
}

function backgroundCss(background: string, backgroundImage: string): CSSProperties {
  const styles: CSSProperties = {}
  if (background && background !== 'transparent') styles.background = background
  if (backgroundImage && collapseImageIsUrl(backgroundImage)) {
    styles.backgroundImage = `url("${backgroundImage}")`
    styles.backgroundSize = '100% 100%'
    styles.backgroundRepeat = 'no-repeat'
  }
  return styles
}

function iconGlyph(value: string, expanded: boolean): string {
  const raw = value.trim()
  if (!raw) return expanded ? '▾' : '▸'
  if (raw.startsWith('drawing.')) {
    if (raw.includes('star')) return '★'
    if (raw.includes('loading')) return '◌'
    if (raw.toLowerCase().includes('triangle')) return '▲'
    return '▶'
  }
  return raw
}

function CollapseIconView({
  value,
  color,
  size,
  rotation = 0,
  fallbackGlyph,
}: {
  value: string | undefined
  color: string
  size: number
  rotation?: number
  fallbackGlyph?: string
}) {
  const raw = (value ?? '').trim()
  const transform = rotation ? `rotate(${(rotation * 180) / Math.PI}deg)` : undefined
  if (collapseImageIsUrl(raw)) {
    return (
      <img
        src={raw}
        alt=""
        draggable={false}
        style={{ width: size, height: size, objectFit: 'contain', transform, display: 'block' }}
      />
    )
  }
  const glyph = raw ? iconGlyph(raw, true) : fallbackGlyph ?? '▶'
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size,
        height: size,
        color,
        fontSize: Math.max(8, size * 0.82),
        lineHeight: 1,
        transform,
      }}
    >
      {glyph}
    </span>
  )
}

function resolvePanelState(
  styles: ResolvedCollapseStyles,
  isDisabled: boolean,
  isExpanded: boolean,
  isHovered: boolean,
): { style: ResolvedCollapseStyles['hoverStyle']; state: 'disabled' | 'select' | 'hover' | 'base' } {
  if (isDisabled) return { style: styles.disabledStyle, state: 'disabled' }
  if (isExpanded) return { style: styles.selectStyle, state: 'select' }
  if (isHovered) return { style: styles.hoverStyle, state: 'hover' }
  return { style: styles.hoverStyle, state: 'base' }
}

function stateBg(styles: ResolvedCollapseStyles, state: ReturnType<typeof resolvePanelState>['state']): string {
  if (state === 'disabled') return styles.disabledStyle.background || styles.headStyle.background
  if (state === 'select') return styles.selectStyle.background || styles.headStyle.background
  if (state === 'hover') return styles.hoverStyle.background || styles.headStyle.background
  return styles.headStyle.background
}

function stateBgImage(styles: ResolvedCollapseStyles, state: ReturnType<typeof resolvePanelState>['state']): string {
  const stateStyle = state === 'disabled' ? styles.disabledStyle : state === 'select' ? styles.selectStyle : state === 'hover' ? styles.hoverStyle : undefined
  return stateStyle?.backgroundImage || styles.headStyle.backgroundImage
}

function stateColors(
  styles: ResolvedCollapseStyles,
  state: ReturnType<typeof resolvePanelState>['state'],
  expandColorKey: 'expandIconBlendColor' | 'collapseIconBlendColor',
): string {
  const base = expandColorKey === 'expandIconBlendColor'
    ? styles.expandIconStyle.expandIconBlendColor
    : styles.expandIconStyle.collapseIconBlendColor
  if (state === 'disabled') {
    return (expandColorKey === 'expandIconBlendColor'
      ? styles.disabledStyle.expandIconBlendColor
      : styles.disabledStyle.collapseIconBlendColor) || base
  }
  if (state === 'select') {
    return (expandColorKey === 'expandIconBlendColor'
      ? styles.selectStyle.expandIconBlendColor
      : styles.selectStyle.collapseIconBlendColor) || base
  }
  if (state === 'hover') {
    return (expandColorKey === 'expandIconBlendColor'
      ? styles.hoverStyle.expandIconBlendColor
      : styles.hoverStyle.collapseIconBlendColor) || base
  }
  return base
}

function resolveTooltipInfo(
  node: Node2D,
  item: CollapseDataNode,
  index: number,
  wc: Record<string, unknown>,
): { text: string; style: CSSProperties; image?: string } | null {
  if (wc.toolTipEnabled === false) return null
  const info = { label: item.displayName, data: item, index }
  let text = ''
  const formatterCode = wc.getToolTipFormatter
  if (typeof formatterCode === 'string' && formatterCode.trim()) {
    const result = runCollapseFunction(formatterCode, ['info', 'data', 'view'], [info, node, {}])
    if (result !== undefined && result !== null) text = String(result)
  }
  if (!text) {
    const template = typeof wc.toolTipFormatter === 'string' ? wc.toolTipFormatter : ''
    if (template.trim()) text = template.replace(/\{a\}/g, item.displayName)
  }
  if (!text) text = item.displayName
  const style: CSSProperties = {}
  const attrCode = wc.getToolTipAttr
  if (typeof attrCode === 'string' && attrCode.trim()) {
    const result = runCollapseFunction(attrCode, ['info', 'data', 'view'], [info, node, {}])
    if (result && typeof result === 'object') {
      const attr = result as Record<string, unknown>
      if (typeof attr.background === 'string') style.background = attr.background
      if (typeof attr.color === 'string') style.color = attr.color
      if (typeof attr.borderColor === 'string') style.borderColor = attr.borderColor
      if (typeof attr.fontSize === 'number') style.fontSize = attr.fontSize
    }
  }
  const sizeCode = wc.getToolTipSize
  if (typeof sizeCode === 'string' && sizeCode.trim()) {
    const result = runCollapseFunction(sizeCode, ['info', 'data', 'view'], [info, node, {}])
    if (result && typeof result === 'object') {
      const size = result as Record<string, unknown>
      if (Number.isFinite(Number(size.width))) style.width = Math.max(1, Number(size.width))
      if (Number.isFinite(Number(size.height))) style.height = Math.max(1, Number(size.height))
    }
  }
  const tooltipImage = typeof wc.toolTipImage === 'string' ? wc.toolTipImage : ''
  return { text, style, image: tooltipImage || undefined }
}

function paletteItemsHeight(
  children: CollapseDataNode[],
  styles: ResolvedCollapseStyles,
  palettePadding: [number, number, number, number],
  hGap: number,
  vGap: number,
  availableWidth = 240,
): number {
  const count = children.length > 0 ? children.length : 3
  const pi = styles.paletteIconStyle
  const margin = normalizeCollapseSpacing(pi.margin)
  const itemW = Math.max(1, pi.width + margin[1] + margin[3])
  const itemH = Math.max(1, pi.height + margin[0] + margin[2])
  const usableWidth = Math.max(itemW, availableWidth - palettePadding[1] - palettePadding[3])
  const cols = Math.max(1, Math.floor((usableWidth + hGap) / Math.max(1, itemW + hGap)))
  const rows = Math.max(1, Math.ceil(count / cols))
  return palettePadding[0] + palettePadding[2] + rows * itemH + Math.max(0, rows - 1) * vGap
}

function measureNodeHeight(
  item: CollapseDataNode,
  index: number,
  key: string,
  expandedSet: Set<string>,
  styles: ResolvedCollapseStyles,
  node: Node2D,
  wc: Record<string, unknown>,
): number {
  const head = styles.headStyle
  const headerH = Math.max(1, head.height) + Math.max(0, head.bottomLineWidth)
  if (!expandedSet.has(key)) return headerH
  const paletteMode = Boolean(wc.paletteMode)
  if (paletteMode) {
    return (
      headerH +
      paletteItemsHeight(
        item.children ?? [],
        styles,
        normalizeCollapseSpacing(wc.palettePadding ?? 0),
        Math.max(0, Number(wc.paletteHGap ?? 10)),
        Math.max(0, Number(wc.paletteVGap ?? 10)),
      )
    )
  }
  const children = item.children ?? []
  if (children.length > 0) {
    const pad = normalizeCollapseSpacing(wc.nestedPanelPadding ?? [10])
    const gap = Math.max(0, Number(wc.gap ?? 0))
    const childrenHeight = children.reduce(
      (sum, child, idx) =>
        sum +
        measureNodeHeight(
          child,
          idx,
          buildCollapseNodeKey(key, idx),
          expandedSet,
          styles,
          node,
          wc,
        ),
      Math.max(0, children.length - 1) * gap,
    )
    return headerH + pad[0] + pad[2] + childrenHeight
  }
  return headerH + resolveCollapseBodyHeight(styles.bodyStyle, item, node, index)
}

export function CollapsePanelPreview({
  node,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger) => void
}) {
  const wc = (node.widgetConfig as Record<string, unknown> | undefined) ?? {}
  const styles = useMemo(() => resolveCollapseStyles(node), [node])
  const data = useMemo(() => resolveCollapseDataModel(node), [node])
  const expandedSet = useMemo(() => resolveCollapseExpandedKeys(node, data), [node, data])
  const [hoverKey, setHoverKey] = useState<string | null>(null)
  const [hoveredRoot, setHoveredRoot] = useState(false)
  const [scroll, setScroll] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [contentSize, setContentSize] = useState({ w: 0, h: 0 })
  const contentRef = useRef<HTMLDivElement>(null)
  const dragRef = useRef<{ x: number; y: number; sx: number; sy: number } | null>(null)

  const scrollStyle = styles.scrollbarStyle
  const nestedPad = normalizeCollapseSpacing(wc.nestedPanelPadding ?? [10])
  const palettePad = normalizeCollapseSpacing(wc.palettePadding ?? 0)
  const gap = Math.max(0, Number(wc.gap ?? 0))
  const iconLabelGap = Math.max(0, Number(wc.iconLabelGap ?? 5))
  const paletteHGap = Math.max(0, Number(wc.paletteHGap ?? 10))
  const paletteVGap = Math.max(0, Number(wc.paletteVGap ?? 10))
  const isVertical = wc.vertical !== false
  const accordion = wc.accordion !== false
  const expandByIconOnly = Boolean(wc.expandByIconOnly)
  const paletteMode = Boolean(wc.paletteMode)
  const isRootDisabled = Boolean(node.disabled)
  const viewportW = Math.max(1, node.width)
  const viewportH = Math.max(1, node.height)
  const overflowX = scrollStyle.scrollable ? Math.max(0, contentSize.w - viewportW) : 0
  const overflowY = scrollStyle.scrollable ? Math.max(0, contentSize.h - viewportH) : 0

  useLayoutEffect(() => {
    const el = contentRef.current
    if (!el) return
    const measure = () => {
      setContentSize({ w: el.scrollWidth, h: el.scrollHeight })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [node, styles, data, isVertical])

  useEffect(() => {
    setScroll((prev) => ({
      x: Math.max(0, Math.min(prev.x, overflowX)),
      y: Math.max(0, Math.min(prev.y, overflowY)),
    }))
  }, [overflowX, overflowY])

  const auto = { ...DEFAULT_COLLAPSE_AUTO_SCROLL_STYLE, ...(scrollStyle.autoScrollStyle ?? {}) }
  useEffect(() => {
    const direction = auto.direction
    const overflow = direction === 'v' ? overflowY : direction === 'h' ? overflowX : 0
    if (!direction || overflow <= 0 || (auto.pauseWhenHover && hoveredRoot)) return
    const state = { walkAccum: 0, pauseUntil: 0, back: false }
    const timer = window.setInterval(() => {
      const now = Date.now()
      if (now < state.pauseUntil) return
      setScroll((prev) => {
        const axis = direction === 'h' ? 'x' : 'y'
        const current = prev[axis]
        const step = auto.step
        if (step <= 0) return prev
        let next = current
        if (auto.animationType === 'pingpong') {
          next = current + (state.back ? -step : step)
          if (next >= overflow) {
            next = overflow
            state.back = true
          } else if (next <= 0) {
            next = 0
            state.back = false
          }
        } else if (auto.animationType === 'walk-stop') {
          state.walkAccum += step
          next = current + step
          if (next >= overflow) {
            next = 0
            state.walkAccum = 0
          } else if (state.walkAccum >= auto.walkDistance) {
            state.walkAccum = 0
            state.pauseUntil = Date.now() + auto.pauseDuration
          }
        } else {
          next = current + step
          if (next >= overflow) next = 0
        }
        next = Math.max(0, Math.min(overflow, next))
        return axis === 'x' ? { ...prev, x: next } : { ...prev, y: next }
      })
    }, 32)
    return () => window.clearInterval(timer)
  }, [auto.animationType, auto.direction, auto.pauseDuration, auto.pauseWhenHover, auto.step, auto.walkDistance, hoveredRoot, overflowX, overflowY])

  const commitExpanded = (nextSet: Set<string>) => {
    const nextData = applyCollapseExpandedFlags(data, nextSet)
    onUpdateNode?.(node.id, {
      widgetConfig: { ...(node.widgetConfig ?? {}), dataModel: nextData, collapsed: false },
    })
  }

  const togglePanel = (key: string, item: CollapseDataNode, pathPrefix: string) => {
    if (isRootDisabled || item.disabled) return
    const next = new Set(expandedSet)
    const willExpand = !next.has(key)
    if (accordion) {
      const parentPrefix = pathPrefix ? `${pathPrefix}/` : ''
      for (const existing of Array.from(next)) {
        if (existing.startsWith(parentPrefix) && !existing.slice(parentPrefix.length).includes('/')) {
          next.delete(existing)
        }
      }
      if (willExpand) next.add(key)
    } else if (willExpand) {
      next.add(key)
    } else {
      next.delete(key)
    }
    commitExpanded(next)
    onEvent?.('click')
    runNodeComponentEvent(
      node,
      {
        kind: willExpand ? 'expand' : 'collapse',
        type: willExpand ? 'expand' : 'collapse',
        key,
        expanded: willExpand,
        data: item,
        expandedKeys: Array.from(next),
      },
      { width: node.width, height: node.height, id: node.id, name: node.name },
    )
  }

  const runIsDraggable = (item: CollapseDataNode, index: number): boolean => {
    const code = wc.isDraggable
    if (typeof code !== 'string' || !code.trim()) return Boolean(wc.paletteDraggable)
    const result = runCollapseFunction(code, ['info', 'data', 'view'], [
      { data: item, index, selection: [] },
      node,
      {},
    ])
    return result === undefined ? Boolean(wc.paletteDraggable) : Boolean(result)
  }

  const renderHeaderIcons = (
    icons: CollapseIconItem[],
    stateStyle: ResolvedCollapseStyles['hoverStyle'],
    headerH: number,
    iconRect: { x: number; y: number; width: number; height: number },
    titleRect: { x: number; y: number; width: number; height: number },
    state: ReturnType<typeof resolvePanelState>['state'],
  ) =>
    icons.map((item, idx) => {
      const value = item.icon ?? ''
      const width = Math.max(0, item.width ?? 16)
      const height = Math.max(0, item.height ?? 16)
      if (!value && width <= 0) return null
      let x = titleRect.x + (item.offsetX ?? 0)
      let y = headerH / 2 - height / 2 + (item.offsetY ?? 0)
      if (item.position === 'onLabelLeft') x = titleRect.x - width + (item.offsetX ?? 0)
      else if (item.position === 'onLabelRight') x = titleRect.x + titleRect.width + (item.offsetX ?? 0)
      else if (item.position === 'onFoldIconLeft') x = iconRect.x - width + (item.offsetX ?? 0)
      else if (item.position === 'onFoldIconRight') x = iconRect.x + iconRect.width + (item.offsetX ?? 0)
      else if (item.position === 'onLabelLeft') x = titleRect.x + (item.offsetX ?? 0)
      const color =
        (state === 'disabled'
          ? stateStyle.labelColor || styles.labelStyle.color
          : state === 'select'
            ? styles.selectStyle.labelColor || styles.labelStyle.color
            : state === 'hover'
              ? styles.hoverStyle.labelColor || styles.labelStyle.color
              : styles.labelStyle.color) || '#ffffff'
      return (
        <div
          key={idx}
          style={{
            position: 'absolute',
            left: x,
            top: y,
            width,
            height,
            pointerEvents: 'none',
          }}
        >
          <CollapseIconView value={value} color={color} size={Math.min(width, height)} />
        </div>
      )
    })

  const renderNode = (item: CollapseDataNode, index: number, pathPrefix: string): ReactNode => {
    if (item.visible === false) return null
    const key = buildCollapseNodeKey(pathPrefix, index)
    const expanded = expandedSet.has(key)
    const disabled = isRootDisabled || Boolean(item.disabled)
    const hovered = hoverKey === key
    const { style: stateStyle, state } = resolvePanelState(styles, disabled, expanded, hovered)
    const head = styles.headStyle
    const labelStyle = styles.labelStyle
    const iconStyle = styles.expandIconStyle
    const bodyStyle = styles.bodyStyle
    const headerH = Math.max(1, head.height)
    const headerW = head.widthFull ? '100%' : `${Math.max(1, head.width)}px`
    const panelWidth = head.widthFull ? '100%' : `${Math.max(1, head.width)}px`
    const labelColor =
      state === 'disabled'
        ? styles.disabledStyle.labelColor || labelStyle.color
        : state === 'select'
          ? styles.selectStyle.labelColor || labelStyle.color
          : state === 'hover'
            ? styles.hoverStyle.labelColor || labelStyle.color
            : labelStyle.color
    const labelFont =
      state === 'disabled'
        ? styles.disabledStyle.labelFont || labelStyle.font
        : state === 'select'
          ? styles.selectStyle.labelFont || labelStyle.font
          : state === 'hover'
            ? styles.hoverStyle.labelFont || labelStyle.font
            : labelStyle.font
    const expandColor = stateColors(styles, state, 'expandIconBlendColor')
    const collapseColor = stateColors(styles, state, 'collapseIconBlendColor')
    const bottomLineColor =
      state === 'disabled'
        ? stateStyle.bottomLineColor || (head.bottomLineColor || '#ffffff')
        : stateStyle.bottomLineColor || head.bottomLineColor || '#ffffff'
    const icons = resolveCollapseStateIcons(
      state === 'disabled' ? styles.disabledStyle : state === 'select' ? styles.selectStyle : state === 'hover' ? styles.hoverStyle : { ...styles.hoverStyle, icons: [] },
      head.icons,
    )
    const iconSize = Math.max(1, Math.min(iconStyle.width, iconStyle.height))
    const iconLeft =
      iconStyle.position === 'left'
        ? iconStyle.offsetX
        : iconStyle.position === 'center'
          ? `calc(50% - ${iconStyle.width / 2}px + ${iconStyle.offsetX}px)`
          : `calc(100% - ${iconStyle.width}px + ${iconStyle.offsetX}px)`
    const iconTop = `calc(50% - ${iconStyle.height / 2}px + ${iconStyle.offsetY}px)`
    const labelFontCss = fontCss(labelFont)
    const iconTips = expanded ? iconStyle.expandIconTips : iconStyle.collapseIconTips
    const bodyDuration = Math.max(0, Number(expanded ? wc.expandAnimationTime ?? 100 : wc.collapseAnimationTime ?? 100))
    const bodyHeightExpanded = paletteMode
      ? paletteItemsHeight(item.children ?? [], styles, palettePad, paletteHGap, paletteVGap, viewportW)
      : item.children && item.children.length > 0
        ? nestedPad[0] +
          nestedPad[2] +
          item.children.reduce(
            (sum, child, idx) =>
              sum + measureNodeHeight(child, idx, buildCollapseNodeKey(key, idx), expandedSet, styles, node, wc),
            Math.max(0, item.children.length - 1) * gap,
          )
        : resolveCollapseBodyHeight(bodyStyle, item, node, index)
    const bodyH = expanded ? bodyHeightExpanded : 0
    const bodyBg = bodyStyle.background || 'transparent'
    const paletteChildren = item.children ?? []
    const paletteList = paletteChildren.length > 0 ? paletteChildren : [null, null, null]
    const tooltipInfo = hovered ? resolveTooltipInfo(node, item, index, wc) : null
    const headerBg = stateBg(styles, state)
    const headerBgImg = stateBgImage(styles, state)
    const titleLeft =
      iconStyle.position === 'left'
        ? Math.max(0, iconStyle.offsetX + iconStyle.width + iconLabelGap)
        : 0
    const titleRight =
      iconStyle.position === 'right'
        ? Math.max(0, -iconStyle.offsetX + iconStyle.width + iconLabelGap)
        : 0
    const labelJustify =
      labelStyle.align === 'center' ? 'center' : labelStyle.align === 'right' ? 'flex-end' : 'flex-start'
    const labelVAlign = labelStyle.vAlign === 'top' ? 'flex-start' : labelStyle.vAlign === 'bottom' ? 'flex-end' : 'center'
    const tooltipDiv =
      tooltipInfo && hovered ? (
        <div
          style={{
            position: 'absolute',
            zIndex: 20,
            left: 8,
            top: headerH + 4,
            maxWidth: 260,
            padding: '4px 8px',
            borderRadius: 4,
            background: '#0f172a',
            color: '#e2e8f0',
            border: '1px solid rgba(148,163,184,0.4)',
            fontSize: 11,
            pointerEvents: 'none',
            whiteSpace: 'pre-wrap',
            ...(tooltipInfo.style ?? {}),
          }}
        >
          {tooltipInfo.image ? (
            <CollapseIconView value={tooltipInfo.image} color="#ffffff" size={16} />
          ) : null}
          <span>{tooltipInfo.text}</span>
        </div>
      ) : null

    const titleContent = labelStyle.visible ? item.displayName : ''
    const customTitle = wc.toolTipEnabled === false ? undefined : tooltipInfo?.text || undefined
    let bodyIconLeftValue: number | string | undefined = nestedPad[3]
    if (bodyStyle.iconAlign === 'center') bodyIconLeftValue = bodyStyle.iconWidthFull ? 0 : '50%'
    else if (bodyStyle.iconAlign === 'right') bodyIconLeftValue = bodyStyle.iconWidthFull ? 0 : undefined
    let bodyIconTopValue: number | string | undefined = nestedPad[0]
    if (bodyStyle.iconVAlign === 'middle') bodyIconTopValue = bodyStyle.iconHeightFull ? 0 : '50%'
    else if (bodyStyle.iconVAlign === 'bottom') bodyIconTopValue = bodyStyle.iconHeightFull ? 0 : undefined
    const bodyIconTranslateX = bodyStyle.iconAlign === 'center' && !bodyStyle.iconWidthFull ? '-50%' : '0'
    const bodyIconTranslateY = bodyStyle.iconVAlign === 'middle' && !bodyStyle.iconHeightFull ? '-50%' : '0'
    const bodyIconTransform =
      bodyIconTranslateX !== '0' || bodyIconTranslateY !== '0'
        ? `translate(${bodyIconTranslateX}, ${bodyIconTranslateY})`
        : undefined
    return (
      <div
        key={key}
        style={{
          width: panelWidth,
          maxWidth: '100%',
          borderRadius: `${Math.max(0, head.icons ? 0 : 0)}px`,
          overflow: 'visible',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'relative',
            width: headerW,
            maxWidth: '100%',
            height: headerH,
            boxSizing: 'border-box',
            cursor: disabled ? 'not-allowed' : 'pointer',
            outline: 'none',
            ...backgroundCss(headerBg, headerBgImg),
          }}
          title={customTitle}
          onMouseEnter={() => {
            setHoverKey(key)
            setHoveredRoot(true)
          }}
          onMouseLeave={() => {
            setHoverKey((prev) => (prev === key ? null : prev))
            setHoveredRoot(false)
          }}
          onClick={(e) => {
            if (expandByIconOnly) return
            e.stopPropagation()
            togglePanel(key, item, pathPrefix)
          }}
        >
          <div
            style={{
              position: 'absolute',
              left: iconLeft,
              top: iconTop,
              width: iconStyle.width,
              height: iconStyle.height,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: disabled ? 'not-allowed' : 'pointer',
            }}
            title={iconTips || undefined}
            onClick={(e) => {
              if (!expandByIconOnly) return
              e.stopPropagation()
              togglePanel(key, item, pathPrefix)
            }}
          >
            <CollapseIconView
              value={expanded ? iconStyle.expandIcon : iconStyle.collapseIcon || iconStyle.expandIcon}
              color={expanded ? expandColor : collapseColor}
              size={iconSize}
              rotation={expanded ? iconStyle.expandRotation : iconStyle.collapseRotation}
            />
          </div>
          {labelStyle.visible ? (
            <div
              style={{
                position: 'absolute',
                left: titleLeft,
                right: titleRight,
                top: 0,
                height: headerH,
                display: 'flex',
                alignItems: labelVAlign,
                justifyContent: labelJustify,
                paddingLeft: titleLeft === 0 ? labelStyle.offsetX : 0,
                paddingRight: titleRight === 0 ? Math.max(0, -labelStyle.offsetX) : 0,
                color: labelColor,
                overflow: 'hidden',
                whiteSpace: 'nowrap',
                textOverflow: 'ellipsis',
                transform: titleLeft !== 0 || titleRight !== 0 ? `translate(${labelStyle.offsetX}px, ${labelStyle.offsetY}px)` : `translateY(${labelStyle.offsetY}px)`,
                pointerEvents: 'none',
                ...labelFontCss,
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{titleContent}</span>
            </div>
          ) : null}
          {icons.length > 0
            ? renderHeaderIcons(
                icons,
                stateStyle,
                headerH,
                {
                  x: typeof iconLeft === 'number' ? iconLeft : iconStyle.position === 'left' ? 0 : iconStyle.position === 'center' ? 0 : 0,
                  y: 0,
                  width: iconStyle.width,
                  height: iconStyle.height,
                },
                { x: titleLeft, y: 0, width: 100, height: headerH },
                state,
              )
            : null}
          {head.bottomLineWidth > 0 ? (
            <div
              style={{
                position: 'absolute',
                left: 0,
                right: 0,
                bottom: 0,
                height: head.bottomLineWidth,
                background: bottomLineColor,
              }}
            />
          ) : null}
        </div>
        <div
          style={{
            width: headerW,
            maxWidth: '100%',
            height: bodyH,
            opacity: expanded ? 1 : 0,
            overflow: 'hidden',
            transition: `height ${bodyDuration}ms ease, opacity ${bodyDuration}ms ease`,
            background: bodyBg,
            boxSizing: 'border-box',
          }}
        >
          {expanded ? (
            paletteMode ? (
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: `${paletteVGap}px ${paletteHGap}px`,
                  padding: `${palettePad[0]}px ${palettePad[1]}px ${palettePad[2]}px ${palettePad[3]}px`,
                }}
              >
                {paletteList.map((child, pIdx) => {
                  const iconItem = styles.paletteIconStyle
                  const margin = normalizeCollapseSpacing(iconItem.margin)
                  const canvasChild = child
                  const paletteState =
                    isRootDisabled || canvasChild?.disabled
                      ? styles.disabledStyle
                      : styles.selectStyle
                  const paletteBg =
                    paletteState.paletteIconBackground || iconItem.background || 'transparent'
                  const paletteIcon =
                    paletteState.paletteIcon || canvasChild?.icon || iconItem.icon
                  const paletteColor =
                    paletteState.paletteIconBlendColor || iconItem.blendColor || '#ffffff'
                  const paletteCorner = normalizeCollapseSpacing(iconItem.backgroundCornerRadius)
                  return (
                    <div
                      key={pIdx}
                      draggable={canvasChild ? runIsDraggable(canvasChild, pIdx) : Boolean(wc.paletteDraggable)}
                      onDragStart={(e) => {
                        if (!runIsDraggable(canvasChild ?? item, pIdx)) e.preventDefault()
                      }}
                      style={{
                        width: iconItem.width,
                        height: iconItem.height,
                        margin: `${margin[0]}px ${margin[1]}px ${margin[2]}px ${margin[3]}px`,
                        background: paletteBg,
                        borderRadius: `${Math.max(1, paletteCorner[0])}px ${Math.max(1, paletteCorner[1])}px ${Math.max(1, paletteCorner[2])}px ${Math.max(1, paletteCorner[3])}px`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxSizing: 'border-box',
                        flexShrink: 0,
                        filter:
                          iconItem.blendMode === 'multiply'
                            ? undefined
                            : iconItem.blendMode === 'override'
                              ? 'contrast(1.05)'
                              : undefined,
                        opacity: isRootDisabled ? 0.5 : 1,
                      }}
                    >
                      <CollapseIconView
                        value={paletteIcon}
                        color={paletteColor}
                        size={Math.min(iconItem.width, iconItem.height)}
                      />
                    </div>
                  )
                })}
              </div>
            ) : item.children && item.children.length > 0 ? (
              <div
                style={{
                  display: 'flex',
                  flexDirection: isVertical ? 'column' : 'row',
                  gap,
                  padding: `${nestedPad[0]}px ${nestedPad[1]}px ${nestedPad[2]}px ${nestedPad[3]}px`,
                }}
              >
                {item.children.map((child, childIdx) => renderNode(child, childIdx, key))}
              </div>
            ) : (
              <div
                style={{
                  position: 'relative',
                  width: '100%',
                  height: '100%',
                  boxSizing: 'border-box',
                  padding: `${nestedPad[0]}px ${nestedPad[1]}px ${nestedPad[2]}px ${nestedPad[3]}px`,
                  color: labelColor,
                  ...fontCss(labelFont),
                }}
              >
                {bodyStyle.icon ? (
                  <div
                    style={{
                      position: 'absolute',
                      left: bodyIconLeftValue,
                      right: bodyStyle.iconAlign === 'right' && !bodyStyle.iconWidthFull ? nestedPad[1] : undefined,
                      top: bodyIconTopValue,
                      bottom:
                        bodyStyle.iconHeightFull && bodyStyle.iconVAlign === 'bottom'
                          ? nestedPad[2]
                          : undefined,
                      transform: bodyIconTransform,
                      width: bodyStyle.iconWidthFull ? '100%' : bodyStyle.iconWidth,
                      height: bodyStyle.iconHeightFull ? '100%' : bodyStyle.iconHeight,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      pointerEvents: 'none',
                    }}
                  >
                    <CollapseIconView
                      value={bodyStyle.icon}
                      color={labelColor}
                      size={Math.min(bodyStyle.iconWidth, bodyStyle.iconHeight)}
                    />
                  </div>
                ) : null}
                {item.body ? <span>{item.body}</span> : null}
              </div>
            )
          ) : null}
        </div>
        {tooltipDiv}
      </div>
    )
  }

  const viewportPadding = scrollStyle.padding
  const scale = 1
  const rawBarWidth = Math.max(1, scrollStyle.scrollbarWidth)
  const barWidth = scrollStyle.scrollbarWidthAbsolute ? rawBarWidth / scale : rawBarWidth
  const rawInteractive = Math.max(0, scrollStyle.scrollbarInteractiveSize)
  const interactive = scrollStyle.scrollbarWidthAbsolute ? rawInteractive / scale : rawInteractive
  const track = { ...DEFAULT_COLLAPSE_TRACK_STYLE, ...(scrollStyle.trackStyle ?? {}) }
  const extend = Math.max(0, Number(track.extendSize ?? 0))
  const trackWidth = Math.max(barWidth, interactive) + extend * 2
  const scrollbarGap = Math.max(0, scrollStyle.scrollbarGap)
  const showBars =
    scrollStyle.scrollable &&
    (!scrollStyle.autoHideScrollbar || hoveredRoot || dragging || auto.direction !== '')
  const showV = overflowY > 0.5 && showBars
  const showH = overflowX > 0.5 && showBars
  const viewportTrackH = Math.max(0, viewportH - viewportPadding[0] - viewportPadding[2])
  const viewportTrackW = Math.max(0, viewportW - viewportPadding[1] - viewportPadding[3])
  const thumbH =
    overflowY > 0 ? Math.max(16, viewportTrackH * (viewportH / (viewportH + overflowY))) : viewportTrackH
  const thumbW =
    overflowX > 0 ? Math.max(16, viewportTrackW * (viewportW / (viewportW + overflowX))) : viewportTrackW
  const vTrackLeft = viewportW - viewportPadding[1] - scrollbarGap - trackWidth
  const vThumbLeft = viewportW - viewportPadding[1] - scrollbarGap - barWidth
  const vThumbTop = viewportPadding[0] + (overflowY > 0 ? (scroll.y / overflowY) * Math.max(0, viewportTrackH - thumbH) : 0)
  const hTrackTop = viewportH - viewportPadding[2] - scrollbarGap - trackWidth
  const hThumbTop = viewportH - viewportPadding[2] - scrollbarGap - barWidth
  const hThumbLeft = viewportPadding[3] + (overflowX > 0 ? (scroll.x / overflowX) * Math.max(0, viewportTrackW - thumbW) : 0)
  const trackColor = track.color || 'rgba(148,163,184,0.18)'
  const trackCorner = Math.max(1, normalizeCollapseSpacing(track.cornerRadius)[0])
  const border = styles.borderStyle
  const borderColor = border.color || '#ffffff'
  const borderWidth = Math.max(0, border.width)
  const cornerRadii = normalizeCollapseSpacing(border.cornerRadius)
  const borderDash = border.pattern && border.pattern.length > 0 ? border.pattern.join(' ') : undefined

  const onWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!scrollStyle.pannable) return
    const dx = e.deltaX || 0
    const dy = e.deltaY || 0
    const horizontal = e.shiftKey ? dy || dx : dx
    let handled = false
    if (overflowX > 0 && horizontal) {
      setScroll((prev) => ({ ...prev, x: Math.max(0, Math.min(overflowX, prev.x + horizontal * scrollStyle.scrollSpeed)) }))
      handled = true
    }
    if (overflowY > 0 && dy && !e.shiftKey) {
      setScroll((prev) => ({ ...prev, y: Math.max(0, Math.min(overflowY, prev.y + dy * scrollStyle.scrollSpeed)) }))
      handled = true
    }
    if (handled) {
      e.preventDefault()
      if (scrollStyle.stopPropagation) e.stopPropagation()
    }
  }

  const onMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!scrollStyle.pannable || (overflowX <= 0 && overflowY <= 0)) return
    dragRef.current = { x: e.clientX, y: e.clientY, sx: scroll.x, sy: scroll.y }
    setDragging(true)
  }
  const onMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const start = dragRef.current
    if (!start) return
    setScroll({
      x: Math.max(0, Math.min(overflowX, start.sx - (e.clientX - start.x))),
      y: Math.max(0, Math.min(overflowY, start.sy - (e.clientY - start.y))),
    })
  }
  const onMouseUp = () => {
    dragRef.current = null
    setDragging(false)
  }

  const loading = Boolean(wc.loading)
  const loadingStyle = styles.loadingStyle

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        boxSizing: 'border-box',
        background: node.fill || 'transparent',
        borderRadius: `${cornerRadii[0]}px`,
        ...(node.gray ? { filter: 'grayscale(100%)' } : {}),
      }}
      onMouseEnter={() => setHoveredRoot(true)}
      onMouseLeave={() => {
        setHoveredRoot(false)
        dragRef.current = null
        setDragging(false)
      }}
      onWheel={onWheel}
      onMouseDown={onMouseDown}
      onMouseMove={onMouseMove}
      onMouseUp={onMouseUp}
    >
      <div
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          right: 0,
          bottom: 0,
          overflow: 'hidden',
        }}
      >
        <div
          ref={contentRef}
          style={{
            transform: `translate(${-scroll.x}px, ${-scroll.y}px)`,
            transition: scrollStyle.momentumScroll && dragging ? undefined : 'transform 40ms linear',
            width: isVertical ? '100%' : 'max-content',
            minWidth: '100%',
          }}
        >
          {isVertical ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap, paddingRight: 0 }}>
              {data.map((item, index) => renderNode(item, index, ''))}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'row', gap }}>
              {data.map((item, index) => renderNode(item, index, ''))}
            </div>
          )}
        </div>
      </div>

      {showV ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: vTrackLeft,
              top: viewportPadding[0],
              width: trackWidth,
              height: viewportTrackH,
              background: trackColor,
              borderRadius: trackCorner,
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: vThumbLeft,
              top: vThumbTop,
              width: barWidth,
              height: thumbH,
              background: scrollStyle.scrollbarColor,
              borderRadius: barWidth / 2,
              pointerEvents: 'none',
            }}
          />
        </>
      ) : null}
      {showH ? (
        <>
          <div
            style={{
              position: 'absolute',
              left: viewportPadding[3],
              top: hTrackTop,
              width: viewportTrackW,
              height: trackWidth,
              background: trackColor,
              borderRadius: trackCorner,
              pointerEvents: 'none',
            }}
          />
          <div
            style={{
              position: 'absolute',
              left: hThumbLeft,
              top: hThumbTop,
              width: thumbW,
              height: barWidth,
              background: scrollStyle.scrollbarColor,
              borderRadius: barWidth / 2,
              pointerEvents: 'none',
            }}
          />
        </>
      ) : null}

      {borderWidth > 0 ? (
        <svg
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}
        >
          <rect
            x={borderWidth / 2}
            y={borderWidth / 2}
            width={`calc(100% - ${borderWidth}px)`}
            height={`calc(100% - ${borderWidth}px)`}
            rx={cornerRadii[0]}
            ry={cornerRadii[0]}
            fill="none"
            stroke={borderColor}
            strokeWidth={borderWidth}
            strokeDasharray={borderDash}
            strokeDashoffset={border.dashOffset}
            strokeLinecap={border.cap}
            strokeLinejoin={border.join}
          />
        </svg>
      ) : null}

      {loading ? (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: loadingStyle.background,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
            zIndex: 30,
          }}
        >
          {loadingStyle.image ? (
            collapseImageIsUrl(loadingStyle.image) ? (
              <img
                src={loadingStyle.image}
                alt="loading"
                style={{
                  width: loadingStyle.width,
                  height: loadingStyle.height,
                  marginLeft: loadingStyle.offsetX,
                  marginTop: loadingStyle.offsetY,
                  objectFit: 'contain',
                }}
              />
            ) : (
              <div
                style={{
                  width: loadingStyle.width,
                  height: loadingStyle.height,
                  marginLeft: loadingStyle.offsetX,
                  marginTop: loadingStyle.offsetY,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#e2e8f0',
                  fontSize: Math.max(10, Math.min(loadingStyle.width, loadingStyle.height) * 0.25),
                }}
              >
                {loadingStyle.image.startsWith('drawing.')
                  ? '◌'
                  : loadingStyle.image}
              </div>
            )
          ) : (
            <span style={{ color: '#e2e8f0', fontSize: 12 }}>...</span>
          )}
        </div>
      ) : null}

    </div>
  )
}
