import type { Node2D, NodeEventTrigger } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

import { runNodeComponentEvent } from './component-event'
import {
  emitDropdownEvent,
  getDropdownOptionData,
  normalizeDropdownSpacing,
  resolveDropdownRows,
  resolveDropdownTransitionCss,
  type DropdownResolvedRow,
} from './dropdownRuntime'
import { paintToBackgroundStyle, paintToCss } from './GradientColorPicker'
import {
  createDefaultSelectData,
  normalizeSelectData,
  parseSelectFont,
  resolveSelectConfig,
  resolveSelectValue,
  selectItemMatchesValue,
  type SelectOption,
} from './selectStyle'

function isUrl(raw: string | undefined): boolean {
  return /^(https?:|data:|blob:|\/|\.\/)/i.test((raw ?? '').trim())
}
function callFunction(code: string, args: string[], values: unknown[]): any {
  const trimmed = code.trim()
  if (!trimmed) return undefined
  try {
    let fn: Function | null = null
    try {
      const expr = new Function(`return (${trimmed})`)()
      if (typeof expr === 'function') fn = expr
    } catch {
      // fallback
    }
    if (!fn) fn = new Function(...args, trimmed)
    return fn(...values)
  } catch (error) {
    console.warn('[select] function failed:', error)
    return undefined
  }
}
function formatTemplate(raw: string, item: SelectOption | undefined, dataApi: Record<string, any>, rawText: string): string {
  const values: Record<string, string> = { a: rawText, label: item?.label ?? rawText, value: item?.value ?? rawText }
  return raw.replace(/\{([a-zA-Z0-9_]+)(?:\|([^}]*))?\}/g, (_m, key: string, fallback?: string) => {
    if (values[key] !== undefined) return values[key]
    const v = dataApi[key]
    return v === undefined || v === null ? fallback ?? '' : String(v)
  })
}
const normalizeSpacing = normalizeDropdownSpacing
function optionIconNode(icon: string, width: number, height: number, color: string): React.ReactNode {
  if (!icon) return null
  if (isUrl(icon)) {
    return <img src={icon} alt="" draggable={false} style={{ width, height, objectFit: 'contain', flexShrink: 0, pointerEvents: 'none' }} />
  }
  return (
    <span
      style={{
        width,
        height,
        borderRadius: '50%',
        border: `1px solid ${color || '#5bb5f9'}`,
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: color || '#5bb5f9',
        fontSize: Math.max(8, Math.min(width, height) * 0.65),
        lineHeight: 1,
        flexShrink: 0,
        pointerEvents: 'none',
      }}
    >
      ◈
    </span>
  )
}

export function Select2DPreview({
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
  const wc = (node.widgetConfig ?? {}) as Record<string, any>
  const config = useMemo(() => resolveSelectConfig(wc), [wc])
  const options = useMemo(
    () => normalizeSelectData(node.dropdownData ?? node.options, createDefaultSelectData()),
    [node.dropdownData, node.options],
  )
  const S = scale || 1
  const px = (v: number) => v * S
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [open, setOpen] = useState(false)
  const [hoverIdx, setHoverIdx] = useState(-1)
  const [query, setQuery] = useState('')
  const [pendingValue, setPendingValue] = useState<string | null>(null)
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [menuHover, setMenuHover] = useState(false)
  const [menuRect, setMenuRect] = useState<{ left: number; top: number; width: number; maxHeight: number } | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)
  const popoverTimerRef = useRef<number | null>(null)
  const hoverIdxRef = useRef(-1)
  hoverIdxRef.current = hoverIdx

  useEffect(() => setPendingValue(null), [node.selectedOption])
  useEffect(
    () => () => {
      if (popoverTimerRef.current) window.clearTimeout(popoverTimerRef.current)
    },
    [],
  )

  const disabled = Boolean(node.disabled || config.disabled)
  const warning = Boolean(config.warning)
  const editable = !disabled && !config.readonly && config.selectable !== false
  const effectiveSelected = pendingValue !== null ? pendingValue : node.selectedOption
  const valueInfo = resolveSelectValue(effectiveSelected, options, Boolean(config.invalidValueVisible))
  const option = valueInfo.item
  const selectedValue = valueInfo.value
  const isPlaceholder = valueInfo.isPlaceholder

  const dd = config.dropdownProperties as Record<string, any>
  const view = useMemo(() => ({ width: node.width, height: node.height }), [node.width, node.height])
  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((item) => item.label.toLowerCase().includes(q) || item.value.toLowerCase().includes(q))
  }, [options, query])
  const populatedOptions = useMemo(
    () =>
      resolveDropdownRows({
        options: filteredOptions,
        dd,
        view,
        selectedValue,
        tag: 'select',
      }).filter((row) => row.visible),
    [filteredOptions, dd, view, selectedValue],
  )
  const populatedOptionsRef = useRef(populatedOptions)
  populatedOptionsRef.current = populatedOptions

  const stateStyle: Record<string, any> = disabled ? config.disabledStyle : open || focused ? config.selectStyle : warning ? config.warnStyle : hovered ? config.hoverStyle : {}
  const normalBg = config.background
  const stateBg = typeof stateStyle.background === 'string' && stateStyle.background.trim() ? stateStyle.background : normalBg
  const backgroundImage = typeof stateStyle.backgroundImage === 'string' && stateStyle.backgroundImage.trim() ? stateStyle.backgroundImage : config.backgroundImage
  const borderColor = typeof stateStyle.borderColor === 'string' && stateStyle.borderColor.trim() ? stateStyle.borderColor : config.borderStyle.color
  const borderWidth = Math.max(0, Number(config.borderStyle.width) || 0)
  const borderPattern = Array.isArray(config.borderStyle.pattern) ? config.borderStyle.pattern.map((v: unknown) => Number(v) || 0).filter((v: number) => v > 0) : []
  const labelStyle = config.labelStyle
  const labelFont = parseSelectFont(labelStyle.font, 14)
  let displayText = isPlaceholder ? (node.placeholder || config.placeholder || '请选择…') : valueInfo.text
  if (!isPlaceholder) {
    if (labelStyle.getFormatter?.trim()) {
      const api = { ...(option ?? {}), label: option?.label ?? '', value: option?.value ?? '', id: option?.value ?? '' }
      const formatted = callFunction(labelStyle.getFormatter, ['info', 'data', 'view'], [{ value: displayText, label: option?.label ?? '', item: option ?? null }, api, { width: node.width, height: node.height }])
      if (formatted !== undefined && formatted !== null) displayText = String(formatted)
    } else if (labelStyle.formatter?.trim()) {
      displayText = formatTemplate(labelStyle.formatter, option, { ...(option ?? {}) }, displayText)
    }
  }
  const labelColor = disabled
    ? config.disabledStyle.labelColor
    : isPlaceholder
      ? config.placeholderLabelColor
      : typeof stateStyle.labelColor === 'string' && stateStyle.labelColor.trim()
        ? stateStyle.labelColor
        : labelStyle.color
  const padding = normalizeSpacing(config.padding)
  const [padTop, padRight, padBottom, padLeft] = padding
  const dropdown = config.dropdownIconStyle
  const clearButton = config.clearButtonStyle
  const showClear = !disabled && !isPlaceholder && (Boolean(clearButton.showWhenHover) ? hovered : true)
  const cursor = disabled
    ? config.disabledStyle.cursor || 'not-allowed'
    : hovered
      ? config.hoverStyle.cursor || 'text'
      : 'text'
  const dropdownColor = disabled ? config.disabledStyle.dropdownIconColor : dropdown.color
  const transitionConfig = config.transition
  const transitionMs = transitionConfig.frames > 0 ? transitionConfig.frames * 16 : transitionConfig.duration
  const transitionEase = transitionConfig.easing === 'easeIn' ? 'ease-in' : transitionConfig.easing === 'easeBoth' ? 'ease-in-out' : transitionConfig.easing === '' ? 'linear' : 'ease-out'
  const cssTransition = transitionConfig.enabled
    ? `background-color ${transitionMs}ms ${transitionEase}, border-color ${transitionMs}ms ${transitionEase}, color ${transitionMs}ms ${transitionEase}, box-shadow ${transitionMs}ms ${transitionEase}, opacity ${transitionMs}ms ${transitionEase}, transform ${transitionMs}ms ${transitionEase}`
    : undefined
  const rootStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    display: 'flex',
    alignItems: 'center',
    gap: px(config.iconLabelGap || 0),
    paddingTop: px(padTop),
    paddingRight: px(Math.max(padRight, Number(dropdown.rightGap) || 0)),
    paddingBottom: px(padBottom),
    paddingLeft: px(padLeft),
    ...paintToBackgroundStyle(stateBg, '#0b1b33'),
    borderRadius: px(config.borderStyle.simpleMode ? 0 : Number(config.borderStyle.cornerRadius) || 0),
    border: `${px(borderWidth)}px ${borderPattern.length > 0 ? 'dashed' : 'solid'} ${paintToCss(borderColor, '#ffffff')}`,
    fontFamily: labelFont.fontFamily,
    fontSize: px(labelFont.fontSize),
    fontWeight: labelFont.fontWeight === 'bold' ? 700 : 400,
    fontStyle: labelFont.fontStyle,
    color: paintToCss(labelColor, '#ffffff'),
    cursor,
    outline: 'none',
    overflow: 'hidden',
    userSelect: 'none',
    transition: cssTransition,
  }
  if (backgroundImage) rootStyle.backgroundImage = `url("${backgroundImage}")`
  if (backgroundImage) {
    rootStyle.backgroundSize = 'cover'
    rootStyle.backgroundPosition = 'center'
  }

  const updateMenuRect = () => {
    const el = rootRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const boxW = Number(dd['box.width']) > 0 ? px(Number(dd['box.width'])) : rect.width
    const minH = Number(dd['box.minHeight']) > 0 ? px(Number(dd['box.minHeight'])) : 0
    const maxH = Number(dd['box.maxHeight']) > 0 ? px(Number(dd['box.maxHeight'])) : Math.max(120, window.innerHeight - rect.bottom - 16)
    const popupGap = px(Number(dd['box.popupGap']) || 0)
    const align = dd['box.align'] === 'center' ? 'center' : dd['box.align'] === 'right' ? 'right' : 'left'
    let left = rect.left
    if (align === 'center') left = rect.left + (rect.width - boxW) / 2
    else if (align === 'right') left = rect.right - boxW
    let top = rect.bottom + popupGap
    const rowsHeight = populatedOptionsRef.current.reduce((sum, row) => sum + px(row.rowHeight), 0)
    if (dd['box.popupDirection'] === 'top') top = rect.top - popupGap - Math.min(maxH, rowsHeight || px(Number(dd.rowHeight) || 36))
    setMenuRect({ left, top, width: boxW, maxHeight: Math.max(minH, maxH) })
  }

  useEffect(() => {
    if (!open) return
    updateMenuRect()
    const onDocMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return
      if (pendingValue !== null) {
        onUpdateNode?.(node.id, { selectedOption: pendingValue })
        setPendingValue(null)
      }
      if (dd.clearWhenHitBlank && editable && selectedValue.trim()) {
        if (dd.scrollbarStyle?.resetWhenClear !== false) {
          setQuery('')
          if (menuRef.current) {
            menuRef.current.scrollTop = 0
            menuRef.current.scrollLeft = 0
          }
        }
        onUpdateNode?.(node.id, { selectedOption: '' })
        onEvent?.('valueChange')
        emitDropdownEvent(
          dd,
          { kind: 'clear', type: 'clear', value: '', data: getDropdownOptionData({ label: '', value: '' }, -1) },
          getDropdownOptionData({ label: '', value: '' }, -1),
          view,
          'select',
        )
      }
      setOpen(false)
    }
    document.addEventListener('mousedown', onDocMouseDown)
    window.addEventListener('resize', updateMenuRect)
    window.addEventListener('scroll', updateMenuRect, true)
    return () => {
      document.removeEventListener('mousedown', onDocMouseDown)
      window.removeEventListener('resize', updateMenuRect)
      window.removeEventListener('scroll', updateMenuRect, true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, populatedOptions.length, config])

  const chooseOption = (row: DropdownResolvedRow) => {
    const item = row.option as SelectOption
    if (disabled || !editable || row.disabled || !row.selectable || item.disabled) return
    const changed = !selectItemMatchesValue(item, selectedValue)
    if (config.instant !== false) onUpdateNode?.(node.id, { selectedOption: item.value })
    else setPendingValue(item.value)
    emitDropdownEvent(
      dd,
      {
        kind: 'clickData',
        type: 'clickData',
        data: row.data,
        rowData: row.data,
        value: item.value,
        label: item.label,
        index: row.index,
        selected: true,
      },
      row.data,
      view,
      'select',
    )
    if (changed) {
      onEvent?.('valueChange')
      runNodeComponentEvent(
        node,
        { kind: 'change', type: 'change', oldValue: selectedValue, newValue: item.value, value: item.value, data: row.data },
        view as unknown as Record<string, unknown>,
      )
    }
    setOpen(false)
    setQuery('')
    setHoverIdx(-1)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!editable) return
    if (e.key === 'Escape' && config.escCancelable !== false) {
      setPendingValue(null)
      setOpen(false)
      setQuery('')
      e.preventDefault()
      return
    }
    if (e.key === 'Enter' && open && config.enterEndable !== false) {
      const target = populatedOptions[hoverIdx >= 0 ? hoverIdx : 0]
      if (target) chooseOption(target)
      e.preventDefault()
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!open) setOpen(true)
      if (populatedOptions.length === 0) return
      const dir = e.key === 'ArrowDown' ? 1 : -1
      setHoverIdx((prev) => {
        const next =
          prev < 0
            ? dir > 0
              ? 0
              : populatedOptions.length - 1
            : (prev + dir + populatedOptions.length) % populatedOptions.length
        return next
      })
      e.preventDefault()
    }
  }

  const labelTextStyle: CSSProperties = {
    flex: 1,
    minWidth: 0,
    overflow: 'hidden',
    textOverflow: labelStyle.textOverflow === 'ellipsis' ? 'ellipsis' : 'clip',
    whiteSpace: 'nowrap',
    textAlign: labelStyle.align || 'left',
    textShadow: labelStyle.shadowColor
      ? `${px(Number(labelStyle.shadowOffsetX) || 0)}px ${px(Number(labelStyle.shadowOffsetY) || 0)}px ${px(Number(labelStyle.shadowBlur) || 0)}px ${labelStyle.shadowColor}`
      : undefined,
    pointerEvents: 'none',
  }

  const ddFont = parseSelectFont(dd.labelStyle.font, 14)
  const ddLabelColor = dd.labelStyle.color || '#5bb5f9'
  const ddRowPadding = normalizeSpacing(dd.rowPadding)
  const ddTransitionCss = resolveDropdownTransitionCss(dd.transition, S)
  const ddBorderStyle = dd.borderStyle && typeof dd.borderStyle === 'object' && !Array.isArray(dd.borderStyle) ? dd.borderStyle : {}
  const menuBorderWidth = Number(ddBorderStyle.width) > 0 ? Number(ddBorderStyle.width) : Number(dd['box.borderWidth']) || 0
  const menuBorderColor = Number(ddBorderStyle.width) > 0 ? ddBorderStyle.color : dd['box.borderColor']
  const menuBorderDash = Array.isArray(ddBorderStyle.pattern) && ddBorderStyle.pattern.length > 0 ? 'dashed' : 'solid'
  const menuStyle: CSSProperties = menuRect
    ? {
        ...paintToBackgroundStyle(dd['box.background'], '#0b1b33'),
        position: 'fixed',
        left: menuRect.left,
        top: menuRect.top,
        width: menuRect.width,
        minHeight: Number(dd['box.minHeight']) > 0 ? px(Number(dd['box.minHeight'])) : undefined,
        maxHeight: menuRect.maxHeight,
        overflowY: dd.scrollbarStyle.scrollable === false ? 'hidden' : 'auto',
        overflowX: 'hidden',
        zIndex: 100001,
        boxSizing: 'border-box',
        paddingTop: px((normalizeSpacing(dd.scrollbarStyle.padding ?? [0, 0, 0, 0])[0] || 0) + (Number(dd.scrollbarStyle.trackStyle?.extendSize) || 0)),
        paddingRight: px(Math.max(Number(dd.scrollbarStyle.scrollbarGap) || 0, Number(dd.scrollbarStyle.scrollbarInteractiveSize) || 0)),
        paddingBottom: px((normalizeSpacing(dd.scrollbarStyle.padding ?? [0, 0, 0, 0])[2] || 0) + (Number(dd.scrollbarStyle.trackStyle?.extendSize) || 0)),
        paddingLeft: px((normalizeSpacing(dd.scrollbarStyle.padding ?? [0, 0, 0, 0])[3] || 0) + (Number(dd.scrollbarStyle.trackStyle?.extendSize) || 0)),
        touchAction: dd.scrollbarStyle.pannable !== false ? 'pan-y' : 'none',
        scrollBehavior: dd.scrollbarStyle.momentumScroll !== false ? 'smooth' : 'auto',
        overscrollBehavior: 'contain',
        backgroundImage: isUrl(dd.image) ? `url("${dd.image}")` : undefined,
        backgroundSize: isUrl(dd.image) ? 'cover' : undefined,
        backgroundPosition: isUrl(dd.image) ? 'center' : undefined,
        border: `${px(menuBorderWidth)}px ${menuBorderDash} ${paintToCss(menuBorderColor, '#ffffff')}`,
        borderRadius: px(Number(ddBorderStyle.cornerRadius) > 0 ? Number(ddBorderStyle.cornerRadius) : Number(dd['box.cornerRadius']) || 0),
        boxShadow: dd['box.shadow']
          ? `${px(Number(dd['box.shadowOffsetX']) || 0)}px ${px(Number(dd['box.shadowOffsetY']) || 0)}px ${px(Number(dd['box.shadowBlur']) || 0)}px ${paintToCss(dd['box.shadowColor'], 'rgba(9,18,41,0.8)')}`
          : undefined,
        color: ddLabelColor,
        fontSize: px(ddFont.fontSize),
        fontFamily: ddFont.fontFamily,
        pointerEvents: 'auto',
        scrollbarColor: `${dd.scrollbarStyle.autoHideScrollbar && !menuHover && hoverIdx < 0 ? 'transparent' : paintToCss(dd.scrollbarStyle.scrollbarColor, 'rgba(91,181,249,0.2)')} ${paintToCss(dd.scrollbarStyle.trackStyle?.color, 'transparent')}`,
        scrollbarWidth: dd.scrollbarStyle.scrollbarWidthAbsolute
          ? 'auto'
          : Number(dd.scrollbarStyle.scrollbarWidth) <= 4
            ? 'thin'
            : 'auto',
        transition: ddTransitionCss,
      }
    : {}


  const selectPop = (config.popoverStyle ?? {}) as Record<string, any>
  const selectPopTrigger = String(selectPop.trigger ?? '')
  const selectPopImage = String(selectPop.image ?? '').trim()
  const showSelectPopover =
    Boolean(selectPopImage) &&
    (selectPopTrigger === 'hover'
      ? hovered || popoverOpen
      : selectPopTrigger === 'focus'
        ? focused
        : selectPopTrigger === 'click'
          ? popoverOpen
          : false)
  const popWidth = Number(selectPop.width) > 0 ? px(Number(selectPop.width)) : undefined
  const popHeight = Number(selectPop.height) > 0 ? px(Number(selectPop.height)) : undefined
  const popDistance = px(Math.max(0, Number(selectPop.distance) || 0))
  const selectPopStyle: CSSProperties = {
    position: 'absolute',
    zIndex: 100002,
    pointerEvents: 'none',
    width: popWidth,
    height: popHeight,
    maxWidth: popWidth ? undefined : px(220),
    padding: px(4),
    boxSizing: 'border-box',
    borderRadius: px(4),
    border: `${px(1)}px solid ${paintToCss(dd['box.borderColor'], '#5bb5f9')}`,
    background: paintToCss(dd['box.background'], '#0b1b33'),
  }
  const selectPopPlacement = String(selectPop.placement ?? 'left')
  if (selectPopPlacement === 'top') {
    selectPopStyle.left = '50%'
    selectPopStyle.top = `calc(-100% - ${popDistance}px)`
    selectPopStyle.transform = 'translateX(-50%)'
    selectPopStyle.bottom = 'auto'
  } else if (selectPopPlacement === 'bottom') {
    selectPopStyle.left = '50%'
    selectPopStyle.top = `calc(100% + ${popDistance}px)`
    selectPopStyle.transform = 'translateX(-50%)'
  } else if (selectPopPlacement === 'right') {
    selectPopStyle.left = `calc(100% + ${popDistance}px)`
    selectPopStyle.top = '50%'
    selectPopStyle.transform = 'translateY(-50%)'
  } else if (selectPopPlacement === 'topLeft') {
    selectPopStyle.left = 0
    selectPopStyle.top = `calc(-100% - ${popDistance}px)`
  } else if (selectPopPlacement === 'topRight') {
    selectPopStyle.right = 0
    selectPopStyle.top = `calc(-100% - ${popDistance}px)`
    selectPopStyle.left = 'auto'
  } else if (selectPopPlacement === 'rightTop') {
    selectPopStyle.left = `calc(100% + ${popDistance}px)`
    selectPopStyle.top = 0
  } else if (selectPopPlacement === 'rightBottom') {
    selectPopStyle.left = `calc(100% + ${popDistance}px)`
    selectPopStyle.bottom = 0
    selectPopStyle.top = 'auto'
  } else if (selectPopPlacement === 'bottomRight') {
    selectPopStyle.right = 0
    selectPopStyle.top = `calc(100% + ${popDistance}px)`
    selectPopStyle.left = 'auto'
  } else if (selectPopPlacement === 'bottomLeft') {
    selectPopStyle.left = 0
    selectPopStyle.top = `calc(100% + ${popDistance}px)`
  } else if (selectPopPlacement === 'leftBottom') {
    selectPopStyle.right = `calc(100% + ${popDistance}px)`
    selectPopStyle.bottom = 0
    selectPopStyle.left = 'auto'
    selectPopStyle.top = 'auto'
  } else if (selectPopPlacement === 'leftTop') {
    selectPopStyle.right = `calc(100% + ${popDistance}px)`
    selectPopStyle.top = 0
    selectPopStyle.left = 'auto'
  } else {
    selectPopStyle.right = `calc(100% + ${popDistance}px)`
    selectPopStyle.top = '50%'
    selectPopStyle.transform = 'translateY(-50%)'
  }

  useEffect(() => {
    if (!open) return
    const style = dd.scrollbarStyle ?? {}
    const auto = style.autoScrollStyle ?? {}
    const direction = String(auto.direction ?? '').toLowerCase()
    if (direction !== 'h' && direction !== 'v') return
    const el = menuRef.current
    if (!el) return
    const step = Math.max(0.1, Number(auto.step) || 1)
    const animationType = String(auto.animationType ?? 'loop')
    const walkDistance = Math.max(1, Number(auto.walkDistance) || 20)
    const pauseDuration = Math.max(0, Number(auto.pauseDuration) || 0)
    let dirSign = 1
    let walked = 0
    let pausedUntil = 0
    let timer = 0
    timer = window.setInterval(() => {
      if (!menuRef.current) return
      if (auto.pauseWhenHover !== false && hoverIdxRef.current >= 0) return
      const now = Date.now()
      if (now < pausedUntil) return
      const view = menuRef.current
      const horizontal = direction === 'h'
      const limit = horizontal ? view.scrollWidth - view.clientWidth : view.scrollHeight - view.clientHeight
      if (limit <= 0) return
      const delta = step * (animationType === 'pingpong' ? dirSign : 1)
      let pos = (horizontal ? view.scrollLeft : view.scrollTop) + delta
      if (animationType === 'pingpong') {
        if (pos >= limit) { pos = limit; dirSign = -1 }
        else if (pos <= 0) { pos = 0; dirSign = 1 }
      } else if (pos > limit) pos = 0
      if (horizontal) menuRef.current.scrollLeft = pos
      else menuRef.current.scrollTop = pos
      walked += Math.abs(animationType === 'pingpong' ? Math.abs(delta) : pos === 0 ? limit : Math.abs(delta))
      if (animationType === 'walk-stop' && walked >= walkDistance) {
        walked = 0
        pausedUntil = now + pauseDuration
      }
    }, 16)
    return () => window.clearInterval(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dd.scrollbarStyle])

  return (
    <>
      <div
        ref={rootRef}
        tabIndex={disabled ? undefined : 0}
        style={rootStyle}
        onMouseEnter={() => {
          if (popoverTimerRef.current) {
            window.clearTimeout(popoverTimerRef.current)
            popoverTimerRef.current = null
          }
          setHovered(true)
          if (selectPopTrigger === 'hover') setPopoverOpen(true)
        }}
        onMouseLeave={() => {
          setHovered(false)
          if (selectPopTrigger === 'hover' && selectPop.hideLater !== false) {
            if (popoverTimerRef.current) window.clearTimeout(popoverTimerRef.current)
            popoverTimerRef.current = window.setTimeout(() => {
              setPopoverOpen(false)
              popoverTimerRef.current = null
            }, 160)
          } else if (selectPopTrigger === 'hover') {
            setPopoverOpen(false)
          }
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false)
          if (pendingValue !== null) {
            onUpdateNode?.(node.id, { selectedOption: pendingValue })
            setPendingValue(null)
          }
        }}
        onKeyDown={handleKeyDown}
        onClick={() => {
          if (!editable) return
          if (selectPopTrigger === 'click') setPopoverOpen((v) => !v)
          if (!open) updateMenuRect()
          setOpen((v) => !v)
        }}
      >
        {showSelectPopover ? (
          <div style={selectPopStyle}>
            <img src={selectPopImage} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block' }} />
          </div>
        ) : null}
        {config.prefixStyle.icon ? (
          <span style={{ marginLeft: px(Number(config.prefixStyle.iconLeftGap) || 0), marginRight: px(Number(config.prefixStyle.iconRightGap) || 0), display: 'inline-flex', flexShrink: 0, pointerEvents: 'none' }}>
            {optionIconNode(config.prefixStyle.icon, px(Number(config.prefixStyle.iconWidth) || 0), px(Number(config.prefixStyle.iconHeight) || 0), config.prefixStyle.textColor || labelColor)}
          </span>
        ) : null}
        {config.prefixStyle.text ? (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              height: '100%',
              flexShrink: 0,
              pointerEvents: 'none',
              paddingLeft: px(Number(config.prefixStyle.textLeftGap) || 0),
              paddingRight: px(Number(config.prefixStyle.textRightGap) || 0),
              background: config.prefixStyle.textBackground ? paintToCss(config.prefixStyle.textBackground, 'transparent') : undefined,
              color: config.prefixStyle.textColor || labelColor,
              fontFamily: parseSelectFont(config.prefixStyle.textFont, 14).fontFamily,
              fontSize: px(parseSelectFont(config.prefixStyle.textFont, 14).fontSize),
              fontStyle: parseSelectFont(config.prefixStyle.textFont, 14).fontStyle,
              fontWeight: parseSelectFont(config.prefixStyle.textFont, 14).fontWeight === 'bold' ? 700 : 400,
            }}
          >
            {config.prefixStyle.text}
          </span>
        ) : null}
        {option?.icon ? (
          <span style={{ display: 'inline-flex', flexShrink: 0, pointerEvents: 'none' }}>
            {optionIconNode(option.icon, px(Number(config.iconStyle.width) || 14), px(Number(config.iconStyle.height) || 14), labelColor)}
          </span>
        ) : null}
        <span style={labelTextStyle}>{displayText}</span>
        {showClear ? (
          <button
            type="button"
            style={{
              width: px(Number(clearButton.width) || 16),
              height: px(Number(clearButton.height) || 16),
              marginRight: px(Number(clearButton.rightGap) || 0),
              padding: 0,
              border: 'none',
              background: 'transparent',
              cursor: clearButton.cursor || 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              pointerEvents: 'auto',
              color: labelColor || '#94a3b8',
            }}
            onClick={(e) => {
              e.stopPropagation()
              if (!editable) return
              if (pendingValue !== null) setPendingValue(null)
              onUpdateNode?.(node.id, { selectedOption: '' })
              onEvent?.('valueChange')
              if (dd.scrollbarStyle?.resetWhenClear !== false) {
                setQuery('')
                if (menuRef.current) {
                  menuRef.current.scrollTop = 0
                  menuRef.current.scrollLeft = 0
                }
              }
              setOpen(false)
            }}
            onMouseDown={(e) => e.preventDefault()}
          >
            {clearButton.icon ? optionIconNode(clearButton.icon, px(Number(clearButton.width) || 16), px(Number(clearButton.height) || 16), labelColor) : '×'}
          </button>
        ) : null}
        {dropdown.icon ? (
          <span style={{ display: 'inline-flex', flexShrink: 0, pointerEvents: 'none', marginLeft: px(Number(dropdown.rightGap) || 0) - px(Math.max(padRight, Number(dropdown.rightGap) || 0)) }}>
            {optionIconNode(dropdown.icon, px(Number(dropdown.width) || 12), px(Number(dropdown.height) || 12), dropdownColor)}
          </span>
        ) : (
          <svg
            width={px(Number(dropdown.width) || 12)}
            height={px(Number(dropdown.height) || 12)}
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
            style={{ flexShrink: 0, pointerEvents: 'none', marginLeft: px(Number(dropdown.rightGap) || 0) - px(Math.max(padRight, Number(dropdown.rightGap) || 0)) }}
          >
            <path d="M2.2 4.4L6 8.2l3.8-3.8" stroke={paintToCss(dropdownColor, '#5bb5f9')} strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      {open && menuRect ? (
        <div
          ref={menuRef}
          style={menuStyle}
          onMouseEnter={() => setMenuHover(true)}
          onMouseLeave={() => {
            setMenuHover(false)
            setHoverIdx(-1)
          }}
          onWheel={(e) => {
            const scrollStyle = dd.scrollbarStyle ?? {}
            if (scrollStyle.stopPropagation) e.stopPropagation()
            if (scrollStyle.scrollable === false) return
            const speed = Math.max(0.01, Number(scrollStyle.scrollSpeed) || 1)
            if (speed !== 1) {
              e.preventDefault()
              e.currentTarget.scrollTop += e.deltaY * speed
              e.currentTarget.scrollLeft += e.deltaX * speed
            }
          }}
        >
          {config.searchable ? (
            <div style={{ padding: px(6), borderBottom: `1px solid ${paintToCss(dd.separatorStyle?.color, 'rgba(145,175,255,0.3)')}` }}>
              <input
                autoFocus
                value={query}
                placeholder="搜索…"
                onFocus={(e) => {
                  if (config.selectTextOnFocus !== false) e.currentTarget.select()
                }}
                onChange={(e) => {
                  const next = e.target.value.slice(0, config.maxLength || 100)
                  setQuery(next)
                  const code = String(config.remoteSearchFunc ?? '').trim()
                  if (code) callFunction(code, ['event', 'data', 'view'], [{ value: next }, options, { width: node.width, height: node.height }])
                }}
                style={{
                  width: '100%',
                  height: px(26),
                  boxSizing: 'border-box',
                  background: 'rgba(15,23,42,0.7)',
                  border: `1px solid ${paintToCss(dd['box.borderColor'], '#5bb5f9')}`,
                  borderRadius: px(4),
                  padding: `0 ${px(6)}`,
                  color: ddLabelColor,
                  fontSize: px(12),
                  outline: 'none',
                }}
              />
            </div>
          ) : null}
          {populatedOptions.length === 0 ? (
            <div style={{ padding: px(12), display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: px(6), minHeight: px(48), color: ddLabelColor }}>
              {dd.emptyStyle?.image && isUrl(dd.emptyStyle.image) ? (
                <img
                  src={dd.emptyStyle.image}
                  alt=""
                  draggable={false}
                  style={{
                    maxWidth: px(Number(dd.emptyStyle.width) || 130),
                    maxHeight: px(Number(dd.emptyStyle.height) || 135),
                    opacity: 0.85,
                  }}
                />
              ) : null}
              {dd.emptyStyle?.label ? (
                <span style={{ fontSize: px(ddFont.fontSize), fontFamily: ddFont.fontFamily, color: ddLabelColor }}>
                  {String(dd.emptyStyle.label)}
                </span>
              ) : !dd.emptyStyle?.image || !isUrl(dd.emptyStyle.image) ? (
                <span>{'无数据'}</span>
              ) : null}
            </div>
          ) : (
            populatedOptions.map((row, index) => {
              const item = row.option as SelectOption & Record<string, any>
              const isSelectedOption = selectItemMatchesValue(item, selectedValue)
              const isHover = hoverIdx === index
              const isDisabledOption = row.disabled
              const isTitle = item.type === 'title' || item.isTitle === true
              const isSeparator = item.type === 'separator' || item.separator === true
              if (isTitle) {
                const titleFont = parseSelectFont(dd.titleStyle?.font, 14)
                return (
                  <div
                    key={`title-${item.value}-${index}`}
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
                      flexShrink: 0,
                    }}
                  >
                    {item.label || item.value}
                  </div>
                )
              }
              if (isSeparator) {
                return (
                  <div
                    key={`sep-${item.value}-${index}`}
                    style={{
                      height: px(Math.max(1, Number(dd.separatorStyle?.width) || 1)),
                      margin: `${px(ddRowPadding[0] + 8)}px ${px(ddRowPadding[1] + 20)}px`,
                      background: paintToCss(dd.separatorStyle?.color, 'rgba(145,175,255,0.3)'),
                    }}
                  />
                )
              }
              const backgroundPattern = Array.isArray(dd.rowBackgroundPattern)
                ? dd.rowBackgroundPattern.map((v: unknown) => String(v ?? '')).filter(Boolean)
                : []
              let rowBg = backgroundPattern.length > 0 ? backgroundPattern[index % backgroundPattern.length] : ''
              if (isSelectedOption && dd.selectStyle.background) rowBg = dd.selectStyle.background
              else if (isHover && dd.hoverStyle.background) rowBg = dd.hoverStyle.background
              if (isDisabledOption && dd.disabledStyle.background) rowBg = dd.disabledStyle.background
              if (typeof item.background === 'string' && item.background.trim()) rowBg = item.background
              if (row.background) rowBg = row.background
              const rowColor = row.labelColor
                ? row.labelColor
                : isDisabledOption
                  ? dd.disabledStyle.labelColor || ddLabelColor
                  : isSelectedOption
                    ? dd.selectStyle.labelColor || ddLabelColor
                    : isHover
                      ? dd.hoverStyle.labelColor || ddLabelColor
                      : ddLabelColor
              const rowBackgroundImage = isDisabledOption
                ? dd.disabledStyle.backgroundImage || dd.rowBackgroundImage
                : isSelectedOption
                  ? dd.selectStyle.backgroundImage || dd.rowBackgroundImage
                  : isHover
                    ? dd.hoverStyle.backgroundImage || dd.rowBackgroundImage
                    : dd.rowBackgroundImage
              const rowLine = dd.rowLineStyle && typeof dd.rowLineStyle === 'object' ? dd.rowLineStyle : {}
              const rowLineWidth = Math.max(0, Number(rowLine.width) || 0)
              const separatorWidth = Math.max(0, Number(dd.separatorStyle?.width) || 0)
              const bottomWidth = rowLineWidth > 0 ? rowLineWidth : separatorWidth
              const bottomColor = rowLineWidth > 0 ? rowLine.color : dd.separatorStyle?.color
              const bottomPattern = rowLineWidth > 0 && Array.isArray(rowLine.pattern) && rowLine.pattern.length > 0
              const iconStyle = dd.iconStyle || {}
              const iconRaw = item.icon || iconStyle.icon || dd.rowIcon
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
              const checkIcon = isSelectedOption ? checkStyle.checkIcon : checkStyle.uncheckIcon
              const badgeStyle = dd.badgeStyle && typeof dd.badgeStyle === 'object' ? dd.badgeStyle : {}
              const badgeW = Number(badgeStyle.width) || 16
              const badgeH = Number(badgeStyle.height) || 16
              const badgeGap = Number(badgeStyle.gap) || 0
              const badgeRightGap = Number(badgeStyle.rightGap) || 0
              const badgeFloat = Boolean(badgeStyle.float)
              const badgeColor = String(badgeStyle.color || rowColor)
              return (
                <div
                  key={`${item.value}-${index}`}
                  data-dropdown-row="true"
                  onMouseEnter={() => {
                    if (isDisabledOption) return
                    setHoverIdx(index)
                    emitDropdownEvent(
                      dd,
                      { kind: 'enterData', type: 'enterData', data: row.data, rowData: row.data, value: item.value, index },
                      row.data,
                      view,
                      'select',
                    )
                  }}
                  onMouseLeave={() => {
                    emitDropdownEvent(
                      dd,
                      { kind: 'leaveData', type: 'leaveData', data: row.data, rowData: row.data, value: item.value, index },
                      row.data,
                      view,
                      'select',
                    )
                  }}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => chooseOption(row)}
                  style={{
                    height: px(row.rowHeight),
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'center',
                    padding: `${px(ddRowPadding[0])}px ${px(ddRowPadding[1])}px ${px(ddRowPadding[2])}px ${px(ddRowPadding[3])}px`,
                    cursor: isDisabledOption ? dd.disabledStyle.cursor || 'not-allowed' : row.selectable ? String(dd.rowDragStyle?.cursor || '').trim() || 'pointer' : 'default',
                    color: paintToCss(rowColor, '#ffffff'),
                    fontFamily: ddFont.fontFamily,
                    fontSize: px(ddFont.fontSize),
                    fontWeight: ddFont.fontWeight === 'bold' ? 700 : 400,
                    fontStyle: ddFont.fontStyle,
                    ...(rowBg ? paintToBackgroundStyle(rowBg, 'transparent') : {}),
                    backgroundImage: rowBackgroundImage ? `url("${rowBackgroundImage}")` : undefined,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    borderBottom:
                      bottomWidth > 0
                        ? `${px(bottomWidth)}px ${bottomPattern ? 'dashed' : 'solid'} ${paintToCss(bottomColor, 'rgba(145,175,255,0.3)')}`
                        : 'none',
                    overflow: 'hidden',
                    whiteSpace: dd.labelStyle.overflow === 'break' ? 'normal' : 'nowrap',
                    textOverflow: dd.labelStyle.overflow === 'ellipsis' ? 'ellipsis' : 'clip',
                    opacity: item.__dragging__ ? Math.max(0, Number(dd.rowDragStyle?.draggingRowOpacity) || 0.5) : 1,
                    transition: ddTransitionCss,
                    flexShrink: 0,
                  }}
                >
                  {dd.checkMode ? (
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
                        color: paintToCss(isSelectedOption ? dd.selectStyle.labelColor || ddLabelColor : ddLabelColor, '#5bb5f9'),
                        fontSize: Math.max(8, Math.min(checkW, checkH) * 0.85),
                        lineHeight: 1,
                      }}
                    >
                      {checkIcon && isUrl(checkIcon) ? (
                        <img src={checkIcon} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      ) : checkIcon ? (
                        <span>{String(checkIcon)}</span>
                      ) : isSelectedOption ? (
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
                        color: paintToCss(rowColor, '#ffffff'),
                        fontSize: Math.max(8, Math.min(iconW, iconH) * 0.85),
                        lineHeight: 1,
                      }}
                    >
                      {isUrl(iconRaw) ? (
                        <img src={iconRaw} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                      ) : (
                        <span>{String(iconRaw)}</span>
                      )}
                    </span>
                  ) : null}
                  <span
                    style={{
                      minWidth: 0,
                      flex: 1,
                      overflow: 'hidden',
                      textOverflow: dd.labelStyle.overflow === 'ellipsis' ? 'ellipsis' : 'clip',
                      whiteSpace: dd.labelStyle.overflow === 'break' ? 'normal' : 'nowrap',
                      textAlign: dd.labelStyle.align || 'left',
                    }}
                  >
                    {item.label || item.value}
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
                          border: `1px solid ${paintToCss(badgeItemColor, rowColor)}`,
                          color: paintToCss(badgeItemColor, rowColor),
                          fontSize: Math.max(8, Math.min(badgeW, badgeH) * 0.6),
                          lineHeight: 1,
                          flexShrink: 0,
                        }}
                      >
                        {badgeRecord.icon && isUrl(badgeRecord.icon) ? (
                          <img src={badgeRecord.icon} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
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
    </>
  )
}
