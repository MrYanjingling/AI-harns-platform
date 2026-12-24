import type { NodeEventTrigger, Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react'

import {
  callCheckboxGroupFunction,
  checkboxGroupDataToOptions,
  getCheckboxGroupData,
  makeCheckboxGroupView,
  normalizeCheckboxGroupSpacing,
  optionMatchesCheckboxToken,
  resolveCheckboxGroupConfig,
  resolveCheckboxGroupLayout,
  runCheckboxGroupHandleEvent,
  syncCheckboxGroupSelection,
  type CheckboxGroupOption,
  type CheckboxGroupResolvedItem,
} from './checkboxGroupStyle'

function isUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}

function rawIsBuiltinIcon(raw: unknown): boolean {
  const value = String(raw ?? '').trim()
  return !value || value === 'drawing.check' || value === 'drawing.uncheck' || value === 'drawing.radioCheck' || value === 'drawing.radioUncheck'
}

function useLoadedImage(src: string | undefined): HTMLImageElement | null {
  const [loaded, setLoaded] = useState<{ src: string; img: HTMLImageElement } | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw || rawIsBuiltinIcon(raw) || !isUrl(raw)) {
      setLoaded(null)
      return
    }
    let alive = true
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => alive && setLoaded({ src: raw, img })
    img.onerror = () => alive && setLoaded(null)
    img.src = raw
    return () => {
      alive = false
    }
  }, [src])
  return loaded && loaded.src === (src ?? '').trim() ? loaded.img : null
}

function CheckboxDefaultIcon({
  checked,
  width,
  height,
  disabled,
}: {
  checked: boolean
  width: number
  height: number
  disabled: boolean
}) {
  const size = Math.max(6, Math.min(width, height))
  const radius = size * (1.5 / 14)
  const stroke = disabled ? '#e4e7ed' : checked ? '#589EF8' : '#e4e7ed'
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect x="0.5" y="0.5" width="13" height="13" rx={radius} stroke={stroke} strokeWidth={checked ? 0.8 : 1} fill={checked ? '#5BB5F9' : '#ffffff'} />
      {checked ? (
        <path d="M11.31 4.12L5.56 9.88 4.12 8.44 2.69 7" stroke="#ffffff" strokeWidth="1.2" strokeLinecap="butt" strokeLinejoin="miter" />
      ) : null}
    </svg>
  )
}

function DrawFunctionCanvas({
  width,
  height,
  code,
  argNames,
  values,
  info,
  defaultDraw,
}: {
  width: number
  height: number
  code: string
  argNames: string[]
  values: unknown[]
  info: Record<string, unknown>
  defaultDraw: (ctx: CanvasRenderingContext2D) => void
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ratio = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1
    const w = Math.max(1, Math.ceil(width))
    const h = Math.max(1, Math.ceil(height))
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(h * ratio)
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    ctx.clearRect(0, 0, w, h)
    let usedDefault = false
    const fallback = () => {
      if (usedDefault) return
      usedDefault = true
      defaultDraw(ctx)
    }
    const infoWithDefault = { ...info, defaultDraw: fallback }
    const result = callCheckboxGroupFunction(code, argNames, [ctx, infoWithDefault, ...values])
    if (result === undefined && !usedDefault && code.trim()) {
      // A draw function that draws directly has been invoked; if it did not draw, keep transparent.
    }
  }, [width, height, code, argNames.join(','), info, values, defaultDraw])
  return <canvas ref={ref} width={Math.max(1, Math.ceil(width))} height={Math.max(1, Math.ceil(height))} style={{ width, height, display: 'block', flexShrink: 0 }} />
}

function paintToCssColor(value: unknown, fallback: string): string {
  const raw = String(value ?? '').trim()
  return raw || fallback
}

function renderIcon(
  item: CheckboxGroupResolvedItem,
  scale: number,
  defaultIconElement: React.ReactNode,
  defaultDraw: (ctx: CanvasRenderingContext2D) => void,
): React.ReactNode {
  const iconRaw = item.checked ? item.checkIcon : item.uncheckIcon
  const width = item.iconWidth * scale
  const height = item.iconHeight * scale
  if (item.iconDraw.trim()) {
    return (
      <span data-checkbox-icon="1" style={{ display: 'inline-flex', flexShrink: 0 }}>
        <DrawFunctionCanvas
          width={width}
          height={height}
          code={item.iconDraw}
          argNames={['g', 'info', 'data', 'view']}
          values={[item.option, { width: item.iconWidth, height: item.iconHeight }]}
          info={{
            checked: item.checked,
            disabled: item.disabled,
            index: item.index,
            rect: { x: 0, y: 0, width: item.iconWidth, height: item.iconHeight },
            params: item,
            data: item.option,
          }}
          defaultDraw={defaultDraw}
        />
      </span>
    )
  }
  if (!rawIsBuiltinIcon(iconRaw) && isUrl(iconRaw)) {
    return <img data-checkbox-icon="1" src={iconRaw} alt="" draggable={false} style={{ width, height, objectFit: 'contain', flexShrink: 0, pointerEvents: 'none' }} />
  }
  if (!rawIsBuiltinIcon(iconRaw)) {
    return (
      <span data-checkbox-icon="1" style={{ width, height, color: item.labelColor, fontSize: Math.max(8, Math.min(width, height) * 0.8), display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {iconRaw}
      </span>
    )
  }
  return <span data-checkbox-icon="1" style={{ display: 'inline-flex', flexShrink: 0 }}>{defaultIconElement}</span>
}

function renderOptionIcon(item: CheckboxGroupResolvedItem, scale: number): React.ReactNode {
  const raw = (item.optionIcon ?? '').trim()
  if (!raw) return null
  const width = item.optionIconWidth * scale
  const height = item.optionIconHeight * scale
  if (isUrl(raw)) {
    return <img src={raw} alt="" draggable={false} style={{ width, height, objectFit: 'contain', flexShrink: 0, pointerEvents: 'none' }} />
  }
  return (
    <span style={{ width, height, color: item.labelColor, fontSize: Math.max(8, Math.min(width, height) * 0.85), display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, pointerEvents: 'none' }}>
      {raw.startsWith('drawing.') ? '' : raw}
    </span>
  )
}

function itemFontFamily(font: string): string {
  const match = /\d+(?:\.\d+)?px\s+(.+)/.exec(font)
  return match ? match[1]!.trim() : 'arial, sans-serif'
}
function itemFontSize(font: string): number {
  const match = /(\d+(?:\.\d+)?)px/.exec(font)
  return match ? Number(match[1]) || 14 : 14
}
type CheckboxRichEntry = {
  name: string
  text: string
  color: string
  font: string
  fontSize: number
  fontWeight: string
  fontStyle: string
  background: string
}
function parseCheckboxRichEntries(rich: unknown): CheckboxRichEntry[] {
  if (!Array.isArray(rich)) return []
  return rich.map((entry) => {
    if (typeof entry === 'string') return { name: '', text: entry, color: '', font: '', fontSize: 0, fontWeight: '', fontStyle: '', background: '' }
    const rec = entry && typeof entry === 'object' ? (entry as Record<string, unknown>) : {}
    const font = String(rec.font ?? '')
    const match = /(\d+(?:\.\d+)?)px/.exec(font)
    return {
      name: String(rec.name ?? rec.styleName ?? ''),
      text: rec.text !== undefined ? String(rec.text) : rec.content !== undefined ? String(rec.content) : '',
      color: String(rec.color ?? rec.labelColor ?? ''),
      font,
      fontSize: Number(rec.fontSize) || (match ? Number(match[1]) : 0),
      fontWeight: rec.bold === true || String(rec.fontWeight ?? '') === 'bold' ? '700' : String(rec.fontWeight ?? ''),
      fontStyle: rec.italic === true || String(rec.fontStyle ?? '') === 'italic' ? 'italic' : String(rec.fontStyle ?? ''),
      background: String(rec.background ?? rec.backgroundColor ?? ''),
    }
  })
}
function checkboxRichEntryStyle(entry: CheckboxRichEntry, S: number): CSSProperties {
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
function checkboxPlainRichText(rich: unknown): string {
  const entries = parseCheckboxRichEntries(rich)
  return entries
    .map((entry) => entry.text)
    .join('')
}
function renderCheckboxRichLabel(text: string, rich: unknown, S: number): React.ReactNode {
  const entries = parseCheckboxRichEntries(rich)
  if (entries.length === 0) return text
  const named = new Map<string, CheckboxRichEntry>()
  for (const entry of entries) {
    if (entry.name) named.set(entry.name, entry)
  }
  const tokenRe = /\{([A-Za-z0-9_-]+)\|([^}]*)\}/g
  const parts: React.ReactNode[] = []
  let last = 0
  let matched = false
  let match: RegExpExecArray | null
  while ((match = tokenRe.exec(text))) {
    matched = true
    if (match.index > last) parts.push(text.slice(last, match.index))
    const entry = named.get(match[1]!)
    parts.push(<span key={`rich-${match.index}`} style={entry ? checkboxRichEntryStyle(entry, S) : undefined}>{match[2]}</span>)
    last = match.index + match[0].length
  }
  if (matched) {
    if (last < text.length) parts.push(text.slice(last))
    return <>{parts}</>
  }
  const own = entries.filter((entry) => entry.text)
  if (own.length > 0) {
    return <>{own.map((entry, idx) => <span key={`rich-own-${idx}`} style={checkboxRichEntryStyle(entry, S)}>{entry.text}</span>)}</>
  }
  return text
}

export function CheckboxButton2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger) => void
}) {
  const S = scale || 1
  const rootRef = useRef<HTMLDivElement | null>(null)
  const dragRef = useRef<{ active: boolean; x: number; y: number; left: number; top: number } | null>(null)
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null)
  const [scrollHovered, setScrollHovered] = useState(false)
  const [tooltip, setTooltip] = useState<{ x: number; y: number; text: string; width: number; height: number; background: string; color: string; image: string } | null>(null)
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const config = useMemo(() => resolveCheckboxGroupConfig(wc), [wc])
  const data = useMemo(() => getCheckboxGroupData(node), [node])
  const resolved = useMemo(() => resolveCheckboxGroupLayout(node, hoveredIndex ?? undefined), [node, hoveredIndex])
  const tooltipImage = useLoadedImage(config.toolTipImage)
  const view = useMemo(() => makeCheckboxGroupView(node), [node])

  const emitChange = (nextTokens: string[], option: CheckboxGroupOption, index: number, nativeEvent: unknown) => {
    if (!onUpdateNode) return
    const previous = resolved.selectedValues
    const nextData = syncCheckboxGroupSelection(data, nextTokens)
    const rawConfig = wc.checkboxGroupConfig && typeof wc.checkboxGroupConfig === 'object' && !Array.isArray(wc.checkboxGroupConfig)
      ? { ...(wc.checkboxGroupConfig as Record<string, unknown>) }
      : {}
    const nextSelected = nextTokens.join(',')
    const nextConfig = { ...rawConfig, value: nextTokens }
    onUpdateNode(node.id, {
      selectedOption: nextSelected,
      widgetConfig: {
        ...wc,
        checkboxGroupData: nextData,
        checkboxGroupConfig: nextConfig,
        options: checkboxGroupDataToOptions(nextData),
      } as Node2D['widgetConfig'],
    })
    const updatedNode: Node2D = {
      ...node,
      selectedOption: nextSelected,
      widgetConfig: {
        ...wc,
        checkboxGroupData: nextData,
        checkboxGroupConfig: nextConfig,
        options: checkboxGroupDataToOptions(nextData),
      } as Node2D['widgetConfig'],
    }
    runCheckboxGroupHandleEvent(updatedNode, {
      type: 'change',
      kind: 'change',
      nativeEvent,
      value: nextSelected,
      oldValue: previous.join(','),
      option,
      index,
    } as any)
    onEvent?.('valueChange')
  }

  const toggleItem = (item: CheckboxGroupResolvedItem, event: ReactMouseEvent<HTMLButtonElement>) => {
    if (item.disabled) return
    if (config.triggerByIcon) {
      const target = event.target as HTMLElement | null
      if (!target?.closest('[data-checkbox-icon]')) return
    }
    const token = item.option.name || item.option.displayName
    const wasChecked = resolved.selectedValues.some((value) => optionMatchesCheckboxToken(item.option, value))
    let next = [...resolved.selectedValues]
    if (config.multiple) {
      if (wasChecked) next = next.filter((value) => !optionMatchesCheckboxToken(item.option, value))
      else next.push(token)
    } else if (wasChecked) {
      next = config.cancelableWhenSingle ? [] : next
    } else {
      next = [token]
    }
    emitChange(next, item.option, item.index, event.nativeEvent)
  }

  const updateTooltip = (item: CheckboxGroupResolvedItem, event: ReactMouseEvent<HTMLButtonElement>) => {
    if (!config.toolTipEnabled) return
    const info = { data: item.option, option: item.option, node, checked: item.checked, disabled: item.disabled }
    let text = item.option.toolTip || ''
    if (config.getToolTipAttr?.trim()) {
      const customText = callCheckboxGroupFunction(config.getToolTipAttr, ['info', 'data', 'view'], [info, node, view])
      if (customText !== undefined && customText !== null) text = typeof customText === 'string' ? customText : text
    }
    if (!text && !config.toolTipImage) return
    let width = 0
    let height = 0
    let background = 'rgba(15,23,42,0.94)'
    let color = '#e2e8f0'
    if (config.getToolTipSize?.trim()) {
      const size = callCheckboxGroupFunction(config.getToolTipSize, ['info', 'data', 'view'], [info, node, view])
      if (size && typeof size === 'object') {
        width = Math.max(0, Number((size as Record<string, unknown>).width) || 0)
        height = Math.max(0, Number((size as Record<string, unknown>).height) || 0)
      }
    }
    if (config.getToolTipAttr?.trim()) {
      const attr = callCheckboxGroupFunction(config.getToolTipAttr, ['info', 'data', 'view'], [info, node, view])
      if (attr && typeof attr === 'object' && !Array.isArray(attr)) {
        const rec = attr as Record<string, unknown>
        if (rec.background || rec.backgroundColor) background = paintToCssColor(rec.background ?? rec.backgroundColor, background)
        if (rec.color || rec.labelColor) color = paintToCssColor(rec.color ?? rec.labelColor, color)
        if (rec.width) width = Math.max(0, Number(rec.width) || 0)
        if (rec.height) height = Math.max(0, Number(rec.height) || 0)
      }
    }
    if (!width) width = Math.max(64, Math.min(260, text.length * 8 + 18))
    if (!height) height = text ? 30 : Math.max(20, config.toolTipImage ? 48 : 0)
    const rootRect = rootRef.current?.getBoundingClientRect()
    const itemRect = event.currentTarget.getBoundingClientRect()
    setTooltip({
      x: rootRect ? itemRect.left - rootRect.left : item.iconRect.x * S,
      y: rootRect ? itemRect.bottom - rootRect.top + 6 : (item.iconRect.y + item.iconHeight) * S + 6,
      text,
      width,
      height,
      background,
      color,
      image: config.toolTipImage,
    })
  }

  if (resolved.items.length === 0) {
    const emptyImage = config.emptyStyle.image
    const emptyText = config.emptyStyle.text
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          color: config.labelStyle.color,
          overflow: 'hidden',
        }}
      >
        {emptyImage ? (
          <img src={emptyImage} alt="" draggable={false} style={{ maxWidth: '70%', maxHeight: '60%', objectFit: 'contain', pointerEvents: 'none' }} />
        ) : null}
        {emptyText ? <span style={{ fontFamily: itemFontFamily(config.labelStyle.font), fontSize: itemFontSize(config.labelStyle.font), pointerEvents: 'none' }}>{emptyText}</span> : null}
      </div>
    )
  }
  const richText = checkboxPlainRichText(config.labelStyle.rich)
  const scroll = config.scrollbarStyle
  const scrollPadding = normalizeCheckboxGroupSpacing(scroll.padding, [0, 0, 0, 0])
  const scrollExtra = Math.max(0, scroll.scrollbarGap, scroll.scrollbarInteractiveSize - scroll.scrollbarWidth)
  const contentWidth = Math.max(node.width, resolved.layout.contentWidth + config.padding[1] + config.padding[3])
  const contentHeight = Math.max(node.height, resolved.layout.contentHeight + config.padding[0] + config.padding[2])
  const scrollDomId = `cb-scroll-${String(node.id ?? '').replace(/[^a-zA-Z0-9_-]/g, '') || 'node'}`
  const scrollThumbColor = scroll.autoHideScrollbar && !scrollHovered ? 'transparent' : scroll.scrollbarColor
  const scrollbarCss = `.${scrollDomId}::-webkit-scrollbar{width:${Math.max(1, scroll.scrollbarWidth * S)}px;height:${Math.max(1, scroll.scrollbarWidth * S)}px}.${scrollDomId}::-webkit-scrollbar-thumb{background:${scrollThumbColor};border-radius:${Math.max(2, scroll.scrollbarWidth * S / 2)}px}.${scrollDomId}::-webkit-scrollbar-track{background:transparent}`
  const rootStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    overflowX: scroll.scrollable && resolved.layout.overflowX ? 'auto' : 'hidden',
    overflowY: scroll.scrollable && resolved.layout.overflowY ? 'auto' : 'hidden',
    paddingTop: scrollPadding[0] * S,
    paddingRight: (scrollPadding[1] + scrollExtra) * S,
    paddingBottom: scrollPadding[2] * S,
    paddingLeft: scrollPadding[3] * S,
    scrollbarWidth: scroll.scrollbarWidthAbsolute ? 'auto' : scroll.scrollbarWidth <= 4 ? 'thin' : 'auto',
    scrollbarColor: `${scroll.autoHideScrollbar && !scrollHovered ? 'transparent' : scroll.scrollbarColor} transparent`,
    scrollBehavior: scroll.momentumScroll ? 'smooth' : 'auto',
    overscrollBehavior: 'contain',
    touchAction: scroll.pannable ? 'pan-y' : 'none',
    userSelect: 'none',
    cursor: scroll.pannable && scroll.scrollable && (resolved.layout.overflowX || resolved.layout.overflowY) ? 'grab' : undefined,
  }
  return (
    <div
      ref={rootRef}
      className={scrollDomId}
      style={rootStyle}
      onMouseEnter={() => setScrollHovered(true)}
      onMouseLeave={() => {
        setScrollHovered(false)
        dragRef.current = null
      }}
      onPointerDown={(e) => {
        if (!scroll.pannable || !scroll.scrollable || e.button !== 0) return
        const target = e.target as HTMLElement
        if (target.closest('button')) return
        dragRef.current = {
          active: true,
          x: e.clientX,
          y: e.clientY,
          left: e.currentTarget.scrollLeft,
          top: e.currentTarget.scrollTop,
        }
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }}
      onPointerMove={(e) => {
        const drag = dragRef.current
        if (!drag?.active) return
        e.currentTarget.scrollLeft = drag.left - (e.clientX - drag.x)
        e.currentTarget.scrollTop = drag.top - (e.clientY - drag.y)
      }}
      onPointerUp={(e) => {
        dragRef.current = null
        e.currentTarget.releasePointerCapture?.(e.pointerId)
      }}
      onPointerCancel={(e) => {
        dragRef.current = null
        e.currentTarget.releasePointerCapture?.(e.pointerId)
      }}
      onWheel={(e) => {
        if (scroll.stopPropagation) e.stopPropagation()
        if (!scroll.scrollable) {
          e.preventDefault()
          return
        }
        const speed = Math.max(0, Number(scroll.scrollSpeed) || 0)
        if (speed !== 1) {
          e.preventDefault()
          e.currentTarget.scrollTop += e.deltaY * speed
          e.currentTarget.scrollLeft += e.deltaX * speed
        }
      }}
    >
      <style>{scrollbarCss}</style>
      <div style={{ position: 'relative', width: contentWidth * S, height: contentHeight * S, minWidth: '100%', minHeight: '100%' }}>
        {resolved.items.map((item) => {
          const [padTop, padRight, padBottom, padLeft] = item.padding
          const direction = item.orientation === 'top' ? 'column' : item.orientation === 'bottom' ? 'column-reverse' : item.orientation === 'right' ? 'row-reverse' : 'row'
          const defaultIcon = <CheckboxDefaultIcon checked={item.checked} width={item.iconWidth * S} height={item.iconHeight * S} disabled={item.disabled} />
          const defaultDraw = (ctx: CanvasRenderingContext2D) => {
            const w = item.iconWidth * S
            const h = item.iconHeight * S
            ctx.save()
            const r = Math.min(w, h) * (1.5 / 14)
            const x = w * (0.5 / 14)
            const y = h * (0.5 / 14)
            const bw = w * (13 / 14)
            const bh = h * (13 / 14)
            ctx.beginPath()
            ctx.moveTo(x + r, y)
            ctx.lineTo(x + bw - r, y)
            ctx.quadraticCurveTo(x + bw, y, x + bw, y + r)
            ctx.lineTo(x + bw, y + bh - r)
            ctx.quadraticCurveTo(x + bw, y + bh, x + bw - r, y + bh)
            ctx.lineTo(x + r, y + bh)
            ctx.quadraticCurveTo(x, y + bh, x, y + bh - r)
            ctx.lineTo(x, y + r)
            ctx.quadraticCurveTo(x, y, x + r, y)
            ctx.closePath()
            ctx.fillStyle = item.checked ? '#5BB5F9' : '#ffffff'
            ctx.fill()
            ctx.strokeStyle = item.checked ? '#589EF8' : '#e4e7ed'
            ctx.lineWidth = Math.max(1, (item.checked ? 0.8 : 1) * S)
            ctx.stroke()
            if (item.checked) {
              ctx.strokeStyle = '#ffffff'
              ctx.lineWidth = Math.max(1, 1.2 * S)
              ctx.lineCap = 'butt'
              ctx.lineJoin = 'miter'
              ctx.beginPath()
              ctx.moveTo(w * (11.31 / 14), h * (4.12 / 14))
              ctx.lineTo(w * (5.56 / 14), h * (9.88 / 14))
              ctx.lineTo(w * (4.12 / 14), h * (8.44 / 14))
              ctx.lineTo(w * (2.69 / 14), h * (7 / 14))
              ctx.stroke()
            }
            ctx.restore()
          }
          const labelCanvas = item.labelDraw.trim() ? (
            <DrawFunctionCanvas
              width={Math.max(1, item.labelRect.width * S)}
              height={Math.max(1, item.labelRect.height * S)}
              code={item.labelDraw}
              argNames={['g', 'info', 'data', 'view']}
              values={[item.option, { width: item.labelRect.width, height: item.labelRect.height }]}
              info={{
                data: item.option,
                option: item.option,
                checked: item.checked,
                disabled: item.disabled,
                index: item.index,
                rect: { x: 0, y: 0, width: item.labelRect.width, height: item.labelRect.height },
                style: { color: item.labelColor, font: item.labelFont },
              }}
              defaultDraw={(ctx) => {
                ctx.save()
                ctx.font = `${item.labelFont.fontStyle === 'italic' ? 'italic ' : ''}${item.labelFont.fontWeight === 'bold' ? 'bold ' : ''}${item.labelFont.fontSize * S}px ${item.labelFont.fontFamily}`
                ctx.fillStyle = item.labelColor
                ctx.textBaseline = 'middle'
                ctx.fillText(richText || item.label, 0, item.labelRect.height * S * 0.5)
                ctx.restore()
              }}
            />
          ) : null
          return (
            <button
              key={`${item.option.name}-${item.index}`}
              type="button"
              disabled={item.disabled}
              onMouseEnter={(event) => {
                setHoveredIndex(item.index)
                updateTooltip(item, event)
              }}
              onMouseLeave={() => {
                setHoveredIndex(null)
                setTooltip(null)
              }}
              onClick={(event) => toggleItem(item, event)}
              title={!config.toolTipEnabled && item.option.toolTip ? item.option.toolTip : undefined}
              style={{
                position: 'absolute',
                left: item.rect.x * S,
                top: item.rect.y * S,
                width: item.rect.width * S,
                height: item.rect.height * S,
                display: 'flex',
                flexDirection: direction,
                alignItems: 'center',
                justifyContent: 'center',
                gap: item.iconGap * S,
                paddingTop: padTop * S,
                paddingRight: padRight * S,
                paddingBottom: padBottom * S,
                paddingLeft: padLeft * S,
                boxSizing: 'border-box',
                margin: 0,
                border: 0,
                background: item.itemBackgroundImage ? `url("${item.itemBackgroundImage}") center / 100% 100% no-repeat` : 'transparent',
                backgroundImage: item.itemBackgroundImage ? `url("${item.itemBackgroundImage}")` : undefined,
                backgroundSize: '100% 100%',
                backgroundColor: 'transparent',
                color: item.labelColor,
                cursor: item.disabled
                  ? config.disabledStyle.cursor
                  : item.checked
                    ? config.selectStyle.cursor || 'pointer'
                    : hoveredIndex === item.index
                      ? config.hoverStyle.cursor || 'pointer'
                      : 'pointer',
                opacity: 1,
                pointerEvents: 'auto',
                outline: 'none',
              }}
            >
              {renderIcon(item, S, defaultIcon, defaultDraw)}
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexDirection: item.orientation === 'right' ? 'row-reverse' : 'row',
                  gap: item.optionIconGap * S,
                  minWidth: 0,
                  maxWidth: '100%',
                  pointerEvents: 'none',
                }}
              >
                {renderOptionIcon(item, S)}
                {labelCanvas ?? (
                  <span
                    style={{
                      fontFamily: item.labelFont.fontFamily,
                      fontSize: item.labelFont.fontSize * S,
                      fontWeight: item.labelFont.fontWeight === 'bold' ? 700 : 400,
                      fontStyle: item.labelFont.fontStyle,
                      color: item.labelColor,
                      lineHeight: 1.25,
                      whiteSpace: item.orientation === 'top' || item.orientation === 'bottom' ? 'pre' : 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'clip',
                      pointerEvents: 'none',
                    }}
                  >
                    {renderCheckboxRichLabel(item.label, config.labelStyle.rich, S)}
                  </span>
                )}
              </span>
            </button>
          )
        })}
        {tooltip ? (
          <div
            style={{
              position: 'absolute',
              left: tooltip.x,
              top: tooltip.y,
              width: tooltip.width,
              height: tooltip.height,
              background: tooltip.background,
              color: tooltip.color,
              borderRadius: 4,
              padding: 6,
              boxSizing: 'border-box',
              fontSize: 12,
              lineHeight: 1.3,
              zIndex: 20,
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              whiteSpace: 'pre-wrap',
              boxShadow: '0 4px 16px rgba(0,0,0,0.35)',
            }}
          >
            {tooltipImage ? (
              tooltipImage ? (
                <img src={tooltip.image} alt="" style={{ width: Math.min(32, Math.max(12, tooltip.height - 8)), height: Math.min(32, Math.max(12, tooltip.height - 8)), objectFit: 'contain', flexShrink: 0 }} />
              ) : (
                <img src={tooltip.image} alt="" style={{ width: 20, height: 20, objectFit: 'contain', flexShrink: 0 }} />
              )
            ) : null}
            <span>{tooltip.text}</span>
          </div>
        ) : null}
      </div>
    </div>
  )
}
