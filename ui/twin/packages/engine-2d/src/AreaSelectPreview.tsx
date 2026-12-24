import type { Node2D, NodeEventTrigger } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { areaTransitionCss, getAreaOptions, resolveAreaSelectVisual, type AreaOption } from './areaSelectStyle'
import { runNodeComponentEvent } from './component-event'
import { paintToBackgroundStyle, paintToCss } from './GradientColorPicker'
import {
  emitDropdownEvent,
  getDropdownOptionData,
  normalizeDropdownSpacing,
  resolveDropdownProperties,
  resolveDropdownRows,
  resolveDropdownTransitionCss,
} from './dropdownRuntime'
import { parseSelectFont } from './selectStyle'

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
  const [rect, setRect] = useState<{ left: number; top?: number; bottom?: number; width: number; direction: 'top' | 'bottom' } | null>(null)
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
  const dd = useMemo(() => resolveDropdownProperties(wc.dropdownProperties), [wc.dropdownProperties])
  const view = useMemo(() => ({ width: node.width, height: node.height }), [node.width, node.height])
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((o) => o.label.toLowerCase().includes(q) || o.value.toLowerCase().includes(q))
  }, [options, query])
  const menuRows = useMemo(
    () =>
      resolveDropdownRows({
        options: filtered as unknown as Record<string, any>[],
        dd,
        view,
        selectedValue,
        isSelected: (option) =>
          String(option.value ?? option.label ?? '') === selectedValue ||
          String(option.label ?? '') === selectedValue,
        tag: 'area-select',
      }).filter((row) => row.visible),
    [filtered, dd, view, selectedValue],
  )

  const chooseOption = (
    opt: { label: string; value: string; icon?: string } | undefined,
    row?: { disabled: boolean; selectable: boolean; data: Record<string, any>; index: number },
  ) => {
    if (!opt || !sv.selectable || row?.disabled || row?.selectable === false) return
    const changed = opt.value !== selectedValue
    const dataApi = row?.data ?? getDropdownOptionData(opt as Record<string, any>, 0)
    emitDropdownEvent(
      dd,
      {
        kind: 'clickData',
        type: 'clickData',
        data: dataApi,
        rowData: dataApi,
        value: opt.value,
        label: opt.label,
        index: row?.index ?? 0,
        selected: true,
      },
      dataApi,
      view,
      'area-select',
    )
    onUpdateNode?.(node.id, { selectedOption: opt.value })
    runNodeComponentEvent(
      node,
      { kind: 'clickData', type: 'clickData', data: dataApi, rowData: dataApi, value: opt.value, label: opt.label, index: row?.index ?? 0 },
      view as unknown as Record<string, unknown>,
    )
    if (changed) {
      onEvent?.('valueChange')
      runNodeComponentEvent(
        node,
        { kind: 'change', type: 'change', oldValue: selectedValue, newValue: opt.value, value: opt.value, data: dataApi },
        view as unknown as Record<string, unknown>,
      )
    }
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
    const boxW = Number(dd['box.width']) > 0 ? px(Number(dd['box.width'])) : r.width
    const align = dd['box.align'] === 'center' ? 'center' : dd['box.align'] === 'right' ? 'right' : 'left'
    const left = align === 'center' ? r.left + (r.width - boxW) / 2 : align === 'right' ? r.right - boxW : r.left
    const gap = px(Number(dd['box.gap'] ?? dd['box.popupGap']) || 2)
    const direction = dd['box.popupDirection'] === 'top' ? 'top' : 'bottom'
    setRect({
      left,
      top: direction === 'bottom' ? r.bottom + gap : undefined,
      bottom: direction === 'top' ? window.innerHeight - r.top + gap : undefined,
      width: boxW,
      direction,
    })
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
      if (dd.clearWhenHitBlank && sv.selectable && !sv.disabled && !sv.readonly && selectedValue.trim()) {
        const dataApi = getDropdownOptionData({ label: '', value: '' }, -1)
        emitDropdownEvent(
          dd,
          { kind: 'clear', type: 'clear', value: '', data: dataApi },
          dataApi,
          view,
          'area-select',
        )
        onUpdateNode?.(node.id, { selectedOption: '' })
        onEvent?.('valueChange')
      }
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
  const hasAreaPatternBorder = sv.borderWidth > 0 && Boolean(sv.borderDash && sv.borderDash.length > 0)
  if (sv.borderWidth > 0) {
    rootStyle.borderColor = hasAreaPatternBorder ? 'transparent' : sv.borderColor
    rootStyle.borderWidth = px(sv.borderWidth)
    rootStyle.borderStyle = hasAreaPatternBorder ? 'solid' : 'solid'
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

  const ddFont = parseSelectFont(dd.labelStyle.font, 14)
  const ddLabelColor = dd.labelStyle.color || '#5bb5f9'
  const ddRowPadding = normalizeDropdownSpacing(dd.rowPadding)
  const ddTransitionCss = resolveDropdownTransitionCss(dd.transition, S)
  const ddBorderStyle = dd.borderStyle && typeof dd.borderStyle === 'object' && !Array.isArray(dd.borderStyle) ? dd.borderStyle : {}
  const menuBorderWidth = Number(ddBorderStyle.width) > 0 ? Number(ddBorderStyle.width) : Number(dd['box.borderWidth']) || 0
  const menuBorderColor = Number(ddBorderStyle.width) > 0 ? ddBorderStyle.color : dd['box.borderColor']
  const menuBorderDash = Array.isArray(ddBorderStyle.pattern) && ddBorderStyle.pattern.length > 0 ? 'dashed' : 'solid'
  const panelStyle: CSSProperties = {
    ...paintToBackgroundStyle(dd['box.background'], '#0b1b33'),
    backgroundImage: isUrl(String(dd.image ?? '')) ? `url("${dd.image}")` : undefined,
    backgroundSize: isUrl(String(dd.image ?? '')) ? 'cover' : undefined,
    backgroundPosition: isUrl(String(dd.image ?? '')) ? 'center' : undefined,
    position: 'fixed',
    left: rect?.left ?? 0,
    top: rect?.direction === 'top' ? 'auto' : (rect?.top ?? 0),
    bottom: rect?.direction === 'top' ? rect.bottom : 'auto',
    width: rect?.width ?? node.width * S,
    minHeight: Number(dd['box.minHeight']) > 0 ? px(Number(dd['box.minHeight'])) : undefined,
    maxHeight: Number(dd['box.maxHeight']) > 0 ? px(Number(dd['box.maxHeight'])) : px(320),
    zIndex: 100000,
    border: `${px(menuBorderWidth)}px ${menuBorderDash} ${paintToCss(menuBorderColor, '#ffffff')}`,
    borderRadius: px(Number(ddBorderStyle.cornerRadius) > 0 ? Number(ddBorderStyle.cornerRadius) : Number(dd['box.cornerRadius']) || 0),
    boxShadow: dd['box.shadow']
      ? `${px(Number(dd['box.shadowOffsetX']) || 0)}px ${px(Number(dd['box.shadowOffsetY']) || 4)}px ${px(Number(dd['box.shadowBlur']) || 12)}px ${paintToCss(dd['box.shadowColor'], 'rgba(9,18,41,0.8)')}`
      : undefined,
    boxSizing: 'border-box',
    overflowY: dd.scrollbarStyle?.scrollable === false ? 'hidden' : 'auto',
    scrollbarColor: `${paintToCss(dd.scrollbarStyle?.scrollbarColor, 'rgba(91,181,249,0.2)')} transparent`,
    scrollbarWidth: Number(dd.scrollbarStyle?.scrollbarWidth) <= 4 ? 'thin' : 'auto',
    color: paintToCss(ddLabelColor, '#5bb5f9'),
    fontFamily: ddFont.fontFamily,
    fontSize: px(ddFont.fontSize),
    pointerEvents: 'auto',
    transition: ddTransitionCss,
  }

  const panel = open ? (
    <div data-area-select-panel style={panelStyle} onMouseDown={(e) => e.stopPropagation()}>
      {sv.searchable ? (
        <div style={{ padding: px(6), borderBottom: `1px solid ${paintToCss(dd['box.borderColor'], '#5bb5f9')}` }}>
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
              border: `${px(1)}px solid ${paintToCss(dd['box.borderColor'], '#5bb5f9')}`,
              borderRadius: px(3),
              padding: `0 ${px(6)}px`,
              outline: 'none',
              background: 'rgba(15,23,42,0.7)',
              color: paintToCss(ddLabelColor, '#5bb5f9'),
              fontSize: px(ddFont.fontSize),
              fontFamily: ddFont.fontFamily,
            }}
          />
        </div>
      ) : null}
      {menuRows.length === 0 ? (
        <div style={{ padding: px(12), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: px(6), minHeight: px(48), color: paintToCss(ddLabelColor, '#5bb5f9') }}>
          {dd.emptyStyle?.image && isUrl(String(dd.emptyStyle.image)) ? (
            <img src={String(dd.emptyStyle.image)} alt="" draggable={false} style={{ maxWidth: px(Number(dd.emptyStyle.width) || 130), maxHeight: px(Number(dd.emptyStyle.height) || 135), opacity: 0.85 }} />
          ) : null}
          {dd.emptyStyle?.label ? (
            <span>{String(dd.emptyStyle.label)}</span>
          ) : !dd.emptyStyle?.image || !isUrl(String(dd.emptyStyle.image)) ? (
            <span>{sv.dropdownEmptyText}</span>
          ) : null}
        </div>
      ) : (
        menuRows.map((row, idx) => {
          const opt = row.option as unknown as AreaOption & Record<string, any>
          const token = opt.value || opt.label
          const selected = row.info.selected === true
          const hoveredOpt = hoverIdx === options.indexOf(opt)
          const isDisabled = sv.disabled || row.disabled
          if (opt.type === 'title' || opt.isTitle) {
            return (
              <div key={`title-${token}-${idx}`} style={{ height: px(Number(dd.titleStyle?.rowHeight) || 40), display: 'flex', alignItems: 'center', paddingLeft: px(Number(dd.titleStyle?.indent) || 0), ...paintToBackgroundStyle(dd.titleStyle?.background, 'transparent'), color: paintToCss(dd.titleStyle?.color, ddLabelColor), fontFamily: parseSelectFont(dd.titleStyle?.font, 14).fontFamily, fontSize: px(parseSelectFont(dd.titleStyle?.font, 14).fontSize), fontWeight: parseSelectFont(dd.titleStyle?.font, 14).fontWeight === 'bold' ? 700 : 400, fontStyle: parseSelectFont(dd.titleStyle?.font, 14).fontStyle, boxSizing: 'border-box' }}>
                {opt.label || opt.value}
              </div>
            )
          }
          if (opt.type === 'separator' || opt.separator) {
            return <div key={`sep-${token}-${idx}`} style={{ height: px(Math.max(1, Number(dd.separatorStyle?.width) || 1)), margin: `${px(ddRowPadding[0] + 8)}px ${px(ddRowPadding[1] + 20)}px`, background: paintToCss(dd.separatorStyle?.color, 'rgba(145,175,255,0.3)') }} />
          }
          const pattern = Array.isArray(dd.rowBackgroundPattern) ? dd.rowBackgroundPattern.map((v: unknown) => String(v ?? '')).filter(Boolean) : []
          let background = pattern.length > 0 ? pattern[idx % pattern.length] : 'transparent'
          if (selected && dd.selectStyle.background) background = dd.selectStyle.background
          else if (hoveredOpt && dd.hoverStyle.background) background = dd.hoverStyle.background
          if (isDisabled && dd.disabledStyle.background) background = dd.disabledStyle.background
          if (row.background) background = row.background
          const color = row.labelColor
            ? row.labelColor
            : isDisabled
              ? dd.disabledStyle.labelColor || ddLabelColor
              : selected
                ? dd.selectStyle.labelColor || ddLabelColor
                : hoveredOpt
                  ? dd.hoverStyle.labelColor || ddLabelColor
                  : ddLabelColor
          const backgroundImage = isDisabled
            ? dd.disabledStyle.backgroundImage || dd.rowBackgroundImage
            : selected
              ? dd.selectStyle.backgroundImage || dd.rowBackgroundImage
              : hoveredOpt
                ? dd.hoverStyle.backgroundImage || dd.rowBackgroundImage
                : dd.rowBackgroundImage
          const rowLine = dd.rowLineStyle && typeof dd.rowLineStyle === 'object' ? dd.rowLineStyle : {}
          const rowLineWidth = Math.max(0, Number(rowLine.width) || 0)
          const separatorWidth = Math.max(0, Number(dd.separatorStyle?.width) || 0)
          const bottomWidth = rowLineWidth > 0 ? rowLineWidth : separatorWidth
          const bottomColor = rowLineWidth > 0 ? rowLine.color : dd.separatorStyle?.color
          const bottomPattern = rowLineWidth > 0 && Array.isArray(rowLine.pattern) && rowLine.pattern.length > 0
          const iconStyle = dd.iconStyle || {}
          const iconRaw = opt.icon || iconStyle.icon || dd.rowIcon
          const iconW = px(Number(iconStyle.width) || 12)
          const iconH = px(Number(iconStyle.height) || 12)
          const iconGap = px(Number(iconStyle.rightGap) || 6)
          const iconOffsetX = px(Number(iconStyle.offsetX) || 0)
          const iconOffsetY = px(Number(iconStyle.offsetY) || 0)
          const checkStyle = dd.checkIconStyle || {}
          const checkW = px(Number(checkStyle.width) || 15)
          const checkH = px(Number(checkStyle.height) || 15)
          const checkGap = px(Number(checkStyle.rightGap) || 6)
          const checkOffsetX = px(Number(checkStyle.offsetX) || 0)
          const checkOffsetY = px(Number(checkStyle.offsetY) || 0)
          const checkRaw = selected ? checkStyle.checkIcon : checkStyle.uncheckIcon
          const checkBuiltin = checkRaw === 'drawing.check' || checkRaw === 'drawing.uncheck' || !checkRaw
          const badgeStyle = dd.badgeStyle && typeof dd.badgeStyle === 'object' ? dd.badgeStyle : {}
          const badgeW = Number(badgeStyle.width) || 16
          const badgeH = Number(badgeStyle.height) || 16
          const badgeGap = Number(badgeStyle.gap) || 0
          const badgeRightGap = Number(badgeStyle.rightGap) || 0
          const badgeFloat = Boolean(badgeStyle.float)
          const badgeColor = String(badgeStyle.color || color)
          return (
            <div
              key={`${token}-${idx}`}
              data-area-select-row="true"
              onMouseEnter={() => {
                if (isDisabled) return
                setHoverIdx(options.indexOf(opt))
                emitDropdownEvent(dd, { kind: 'enterData', type: 'enterData', data: row.data, rowData: row.data, value: token, index: idx }, row.data, view, 'area-select')
              }}
              onMouseLeave={() => {
                setHoverIdx(-1)
                emitDropdownEvent(dd, { kind: 'leaveData', type: 'leaveData', data: row.data, rowData: row.data, value: token, index: idx }, row.data, view, 'area-select')
              }}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => chooseOption(opt, row)}
              style={{
                height: px(row.rowHeight),
                padding: `${px(ddRowPadding[0])}px ${px(ddRowPadding[1])}px ${px(ddRowPadding[2])}px ${px(ddRowPadding[3])}px`,
                display: 'flex',
                alignItems: 'center',
                boxSizing: 'border-box',
                ...paintToBackgroundStyle(background, 'transparent'),
                backgroundImage: backgroundImage ? `url("${backgroundImage}")` : undefined,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                color: paintToCss(color, '#ffffff'),
                fontFamily: ddFont.fontFamily,
                fontSize: px(ddFont.fontSize),
                fontWeight: ddFont.fontWeight === 'bold' ? 700 : 400,
                fontStyle: ddFont.fontStyle,
                cursor: isDisabled ? dd.disabledStyle.cursor || 'not-allowed' : row.selectable ? 'pointer' : 'default',
                borderBottom: bottomWidth > 0 ? `${px(bottomWidth)}px ${bottomPattern ? 'dashed' : 'solid'} ${paintToCss(bottomColor, 'rgba(145,175,255,0.3)')}` : 'none',
                whiteSpace: dd.labelStyle.overflow === 'break' ? 'normal' : 'nowrap',
                overflow: 'hidden',
                textOverflow: dd.labelStyle.overflow === 'ellipsis' ? 'ellipsis' : 'clip',
                transition: ddTransitionCss,
              }}
            >
              {dd.checkMode ? (
                <span style={{ width: checkW, height: checkH, marginRight: checkGap, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', transform: `translate(${checkOffsetX}px, ${checkOffsetY}px)`, color: paintToCss(selected ? dd.selectStyle.labelColor || ddLabelColor : ddLabelColor, '#5bb5f9'), fontSize: Math.max(8, Math.min(checkW, checkH) * 0.85), lineHeight: 1 }}>
                  {checkBuiltin ? (selected ? '✓' : '') : isUrl(String(checkRaw)) ? <img src={String(checkRaw)} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : String(checkRaw)}
                </span>
              ) : null}
              {iconRaw ? (
                <span style={{ width: iconW, height: iconH, marginRight: iconGap, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', transform: `translate(${iconOffsetX}px, ${iconOffsetY}px)`, color: paintToCss(color, '#ffffff'), fontSize: Math.max(8, Math.min(iconW, iconH) * 0.85), lineHeight: 1 }}>
                  {isUrl(String(iconRaw)) ? <img src={String(iconRaw)} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : String(iconRaw)}
                </span>
              ) : null}
              <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: dd.labelStyle.overflow === 'ellipsis' ? 'ellipsis' : 'clip', whiteSpace: dd.labelStyle.overflow === 'break' ? 'normal' : 'nowrap', textAlign: dd.labelStyle.align || 'left' }}>
                {opt.label || opt.value}
              </span>
              {row.badges.map((badge, badgeIndex) => {
                const badgeRecord = typeof badge === 'string' ? { label: badge } : badge
                const badgeLabel = badgeRecord.label ?? badgeRecord.text ?? badgeRecord.value ?? ''
                const badgeItemColor = badgeRecord.color ?? badgeColor
                return (
                  <span key={`badge-${badgeIndex}`} style={{ minWidth: badgeW, height: badgeH, padding: `0 ${badgeW > badgeH ? 4 : 0}px`, marginLeft: badgeFloat && badgeIndex === 0 ? 'auto' : badgeGap, marginRight: badgeIndex === row.badges.length - 1 ? badgeRightGap : 0, boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', borderRadius: Math.min(badgeW, badgeH) / 2, border: `1px solid ${paintToCss(badgeItemColor, color)}`, color: paintToCss(badgeItemColor, color), fontSize: Math.max(8, Math.min(badgeW, badgeH) * 0.6), lineHeight: 1, flexShrink: 0 }}>
                    {badgeRecord.icon && isUrl(String(badgeRecord.icon)) ? <img src={String(badgeRecord.icon)} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : badgeLabel}
                  </span>
                )
              })}
            </div>
          )
        })
      )}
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
        {hasAreaPatternBorder ? (
          <svg
            viewBox={`0 0 ${Math.max(1, node.width)} ${Math.max(1, node.height)}`}
            preserveAspectRatio="none"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', overflow: 'visible' }}
          >
            {sv.borderSimpleMode ? (
              <line
                x1={0}
                y1={Math.max(0, node.height - sv.borderWidth / 2)}
                x2={node.width}
                y2={Math.max(0, node.height - sv.borderWidth / 2)}
                stroke={sv.borderColor}
                strokeWidth={sv.borderWidth}
                strokeDasharray={sv.borderDash?.join(' ')}
                strokeDashoffset={sv.borderDashOffset}
                strokeLinecap={sv.borderCap}
              />
            ) : (
              <rect
                x={sv.borderWidth / 2}
                y={sv.borderWidth / 2}
                width={Math.max(0, node.width - sv.borderWidth)}
                height={Math.max(0, node.height - sv.borderWidth)}
                rx={sv.cornerRadius}
                ry={sv.cornerRadius}
                fill="none"
                stroke={sv.borderColor}
                strokeWidth={sv.borderWidth}
                strokeDasharray={sv.borderDash?.join(' ')}
                strokeDashoffset={sv.borderDashOffset}
                strokeLinecap={sv.borderCap}
                strokeLinejoin={sv.borderJoin}
              />
            )}
          </svg>
        ) : null}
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
              if (selectedValue) {
                onEvent?.('valueChange')
                runNodeComponentEvent(
                  node,
                  { kind: 'change', type: 'clear', oldValue: selectedValue, newValue: '', value: '' },
                  view as unknown as Record<string, unknown>,
                )
              }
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
