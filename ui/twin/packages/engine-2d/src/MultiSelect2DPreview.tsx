import type { Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react'

import {
  callDropdownFunction,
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
  getSelectedTemplateMultiSelectValues,
  getTemplateMultiSelectOptions,
  optionMatchesTemplateMultiToken,
  resolveTemplateMultiSelectVisual,
  runTemplateMultiSelectHandleEvent,
  DEFAULT_TEMPLATE_MULTI_SELECT_DROPDOWN_PROPERTIES,
  type TemplateMultiSelectVisual,
} from './templateMultiSelectStyle'
import { DEFAULT_TEMPLATE_SELECT_CLEAR_ICON } from './templateSelectStyle'
import {
  DEFAULT_MULTI_SELECT_CHECK_ICON,
  DEFAULT_MULTI_SELECT_CLOSE_ICON,
  DEFAULT_MULTI_SELECT_DROPDOWN_ICON,
  DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES,
  DEFAULT_MULTI_SELECT_UNCHECK_ICON,
  getMultiSelectOptions,
  getSelectedMultiSelectValues,
  optionMatchesToken,
  resolveMultiSelectTransition,
  resolveMultiSelectVisual,
  runMultiSelectHandleEvent,
  type MultiSelectOption,
} from './multiSelectStyle'

function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:)/i.test(raw.trim())
}

function rawIsBuiltinCheck(raw: unknown): boolean {
  const value = String(raw ?? '').trim()
  return value === DEFAULT_MULTI_SELECT_CHECK_ICON || value === DEFAULT_MULTI_SELECT_UNCHECK_ICON || value === 'drawing.check' || value === 'drawing.uncheck'
}

function CheckIcon({ checked, color, size }: { checked: boolean; color: string; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
      <rect
        x="1.5"
        y="1.5"
        width="13"
        height="13"
        rx="2.5"
        stroke={color}
        strokeWidth="1.3"
        fill={checked ? color : 'transparent'}
        fillOpacity={checked ? 0.2 : 0}
      />
      {checked ? (
        <path
          d="M4.2 8.2l2.4 2.4 5-5.2"
          stroke={color}
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ) : null}
    </svg>
  )
}

export function MultiSelect2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  variant = 'multi',
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  variant?: 'multi' | 'template-multi'
}) {
  const isTemplateVariant = variant === 'template-multi'
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [open, setOpen] = useState(false)
  const [rowHovered, setRowHovered] = useState<number | null>(null)
  const [menuHover, setMenuHover] = useState(false)
  const [query, setQuery] = useState('')
  const [popoverKeepOpen, setPopoverKeepOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const contentRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const popoverTimerRef = useRef<number | null>(null)
  const rowHoveredRef = useRef<number | null>(null)
  rowHoveredRef.current = rowHovered
  const wc = node.widgetConfig ?? {}
  const sv = isTemplateVariant
    ? resolveTemplateMultiSelectVisual(node, { hovered, focused, editing: open })
    : resolveMultiSelectVisual(node, { hovered, focused, editing: open })
  const templateVisual = isTemplateVariant ? (sv as TemplateMultiSelectVisual) : null
  const readonly = Boolean(wc.readonly)
  const editable = !sv.disabled && !readonly
  const searchable = isTemplateVariant && Boolean(wc.searchable)
  const S = scale || 1
  const px = (value: number) => value * S
  const options = isTemplateVariant ? getTemplateMultiSelectOptions(node) : getMultiSelectOptions(node)
  const tokens = isTemplateVariant ? getSelectedTemplateMultiSelectValues(node) : getSelectedMultiSelectValues(node)
  const dd = useMemo(
    () =>
      resolveDropdownProperties(
        wc.dropdownProperties,
        isTemplateVariant ? DEFAULT_TEMPLATE_MULTI_SELECT_DROPDOWN_PROPERTIES : DEFAULT_MULTI_SELECT_DROPDOWN_PROPERTIES,
      ),
    [wc.dropdownProperties, isTemplateVariant],
  )
  const view = useMemo(() => ({ width: node.width, height: node.height }), [node.width, node.height])
  const selectedOptions: Array<{ option: MultiSelectOption; token: string }> = []
  for (const token of tokens) {
    const option = options.find((item) => optionMatchesToken(item, token))
    if (option) {
      if (option.visible === false) continue
      selectedOptions.push({ option, token: option.value || option.label })
    } else if (wc.invalidValueVisible && token) {
      selectedOptions.push({ option: { label: token, value: token }, token })
    }
  }
  const filteredOptions = useMemo(() => {
    const q = searchable ? query.trim().toLowerCase() : ''
    if (!q) return options
    return options.filter((option) => option.label.toLowerCase().includes(q) || option.value.toLowerCase().includes(q))
  }, [options, query, searchable])
  const visibleOptions = useMemo(
    () =>
      resolveDropdownRows({
        options: filteredOptions as unknown as Record<string, any>[],
        dd,
        view,
        isSelected: (option) =>
          tokens.some((token) =>
            isTemplateVariant
              ? optionMatchesTemplateMultiToken(option as unknown as Parameters<typeof optionMatchesTemplateMultiToken>[0], token)
              : optionMatchesToken(option as MultiSelectOption, token),
          ),
        tag: 'multi-select',
      }).filter((row) => row.visible),
    [filteredOptions, dd, view, tokens, isTemplateVariant],
  )
  const item = sv.item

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
        if (dd.clearWhenHitBlank && editable && tokens.length > 0) {
          if (dd.scrollbarStyle?.resetWhenClear !== false) {
            setQuery('')
            if (contentRef.current) contentRef.current.scrollTop = 0
            if (menuRef.current) {
              menuRef.current.scrollTop = 0
              menuRef.current.scrollLeft = 0
            }
          }
          onUpdateNode?.(node.id, { selectedOption: '' })
          emitDropdownEvent(
            dd,
            { kind: 'clear', type: 'clear', value: '', data: getDropdownOptionData({ label: '', value: '' }, -1) },
            getDropdownOptionData({ label: '', value: '' }, -1),
            view,
            'multi-select',
          )
          if (isTemplateVariant) runTemplateMultiSelectHandleEvent(node, { type: 'clear', value: '' })
          else runMultiSelectHandleEvent(node, { type: 'clear', value: '' })
        }
        setOpen(false)
        setQuery('')
        setRowHovered(null)
      }
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, dd, editable, tokens, isTemplateVariant, node, view])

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
  }, [open, searchable, dd, menuHover])

  const emit = (nativeEvent: unknown, type: string, value: string, option?: MultiSelectOption) => {
    if (isTemplateVariant) runTemplateMultiSelectHandleEvent(node, { type, nativeEvent, value, option })
    else runMultiSelectHandleEvent(node, { type, nativeEvent, value, option })
  }

  const updateSelected = (nextTokens: string[], nativeEvent: unknown, option?: MultiSelectOption) => {
    const nextValue = nextTokens.join(',')
    onUpdateNode?.(node.id, { selectedOption: nextValue })
    emit(nativeEvent, 'change', nextValue, option)
  }

  const toggleOption = (row: DropdownResolvedRow, nativeEvent: unknown) => {
    const option = row.option as MultiSelectOption
    if (!editable || row.disabled || !row.selectable) return
    if (typeof dd['box.isCheckable'] === 'string' && dd['box.isCheckable'].trim()) {
      const checkable = callDropdownFunction(dd['box.isCheckable'], ['value'], [option.value], 'multi-select')
      if (checkable === false) return
    }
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
        selected: tokens.some((token) => optionMatchesToken(option, token)),
      },
      row.data,
      view,
      'multi-select',
    )
    const next = [...tokens]
    const idx = next.findIndex((token) => optionMatchesToken(option, token))
    if (idx >= 0) next.splice(idx, 1)
    else next.push(option.value || option.label)
    updateSelected(next, nativeEvent, option)
  }

  const removeOptionTag = (option: MultiSelectOption, token: string, nativeEvent: unknown) => {
    if (!editable) return
    const next = tokens.filter((itemToken) => {
      if (optionMatchesToken(option, itemToken)) return false
      return itemToken !== token
    })
    updateSelected(next, nativeEvent, option)
  }

  const clearAll = (nativeEvent: unknown) => {
    if (!editable || tokens.length === 0) return
    if (dd.scrollbarStyle?.resetWhenClear !== false) {
      setQuery('')
      if (contentRef.current) contentRef.current.scrollTop = 0
      if (menuRef.current) {
        menuRef.current.scrollTop = 0
        menuRef.current.scrollLeft = 0
      }
    }
    onUpdateNode?.(node.id, { selectedOption: '' })
    emitDropdownEvent(
      dd,
      { kind: 'clear', type: 'clear', value: '', data: getDropdownOptionData({ label: '', value: '' }, -1) },
      getDropdownOptionData({ label: '', value: '' }, -1),
      view,
      'multi-select',
    )
    emit(nativeEvent, 'clear', '')
  }

  const componentTransition = resolveMultiSelectTransition(wc)
  const transitionMs = componentTransition.frames > 0 ? componentTransition.frames * 16 : componentTransition.duration
  const transitionEase = componentTransition.easing === 'easeIn' ? 'ease-in' : componentTransition.easing === 'easeBoth' ? 'ease-in-out' : componentTransition.easing === '' ? 'linear' : 'ease-out'
  const cssTransition = componentTransition.enabled
    ? `background-color ${transitionMs}ms ${transitionEase}, border-color ${transitionMs}ms ${transitionEase}, color ${transitionMs}ms ${transitionEase}, box-shadow ${transitionMs}ms ${transitionEase}, opacity ${transitionMs}ms ${transitionEase}, transform ${transitionMs}ms ${transitionEase}`
    : undefined
  const rootStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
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
  const popoverOpen = popoverTrigger === 'click' ? open : false
  const showPopover =
    Boolean(popoverText || popoverImageRaw) &&
    popoverTrigger !== '' &&
    (popoverTrigger === 'hover'
      ? hovered || open || popoverKeepOpen
      : popoverTrigger === 'focus'
        ? focused || open
        : popoverTrigger === 'click'
          ? popoverOpen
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
    popoverStyle.left = '50%'
    popoverStyle.top = -distance
    popoverStyle.transform = 'translate(-50%, -100%)'
  } else if (placement === 'bottom') {
    popoverStyle.left = '50%'
    popoverStyle.top = `calc(100% + ${distance}px)`
    popoverStyle.transform = 'translateX(-50%)'
  } else if (placement === 'left') {
    popoverStyle.right = `calc(100% + ${distance}px)`
    popoverStyle.top = '50%'
    popoverStyle.transform = 'translateY(-50%)'
  } else if (placement === 'right') {
    popoverStyle.left = `calc(100% + ${distance}px)`
    popoverStyle.top = '50%'
    popoverStyle.transform = 'translateY(-50%)'
  } else {
    popoverStyle.left = 0
    popoverStyle.top = -distance
    popoverStyle.transform = 'translateY(-100%)'
  }

  const outerScroll = sv.outerScrollbar
  const showTemplateClear = Boolean(templateVisual?.clearable && tokens.length > 0 && editable)
  const templateClearReserve = showTemplateClear && templateVisual
    ? templateVisual.clearWidth + templateVisual.clearRightGap + 2
    : 0
  const outerScrollExtra = Math.max(
    0,
    outerScroll.scrollbarGap,
    outerScroll.scrollbarInteractiveSize - outerScroll.scrollbarWidth,
  ) + templateClearReserve
  const outerScrollExtend = outerScroll.scrollbarTrackExtendSize > 0 ? px(outerScroll.scrollbarTrackExtendSize) : undefined
  const contentPaddingRight = px(sv.dropdownIcon.width + sv.dropdownIcon.rightGap + 4 + outerScrollExtra)
  const contentStyle: CSSProperties = {
    display: 'flex',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
    alignItems: 'center',
    gap: `${px(item.vGap)}px ${px(item.hGap)}px`,
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    paddingRight: contentPaddingRight,
    paddingTop: outerScrollExtend,
    paddingBottom: outerScrollExtend,
    overflowY: outerScroll.scrollable ? 'auto' : 'hidden',
    overflowX: 'hidden',
    scrollbarColor: `${outerScroll.autoHideScrollbar && !hovered && !focused ? 'transparent' : outerScroll.scrollbarColor} ${outerScroll.scrollbarTrackColor === 'transparent' ? 'transparent' : outerScroll.scrollbarTrackColor}`,
    scrollbarWidth: outerScroll.scrollbarWidthAbsolute ? 'auto' : outerScroll.scrollbarWidth <= 4 ? 'thin' : 'auto',
    scrollBehavior: outerScroll.momentumScroll ? 'smooth' : 'auto',
    overscrollBehavior: 'contain',
    touchAction: outerScroll.pannable ? 'pan-y' : 'none',
  }
  const prefixVisible = Boolean(sv.prefixText || sv.prefixIcon.trim())
  const prefixStyle: CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    flexShrink: 0,
    color: sv.prefixColor,
    backgroundColor: sv.prefixTextBackground !== 'transparent' ? sv.prefixTextBackground : undefined,
    paddingLeft: px(sv.prefixTextLeftGap),
    paddingRight: px(sv.prefixTextRightGap),
    pointerEvents: 'none',
    whiteSpace: 'nowrap',
  }
  const dropdownIconDefault = sv.dropdownIcon.icon === DEFAULT_MULTI_SELECT_DROPDOWN_ICON
  const ddFont = parseSelectFont(dd.labelStyle.font, 14)
  const ddLabelColor = dd.labelStyle.color || '#5bb5f9'
  const ddRowPadding = normalizeDropdownSpacing(dd.rowPadding)
  const ddTransitionCss = resolveDropdownTransitionCss(dd.transition, S)
  const boxWidth = Number(dd['box.width']) > 0 ? px(Number(dd['box.width'])) : undefined
  const boxAlign = dd['box.align'] === 'center' ? 'center' : dd['box.align'] === 'right' ? 'right' : 'left'
  const boxPopupGap = px(Number(dd['box.gap'] ?? dd['box.popupGap']) || 4)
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
    width: boxWidth ? boxWidth : wc.syncSize ? '100%' : 'max-content',
    maxWidth: px(480),
    minHeight: Number(dd['box.minHeight']) > 0 ? px(Number(dd['box.minHeight'])) : undefined,
    maxHeight: px(Number(dd['box.maxHeight']) || 360),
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
        if (dd['box.triggerByHover']) setOpen(true)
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
      onMouseDown={(e) => {
        const target = e.target as HTMLElement
        if (target.tagName === 'BUTTON' || target.closest('button')) return
        if (editable) setFocused(true)
      }}
      onFocus={() => {
        if (editable) setFocused(true)
      }}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          if (wc.escCancelable === false) return
          setOpen(false)
          setRowHovered(null)
          setQuery('')
          e.preventDefault()
          return
        }
        if (e.key === 'Enter' && open && wc.enterEndable !== false) {
          if (editable) {
            setOpen(false)
            setRowHovered(null)
          }
          e.preventDefault()
        }
      }}
      onClick={(e: ReactMouseEvent<HTMLDivElement>) => {
        const target = e.target as HTMLElement
        if (target.closest('[data-ms-menu="true"]') || target.closest('button[data-ms-tag]')) return
        if (!editable) return
        emit(e.nativeEvent, 'click', node.selectedOption ?? '')
        setOpen((prev) => !prev)
        emit(e.nativeEvent, 'focus', node.selectedOption ?? '')
      }}
    >
      {showPopover ? (
        <div style={popoverStyle}>
          {popoverImageRaw ? (
            isUrl(popoverImageRaw) ? (
              <img src={popoverImageRaw} alt="" draggable={false} style={{ width: px(16), height: px(16), objectFit: 'contain', flexShrink: 0 }} />
            ) : (
              <span>{popoverImageRaw}</span>
            )
          ) : null}
          {popoverText ? <span>{popoverText}</span> : null}
        </div>
      ) : null}
      <div style={{ display: 'flex', alignItems: 'center', width: '100%', height: '100%', boxSizing: 'border-box' }}>
        {prefixVisible ? (
          <span style={prefixStyle}>
            {sv.prefixText ? (
              <span style={{ fontFamily: sv.prefixFontFamily, fontSize: px(sv.prefixFontSize), fontWeight: sv.prefixFontWeight === 'bold' ? 700 : 400, fontStyle: sv.prefixFontStyle, lineHeight: 1 }}>
                {sv.prefixText}
              </span>
            ) : null}
            {sv.prefixIcon.trim() ? (
              isUrl(sv.prefixIcon) ? (
                <img
                  src={sv.prefixIcon}
                  alt=""
                  draggable={false}
                  style={{ width: px(sv.prefixIconWidth), height: px(sv.prefixIconHeight), objectFit: 'contain', marginLeft: px(sv.prefixIconLeftGap), marginRight: px(sv.prefixIconRightGap), flexShrink: 0 }}
                />
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: px(sv.prefixIconWidth), height: px(sv.prefixIconHeight), marginLeft: px(sv.prefixIconLeftGap), marginRight: px(sv.prefixIconRightGap), fontSize: px(Math.max(8, Math.min(sv.prefixIconWidth, sv.prefixIconHeight) * 0.85)), lineHeight: 1 }}>
                  {sv.prefixIcon}
                </span>
              )
            ) : null}
          </span>
        ) : null}
        <div
          ref={contentRef}
          style={{ ...contentStyle, flex: 1, minWidth: 0, height: '100%', paddingRight: contentPaddingRight, boxSizing: 'border-box' }}
          onWheel={(e) => {
            if (outerScroll.stopPropagation) e.stopPropagation()
            if (!outerScroll.scrollable) {
              e.preventDefault()
              return
            }
            if (outerScroll.scrollSpeed !== 1) {
              e.currentTarget.scrollTop += e.deltaY * outerScroll.scrollSpeed
              e.preventDefault()
            }
          }}
        >
          {selectedOptions.length === 0 ? (
            <span
              style={{
                color: sv.placeholderColor,
                fontFamily: sv.fontFamily,
                fontSize: px(sv.fontSize),
                fontWeight: sv.fontWeight === 'bold' ? 700 : 400,
                fontStyle: sv.fontStyle,
                lineHeight: `${px(sv.fontSize * 1.3)}px`,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                maxWidth: '100%',
              }}
            >
              {sv.placeholder}
            </span>
          ) : null}
          {selectedOptions.map(({ option, token }) => {
            const tagDisabled = sv.disabled || Boolean(option.disabled)
            const background = tagDisabled ? item.disabledBackground : option.background || item.background
            const color = tagDisabled ? item.disabledLabelColor : option.labelColor || item.labelColor
            return (
              <span
                key={`${token}-${option.label}`}
                title={option.toolTip}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  height: px(Math.max(item.fontSize + 4, item.fontSize + item.padding * 2)),
                  padding: `0 ${px(item.padding)}px`,
                  boxSizing: 'border-box',
                  background,
                  border: item.borderWidth > 0 ? `${px(item.borderWidth)}px solid ${item.borderColor}` : 'none',
                  borderRadius: px(item.cornerRadius),
                  color,
                  fontFamily: item.fontFamily,
                  fontSize: px(item.fontSize),
                  fontWeight: item.fontWeight === 'bold' ? 700 : 400,
                  fontStyle: item.fontStyle,
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                  cursor: tagDisabled ? 'not-allowed' : 'default',
                  pointerEvents: tagDisabled ? 'none' : 'auto',
                  transition: cssTransition,
                }}
              >
                {option.icon ? (
                  isUrl(option.icon) ? (
                    <img src={option.icon} alt="" draggable={false} style={{ width: px(item.fontSize), height: px(item.fontSize), objectFit: 'contain', marginRight: px(4), flexShrink: 0 }} />
                  ) : (
                    <span style={{ width: px(item.fontSize), marginRight: px(4), textAlign: 'center', lineHeight: 1 }}>{option.icon}</span>
                  )
                ) : null}
                <span>{option.label || option.value}</span>
                <button
                  type="button"
                  data-ms-tag="true"
                  aria-label="remove"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (!tagDisabled) removeOptionTag(option, token, e.nativeEvent)
                  }}
                  style={{
                    width: px(item.closeWidth),
                    height: px(item.closeHeight),
                    marginLeft: px(item.closeIconLabelGap),
                    padding: 0,
                    border: 'none',
                    background: 'transparent',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color,
                    cursor: item.closeCursor,
                    flexShrink: 0,
                  }}
                >
                  {item.closeIcon === DEFAULT_MULTI_SELECT_CLOSE_ICON ? (
                    <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" style={{ pointerEvents: 'none' }}>
                      <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                    </svg>
                  ) : isUrl(item.closeIcon) ? (
                    <img src={item.closeIcon} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
                  ) : (
                    <span style={{ fontSize: px(Math.max(8, item.closeHeight * 0.8)), lineHeight: 1 }}>{item.closeIcon}</span>
                  )}
                </button>
              </span>
            )
          })}
        </div>
        {showTemplateClear && templateVisual ? (
          <button
            type="button"
            aria-label="clear"
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => {
              e.stopPropagation()
              clearAll(e.nativeEvent)
            }}
            style={{
              position: 'absolute',
              right: px(templateVisual.dropdownIcon.width + templateVisual.dropdownIcon.rightGap + templateVisual.clearRightGap),
              top: '50%',
              transform: 'translateY(-50%)',
              width: px(templateVisual.clearWidth),
              height: px(templateVisual.clearHeight),
              padding: 0,
              border: 'none',
              background: 'transparent',
              color: templateVisual.clearColor,
              cursor: templateVisual.disabled ? templateVisual.disabledCursor : templateVisual.clearCursor,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              pointerEvents: 'auto',
              flexShrink: 0,
            }}
          >
            {templateVisual.clearIcon === DEFAULT_TEMPLATE_SELECT_CLEAR_ICON ? (
              <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" style={{ pointerEvents: 'none' }}>
                <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
              </svg>
            ) : isUrl(templateVisual.clearIcon) ? (
              <img src={templateVisual.clearIcon} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
            ) : (
              <span style={{ fontSize: px(Math.max(8, templateVisual.clearHeight * 0.85)), lineHeight: 1 }}>{templateVisual.clearIcon}</span>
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
            emit(e.nativeEvent, 'click', node.selectedOption ?? '')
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
            cursor: !editable ? 'not-allowed' : sv.dropdownIcon.cursor,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'auto',
          }}
        >
          {(() => {
            const arrowImageRaw = String(dd['box.nextArrowImage'] || '').trim()
            if (arrowImageRaw) {
              return isUrl(arrowImageRaw) ? (
                <img src={arrowImageRaw} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
              ) : (
                <span style={{ fontSize: px(Math.max(8, Math.min(sv.dropdownIcon.width, sv.dropdownIcon.height) * 0.85)), lineHeight: 1, pointerEvents: 'none' }}>{arrowImageRaw}</span>
              )
            }
            if (dropdownIconDefault) {
              return (
                <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ pointerEvents: 'none' }}>
                  <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )
            }
            return isUrl(sv.dropdownIcon.icon) ? (
              <img src={sv.dropdownIcon.icon} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
            ) : (
              <span style={{ fontSize: px(Math.max(8, Math.min(sv.dropdownIcon.width, sv.dropdownIcon.height) * 0.85)), lineHeight: 1, pointerEvents: 'none' }}>{sv.dropdownIcon.icon}</span>
            )
          })()}
        </button>
      </div>
      {open ? (
        <div
          ref={menuRef}
          data-ms-menu="true"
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
          {searchable ? (
            <div style={{ padding: px(6), borderBottom: `1px solid ${paintToCss(dd.separatorStyle?.color, 'rgba(145,175,255,0.3)')}` }}>
              <input
                autoFocus
                value={query}
                placeholder="搜索…"
                onFocus={(e) => {
                  if (wc.selectTextOnFocus) e.currentTarget.select()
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
              const option = row.option as MultiSelectOption & Record<string, any>
              const token = option.value || option.label
              const isSelected = tokens.some((itemToken) => optionMatchesToken(option, itemToken))
              const isDisabled = sv.disabled || row.disabled
              const isHovered = rowHovered === idx && !isDisabled
              const isTitle = option.type === 'title' || option.isTitle === true
              const isSeparator = option.type === 'separator' || option.separator === true
              if (isTitle) {
                const titleFont = parseSelectFont(dd.titleStyle?.font, 14)
                return (
                  <div
                    key={`title-${token}-${idx}`}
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
                    key={`sep-${token}-${idx}`}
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
                option.background ||
                (pattern.length > 0 ? pattern[idx % pattern.length] : 'transparent')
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
              const checkBuiltin = rawIsBuiltinCheck(checkRaw)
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
                  title={option.toolTip}
                  data-dropdown-row="true"
                  onMouseEnter={() => {
                    if (isDisabled) return
                    setRowHovered(idx)
                    emitDropdownEvent(
                      dd,
                      { kind: 'enterData', type: 'enterData', data: row.data, rowData: row.data, value: token, index: idx },
                      row.data,
                      view,
                      'multi-select',
                    )
                  }}
                  onMouseLeave={() => {
                    setRowHovered((prev) => (prev === idx ? null : prev))
                    emitDropdownEvent(
                      dd,
                      { kind: 'leaveData', type: 'leaveData', data: row.data, rowData: row.data, value: token, index: idx },
                      row.data,
                      view,
                      'multi-select',
                    )
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    if (isDisabled) return
                    toggleOption(row, e.nativeEvent)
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
                    cursor: isDisabled ? dd.disabledStyle.cursor || 'not-allowed' : row.selectable ? 'pointer' : 'default',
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
                  {dd.checkMode !== false ? (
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
                      {checkBuiltin ? (
                        <CheckIcon checked={isSelected} color={paintToCss(isSelected ? dd.selectStyle.labelColor || ddLabelColor : ddLabelColor, '#5bb5f9')} size={Math.min(checkW, checkH)} />
                      ) : checkRaw && isUrl(String(checkRaw)) ? (
                        <img src={String(checkRaw)} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      ) : checkRaw ? (
                        <span>{String(checkRaw)}</span>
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
