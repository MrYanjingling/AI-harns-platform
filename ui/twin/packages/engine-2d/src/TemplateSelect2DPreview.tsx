import type { Node2D } from '@twin-studio/schema'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

import {
  DEFAULT_TEMPLATE_SELECT_CLEAR_ICON,
  DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON,
  getTemplateSelectOptions,
  optionMatchesTemplateToken,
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
  const rootRef = useRef<HTMLDivElement | null>(null)
  const wc = node.widgetConfig ?? {}
  const sv = resolveTemplateSelectVisual(node, { hovered, focused, editing: open })
  const S = scale || 1
  const px = (value: number) => value * S
  const options = getTemplateSelectOptions(node)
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
  const visibleOptions = options.filter((item) => item.visible !== false)
  const dropdown = sv.dropdown

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const emit = (nativeEvent: unknown, type: string, value: string, option?: TemplateSelectOption) => {
    runTemplateSelectHandleEvent(node, { type, nativeEvent, value, option })
  }

  const commitValue = (next: string, nativeEvent: unknown, option?: TemplateSelectOption) => {
    onUpdateNode?.(node.id, { selectedOption: next })
    emit(nativeEvent, 'change', next, option)
  }

  const selectOption = (option: TemplateSelectOption, nativeEvent: unknown) => {
    if (sv.disabled || option.disabled) return
    commitValue(option.value || option.label, nativeEvent, option)
    setOpen(false)
    setFocused(false)
  }

  const clearValue = (nativeEvent: unknown) => {
    if (sv.disabled) return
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
    cursor: sv.cursor,
    overflow: 'visible',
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
      ? hovered || open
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
    !sv.disabled &&
    (!sv.clearShowWhenHover || hovered || focused || open)
  const clearDefault = sv.clearIcon === DEFAULT_TEMPLATE_SELECT_CLEAR_ICON
  const dropdownDefault = sv.dropdownIcon.icon === DEFAULT_TEMPLATE_SELECT_DROPDOWN_ICON
  const selectedIcon = selectedOption?.icon
  const textColor = hasValue ? selectedOption?.labelColor || sv.textColor : sv.placeholderColor
  const iconReserve = sv.dropdownIcon.width + sv.dropdownIcon.rightGap + 4
  const clearReserve = showClear ? sv.clearWidth + sv.clearRightGap + 2 : 0
  const prefixVisible = Boolean(sv.prefixText || sv.prefixIcon.trim())

  const dropdownPanelStyle: CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 'calc(100% + 4px)',
    zIndex: 50,
    minWidth: '100%',
    width: '100%',
    maxHeight: px(dropdown.boxMaxHeight),
    overflowY: dropdown.scrollable ? 'auto' : 'hidden',
    boxSizing: 'border-box',
    background: dropdown.boxBackground,
    border: `${px(dropdown.boxBorderWidth)}px solid ${dropdown.boxBorderColor}`,
    borderRadius: px(dropdown.boxCornerRadius),
    boxShadow: dropdown.boxShadow
      ? `${px(dropdown.boxShadowOffsetX)}px ${px(dropdown.boxShadowOffsetY)}px ${px(dropdown.boxShadowBlur)}px ${dropdown.boxShadowColor}`
      : undefined,
    scrollbarColor: `${dropdown.scrollbarColor} transparent`,
    scrollbarWidth: dropdown.scrollbarWidth <= 4 ? 'thin' : 'auto',
    fontFamily: dropdown.fontFamily,
    fontSize: px(dropdown.fontSize),
    fontWeight: dropdown.fontWeight === 'bold' ? 700 : 400,
    fontStyle: dropdown.fontStyle,
  }

  return (
    <div
      ref={rootRef}
      style={rootStyle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => {
        setHovered(false)
        setRowHovered(null)
      }}
      onMouseDown={() => {
        if (!sv.disabled) setFocused(true)
      }}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
      onClick={(e) => {
        const target = e.target as HTMLElement
        if (target.closest('[data-ts-menu="true"]') || target.closest('button')) return
        if (sv.disabled) return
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
          if (sv.disabled) return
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
        <div data-ts-menu="true" style={dropdownPanelStyle} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
          {visibleOptions.length === 0 ? (
            <div style={{ padding: `${px(12)}px ${px(20)}px`, color: dropdown.disabledLabelColor, textAlign: 'center' }}>暂无数据</div>
          ) : null}
          {visibleOptions.map((option, idx) => {
            const optionToken = option.value || option.label
            const isSelected = Boolean(trimmedToken) && optionMatchesTemplateToken(option, trimmedToken)
            const isDisabled = sv.disabled || Boolean(option.disabled)
            const isHovered = rowHovered === idx && !isDisabled
            const background = isDisabled
              ? option.background || dropdown.disabledBackground
              : isSelected
                ? option.background || dropdown.selectBackground
                : isHovered
                  ? option.background || dropdown.hoverBackground
                  : option.background ||
                    (dropdown.rowBackgroundPattern.length > 0
                      ? dropdown.rowBackgroundPattern[idx % dropdown.rowBackgroundPattern.length]
                      : 'transparent')
            const color = isDisabled
              ? dropdown.disabledLabelColor
              : option.labelColor ||
                (isSelected ? dropdown.selectLabelColor : isHovered ? dropdown.hoverLabelColor : dropdown.labelColor)
            return (
              <div
                key={`${optionToken}-${idx}`}
                title={option.toolTip}
                onMouseEnter={() => setRowHovered(idx)}
                onMouseLeave={() => setRowHovered((prev) => (prev === idx ? null : prev))}
                onClick={(e) => {
                  e.stopPropagation()
                  if (isDisabled) return
                  selectOption(option, e.nativeEvent)
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  height: px(dropdown.rowHeight),
                  padding: `0 ${px(dropdown.rowPaddingRight)}px 0 ${px(dropdown.rowPaddingLeft)}px`,
                  boxSizing: 'border-box',
                  background,
                  color,
                  cursor: isDisabled ? dropdown.disabledCursor : 'pointer',
                  fontFamily: dropdown.fontFamily,
                  fontSize: px(dropdown.fontSize),
                  fontWeight: dropdown.fontWeight === 'bold' ? 700 : 400,
                  fontStyle: dropdown.fontStyle,
                  borderBottom:
                    dropdown.separatorWidth > 0 && idx < visibleOptions.length - 1
                      ? `${px(dropdown.separatorWidth)}px solid ${dropdown.separatorColor}`
                      : 'none',
                  whiteSpace: dropdown.labelOverflow === 'ellipsis' ? 'nowrap' : dropdown.labelOverflow === 'break' ? 'normal' : 'nowrap',
                  overflow: dropdown.labelOverflow === 'ellipsis' ? 'hidden' : 'visible',
                  textOverflow: dropdown.labelOverflow === 'ellipsis' ? 'ellipsis' : 'clip',
                }}
              >
                {isSelected ? (
                  <span style={{ width: px(dropdown.iconWidth), marginRight: px(dropdown.iconRightGap), flexShrink: 0, textAlign: 'center' }}>✓</span>
                ) : null}
                {option.icon ? (
                  isUrl(option.icon) ? (
                    <img
                      src={option.icon}
                      alt=""
                      draggable={false}
                      style={{
                        width: px(dropdown.iconWidth),
                        height: px(dropdown.iconHeight),
                        objectFit: 'contain',
                        marginRight: px(dropdown.iconRightGap),
                        transform: `translate(${px(dropdown.iconOffsetX)}px, ${px(dropdown.iconOffsetY)}px)`,
                        flexShrink: 0,
                      }}
                    />
                  ) : (
                    <span style={{ width: px(dropdown.iconWidth), marginRight: px(dropdown.iconRightGap), textAlign: 'center', flexShrink: 0 }}>{option.icon}</span>
                  )
                ) : null}
                <span
                  style={{
                    flex: 1,
                    minWidth: 0,
                    textAlign: dropdown.labelAlign,
                    overflow: 'hidden',
                    textOverflow: dropdown.labelOverflow === 'ellipsis' ? 'ellipsis' : 'clip',
                    whiteSpace: dropdown.labelOverflow === 'break' ? 'normal' : 'nowrap',
                  }}
                >
                  {option.label || option.value}
                </span>
              </div>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
