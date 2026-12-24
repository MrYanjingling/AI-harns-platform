import type { Node2D } from '@twin-studio/schema'
import { useRef, useState, type CSSProperties } from 'react'

import { DEFAULT_INPUT_CLEAR_ICON, DEFAULT_INPUT_STEPPER_ICON, DEFAULT_PASSWORD_INVISIBLE_ICON, DEFAULT_PASSWORD_VISIBLE_ICON, resolveInputVisual, runInputHandleEvent } from './inputStyle'
import { cssTransitionEasing } from './searchBoxStyle'

function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:)/i.test(raw.trim())
}

export function Input2DPreview({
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
  const [popoverOpen, setPopoverOpen] = useState(false)
  const [numberDraft, setNumberDraft] = useState<string | null>(null)
  const [textDraft, setTextDraft] = useState<string | null>(null)
  const [stepperHover, setStepperHover] = useState<'up' | 'down' | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const initialValueRef = useRef('')
  const skipBlurCommitRef = useRef(false)
  const wc = node.widgetConfig ?? {}
  const sv = resolveInputVisual(node, { hovered, focused, editing: focused })
  const S = scale || 1
  const px = (value: number) => value * S
  const isNumber = node.type === 'input-number'
  const isPassword = node.type === 'input-password'
  const instantChange = wc.instantChange !== undefined ? Boolean(wc.instantChange) : !isPassword
  const keepEditing = Boolean(wc.keepEditing)
  const rawValue = node.text ?? ''
  const numericValue = Number(node.value)
  const numericText = isNumber && Number.isFinite(numericValue) ? String(numericValue) : ''
  const passwordPlain = isPassword && sv.passwordVisible
  const passwordActiveIcon = isPassword
    ? (sv.passwordVisible ? sv.passwordVisibleIcon : sv.passwordInvisibleIcon).trim()
    : ''
  const passwordToggleDefault =
    passwordActiveIcon === DEFAULT_PASSWORD_VISIBLE_ICON ||
    passwordActiveIcon === DEFAULT_PASSWORD_INVISIBLE_ICON
  const showPasswordToggle = isPassword && sv.passwordToggleTogglable && Boolean(passwordActiveIcon)
  const inputType = isNumber || !isPassword || passwordPlain ? 'text' : 'password'
  const textEditValue = textDraft ?? rawValue
  const displayValue = isPassword
    ? (focused ? textEditValue : rawValue)
    : isNumber
      ? focused
        ? (numberDraft ?? numericText)
        : sv.value
      : focused
        ? textEditValue
        : sv.value
  const hasValue = isNumber ? Number.isFinite(numericValue) : rawValue.length > 0

  const rootStyle = {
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
    border: 'none',
    borderRadius: px(sv.cornerRadius),
    paddingTop: px(sv.paddingTop),
    paddingRight: px(sv.paddingRight),
    paddingBottom: px(sv.paddingBottom),
    paddingLeft: px(sv.paddingLeft),
    color: sv.textColor,
    cursor: sv.cursor,
    overflow: 'visible',
    opacity: 1,
  } as CSSProperties
  if (node.shadowBlur || node.shadowOffsetX || node.shadowOffsetY) {
    rootStyle.boxShadow = `${px(node.shadowOffsetX ?? 0)}px ${px(node.shadowOffsetY ?? 0)}px ${px(node.shadowBlur ?? 0)}px ${node.shadowColor ?? 'rgba(0,0,0,0.3)'}`
  }
  const transitionMs = sv.transitionDuration > 0
    ? sv.transitionDuration
    : sv.transitionFrames > 0
      ? sv.transitionFrames * 16
      : 0
  if (sv.transitionEnabled && transitionMs > 0) {
    rootStyle.transition = `background-color ${transitionMs}ms ${cssTransitionEasing(sv.transitionEasing)}, border-color ${transitionMs}ms ${cssTransitionEasing(sv.transitionEasing)}, color ${transitionMs}ms ${cssTransitionEasing(sv.transitionEasing)}`
  }
  ;(rootStyle as unknown as Record<string, string | number>)['--twin-input-placeholder'] = sv.placeholderColor

  const textShadow =
    sv.textShadowColor && (sv.textShadowBlur > 0 || sv.textShadowOffsetX !== 0 || sv.textShadowOffsetY !== 0)
      ? `${px(sv.textShadowOffsetX)}px ${px(sv.textShadowOffsetY)}px ${px(sv.textShadowBlur)}px ${sv.textShadowColor}`
      : undefined
  const showClear = sv.clearable && hasValue && Boolean(sv.clearIcon) && (!sv.clearShowWhenHover || hovered || focused)
  const showStepper = isNumber && sv.showStepper
  const clampNumber = (value: number) => {
    let out = value
    if (sv.min !== undefined) out = Math.max(sv.min, out)
    if (sv.max !== undefined) out = Math.min(sv.max, out)
    return Number(out.toFixed(sv.precision))
  }
  const commitNumber = (next: number) => {
    const clamped = clampNumber(next)
    onUpdateNode?.(node.id, { value: clamped })
    runInputHandleEvent(node, { type: 'input', value: String(clamped) })
    runInputHandleEvent(node, { type: 'change', value: String(clamped) })
    return clamped
  }
  const canStepUp = !sv.disabled && (sv.max === undefined || !Number.isFinite(numericValue) || numericValue < sv.max)
  const canStepDown = !sv.disabled && (sv.min === undefined || !Number.isFinite(numericValue) || numericValue > sv.min)
  const prefixIconRaw = sv.prefixIcon.trim()
  const clearIconIsBuiltin = sv.clearIcon === DEFAULT_INPUT_CLEAR_ICON
  const popoverText = sv.popoverText.trim()
  const popoverImageRaw = sv.popoverImage.trim()
  const hasPopoverContent = Boolean(popoverText || popoverImageRaw)
  const popoverTrigger = sv.popoverTrigger
  const triggerVisible =
    popoverTrigger === 'hover'
      ? hovered || popoverOpen || (!sv.popoverHideLater && (focused || popoverOpen))
      : popoverTrigger === 'focus'
        ? focused
        : popoverTrigger === 'click'
          ? popoverOpen
          : false
  const showPopover = hasPopoverContent && popoverTrigger !== '' && triggerVisible
  const popoverBoxWidth = sv.popoverWidth > 0 ? px(sv.popoverWidth) : undefined
  const popoverBoxHeight = sv.popoverHeight > 0 ? px(sv.popoverHeight) : undefined
  const popoverStyle: CSSProperties = {
    position: 'absolute',
    zIndex: 50,
    display: 'flex',
    alignItems: 'center',
    gap: px(4),
    width: popoverBoxWidth,
    height: popoverBoxHeight,
    minWidth: px(48),
    minHeight: px(18),
    padding: `${px(4)}px ${px(8)}px`,
    boxSizing: 'border-box',
    borderRadius: px(4),
    border: `${px(1)}px solid ${sv.popoverBorderColor}`,
    background: sv.popoverBgColor,
    color: sv.popoverTextColor,
    fontSize: px(10),
    lineHeight: 1.35,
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
  } else if (placement === 'topLeft') {
    popoverStyle.left = 0
    popoverStyle.top = -distance
    popoverStyle.transform = 'translateY(-100%)'
  } else if (placement === 'topRight') {
    popoverStyle.right = 0
    popoverStyle.top = -distance
    popoverStyle.transform = 'translateY(-100%)'
  } else if (placement === 'rightTop') {
    popoverStyle.left = `calc(100% + ${distance}px)`
    popoverStyle.top = 0
  } else if (placement === 'rightBottom') {
    popoverStyle.left = `calc(100% + ${distance}px)`
    popoverStyle.bottom = 0
  } else if (placement === 'bottomRight') {
    popoverStyle.right = 0
    popoverStyle.top = `calc(100% + ${distance}px)`
  } else if (placement === 'bottomLeft') {
    popoverStyle.left = 0
    popoverStyle.top = `calc(100% + ${distance}px)`
  } else if (placement === 'leftBottom') {
    popoverStyle.right = `calc(100% + ${distance}px)`
    popoverStyle.bottom = 0
  } else if (placement === 'leftTop') {
    popoverStyle.right = `calc(100% + ${distance}px)`
    popoverStyle.top = 0
  }

  const emit = (nativeEvent: unknown, type: string, value?: string) => {
    runInputHandleEvent(node, { type, nativeEvent, value })
  }

  return (
    <div
      style={rootStyle}
      onMouseEnter={() => {
        setHovered(true)
        if (popoverTrigger === 'hover') setPopoverOpen(true)
      }}
      onMouseLeave={() => {
        setHovered(false)
        if (popoverTrigger === 'hover' && sv.popoverHideLater) setPopoverOpen(false)
      }}
      onMouseDown={(e) => {
        if (!sv.disabled && e.target !== inputRef.current) inputRef.current?.focus()
      }}
      onClick={(e) => {
        emit(e.nativeEvent, 'click', rawValue)
        if (popoverTrigger === 'click') setPopoverOpen((prev) => !prev)
        if (!sv.disabled && e.target !== inputRef.current) inputRef.current?.focus()
      }}
    >
      {showPopover ? (
        <div style={popoverStyle}>
          {popoverImageRaw ? (
            isUrl(popoverImageRaw) ? (
              <img
                src={popoverImageRaw}
                alt=""
                draggable={false}
                style={{ width: px(16), height: px(16), objectFit: 'contain', flexShrink: 0 }}
              />
            ) : (
              <span style={{ flexShrink: 0 }}>{popoverImageRaw}</span>
            )
          ) : null}
          {popoverText ? <span>{popoverText}</span> : null}
        </div>
      ) : null}
      {sv.borderWidth > 0 ? (
        <svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${Math.max(1, node.width * S)} ${Math.max(1, node.height * S)}`}
          preserveAspectRatio="none"
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', overflow: 'visible' }}
        >
          {sv.borderSimpleMode ? (
            <line
              x1={0}
              y1={px(node.height) - px(sv.borderWidth) / 2}
              x2={px(node.width)}
              y2={px(node.height) - px(sv.borderWidth) / 2}
              stroke={sv.borderColor}
              strokeWidth={px(sv.borderWidth)}
              strokeDasharray={sv.borderDash?.map((item) => px(item)).join(' ') || undefined}
              strokeDashoffset={px(sv.borderDashOffset)}
              strokeLinecap={sv.borderCap}
            />
          ) : (
            <rect
              x={px(sv.borderWidth) / 2}
              y={px(sv.borderWidth) / 2}
              width={Math.max(0, px(node.width) - px(sv.borderWidth))}
              height={Math.max(0, px(node.height) - px(sv.borderWidth))}
              rx={px(sv.cornerRadius)}
              ry={px(sv.cornerRadius)}
              fill="none"
              stroke={sv.borderColor}
              strokeWidth={px(sv.borderWidth)}
              strokeDasharray={sv.borderDash?.map((item) => px(item)).join(' ') || undefined}
              strokeDashoffset={px(sv.borderDashOffset)}
              strokeLinecap={sv.borderCap}
              strokeLinejoin={sv.borderJoin}
            />
          )}
        </svg>
      ) : null}
      {sv.prefixText || prefixIconRaw ? (
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            flexShrink: 0,
            gap: 0,
            color: sv.prefixColor,
            backgroundColor: sv.prefixTextBackground !== 'transparent' ? sv.prefixTextBackground : undefined,
            paddingLeft: px(sv.prefixTextLeftGap),
            paddingRight: px(sv.prefixTextRightGap),
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          {sv.prefixText ? (
            <span
              style={{
                fontFamily: sv.prefixFontFamily,
                fontSize: px(sv.prefixFontSize),
                fontWeight: sv.prefixFontWeight === 'bold' ? 700 : 400,
                fontStyle: sv.prefixFontStyle,
                lineHeight: 1,
              }}
            >
              {sv.prefixText}
            </span>
          ) : null}
          {prefixIconRaw ? (
            isUrl(prefixIconRaw) ? (
              <img
                src={prefixIconRaw}
                alt=""
                draggable={false}
                style={{
                  width: px(sv.prefixIconWidth),
                  height: px(sv.prefixIconHeight),
                  objectFit: 'contain',
                  marginLeft: px(sv.prefixIconLeftGap),
                  marginRight: px(sv.prefixIconRightGap),
                  flexShrink: 0,
                  pointerEvents: 'none',
                }}
              />
            ) : (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: px(sv.prefixIconWidth),
                  height: px(sv.prefixIconHeight),
                  marginLeft: px(sv.prefixIconLeftGap),
                  marginRight: px(sv.prefixIconRightGap),
                  color: sv.prefixColor,
                  fontSize: px(Math.max(8, Math.min(sv.prefixIconWidth, sv.prefixIconHeight) * 0.85)),
                  lineHeight: 1,
                  pointerEvents: 'none',
                  flexShrink: 0,
                }}
              >
                {prefixIconRaw}
              </span>
            )
          ) : null}
        </span>
      ) : null}
      <input
        ref={inputRef}
        type={inputType}
        className="twin-input"
        value={displayValue}
        placeholder={sv.placeholder}
        disabled={sv.disabled}
        readOnly={Boolean(wc.readonly)}
        maxLength={wc.maxLength}
        inputMode={isNumber ? 'decimal' : undefined}
        onChange={(e) => {
          const next = e.target.value
          if (isNumber) {
            setNumberDraft(next)
            if (next.trim() !== '' && Number.isFinite(Number(next)) && instantChange) commitNumber(Number(next))
            emit(e.nativeEvent, 'input', next)
            emit(e.nativeEvent, 'change', next)
          } else {
            setTextDraft(next)
            if (instantChange) onUpdateNode?.(node.id, { text: next })
            emit(e.nativeEvent, 'input', next)
            emit(e.nativeEvent, 'change', next)
          }
        }}
        onFocus={(e) => {
          initialValueRef.current = isNumber ? numericText : rawValue
          if (isNumber) setNumberDraft(numericText)
          setFocused(true)
          if (wc.selectTextOnFocus !== false) e.currentTarget.select()
          emit(e.nativeEvent, 'focus', isNumber ? numericText : rawValue)
        }}
        onBlur={(e) => {
          const skipCommit = skipBlurCommitRef.current
          skipBlurCommitRef.current = false
          if (isNumber) {
            const draft = numberDraft
            if (!skipCommit && draft !== null && draft.trim() !== '' && Number.isFinite(Number(draft))) commitNumber(Number(draft))
            setNumberDraft(null)
            e.currentTarget.value = sv.value
          } else {
            const draft = textDraft
            if (!skipCommit && !instantChange && draft !== null && draft !== rawValue) {
              onUpdateNode?.(node.id, { text: draft })
            }
            setTextDraft(null)
          }
          setFocused(false)
          emit(e.nativeEvent, 'blur', isNumber ? sv.value : (!instantChange ? (textDraft ?? rawValue) : node.text ?? ''))
        }}
        onKeyDown={(e) => {
          emit(e.nativeEvent, 'keydown', e.currentTarget.value)
          if (e.key === 'Enter' && wc.enterEndable !== false) {
            if (isNumber && !instantChange) {
              const draft = numberDraft
              if (draft !== null && draft.trim() !== '' && Number.isFinite(Number(draft))) commitNumber(Number(draft))
              setNumberDraft(null)
            } else if (!isNumber && !instantChange && textDraft !== null) {
              onUpdateNode?.(node.id, { text: textDraft })
              setTextDraft(null)
            }
            if (!keepEditing) e.currentTarget.blur()
          } else if (e.key === 'Escape' && wc.escCancelable !== false) {
            skipBlurCommitRef.current = true
            if (isNumber) {
              const restored = Number(initialValueRef.current)
              if (Number.isFinite(restored)) onUpdateNode?.(node.id, { value: restored })
              setNumberDraft(null)
              emit(e.nativeEvent, 'change', initialValueRef.current)
            } else {
              setTextDraft(null)
              onUpdateNode?.(node.id, { text: initialValueRef.current })
              emit(e.nativeEvent, 'change', initialValueRef.current)
            }
            e.currentTarget.blur()
          }
        }}
        style={{
          flex: 1,
          minWidth: 0,
          height: '100%',
          border: 'none',
          outline: 'none',
          padding: 0,
          margin: 0,
          background: 'transparent',
          color: sv.textColor,
          caretColor: sv.textColor,
          fontFamily: sv.fontFamily,
          fontSize: px(sv.fontSize),
          fontWeight: sv.fontWeight === 'bold' ? 700 : 400,
          fontStyle: sv.fontStyle,
          textAlign: sv.textAlign,
          textOverflow: sv.textOverflow,
          textShadow,
          transition: sv.transitionEnabled && transitionMs > 0
            ? `color ${transitionMs}ms ${cssTransitionEasing(sv.transitionEasing)}`
            : undefined,
        }}
      />
      {showClear ? (
        <button
          type="button"
          aria-label="clear"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation()
            if (isNumber) {
              commitNumber(sv.min ?? 0)
              setNumberDraft(null)
            } else {
              setTextDraft('')
              onUpdateNode?.(node.id, { text: '' })
            }
            emit(e.nativeEvent, 'clear', '')
            emit(e.nativeEvent, 'change', '')
            inputRef.current?.focus()
          }}
          style={{
            width: px(sv.clearWidth),
            height: px(sv.clearHeight),
            flexShrink: 0,
            marginLeft: px(sv.clearRightGap),
            padding: 0,
            border: 'none',
            background: 'transparent',
            cursor: sv.clearCursor,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: sv.clearColor,
            pointerEvents: 'auto',
          }}
        >
          {clearIconIsBuiltin ? (
            <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ pointerEvents: 'none' }}>
              <line x1="4.5" y1="4.5" x2="11.5" y2="11.5" stroke={sv.clearColor} strokeWidth="1.6" strokeLinecap="round" />
              <line x1="11.5" y1="4.5" x2="4.5" y2="11.5" stroke={sv.clearColor} strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          ) : isUrl(sv.clearIcon) ? (
            <img src={sv.clearIcon} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
          ) : (
            <span style={{ fontSize: px(Math.max(8, Math.min(sv.clearWidth, sv.clearHeight) * 0.88)), lineHeight: 1, fontWeight: 700 }}>
              {sv.clearIcon}
            </span>
          )}
        </button>
      ) : null}
      {showPasswordToggle ? (
        <button
          type="button"
          aria-label={sv.passwordVisible ? 'hide password' : 'show password'}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation()
            onUpdateNode?.(node.id, {
              widgetConfig: {
                ...(node.widgetConfig ?? {}),
                passwordVisible: !Boolean(wc.passwordVisible),
              },
            })
            emit(e.nativeEvent, 'change', rawValue)
          }}
          style={{
            width: px(sv.passwordToggleWidth),
            height: px(sv.passwordToggleHeight),
            flexShrink: 0,
            marginLeft: showClear ? px(sv.clearRightGap + 2) : 0,
            marginRight: px(sv.passwordToggleRightGap),
            padding: 0,
            border: 'none',
            background: 'transparent',
            color: sv.textColor,
            cursor: sv.passwordToggleCursor,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'auto',
          }}
        >
          {passwordToggleDefault ? (
            <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ pointerEvents: 'none' }}>
              <path
                d="M1.8 8c1.5-2.5 3.9-3.9 6.2-3.9s4.7 1.4 6.2 3.9c-1.5 2.5-3.9 3.9-6.2 3.9S3.3 10.5 1.8 8Z"
                stroke={sv.textColor}
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="8" cy="8" r="2.1" stroke={sv.textColor} strokeWidth="1.4" />
              {!sv.passwordVisible ? (
                <line x1="2.5" y1="2.5" x2="13.5" y2="13.5" stroke={sv.textColor} strokeWidth="1.6" strokeLinecap="round" />
              ) : null}
            </svg>
          ) : isUrl(passwordActiveIcon) ? (
            <img
              src={passwordActiveIcon}
              alt=""
              draggable={false}
              style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }}
            />
          ) : (
            <span style={{ fontSize: px(Math.max(8, Math.min(sv.passwordToggleWidth, sv.passwordToggleHeight) * 0.88)), lineHeight: 1, fontWeight: 700 }}>
              {passwordActiveIcon}
            </span>
          )}
        </button>
      ) : null}
      {showStepper ? (
        <span
          style={{
            display: 'inline-flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: px(sv.stepperGap),
            marginLeft: px(4),
            marginRight: px(sv.stepperRightGap),
            flexShrink: 0,
          }}
          onMouseDown={(e) => e.preventDefault()}
        >
          {(['up', 'down'] as const).map((direction) => {
            const disabled = direction === 'up' ? !canStepUp : !canStepDown
            const active = stepperHover === direction && !disabled
            const color = disabled ? sv.stepperDisabledColor : active ? sv.stepperActiveColor : sv.stepperColor
            const icon = sv.stepperIcon.trim()
            return (
              <button
                key={direction}
                type="button"
                disabled={disabled}
                aria-label={direction === 'up' ? 'increase' : 'decrease'}
                onMouseEnter={() => setStepperHover(direction)}
                onMouseLeave={() => setStepperHover(null)}
                onClick={(e) => {
                  e.stopPropagation()
                  if (disabled) return
                  const base = Number.isFinite(numericValue) ? numericValue : (sv.min ?? 0)
                  commitNumber(base + (direction === 'up' ? sv.step : -sv.step))
                  setNumberDraft(null)
                  runInputHandleEvent(node, { type: direction === 'up' ? 'stepUp' : 'stepDown', value: String(clampNumber(base + (direction === 'up' ? sv.step : -sv.step))) })
                }}
                style={{
                  width: px(sv.stepperWidth),
                  height: px(sv.stepperHeight),
                  padding: 0,
                  border: 'none',
                  background: 'transparent',
                  color,
                  cursor: disabled ? 'not-allowed' : sv.stepperCursor,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  pointerEvents: 'auto',
                }}
              >
                {icon && icon !== DEFAULT_INPUT_STEPPER_ICON && isUrl(icon) ? (
                  <img
                    src={icon}
                    alt=""
                    draggable={false}
                    style={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'contain',
                      transform: direction === 'down' ? 'rotate(180deg)' : undefined,
                      pointerEvents: 'none',
                    }}
                  />
                ) : (
                  <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ pointerEvents: 'none' }}>
                    {direction === 'up' ? (
                      <path d="M4 10l4-4 4 4" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    ) : (
                      <path d="M4 6l4 4 4-4" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    )}
                  </svg>
                )}
              </button>
            )
          })}
        </span>
      ) : null}
    </div>
  )
}
