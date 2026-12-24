import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import {
  emitDropdownEvent,
  getDropdownOptionData,
  normalizeDropdownSpacing,
  resolveDropdownProperties,
  resolveDropdownRows,
  resolveDropdownTransitionCss,
  type DropdownResolvedRow,
} from './dropdownRuntime'
import { paintToBackgroundStyle, paintToCss } from './GradientColorPicker'
import { parseSelectFont } from './selectStyle'
import {
  DEFAULT_TEMPLATE_SELECT_CLEAR_ICON,
  DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON,
  DEFAULT_TEMPLATE_SELECT_DROPDOWN_PROPERTIES,
  getTemplateSelectOptions,
  optionMatchesTemplateToken,
  resolveTemplateSelectTransition,
  resolveTemplateSelectVisual,
  runTemplateSelectHandleEvent,
  type TemplateSelectOption,
} from './templateSelectStyle'

function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:)/i.test(raw.trim())
}

export function TemplateSelect2DPreview({
  node,
  scale = 1,
  onUpdateNode,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
}) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [open, setOpen] = useState(false)
  const [rowHovered, setRowHovered] = useState<number | null>(null)
  const [menuHover, setMenuHover] = useState(false)
  const [popoverKeepOpen, setPopoverKeepOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const labelRef = useRef<HTMLSpanElement | null>(null)
  const popoverTimerRef = useRef<number | null>(null)
  const rowHoveredRef = useRef<number | null>(null)
  rowHoveredRef.current = rowHovered
  const wc = node.widgetConfig ?? {}
  const sv = resolveTemplateSelectVisual(node, { hovered, focused, editing: open })
  const readonly = Boolean(wc.readonly)
  const editable = !sv.disabled && !readonly
  const S = scale || 1
  const px = (value: number) => value * S
  const options = getTemplateSelectOptions(node)
  const dd = useMemo(
    () => resolveDropdownProperties(wc.dropdownProperties, DEFAULT_TEMPLATE_SELECT_DROPDOWN_PROPERTIES),
    [wc.dropdownProperties],
  )
  const view = useMemo(() => ({ width: node.width, height: node.height }), [node.width, node.height])
  const token =
    node.selectedOption === undefined ? (options[0]?.value ?? '') : node.selectedOption
  const trimmedToken = token.trim()
  const matched = trimmedToken ? options.find((opt) => optionMatchesTemplateToken(opt, trimmedToken)) : undefined
  const selectedOption = matched && matched.visible !== false ? matched : undefined
  const invalidVisible = Boolean(trimmedToken) && !matched && Boolean(wc.invalidValueVisible)
  const displayLabel = selectedOption
    ? selectedOption.label || selectedOption.value
    : invalidVisible
      ? trimmedToken
      : ''
  const hasValue = Boolean(displayLabel)
  const visibleOptions = useMemo(
    () =>
      resolveDropdownRows({
        options: options as unknown as Record<string, any>[],
        dd,
        view,
        selectedValue: trimmedToken,
        tag: 'tpl-select',
      }).filter((row) => row.visible),
    [options, dd, view, trimmedToken],
  )
  const componentTransition = resolveTemplateSelectTransition(wc)
  const transitionMs = componentTransition.frames > 0 ? componentTransition.frames * 16 : componentTransition.duration
  const transitionEase = componentTransition.easing === 'easeIn' ? 'ease-in' : componentTransition.easing === 'easeBoth' ? 'ease-in-out' : componentTransition.easing === '' ? 'linear' : 'ease-out'
  const cssTransition = componentTransition.enabled
    ? `background-color ${transitionMs}ms ${transitionEase}, border-color ${transitionMs}ms ${transitionEase}, color ${transitionMs}ms ${transitionEase}, box-shadow ${transitionMs}ms ${transitionEase}, opacity ${transitionMs}ms ${transitionEase}, transform ${transitionMs}ms ${transitionEase}`
    : undefined

  useEffect(
    () => () => {
      if (popoverTimerRef.current) window.clearTimeout(popoverTimerRef.current)
    },
    [],
  )

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        if (dd.clearWhenHitBlank && editable && trimmedToken) {
          if (dd.scrollbarStyle?.resetWhenClear !== false && menuRef.current) {
            menuRef.current.scrollTop = 0
            menuRef.current.scrollLeft = 0
          }
          onUpdateNode?.(node.id, { selectedOption: '' })
          emitDropdownEvent(
            dd,
            { kind: 'clear', type: 'clear', value: '', data: getDropdownOptionData({ label: '', value: '' }, -1) },
            getDropdownOptionData({ label: '', value: '' }, -1),
            view,
            'tpl-select',
          )
          runTemplateSelectHandleEvent(node, { type: 'clear', value: '' })
        }
        setOpen(false)
        setRowHovered(null)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, dd, editable, trimmedToken, node, view])

  useEffect(() => {
    if (!open) return
    const style = dd.scrollbarStyle ?? {}
    const direction = String(style.autoScrollStyle?.direction ?? '').toLowerCase()
    if (direction !== 'h' && direction !== 'v') return
    const step = Math.max(0.1, Number(style.autoScrollStyle?.step) || 1)
    const animationType = String(style.autoScrollStyle?.animationType ?? 'loop')
    const walkDistance = Math.max(1, Number(style.autoScrollStyle?.walkDistance) || 20)
    const pauseDuration = Math.max(0, Number(style.autoScrollStyle?.pauseDuration) || 0)
    let directionSign = 1
    let walked = 0
    let pausedUntil = 0
    const timer = window.setInterval(() => {
      const el = menuRef.current
      if (!el) return
      if (style.autoScrollStyle?.pauseWhenHover !== false && (rowHoveredRef.current !== null || menuHover)) return
      const now = Date.now()
      if (now < pausedUntil) return
      const horizontal = direction === 'h'
      const limit = horizontal ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight
      if (limit <= 0) return
      const delta = step * (animationType === 'pingpong' ? directionSign : 1)
      let pos = (horizontal ? el.scrollLeft : el.scrollTop) + delta
      if (animationType === 'pingpong') {
        if (pos >= limit) { pos = limit; directionSign = -1 }
        else if (pos <= 0) { pos = 0; directionSign = 1 }
      } else if (pos > limit) pos = 0
      if (horizontal) el.scrollLeft = pos
      else el.scrollTop = pos
      walked += animationType === 'pingpong' ? Math.abs(delta) : pos === 0 ? limit : Math.abs(delta)
      if (animationType === 'walk-stop' && walked >= walkDistance) {
        walked = 0
        pausedUntil = now + pauseDuration
      }
    }, 16)
    return () => window.clearInterval(timer)
  }, [open, dd, menuHover])

  const emit = (nativeEvent: unknown, type: string, value: string, option?: TemplateSelectOption) => {
    runTemplateSelectHandleEvent(node, { type, nativeEvent, value, option })
  }

  const commitValue = (next: string, nativeEvent: unknown, option?: TemplateSelectOption) => {
    onUpdateNode?.(node.id, { selectedOption: next })
    emit(nativeEvent, 'change', next, option)
  }

  const selectOption = (row: DropdownResolvedRow, nativeEvent: unknown) => {
    const option = row.option as TemplateSelectOption
    if (!editable || row.disabled || !row.selectable) return
    emitDropdownEvent(
      dd,
      {
        kind: 'clickData',
        type: 'clickData',
        data: row.data,
        rowData: row.data,
        value: option.value || option.label,
        label: option.label || option.value,
        index: row.index,
        selected: true,
      },
      row.data,
      view,
      'tpl-select',
    )
    commitValue(option.value || option.label, nativeEvent, option)
    setOpen(false)
    setFocused(false)
  }

  const clearValue = (nativeEvent: unknown) => {
    if (!editable) return
    if (dd.scrollbarStyle?.resetWhenClear !== false && menuRef.current) {
      menuRef.current.scrollTop = 0
      menuRef.current.scrollLeft = 0
    }
    commitValue('', nativeEvent)
    emit(nativeEvent, 'clear', '')
  }

  const rootStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    background: sv.background,
    backgroundImage: sv.backgroundImage ? `url("${sv.backgroundImage}")` : undefined,
    backgroundSize: 'cover',
    backgroundPosition: 'center',
    borderRadius: px(sv.cornerRadius),
    borderStyle: sv.borderDash?.length ? 'dashed' : 'solid',
    borderWidth: sv.borderSimpleMode ? 0 : px(sv.borderWidth),
    borderColor: sv.borderColor,
    paddingTop: px(sv.paddingTop),
    paddingRight: px(sv.paddingRight),
    paddingBottom: px(sv.paddingBottom),
    paddingLeft: px(sv.paddingLeft),
    cursor: sv.disabled ? sv.cursor : readonly ? 'default' : sv.cursor,
    overflow: 'visible',
    userSelect: wc.selectTextOnFocus ? 'text' : 'none',
    transition: cssTransition,
  }
  if (sv.borderSimpleMode && sv.borderWidth > 0) {
    rootStyle.borderBottom = `${px(sv.borderWidth)}px solid ${sv.borderColor}`
  }
  if (node.shadowBlur || node.shadowOffsetX || node.shadowOffsetY) {
    rootStyle.boxShadow = `${px(node.shadowOffsetX ?? 0)}px ${px(node.shadowOffsetY ?? 0)}px ${px(node.shadowBlur ?? 0)}px ${node.shadowColor ?? 'rgba(0,0,0,0.3)'}`
  }

  const popoverTrigger = sv.popoverTrigger
  const popoverText = sv.popoverText.trim()
  const popoverImageRaw = sv.popoverImage.trim()
  const showPopover =
    Boolean(popoverText || popoverImageRaw) &&
    popoverTrigger !== '' &&
    (popoverTrigger === 'hover'
      ? hovered || open || popoverKeepOpen
      : popoverTrigger === 'focus'
        ? focused || open
        : popoverTrigger === 'click'
          ? open
          : false)
  const popoverStyle: CSSProperties = {
    position: 'absolute',
    zIndex: 60,
    display: 'flex',
    alignItems: 'center',
    gap: px(4),
    width: sv.popoverWidth > 0 ? px(sv.popoverWidth) : undefined,
    height: sv.popoverHeight > 0 ? px(sv.popoverHeight) : undefined,
    padding: `${px(4)}px ${px(8)}px`,
    boxSizing: 'border-box',
    borderRadius: px(4),
    border: `${px(1)}px solid ${sv.popoverBorderColor}`,
    background: sv.popoverBgColor,
    color: sv.popoverTextColor,
    fontSize: px(10),
    pointerEvents: 'none',
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
    boxShadow: '0 2px 6px rgba(15,23,42,0.35)',
  }
  const placement = sv.popoverPlacement
  const distance = px(sv.popoverDistance)
  if (placement === 'top') {
    popoverStyle.left = '50%'; popoverStyle.top = -distance; popoverStyle.transform = 'translate(-50%, -100%)'
  } else if (placement === 'bottom') {
    popoverStyle.left = '50%'; popoverStyle.top = `calc(100% + ${distance}px)`; popoverStyle.transform = 'translateX(-50%)'
  } else if (placement === 'left') {
    popoverStyle.right = `calc(100% + ${distance}px)`; popoverStyle.top = '50%'; popoverStyle.transform = 'translateY(-50%)'
  } else if (placement === 'right') {
    popoverStyle.left = `calc(100% + ${distance}px)`; popoverStyle.top = '50%'; popoverStyle.transform = 'translateY(-50%)'
  } else if (placement === 'topLeft') {
    popoverStyle.left = 0; popoverStyle.top = -distance; popoverStyle.transform = 'translateY(-100%)'
  } else if (placement === 'topRight') {
    popoverStyle.right = 0; popoverStyle.top = -distance; popoverStyle.transform = 'translateY(-100%)'
  } else if (placement === 'rightTop') {
    popoverStyle.left = `calc(100% + ${distance}px)`; popoverStyle.top = 0
  } else if (placement === 'rightBottom') {
    popoverStyle.left = `calc(100% + ${distance}px)`; popoverStyle.bottom = 0
  } else if (placement === 'bottomRight') {
    popoverStyle.right = 0; popoverStyle.top = `calc(100% + ${distance}px)`
  } else if (placement === 'bottomLeft') {
    popoverStyle.left = 0; popoverStyle.top = `calc(100% + ${distance}px)`
  } else if (placement === 'leftBottom') {
    popoverStyle.right = `calc(100% + ${distance}px)`; popoverStyle.bottom = 0
  } else if (placement === 'leftTop') {
    popoverStyle.right = `calc(100% + ${distance}px)`; popoverStyle.top = 0
  }

  const showClear =
    sv.clearable &&
    hasValue &&
    editable &&
    (!sv.clearShowWhenHover || hovered || focused || open)
  const clearDefault = sv.clearIcon === DEFAULT_TEMPLATE_SELECT_CLEAR_ICON
  const dropdownDefault = sv.dropdownIcon.icon === DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON
  const selectedIcon = selectedOption?.icon
  const textColor = hasValue ? selectedOption?.labelColor || sv.textColor : sv.placeholderColor
  const iconReserve = sv.dropdownIcon.width + sv.dropdownIcon.rightGap + 4
  const clearReserve = showClear ? sv.clearWidth + sv.clearRightGap + 2 : 0
  const prefixVisible = Boolean(sv.prefixText || sv.prefixIcon.trim())

  const ddFont = parseSelectFont(dd.labelStyle.font, 14)
  const ddLabelColor = dd.labelStyle.color || '#5bb5f9'
  const ddRowPadding = normalizeDropdownSpacing(dd.rowPadding)
  const ddTransitionCss = resolveDropdownTransitionCss(dd.transition, S)
  const boxWidth = Number(dd['box.width']) > 0 ? px(Number(dd['box.width'])) : undefined
  const boxAlign = dd['box.align'] === 'center' ? 'center' : dd['box.align'] === 'right' ? 'right' : 'left'
  const boxPopupGap = px(Number(dd['box.popupGap']) || 0)
  const boxDirection = dd['box.popupDirection'] === 'top' ? 'top' : 'bottom'
  const ddBorderStyle = dd.borderStyle && typeof dd.borderStyle === 'object' && !Array.isArray(dd.borderStyle) ? dd.borderStyle : {}
  const menuBorderWidth = Number(ddBorderStyle.width) > 0 ? Number(ddBorderStyle.width) : Number(dd['box.borderWidth']) || 0
  const menuBorderColor = Number(ddBorderStyle.width) > 0 ? ddBorderStyle.color : dd['box.borderColor']
  const menuBorderDash = Array.isArray(ddBorderStyle.pattern) && ddBorderStyle.pattern.length > 0 ? 'dashed' : 'solid'
  const dropdownScroll = dd.scrollbarStyle ?? {}
  const dropdownScrollPadding = normalizeDropdownSpacing(dropdownScroll.padding, [0, 0, 0, 0])
  const dropdownTrack = dropdownScroll.trackStyle && typeof dropdownScroll.trackStyle === 'object'
    ? dropdownScroll.trackStyle as Record<string, unknown>
    : {}
  const dropdownTrackExtend = Math.max(0, Number(dropdownTrack.extendSize) || 0)
  const dropdownScrollbarGap = Math.max(
    Number(dropdownScroll.scrollbarGap) || 0,
    Number(dropdownScroll.scrollbarInteractiveSize) || 0,
  )
  const dropdownPanelStyle: CSSProperties = {
    ...paintToBackgroundStyle(dd['box.background'], '#0b1b33'),
    backgroundImage: isUrl(String(dd.image ?? '')) ? `url("${dd.image}")` : undefined,
    backgroundSize: isUrl(String(dd.image ?? '')) ? 'cover' : undefined,
    backgroundPosition: isUrl(String(dd.image ?? '')) ? 'center' : undefined,
    position: 'absolute',
    left: boxWidth ? (boxAlign === 'center' ? `calc(50% - ${boxWidth / 2}px)` : boxAlign === 'right' ? `calc(100% - ${boxWidth}px)` : 0) : 0,
    ...(boxDirection === 'top'
      ? { top: 'auto', bottom: '100%', marginBottom: boxPopupGap }
      : { top: '100%', bottom: 'auto', marginTop: boxPopupGap }),
    zIndex: 50,
    minWidth: boxWidth ? undefined : '100%',
    width: boxWidth ? boxWidth : '100%',
    minHeight: Number(dd['box.minHeight']) > 0 ? px(Number(dd['box.minHeight'])) : undefined,
    maxHeight: px(Number(dd['box.maxHeight']) || 320),
    overflowY: dropdownScroll.scrollable === false ? 'hidden' : 'auto',
    overflowX: 'hidden',
    boxSizing: 'border-box',
    paddingTop: px(dropdownScrollPadding[0] + dropdownTrackExtend),
    paddingRight: px(dropdownScrollbarGap),
    paddingBottom: px(dropdownScrollPadding[2] + dropdownTrackExtend),
    paddingLeft: px(dropdownScrollPadding[3] + dropdownTrackExtend),
    touchAction: dropdownScroll.pannable !== false ? 'pan-y' : 'none',
    scrollBehavior: dropdownScroll.momentumScroll !== false ? 'smooth' : 'auto',
    overscrollBehavior: 'contain',
    border: `${px(menuBorderWidth)}px ${menuBorderDash} ${paintToCss(menuBorderColor, '#ffffff')}`,
    borderRadius: px(Number(ddBorderStyle.cornerRadius) > 0 ? Number(ddBorderStyle.cornerRadius) : Number(dd['box.cornerRadius']) || 0),
    boxShadow: dd['box.shadow']
      ? `${px(Number(dd['box.shadowOffsetX']) || 0)}px ${px(Number(dd['box.shadowOffsetY']) || 0)}px ${px(Number(dd['box.shadowBlur']) || 0)}px ${paintToCss(dd['box.shadowColor'], 'rgba(9,18,41,0.8)')}`
      : undefined,
    scrollbarColor: `${dropdownScroll.autoHideScrollbar && !menuHover && rowHovered === null ? 'transparent' : paintToCss(dropdownScroll.scrollbarColor, 'rgba(91,181,249,0.2)')} ${paintToCss(typeof dropdownTrack.color === 'string' ? dropdownTrack.color : undefined, 'transparent')}`,
    scrollbarWidth: dropdownScroll.scrollbarWidthAbsolute ? 'auto' : Number(dropdownScroll.scrollbarWidth) <= 4 ? 'thin' : 'auto',
    fontFamily: ddFont.fontFamily,
    fontSize: px(ddFont.fontSize),
    fontWeight: ddFont.fontWeight === 'bold' ? 700 : 400,
    fontStyle: ddFont.fontStyle,
    color: paintToCss(ddLabelColor, '#5bb5f9'),
    transition: ddTransitionCss,
    pointerEvents: 'auto',
  }
  return (
    <div
      ref={rootRef}
      tabIndex={sv.disabled ? undefined : 0}
      style={{ ...rootStyle, outline: 'none' }}
      onMouseEnter={() => {
        if (popoverTimerRef.current) {
          window.clearTimeout(popoverTimerRef.current)
          popoverTimerRef.current = null
        }
        setHovered(true)
        if (popoverTrigger === 'hover') setPopoverKeepOpen(true)
      }}
      onMouseLeave={() => {
        setHovered(false)
        setRowHovered(null)
        if (popoverTrigger === 'hover') {
          if (sv.popoverHideLater) {
            if (popoverTimerRef.current) window.clearTimeout(popoverTimerRef.current)
            popoverTimerRef.current = window.setTimeout(() => {
              setPopoverKeepOpen(false)
              popoverTimerRef.current = null
            }, 160)
          } else {
            setPopoverKeepOpen(false)
          }
        }
      }}
      onMouseDown={() => {
        if (editable) setFocused(true)
      }}
      onFocus={() => {
        if (!editable) return
        setFocused(true)
        if (wc.selectTextOnFocus && labelRef.current) {
          const selection = window.getSelection()
          if (selection) {
            const range = document.createRange()
            range.selectNodeContents(labelRef.current)
            selection.removeAllRanges()
            selection.addRange(range)
          }
        }
      }}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (wc.escCancelable === false) return
          setOpen(false)
          setRowHovered(null)
          e.preventDefault()
          return
        }
        if (!editable) return
        if (e.key === 'Enter' && open && wc.enterEndable !== false) {
          const target = visibleOptions[rowHovered ?? 0]
          if (target) selectOption(target, e.nativeEvent)
          e.preventDefault()
          return
        }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          if (!open) setOpen(true)
          if (visibleOptions.length === 0) return
          const direction = e.key === 'ArrowDown' ? 1 : -1
          setRowHovered((prev) => {
            if (prev === null) return direction > 0 ? 0 : visibleOptions.length - 1
            return (prev + direction + visibleOptions.length) % visibleOptions.length
          })
          e.preventDefault()
        }
      }}
      onClick={(e) => {
        const target = e.target as HTMLElement
        if (target.closest('[data-ts-menu="true"]') || target.closest('button')) return
        if (!editable) return
        emit(e.nativeEvent, 'click', trimmedToken)
        setOpen((prev) => !prev)
        emit(e.nativeEvent, 'focus', trimmedToken)
      }}
    >
      {showPopover ? (
        <div style={popoverStyle}>
          {popoverImageRaw ? (
            isUrl(popoverImageRaw) ? (
              <img src={popoverImageRaw} alt="" draggable={false} style={{ width: px(16), height: px(16), objectFit: 'contain', flexShrink: 0 }} />
            ) : <span>{popoverImageRaw}</span>
          ) : null}
          {popoverText ? <span>{popoverText}</span> : null}
        </div>
      ) : null}
      {prefixVisible ? (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            flexShrink: 0,
            color: sv.prefixColor,
            backgroundColor: sv.prefixTextBackground !== 'transparent' ? sv.prefixTextBackground : undefined,
            paddingLeft: px(sv.prefixTextLeftGap),
            paddingRight: px(sv.prefixTextRightGap),
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          {sv.prefixText ? (
            <span style={{ fontFamily: sv.prefixFontFamily, fontSize: px(sv.prefixFontSize), fontWeight: sv.prefixFontWeight === 'bold' ? 700 : 400, fontStyle: sv.prefixFontStyle, lineHeight: 1 }}>
              {sv.prefixText}
            </span>
          ) : null}
          {sv.prefixIcon.trim() ? (
            isUrl(sv.prefixIcon) ? (
              <img src={sv.prefixIcon} alt="" draggable={false} style={{ width: px(sv.prefixIconWidth), height: px(sv.prefixIconHeight), objectFit: 'contain', marginLeft: px(sv.prefixIconLeftGap), marginRight: px(sv.prefixIconRightGap), flexShrink: 0 }} />
            ) : (
              <span style={{ width: px(sv.prefixIconWidth), height: px(sv.prefixIconHeight), display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginLeft: px(sv.prefixIconLeftGap), marginRight: px(sv.prefixIconRightGap), fontSize: px(Math.max(8, sv.prefixIconWidth * 0.85)), lineHeight: 1 }}>
                {sv.prefixIcon}
              </span>
            )
          ) : null}
        </span>
      ) : null}
      {selectedIcon ? (
        isUrl(selectedIcon) ? (
          <img src={selectedIcon} alt="" draggable={false} style={{ width: px(sv.fontSize), height: px(sv.fontSize), objectFit: 'contain', marginRight: px(4), flexShrink: 0 }} />
        ) : (
          <span style={{ width: px(sv.fontSize), marginRight: px(4), textAlign: 'center', color: textColor, flexShrink: 0 }}>{selectedIcon}</span>
        )
      ) : null}
      <span
        ref={labelRef}
        title={selectedOption?.toolTip}
        style={{
          flex: 1,
          minWidth: 0,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          color: textColor,
          fontFamily: sv.fontFamily,
          fontSize: px(sv.fontSize),
          fontWeight: sv.fontWeight === 'bold' ? 700 : 400,
          fontStyle: sv.fontStyle,
          textAlign: sv.textAlign,
          lineHeight: `${px(sv.fontSize * 1.3)}px`,
          paddingRight: px(iconReserve + clearReserve),
          paddingLeft: prefixVisible ? px(4) : 0,
        }}
      >
        {hasValue ? displayLabel : sv.placeholder}
      </span>
      {showClear ? (
        <button
          type="button"
          aria-label="clear"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation()
            clearValue(e.nativeEvent)
          }}
          style={{
            position: 'absolute',
            right: px(iconReserve + sv.clearRightGap),
            top: '50%',
            transform: 'translateY(-50%)',
            width: px(sv.clearWidth),
            height: px(sv.clearHeight),
            padding: 0,
            border: 'none',
            background: 'transparent',
            color: sv.clearColor,
            cursor: sv.clearCursor,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {clearDefault ? (
            <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" style={{ pointerEvents: 'none' }}>
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          ) : isUrl(sv.clearIcon) ? (
            <img src={sv.clearIcon} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
          ) : (
            <span style={{ fontSize: px(Math.max(8, sv.clearHeight * 0.8)), lineHeight: 1 }}>{sv.clearIcon}</span>
          )}
        </button>
      ) : null}
      <button
        type="button"
        aria-label="dropdown"
        onMouseDown={(e) => e.preventDefault()}
        onClick={(e) => {
          e.stopPropagation()
          if (!editable) return
          setFocused(true)
          setOpen((prev) => !prev)
          emit(e.nativeEvent, 'click', trimmedToken)
        }}
        style={{
          position: 'absolute',
          right: px(sv.dropdownIcon.rightGap),
          top: '50%',
          transform: 'translateY(-50%)',
          width: px(sv.dropdownIcon.width),
          height: px(sv.dropdownIcon.height),
          padding: 0,
          border: 'none',
          background: 'transparent',
          color: sv.dropdownIcon.color,
          cursor: sv.disabled ? 'not-allowed' : sv.dropdownIcon.cursor,
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {dropdownDefault ? (
          <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" style={{ pointerEvents: 'none' }}>
            <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : isUrl(sv.dropdownIcon.icon) ? (
          <img src={sv.dropdownIcon.icon} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
        ) : (
          <span style={{ fontSize: px(Math.max(8, sv.dropdownIcon.height * 0.8)), lineHeight: 1 }}>{sv.dropdownIcon.icon}</span>
        )}
      </button>
      {open ? (
        <div
          ref={menuRef}
          data-ts-menu="true"
          style={dropdownPanelStyle}
          onMouseEnter={() => setMenuHover(true)}
          onMouseLeave={() => {
            setMenuHover(false)
            setRowHovered(null)
          }}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          onWheel={(e) => {
            const scrollStyle = dd.scrollbarStyle ?? {}
            if (scrollStyle.stopPropagation) e.stopPropagation()
            if (scrollStyle.scrollable === false) {
              e.preventDefault()
              return
            }
            const speed = Math.max(0.01, Number(scrollStyle.scrollSpeed) || 1)
            if (speed !== 1) {
              e.preventDefault()
              e.currentTarget.scrollTop += e.deltaY * speed
              e.currentTarget.scrollLeft += e.deltaX * speed
            }
          }}
        >
          {visibleOptions.length === 0 ? (
            <div style={{ padding: px(12), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: px(6), minHeight: px(48), color: paintToCss(ddLabelColor, '#5bb5f9') }}>
              {dd.emptyStyle?.image && isUrl(String(dd.emptyStyle.image)) ? (
                <img src={String(dd.emptyStyle.image)} alt="" draggable={false} style={{ maxWidth: px(Number(dd.emptyStyle.width) || 130), maxHeight: px(Number(dd.emptyStyle.height) || 135), opacity: 0.85 }} />
              ) : null}
              {dd.emptyStyle?.label ? (
                <span style={{ fontSize: px(ddFont.fontSize), fontFamily: ddFont.fontFamily, color: paintToCss(ddLabelColor, '#5bb5f9') }}>
                  {String(dd.emptyStyle.label)}
                </span>
              ) : !dd.emptyStyle?.image || !isUrl(String(dd.emptyStyle.image)) ? (
                <span>{'暂无数据'}</span>
              ) : null}
            </div>
          ) : (
            visibleOptions.map((row, idx) => {
              const option = row.option as TemplateSelectOption & Record<string, any>
              const optionToken = option.value || option.label
              const isSelected = Boolean(trimmedToken) && optionMatchesTemplateToken(option, trimmedToken)
              const isDisabled = sv.disabled || row.disabled
              const isHovered = rowHovered === idx && !isDisabled
              const isTitle = option.type === 'title' || option.isTitle === true
              const isSeparator = option.type === 'separator' || option.separator === true
              if (isTitle) {
                const titleFont = parseSelectFont(dd.titleStyle?.font, 14)
                return (
                  <div
                    key={`title-${optionToken}-${idx}`}
                    style={{
                      height: px(Number(dd.titleStyle?.rowHeight) || 40),
                      display: 'flex',
                      alignItems: 'center',
                      paddingLeft: px(Number(dd.titleStyle?.indent) || 0),
                      ...paintToBackgroundStyle(dd.titleStyle?.background, 'transparent'),
                      color: paintToCss(dd.titleStyle?.color, ddLabelColor),
                      fontFamily: titleFont.fontFamily,
                      fontSize: px(titleFont.fontSize),
                      fontWeight: titleFont.fontWeight === 'bold' ? 700 : 400,
                      fontStyle: titleFont.fontStyle,
                      boxSizing: 'border-box',
                    }}
                  >
                    {option.label || option.value}
                  </div>
                )
              }
              if (isSeparator) {
                return (
                  <div
                    key={`sep-${optionToken}-${idx}`}
                    style={{
                      height: px(Math.max(1, Number(dd.separatorStyle?.width) || 1)),
                      margin: `${px(ddRowPadding[0] + 8)}px ${px(ddRowPadding[1] + 20)}px`,
                      background: paintToCss(dd.separatorStyle?.color, 'rgba(145,175,255,0.3)'),
                    }}
                  />
                )
              }
              const pattern = Array.isArray(dd.rowBackgroundPattern)
                ? dd.rowBackgroundPattern.map((v: unknown) => String(v ?? '')).filter(Boolean)
                : []
              let background =
                pattern.length > 0 ? pattern[idx % pattern.length] : 'transparent'
              if (option.background) background = String(option.background)
              if (isDisabled && dd.disabledStyle.background) background = dd.disabledStyle.background
              else if (isSelected && dd.selectStyle.background) background = dd.selectStyle.background
              else if (isHovered && dd.hoverStyle.background) background = dd.hoverStyle.background
              if (row.background) background = row.background
              const color = row.labelColor
                ? row.labelColor
                : isDisabled
                  ? dd.disabledStyle.labelColor || ddLabelColor
                  : option.labelColor ||
                    (isSelected ? dd.selectStyle.labelColor || ddLabelColor : isHovered ? dd.hoverStyle.labelColor || ddLabelColor : ddLabelColor)
              const backgroundImage = isDisabled
                ? dd.disabledStyle.backgroundImage || dd.rowBackgroundImage
                : isSelected
                  ? dd.selectStyle.backgroundImage || dd.rowBackgroundImage
                  : isHovered
                    ? dd.hoverStyle.backgroundImage || dd.rowBackgroundImage
                    : dd.rowBackgroundImage
              const rowLine = dd.rowLineStyle && typeof dd.rowLineStyle === 'object' ? dd.rowLineStyle : {}
              const rowLineWidth = Math.max(0, Number(rowLine.width) || 0)
              const separatorWidth = Math.max(0, Number(dd.separatorStyle?.width) || 0)
              const bottomWidth = rowLineWidth > 0 ? rowLineWidth : separatorWidth
              const bottomColor = rowLineWidth > 0 ? rowLine.color : dd.separatorStyle?.color
              const bottomPattern = rowLineWidth > 0 && Array.isArray(rowLine.pattern) && rowLine.pattern.length > 0
              const iconStyle = dd.iconStyle || {}
              const iconRaw = option.icon || iconStyle.icon || dd.rowIcon
              const iconW = px(Number(iconStyle.width) || 12)
              const iconH = px(Number(iconStyle.height) || 12)
              const iconRightGap = px(Number(iconStyle.rightGap) || 6)
              const iconOffsetX = px(Number(iconStyle.offsetX) || 0)
              const iconOffsetY = px(Number(iconStyle.offsetY) || 0)
              const checkStyle = dd.checkIconStyle || {}
              const checkW = px(Number(checkStyle.width) || 15)
              const checkH = px(Number(checkStyle.height) || 15)
              const checkRightGap = px(Number(checkStyle.rightGap) || 6)
              const checkOffsetX = px(Number(checkStyle.offsetX) || 0)
              const checkOffsetY = px(Number(checkStyle.offsetY) || 0)
              const checkRaw = isSelected ? checkStyle.checkIcon : checkStyle.uncheckIcon
              const showCheck = dd.checkMode === true || isSelected
              const badgeStyle = dd.badgeStyle && typeof dd.badgeStyle === 'object' ? dd.badgeStyle : {}
              const badgeW = Number(badgeStyle.width) || 16
              const badgeH = Number(badgeStyle.height) || 16
              const badgeGap = Number(badgeStyle.gap) || 0
              const badgeRightGap = Number(badgeStyle.rightGap) || 0
              const badgeFloat = Boolean(badgeStyle.float)
              const badgeColor = String(badgeStyle.color || color)
              return (
                <div
                  key={`${optionToken}-${idx}`}
                  title={option.toolTip}
                  data-dropdown-row="true"
                  onMouseEnter={() => {
                    if (isDisabled) return
                    setRowHovered(idx)
                    emitDropdownEvent(
                      dd,
                      { kind: 'enterData', type: 'enterData', data: row.data, rowData: row.data, value: optionToken, index: idx },
                      row.data,
                      view,
                      'tpl-select',
                    )
                  }}
                  onMouseLeave={() => {
                    setRowHovered((prev) => (prev === idx ? null : prev))
                    emitDropdownEvent(
                      dd,
                      { kind: 'leaveData', type: 'leaveData', data: row.data, rowData: row.data, value: optionToken, index: idx },
                      row.data,
                      view,
                      'tpl-select',
                    )
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (isDisabled) return
                    selectOption(row, e.nativeEvent)
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    height: px(row.rowHeight),
                    padding: `${px(ddRowPadding[0])}px ${px(ddRowPadding[1])}px ${px(ddRowPadding[2])}px ${px(ddRowPadding[3])}px`,
                    boxSizing: 'border-box',
                    ...paintToBackgroundStyle(background, 'transparent'),
                    backgroundImage: backgroundImage ? `url("${backgroundImage}")` : undefined,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    color: paintToCss(color, '#ffffff'),
                    cursor: isDisabled ? dd.disabledStyle.cursor || 'not-allowed' : row.selectable ? String(dd.rowDragStyle?.cursor || '').trim() || 'pointer' : 'default',
                    fontFamily: ddFont.fontFamily,
                    fontSize: px(ddFont.fontSize),
                    fontWeight: ddFont.fontWeight === 'bold' ? 700 : 400,
                    fontStyle: ddFont.fontStyle,
                    borderBottom:
                      bottomWidth > 0
                        ? `${px(bottomWidth)}px ${bottomPattern ? 'dashed' : 'solid'} ${paintToCss(bottomColor, 'rgba(145,175,255,0.3)')}`
                        : 'none',
                    whiteSpace: dd.labelStyle.overflow === 'break' ? 'normal' : 'nowrap',
                    overflow: 'hidden',
                    textOverflow: dd.labelStyle.overflow === 'ellipsis' ? 'ellipsis' : 'clip',
                    transition: ddTransitionCss,
                  }}
                >
                  {showCheck ? (
                    <span
                      style={{
                        width: checkW,
                        height: checkH,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        marginRight: checkRightGap,
                        transform: `translate(${checkOffsetX}px, ${checkOffsetY}px)`,
                        color: paintToCss(isSelected ? dd.selectStyle.labelColor || ddLabelColor : ddLabelColor, '#5bb5f9'),
                        fontSize: Math.max(8, Math.min(checkW, checkH) * 0.85),
                        lineHeight: 1,
                      }}
                    >
                      {checkRaw && isUrl(String(checkRaw)) ? (
                        <img src={String(checkRaw)} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      ) : checkRaw ? (
                        <span>{String(checkRaw)}</span>
                      ) : isSelected ? (
                        '✓'
                      ) : null}
                    </span>
                  ) : null}
                  {iconRaw ? (
                    <span
                      style={{
                        width: iconW,
                        height: iconH,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: iconRightGap,
                        transform: `translate(${iconOffsetX}px, ${iconOffsetY}px)`,
                        flexShrink: 0,
                        color: paintToCss(color, '#ffffff'),
                        fontSize: Math.max(8, Math.min(iconW, iconH) * 0.85),
                        lineHeight: 1,
                      }}
                    >
                      {isUrl(String(iconRaw)) ? (
                        <img src={String(iconRaw)} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      ) : (
                        <span>{String(iconRaw)}</span>
                      )}
                    </span>
                  ) : null}
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      textAlign: dd.labelStyle.align || 'left',
                      overflow: 'hidden',
                      textOverflow: dd.labelStyle.overflow === 'ellipsis' ? 'ellipsis' : 'clip',
                      whiteSpace: dd.labelStyle.overflow === 'break' ? 'normal' : 'nowrap',
                    }}
                  >
                    {option.label || option.value}
                  </span>
                  {row.badges.map((badge, badgeIndex) => {
                    const badgeRecord = typeof badge === 'string' ? { label: badge } : badge
                    const badgeLabel = badgeRecord.label ?? badgeRecord.text ?? badgeRecord.value ?? ''
                    const badgeItemColor = badgeRecord.color ?? badgeColor
                    return (
                      <span
                        key={`badge-${badgeIndex}`}
                        style={{
                          minWidth: badgeW,
                          height: badgeH,
                          padding: `0 ${badgeW > badgeH ? 4 : 0}px`,
                          marginLeft: badgeFloat && badgeIndex === 0 ? 'auto' : badgeGap,
                          marginRight: badgeIndex === row.badges.length - 1 ? badgeRightGap : 0,
                          boxSizing: 'border-box',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          borderRadius: Math.min(badgeW, badgeH) / 2,
                          border: `1px solid ${paintToCss(badgeItemColor, color)}`,
                          color: paintToCss(badgeItemColor, color),
                          fontSize: Math.max(8, Math.min(badgeW, badgeH) * 0.6),
                          lineHeight: 1,
                          flexShrink: 0,
                        }}
                      >
                        {badgeRecord.icon && isUrl(String(badgeRecord.icon)) ? (
                          <img src={String(badgeRecord.icon)} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                        ) : (
                          badgeLabel
                        )}
                      </span>
                    )
                  })}
                </div>
              )
            })
          )}
        </div>
      ) : null}
    </div>
  )
}
