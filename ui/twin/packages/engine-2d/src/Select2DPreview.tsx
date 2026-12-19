import type { Node2D, NodeEventTrigger } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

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
function normalizeSpacing(value: unknown): [number, number, number, number] {
  if (Array.isArray(value)) {
    const n = value.map((v) => Number(v) || 0)
    return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 0]
  }
  const n = Number(value) || 0
  return [n, n, n, n]
}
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
  const [menuRect, setMenuRect] = useState<{ left: number; top: number; width: number; maxHeight: number } | null>(null)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const menuRef = useRef<HTMLDivElement | null>(null)

  const disabled = Boolean(node.disabled || config.disabled)
  const warning = Boolean(config.warning)
  const editable = !disabled && !config.readonly && config.selectable !== false
  const valueInfo = resolveSelectValue(node.selectedOption, options, Boolean(config.invalidValueVisible))
  const option = valueInfo.item
  const selectedValue = valueInfo.value
  const isPlaceholder = valueInfo.isPlaceholder

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter((item) => item.label.toLowerCase().includes(q) || item.value.toLowerCase().includes(q))
  }, [options, query])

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
    const dd = config.dropdownProperties
    const boxW = Number(dd['box.width']) > 0 ? px(Number(dd['box.width'])) : rect.width
    const minH = Number(dd['box.minHeight']) > 0 ? px(Number(dd['box.minHeight'])) : 0
    const maxH = Number(dd['box.maxHeight']) > 0 ? px(Number(dd['box.maxHeight'])) : Math.max(120, window.innerHeight - rect.bottom - 16)
    const popupGap = px(Number(dd['box.popupGap']) || 0)
    const align = dd['box.align'] === 'center' ? 'center' : dd['box.align'] === 'right' ? 'right' : 'left'
    let left = rect.left
    if (align === 'center') left = rect.left + (rect.width - boxW) / 2
    else if (align === 'right') left = rect.right - boxW
    let top = rect.bottom + popupGap
    if (dd['box.popupDirection'] === 'top') top = rect.top - popupGap - Math.min(maxH, minH || px(Number(dd.rowHeight) || 36) * Math.min(filteredOptions.length || 1, 6))
    setMenuRect({ left, top, width: boxW, maxHeight: Math.max(minH, maxH) })
  }

  useEffect(() => {
    if (!open) return
    updateMenuRect()
    const onDocMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return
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
  }, [open, filteredOptions.length, config])

  const chooseOption = (item: SelectOption) => {
    if (disabled || !editable || item.disabled) return
    const changed = !selectItemMatchesValue(item, selectedValue)
    onUpdateNode?.(node.id, { selectedOption: item.value })
    if (changed) {
      onEvent?.('valueChange')
      const code = String(config.handleEvent ?? '').trim()
      if (code) {
        const dataApi = { ...item, getDisplayName: () => item.label, getName: () => item.value, s: (k: string) => (item as any)[k] }
        callFunction(code, ['event', 'data', 'view'], [{ kind: 'change', newValue: item.value, data: dataApi }, dataApi, { width: node.width, height: node.height }])
      }
    }
    setOpen(false)
    setQuery('')
    setHoverIdx(-1)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (!editable) return
    if (e.key === 'Escape' && config.escCancelable !== false) {
      setOpen(false)
      setQuery('')
      e.preventDefault()
      return
    }
    if (e.key === 'Enter' && open && config.enterEndable !== false) {
      const target = filteredOptions[hoverIdx >= 0 ? hoverIdx : 0]
      if (target) chooseOption(target)
      e.preventDefault()
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!open) setOpen(true)
      if (filteredOptions.length === 0) return
      const dir = e.key === 'ArrowDown' ? 1 : -1
      setHoverIdx((prev) => {
        const next = prev < 0 ? (dir > 0 ? 0 : filteredOptions.length - 1) : (prev + dir + filteredOptions.length) % filteredOptions.length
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

  const populatedOptions = filteredOptions
  const dd = config.dropdownProperties
  const ddRowHeight = Math.max(1, Number(dd.rowHeight) || 36)
  const ddFont = parseSelectFont(dd.labelStyle.font, 14)
  const ddLabelColor = dd.labelStyle.color || '#5bb5f9'
  const ddRowPadding = normalizeSpacing(dd.rowPadding)
  const menuStyle: CSSProperties = menuRect
    ? {
        position: 'fixed',
        left: menuRect.left,
        top: menuRect.top,
        width: menuRect.width,
        maxHeight: menuRect.maxHeight,
        overflowY: 'auto',
        zIndex: 100001,
        boxSizing: 'border-box',
        background: paintToCss(dd['box.background'], '#0b1b33'),
        border: `${px(Number(dd['box.borderWidth']) || 0)}px solid ${paintToCss(dd['box.borderColor'], '#ffffff')}`,
        borderRadius: px(Number(dd['box.cornerRadius']) || 0),
        boxShadow: dd['box.shadow']
          ? `${px(Number(dd['box.shadowOffsetX']) || 0)}px ${px(Number(dd['box.shadowOffsetY']) || 0)}px ${px(Number(dd['box.shadowBlur']) || 0)}px ${paintToCss(dd['box.shadowColor'], 'rgba(9,18,41,0.8)')}`
          : undefined,
        color: ddLabelColor,
        fontSize: px(ddFont.fontSize),
        fontFamily: ddFont.fontFamily,
        pointerEvents: 'auto',
        scrollbarColor: `${dd.scrollbarStyle.scrollbarColor} transparent`,
      }
    : {}
  const ddTrack = dd.scrollbarStyle.trackStyle
  if (ddTrack?.color && menuStyle) {
    // CSS scrollbar track color is not widely styleable; keep scrollbarColor for thumb.
  }

  return (
    <>
      <div
        ref={rootRef}
        tabIndex={disabled ? undefined : 0}
        style={rootStyle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onKeyDown={handleKeyDown}
        onClick={() => {
          if (!editable) return
          if (!open) updateMenuRect()
          setOpen((v) => !v)
        }}
      >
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
              onUpdateNode?.(node.id, { selectedOption: '' })
              onEvent?.('valueChange')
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
        <div ref={menuRef} style={menuStyle} onMouseLeave={() => setHoverIdx(-1)}>
          {config.searchable ? (
            <div style={{ padding: px(6), borderBottom: `1px solid ${paintToCss(dd.separatorStyle?.color, 'rgba(145,175,255,0.3)')}` }}>
              <input
                autoFocus
                value={query}
                placeholder="搜索…"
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
            <div style={{ padding: px(12), display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: px(48), color: ddLabelColor }}>
              {dd.emptyStyle?.image && isUrl(dd.emptyStyle.image) ? (
                <img src={dd.emptyStyle.image} alt="" style={{ maxWidth: px(Number(dd.emptyStyle.width) || 130), maxHeight: px(Number(dd.emptyStyle.height) || 135), opacity: 0.85 }} />
              ) : (
                <span>{'无数据'}</span>
              )}
            </div>
          ) : (
            populatedOptions.map((item, index) => {
              const isSelectedOption = selectItemMatchesValue(item, selectedValue)
              const isHover = hoverIdx === index
              const isDisabledOption = Boolean(item.disabled)
              const backgroundPattern = Array.isArray(dd.rowBackgroundPattern) ? dd.rowBackgroundPattern.map((v: unknown) => String(v ?? '')).filter(Boolean) : []
              let rowBg = backgroundPattern.length > 0 ? backgroundPattern[index % backgroundPattern.length] : ''
              if (isSelectedOption && dd.selectStyle.background) rowBg = dd.selectStyle.background
              else if (isHover && dd.hoverStyle.background) rowBg = dd.hoverStyle.background
              if (isDisabledOption && dd.disabledStyle.background) rowBg = dd.disabledStyle.background
              const rowColor = isDisabledOption
                ? dd.disabledStyle.labelColor || ddLabelColor
                : isSelectedOption
                  ? dd.selectStyle.labelColor || ddLabelColor
                  : isHover
                    ? dd.hoverStyle.labelColor || ddLabelColor
                    : ddLabelColor
              const rowBackgroundImage = isSelectedOption
                ? dd.selectStyle.backgroundImage || dd.rowBackgroundImage
                : isHover
                  ? dd.hoverStyle.backgroundImage || dd.rowBackgroundImage
                  : dd.rowBackgroundImage
              return (
                <div
                  key={`${item.value}-${index}`}
                  onMouseEnter={() => !isDisabledOption && setHoverIdx(index)}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => chooseOption(item)}
                  style={{
                    height: px(ddRowHeight),
                    boxSizing: 'border-box',
                    display: 'flex',
                    alignItems: 'center',
                    padding: `${px(ddRowPadding[0])}px ${px(ddRowPadding[1])}px ${px(ddRowPadding[2])}px ${px(ddRowPadding[3])}px`,
                    cursor: isDisabledOption ? dd.disabledStyle.cursor || 'not-allowed' : 'pointer',
                    color: paintToCss(rowColor, '#ffffff'),
                    fontFamily: ddFont.fontFamily,
                    fontSize: px(ddFont.fontSize),
                    fontWeight: ddFont.fontWeight === 'bold' ? 700 : 400,
                    fontStyle: ddFont.fontStyle,
                    background: rowBg ? paintToCss(rowBg, 'transparent') : undefined,
                    backgroundImage: rowBackgroundImage ? `url("${rowBackgroundImage}")` : undefined,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    overflow: 'hidden',
                    whiteSpace: 'nowrap',
                    textOverflow: dd.labelStyle.overflow === 'ellipsis' ? 'ellipsis' : 'clip',
                  }}
                >
                  {dd.checkMode ? (
                    <span style={{ width: px(Number(dd.checkIconStyle.width) || 15), display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginRight: px(Number(dd.checkIconStyle.rightGap) || 6), color: paintToCss(isSelectedOption ? dd.selectStyle.labelColor || ddLabelColor : ddLabelColor, '#5bb5f9') }}>
                      {isSelectedOption ? '✓' : ''}
                    </span>
                  ) : null}
                  {item.icon ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', marginRight: px(Number(dd.iconStyle.rightGap) || 6), flexShrink: 0 }}>
                      {optionIconNode(item.icon, px(Number(dd.iconStyle.width) || 12), px(Number(dd.iconStyle.height) || 12), rowColor)}
                    </span>
                  ) : null}
                  <span style={{ minWidth: 0, flex: 1, overflow: 'hidden', textOverflow: dd.labelStyle.overflow === 'ellipsis' ? 'ellipsis' : 'clip', textAlign: dd.labelStyle.align || 'left' }}>
                    {item.label || item.value}
                  </span>
                </div>
              )
            })
          )}
        </div>
      ) : null}
    </>
  )
}
