import type { Node2D, NodeEventTrigger } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { areaTransitionCss, getAreaOptions, resolveAreaSelectVisual } from './areaSelectStyle'

function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:)/i.test(raw.trim())
}

export function AreaSelectPreview({
  node,
  scale,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  scale: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger) => void
}) {
  const [hovered, setHovered] = useState(false)
  const [open, setOpen] = useState(false)
  const [hoverIdx, setHoverIdx] = useState(-1)
  const [query, setQuery] = useState('')
  const [rect, setRect] = useState<{ left: number; top: number; width: number } | null>(null)
  const [boxRect, setBoxRect] = useState<{ left: number; top: number; width: number; height: number } | null>(null)
  const [popoverVisible, setPopoverVisible] = useState(false)
  const hideTimerRef = useRef<number | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const wc = node.widgetConfig ?? {}
  const S = scale || 1
  const px = (v: number) => v * S
  const options = getAreaOptions(node)
  const sv = resolveAreaSelectVisual(node, options, { hovered, focused: open, open })
  const selectedValue = sv.value
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q))
  }, [options, query])

  const chooseOption = (opt: { label: string; value: string; icon?: string } | undefined) => {
    if (!opt || !sv.selectable) return
    const changed = opt.value !== selectedValue
    onUpdateNode?.(node.id, { selectedOption: opt.value })
    if (changed) onEvent?.('valueChange')
    setOpen(false)
    setQuery('')
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (sv.disabled || sv.readonly || !sv.selectable) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!open) setOpen(true)
      if (filtered.length === 0) return
      const currentInFiltered = filtered.findIndex((o) => options.indexOf(o) === hoverIdx)
      let nextIdx: number
      if (e.key === 'ArrowDown') {
        nextIdx = currentInFiltered < 0 ? 0 : (currentInFiltered + 1) % filtered.length
      } else {
        nextIdx = currentInFiltered <= 0 ? filtered.length - 1 : currentInFiltered - 1
      }
      setHoverIdx(options.indexOf(filtered[nextIdx]!))
      e.preventDefault()
      return
    }
    if (e.key === 'Enter') {
      if (!open || wc.enterEndable === false) return
      const hovered = filtered.find((o) => options.indexOf(o) === hoverIdx)
      const target = hovered ?? filtered[0]
      if (target) {
        chooseOption(target)
        e.preventDefault()
      }
      return
    }
    if (e.key === 'Escape') {
      if (wc.escCancelable === false) return
      if (popoverVisible) hidePopover(false)
      setOpen(false)
      setQuery('')
      e.preventDefault()
    }
  }

  const updateRect = () => {
    const el = rootRef.current
    if (!el) return
    const r = el.getBoundingClientRect()
    setRect({ left: r.left, top: r.bottom + px(2), width: r.width })
    setBoxRect({ left: r.left, top: r.top, width: r.width, height: r.height })
  }

  const showPopover = () => {
    if (!sv.popoverTrigger || !sv.popoverImage.trim() || sv.disabled) return
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
    updateRect()
    setPopoverVisible(true)
  }

  const hidePopover = (later = false) => {
    if (hideTimerRef.current) {
      window.clearTimeout(hideTimerRef.current)
      hideTimerRef.current = null
    }
    if (later && sv.popoverHideLater) {
      hideTimerRef.current = window.setTimeout(() => {
        setPopoverVisible(false)
        hideTimerRef.current = null
      }, 120)
      return
    }
    setPopoverVisible(false)
  }

  useEffect(() => {
    if (!popoverVisible || sv.popoverTrigger !== 'click') return
    const close = (e: MouseEvent) => {
      const target = e.target as Node | null
      if (rootRef.current && target && rootRef.current.contains(target)) return
      const pop = document.querySelector('[data-area-select-popover]')
      if (pop && target && pop.contains(target)) return
      hidePopover(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [popoverVisible, sv.popoverTrigger])

  useEffect(() => {
    if (!open) return
    updateRect()
    const close = (e: MouseEvent) => {
      const target = e.target as Node | null
      if (rootRef.current && target && rootRef.current.contains(target)) return
      const panel = document.querySelector('[data-area-select-panel]')
      if (panel && target && panel.contains(target)) return
      setOpen(false)
      setQuery('')
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  const showClear =
    sv.clearable &&
    Boolean(sv.clearIcon.trim()) &&
    !sv.showPlaceholder &&
    !sv.disabled &&
    !sv.readonly &&
    (!sv.clearShowWhenHover || hovered)
  const prefixIconRaw = sv.prefixIcon.trim()
  const dropdownIconRaw = sv.dropdownIcon.trim()
  const selectedIconRaw = sv.selectedIcon.trim()

  const rootStyle: CSSProperties = {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    background: sv.background,
    backgroundImage: sv.backgroundImage ? `url("${sv.backgroundImage}")` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    paddingTop: px(sv.paddingTop),
    paddingRight: px(sv.paddingRight),
    paddingBottom: px(sv.paddingBottom),
    paddingLeft: px(sv.paddingLeft),
    borderRadius: px(sv.cornerRadius),
    cursor: sv.disabled || sv.readonly ? 'not-allowed' : sv.cursor,
    overflow: 'hidden',
    color: sv.textColor,
    fontFamily: sv.fontFamily,
    fontSize: px(sv.fontSize),
    fontWeight: sv.fontWeight === 'bold' ? 700 : 400,
    fontStyle: sv.fontStyle,
    boxShadow: sv.warning ? undefined : undefined,
    transition: areaTransitionCss(sv),
  }
  if (sv.borderWidth > 0) {
    rootStyle.borderColor = sv.borderColor
    rootStyle.borderWidth = px(sv.borderWidth)
    rootStyle.borderStyle = sv.borderDash
      ? (sv.borderDash[0] ?? 6) <= 2
        ? 'dotted'
        : 'dashed'
      : 'solid'
  }
  if (node.shadowBlur || node.shadowOffsetX || node.shadowOffsetY) {
    rootStyle.boxShadow = `${px(node.shadowOffsetX ?? 0)}px ${px(node.shadowOffsetY ?? 0)}px ${px(node.shadowBlur ?? 0)}px ${node.shadowColor ?? 'rgba(0,0,0,0.3)'}`
  }

  const labelTextStyle: CSSProperties = {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: sv.textOverflow,
    whiteSpace: 'nowrap',
    textAlign: sv.textAlign,
    color: sv.showPlaceholder ? sv.placeholderColor : sv.textColor,
    textShadow:
      sv.textShadowBlur > 0 || sv.textShadowOffsetX !== 0 || sv.textShadowOffsetY !== 0
        ? `${px(sv.textShadowOffsetX)}px ${px(sv.textShadowOffsetY)}px ${px(sv.textShadowBlur)}px ${sv.textShadowColor}`
        : undefined,
    pointerEvents: 'none',
  }

  const renderPadIcon = (raw: string, w: number, h: number, color: string, size?: number) => {
    const trimmed = raw.trim()
    if (!trimmed) return null
    if (isUrl(trimmed)) {
      return (
        <img
          src={trimmed}
          alt=""
          draggable={false}
          style={{
            width: size ? px(size) : px(w),
            height: size ? px(size) : px(h),
            objectFit: 'contain',
            flexShrink: 0,
            pointerEvents: 'none',
          }}
        />
      )
    }
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: px(w),
          height: px(h),
          color,
          fontSize: px(size ?? Math.max(8, Math.min(w, h) * 0.82)),
          lineHeight: 1,
          flexShrink: 0,
          pointerEvents: 'none',
        }}
      >
        {trimmed}
      </span>
    )
  }

  const getPopoverPosition = () => {
    const r = boxRect
    if (!r) return { left: 0, top: 0 }
    const pw = px(sv.popoverWidth)
    const ph = px(sv.popoverHeight)
    const dist = px(sv.popoverDistance)
    const right = r.left + r.width
    const bottom = r.top + r.height
    switch (sv.popoverPlacement) {
      case 'topLeft':
        return { left: r.left, top: r.top - ph - dist }
      case 'top':
        return { left: r.left + (r.width - pw) / 2, top: r.top - ph - dist }
      case 'topRight':
        return { left: right - pw, top: r.top - ph - dist }
      case 'rightTop':
        return { left: right + dist, top: r.top }
      case 'right':
        return { left: right + dist, top: r.top + (r.height - ph) / 2 }
      case 'rightBottom':
        return { left: right + dist, top: bottom - ph }
      case 'bottomRight':
        return { left: right - pw, top: bottom + dist }
      case 'bottom':
        return { left: r.left + (r.width - pw) / 2, top: bottom + dist }
      case 'bottomLeft':
        return { left: r.left, top: bottom + dist }
      case 'leftBottom':
        return { left: r.left - pw - dist, top: bottom - ph }
      case 'left':
        return { left: r.left - pw - dist, top: r.top + (r.height - ph) / 2 }
      case 'leftTop':
        return { left: r.left - pw - dist, top: r.top }
      default:
        return { left: r.left + (r.width - pw) / 2, top: r.top - ph - dist }
    }
  }
  const popoverPos = getPopoverPosition()

  const panelStyle: CSSProperties = {
    position: 'fixed',
    left: rect?.left ?? 0,
    top: rect?.top ?? 0,
    width: rect?.width ?? node.width * S,
    zIndex: 100000,
    background: sv.dropdownBgColor,
    border: sv.dropdownBorderWidth > 0 ? `${px(sv.dropdownBorderWidth)}px solid ${sv.dropdownBorderColor}` : 'none',
    borderRadius: px(sv.dropdownCornerRadius),
    boxShadow:
      sv.dropdownShadowBlur > 0 || sv.dropdownShadowOffsetX !== 0 || sv.dropdownShadowOffsetY !== 0
        ? `${px(sv.dropdownShadowOffsetX)}px ${px(sv.dropdownShadowOffsetY)}px ${px(sv.dropdownShadowBlur)}px ${sv.dropdownShadowColor}`
        : undefined,
    boxSizing: 'border-box',
    overflow: 'hidden',
    pointerEvents: 'auto',
  }

  const panel = open ? (
    <div data-area-select-panel style={panelStyle} onMouseDown={(e) => e.stopPropagation()}>
      {sv.searchable ? (
        <div style={{ padding: px(6), borderBottom: `${px(1)}px solid ${sv.dropdownBorderColor}` }}>
          <input
            autoFocus
            value={query}
            maxLength={wc.maxLength}
            placeholder={sv.dropdownSearchPlaceholder}
            onFocus={(e) => {
              if (wc.selectTextOnFocus !== false) e.currentTarget.select()
            }}
            onChange={(e) => setQuery(e.target.value)}
            style={{
              width: '100%',
              boxSizing: 'border-box',
              height: px(28),
              border: `${px(1)}px solid ${sv.dropdownBorderColor}`,
              borderRadius: px(3),
              padding: `0 ${px(6)}px`,
              outline: 'none',
              background: sv.dropdownBgColor,
              color: sv.dropdownTextColor,
              fontSize: px(sv.dropdownFontSize),
              fontFamily: sv.dropdownFontFamily,
            }}
          />
        </div>
      ) : null}
      <div style={{ maxHeight: px(sv.dropdownRowHeight * 6), overflowY: 'auto' }}>
        {filtered.length === 0 ? (
          <div
            style={{
              height: px(sv.dropdownRowHeight),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: sv.dropdownDisabledTextColor,
              fontSize: px(sv.dropdownFontSize),
              fontFamily: sv.dropdownFontFamily,
            }}
          >
            {sv.dropdownEmptyText}
          </div>
        ) : (
          filtered.map((opt) => {
            const selected = opt.value === selectedValue
            const hoveredOpt = options.indexOf(opt) === hoverIdx
            const bg = selected ? sv.dropdownSelectBgColor : hoveredOpt ? sv.dropdownHoverBgColor : 'transparent'
            const color = selected ? sv.dropdownSelectTextColor : hoveredOpt ? sv.dropdownHoverTextColor : sv.dropdownTextColor
            const icon = opt.icon
            return (
              <div
                key={opt.value}
                onMouseEnter={() => setHoverIdx(options.indexOf(opt))}
                onMouseLeave={() => setHoverIdx(-1)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => chooseOption(opt)}
                style={{
                  height: px(sv.dropdownRowHeight),
                  paddingLeft: px(sv.dropdownRowPaddingLeft),
                  paddingRight: px(sv.dropdownRowPaddingRight),
                  display: 'flex',
                  alignItems: 'center',
                  gap: px(6),
                  background: bg,
                  color,
                  fontSize: px(sv.dropdownFontSize),
                  fontFamily: sv.dropdownFontFamily,
                  fontWeight: sv.dropdownTextBold ? 700 : 400,
                  fontStyle: sv.dropdownTextItalic ? 'italic' : 'normal',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {icon ? renderPadIcon(icon, sv.dropdownIconSize, sv.dropdownIconSize, color, sv.dropdownIconSize) : null}
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{opt.label}</span>
              </div>
            )
          })
        )}
      </div>
    </div>
  ) : null

  const popover =
    popoverVisible && sv.popoverImage.trim() ? (
      <div
        data-area-select-popover
        onMouseEnter={() => {
          if (sv.popoverTrigger === 'hover' && hideTimerRef.current) {
            window.clearTimeout(hideTimerRef.current)
            hideTimerRef.current = null
          }
        }}
        onMouseLeave={() => {
          if (sv.popoverTrigger === 'hover') hidePopover(true)
        }}
        style={{
          position: 'fixed',
          left: popoverPos.left,
          top: popoverPos.top,
          width: px(sv.popoverWidth),
          height: px(sv.popoverHeight),
          zIndex: 100001,
          pointerEvents: 'auto',
          overflow: 'hidden',
          borderRadius: px(4),
          backgroundColor: '#ffffff',
          boxShadow: `0 ${px(4)}px ${px(12)}px rgba(15,23,42,0.25)`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {isUrl(sv.popoverImage) ? (
          <img src={sv.popoverImage} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'cover', pointerEvents: 'none' }} />
        ) : (
          <span style={{ color: sv.popoverImage ? '#606266' : '#94a3b8', fontSize: px(12), pointerEvents: 'none' }}>{sv.popoverImage}</span>
        )}
      </div>
    ) : null

  return (
    <>
      <div
        ref={rootRef}
        tabIndex={sv.disabled ? undefined : 0}
        style={{ ...rootStyle, outline: 'none' }}
        onMouseEnter={() => {
          setHovered(true)
          if (sv.popoverTrigger === 'hover') showPopover()
        }}
        onMouseLeave={() => {
          setHovered(false)
          if (sv.popoverTrigger === 'hover') hidePopover(true)
        }}
        onKeyDown={handleKeyDown}
        onFocus={() => {
          if (sv.popoverTrigger === 'focus') showPopover()
        }}
        onBlur={() => {
          if (sv.popoverTrigger === 'focus') hidePopover(false)
        }}
        onClick={() => {
          if (sv.disabled || sv.readonly || !sv.selectable) return
          if (sv.popoverTrigger === 'click') {
            if (popoverVisible) hidePopover(false)
            else showPopover()
          }
          setHoverIdx(-1)
          setOpen((v) => !v)
        }}
      >
        {sv.prefixText ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              height: '100%',
              color: sv.prefixColor,
              fontFamily: sv.prefixFontFamily,
              fontSize: px(sv.prefixFontSize),
              fontWeight: sv.prefixFontWeight === 'bold' ? 700 : 400,
              fontStyle: sv.prefixFontStyle,
              background: sv.prefixTextBgColor && sv.prefixTextBgColor !== 'transparent' ? sv.prefixTextBgColor : undefined,
              paddingLeft: px(sv.prefixTextLeftGap),
              paddingRight: px(sv.prefixTextRightGap),
              whiteSpace: 'nowrap',
              flexShrink: 0,
              pointerEvents: 'none',
            }}
          >
            {sv.prefixText}
          </span>
        ) : null}
        {prefixIconRaw ? (
          <span style={{ marginLeft: px(sv.prefixIconLeftGap), marginRight: px(sv.prefixIconRightGap), display: 'inline-flex' }}>
            {renderPadIcon(prefixIconRaw, sv.prefixIconWidth, sv.prefixIconHeight, sv.prefixColor)}
          </span>
        ) : null}
        {selectedIconRaw ? (
          <span
            style={{
              marginLeft: px(sv.selectedIconOffsetX),
              marginTop: px(sv.selectedIconOffsetY),
              marginRight: px(sv.iconLabelGap),
              display: 'inline-flex',
            }}
          >
            {renderPadIcon(selectedIconRaw, sv.selectedIconWidth, sv.selectedIconHeight, sv.textColor)}
          </span>
        ) : null}
        <span style={labelTextStyle}>{sv.showPlaceholder ? sv.placeholder : sv.displayText}</span>
        {showClear ? (
          <button
            type="button"
            style={{
              width: px(sv.clearWidth),
              height: px(sv.clearHeight),
              marginLeft: px(sv.clearRightGap),
              padding: 0,
              border: 'none',
              background: 'transparent',
              cursor: sv.clearCursor,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              pointerEvents: 'auto',
            }}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation()
              if (!sv.selectable) return
              if (selectedValue) onEvent?.('valueChange')
              onUpdateNode?.(node.id, { selectedOption: '' })
            }}
          >
            {isUrl(sv.clearIcon) ? (
              <img src={sv.clearIcon} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
            ) : (
              <span style={{ color: sv.clearColor, fontSize: px(Math.max(8, Math.min(sv.clearWidth, sv.clearHeight) * 0.88)), fontWeight: 700, lineHeight: 1 }}>
                {sv.clearIcon}
              </span>
            )}
          </button>
        ) : null}
        <span
          style={{
            width: px(sv.dropdownIconWidth),
            height: px(sv.dropdownIconHeight),
            marginLeft: px(sv.dropdownIconRightGap),
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: sv.dropdownIconCursor,
            flexShrink: 0,
            pointerEvents: 'none',
          }}
        >
          {dropdownIconRaw ? (
            renderPadIcon(dropdownIconRaw, sv.dropdownIconWidth, sv.dropdownIconHeight, sv.dropdownIconColor)
          ) : (
            <svg width={px(sv.dropdownIconWidth)} height={px(sv.dropdownIconHeight)} viewBox="0 0 12 12" fill="none" aria-hidden="true">
              <path d="M2.5 4.4L6 7.9l3.5-3.5" stroke={sv.dropdownIconColor} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </span>
      </div>
      {panel}
      {popover}
    </>
  )
}
