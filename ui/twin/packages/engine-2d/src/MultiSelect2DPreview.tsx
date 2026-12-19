import type { Node2D } from '@twin-studio/schema'
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react'

import {
  DEFAULT_MULTI_SELECT_CHECK_ICON,
  DEFAULT_MULTI_SELECT_CLOSE_ICON,
  DEFAULT_MULTI_SELECT_DROPDOWN_ICON,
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
  const sv = resolveMultiSelectVisual(node, { hovered, focused, editing: open })
  const S = scale || 1
  const px = (value: number) => value * S
  const options = getMultiSelectOptions(node)
  const tokens = getSelectedMultiSelectValues(node)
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
  const visibleOptions = options.filter((item) => item.visible !== false)
  const dropdown = sv.dropdown
  const item = sv.item

  useEffect(() => {
    if (!open) return
    const onDown = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const emit = (nativeEvent: unknown, type: string, value: string, option?: MultiSelectOption) => {
    runMultiSelectHandleEvent(node, { type, nativeEvent, value, option })
  }

  const updateSelected = (nextTokens: string[], nativeEvent: unknown, option?: MultiSelectOption) => {
    const nextValue = nextTokens.join(',')
    onUpdateNode?.(node.id, { selectedOption: nextValue })
    emit(nativeEvent, 'change', nextValue, option)
  }

  const toggleOption = (option: MultiSelectOption, nativeEvent: unknown) => {
    if (sv.disabled || option.disabled) return
    const next = [...tokens]
    const idx = next.findIndex((token) => optionMatchesToken(option, token))
    if (idx >= 0) next.splice(idx, 1)
    else next.push(option.value || option.label)
    updateSelected(next, nativeEvent, option)
  }

  const removeOptionTag = (option: MultiSelectOption, token: string, nativeEvent: unknown) => {
    if (sv.disabled) return
    const next = tokens.filter((itemToken) => {
      if (optionMatchesToken(option, itemToken)) return false
      return itemToken !== token
    })
    updateSelected(next, nativeEvent, option)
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
    cursor: sv.cursor,
    overflow: 'visible',
    userSelect: 'none',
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
      ? hovered || open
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
  const contentStyle: CSSProperties = {
    display: 'flex',
    flexWrap: 'wrap',
    alignContent: 'flex-start',
    alignItems: 'center',
    gap: `${px(item.vGap)}px ${px(item.hGap)}px`,
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    paddingRight: px(sv.dropdownIcon.width + sv.dropdownIcon.rightGap + 4),
    overflowY: outerScroll.scrollable ? 'auto' : 'hidden',
    overflowX: 'hidden',
    scrollbarColor: `${outerScroll.autoHideScrollbar && !hovered && !focused ? 'transparent' : outerScroll.scrollbarColor} ${outerScroll.scrollbarTrackColor === 'transparent' ? 'transparent' : outerScroll.scrollbarTrackColor}`,
    scrollbarWidth: outerScroll.scrollbarWidth <= 4 ? 'thin' : 'auto',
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
  const dropdownPanelStyle: CSSProperties = {
    position: 'absolute',
    left: 0,
    top: 'calc(100% + 4px)',
    zIndex: 50,
    minWidth: '100%',
    width: wc.syncSize ? '100%' : 'max-content',
    maxWidth: px(480),
    minHeight: px(dropdown.boxMinHeight),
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
      onMouseDown={(e) => {
        const target = e.target as HTMLElement
        if (target.tagName === 'BUTTON' || target.closest('button')) return
        if (!sv.disabled) setFocused(true)
      }}
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
      onClick={(e: ReactMouseEvent<HTMLDivElement>) => {
        const target = e.target as HTMLElement
        if (target.closest('[data-ms-menu="true"]') || target.closest('button[data-ms-tag]')) return
        if (sv.disabled) return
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
          style={{ ...contentStyle, flex: 1, minWidth: 0, height: '100%', paddingRight: px(sv.dropdownIcon.width + sv.dropdownIcon.rightGap + 4), boxSizing: 'border-box' }}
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
        <button
          type="button"
          aria-label="dropdown"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation()
            if (sv.disabled) return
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
            cursor: sv.disabled ? 'not-allowed' : sv.dropdownIcon.cursor,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'auto',
          }}
        >
          {dropdownIconDefault ? (
            <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ pointerEvents: 'none' }}>
              <path d="M4 6l4 4 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          ) : isUrl(sv.dropdownIcon.icon) ? (
            <img src={sv.dropdownIcon.icon} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
          ) : (
            <span style={{ fontSize: px(Math.max(8, Math.min(sv.dropdownIcon.width, sv.dropdownIcon.height) * 0.85)), lineHeight: 1 }}>{sv.dropdownIcon.icon}</span>
          )}
        </button>
      </div>
      {open ? (
        <div data-ms-menu="true" style={dropdownPanelStyle} onMouseDown={(e) => e.stopPropagation()} onClick={(e) => e.stopPropagation()}>
          {visibleOptions.length === 0 ? (
            <div style={{ padding: `${px(12)}px ${px(20)}px`, color: dropdown.disabledLabelColor, textAlign: 'center' }}>暂无数据</div>
          ) : null}
          {visibleOptions.map((option, idx) => {
            const token = option.value || option.label
            const isSelected = tokens.some((itemToken) => optionMatchesToken(option, itemToken))
            const isDisabled = sv.disabled || Boolean(option.disabled)
            const isHovered = rowHovered === idx && !isDisabled
            const background = isDisabled
              ? option.background || dropdown.disabledBackground
              : isSelected
                ? option.background || dropdown.selectBackground
                : isHovered
                  ? dropdown.hoverBackground
                  : option.background ||
                    (dropdown.rowBackgroundPattern.length > 0
                      ? dropdown.rowBackgroundPattern[idx % dropdown.rowBackgroundPattern.length]
                      : 'transparent')
            const color = isDisabled
              ? dropdown.disabledLabelColor
              : option.labelColor || (isSelected || isHovered ? (isSelected ? dropdown.selectLabelColor : dropdown.hoverLabelColor) : dropdown.labelColor)
            return (
              <div
                key={`${token}-${idx}`}
                title={option.toolTip}
                onMouseEnter={() => setRowHovered(idx)}
                onMouseLeave={() => setRowHovered((prev) => (prev === idx ? null : prev))}
                onClick={(e) => {
                  e.stopPropagation()
                  if (isDisabled) return
                  toggleOption(option, e.nativeEvent)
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
                {dropdown.checkMode ? (
                  <span style={{ marginRight: px(dropdown.checkIconStyle.rightGap), display: 'inline-flex', alignItems: 'center', flexShrink: 0 }}>
                    {dropdown.checkIconStyle.checkIcon === DEFAULT_MULTI_SELECT_CHECK_ICON ||
                    dropdown.checkIconStyle.uncheckIcon === DEFAULT_MULTI_SELECT_UNCHECK_ICON ? (
                      <CheckIcon checked={isSelected} color={color} size={px(dropdown.checkIconStyle.width)} />
                    ) : (
                      <img
                        src={isSelected ? dropdown.checkIconStyle.checkIcon : dropdown.checkIconStyle.uncheckIcon}
                        alt=""
                        draggable={false}
                        style={{ width: px(dropdown.checkIconStyle.width), height: px(dropdown.checkIconStyle.height), objectFit: 'contain' }}
                      />
                    )}
                  </span>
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
                    <span style={{ width: px(dropdown.iconWidth), marginRight: px(dropdown.iconRightGap), textAlign: 'center', flexShrink: 0 }}>
                      {option.icon}
                    </span>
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
