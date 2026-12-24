import type { Node2D } from '@twin-studio/schema'
import { useEffect, useRef, useState, type CSSProperties } from 'react'

import {
  DEFAULT_TEXTAREA_CLEAR_ICON,
  resolveTextareaVisual,
  runTextareaHandleEvent,
} from './textareaStyle'

function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:)/i.test(raw.trim())
}

export function Textarea2DPreview({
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
  const [textDraft, setTextDraft] = useState<string | null>(null)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)
  const initialValueRef = useRef('')
  const skipBlurCommitRef = useRef(false)
  const momentumRef = useRef<{ raf: number; vy: number }>({ raf: 0, vy: 0 })
  const wc = node.widgetConfig ?? {}
  const instantChange = wc.instantChange !== undefined ? Boolean(wc.instantChange) : false
  const sv = resolveTextareaVisual(node, { hovered, focused, editing: focused })
  const S = scale || 1
  const px = (value: number) => value * S
  const value = focused && textDraft !== null ? textDraft : sv.value
  const hasValue = value.length > 0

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
    overflow: 'visible',
    opacity: 1,
  }
  if (sv.borderWidth > 0) {
    if (sv.borderSimpleMode) {
      rootStyle.borderBottom = `${px(sv.borderWidth)}px ${sv.borderDash?.length ? 'dashed' : 'solid'} ${sv.borderColor}`
    } else {
      rootStyle.border = `${px(sv.borderWidth)}px ${sv.borderDash?.length ? 'dashed' : 'solid'} ${sv.borderColor}`
    }
  }
  if (node.shadowBlur || node.shadowOffsetX || node.shadowOffsetY) {
    rootStyle.boxShadow = `${px(node.shadowOffsetX ?? 0)}px ${px(node.shadowOffsetY ?? 0)}px ${px(node.shadowBlur ?? 0)}px ${node.shadowColor ?? 'rgba(0,0,0,0.3)'}`
  }

  const popoverTrigger = sv.popoverTrigger
  const popoverText = sv.popoverText.trim()
  const popoverImageRaw = sv.popoverImage.trim()
  const hasPopoverContent = Boolean(popoverText || popoverImageRaw)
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

  const showClear =
    sv.clearable &&
    hasValue &&
    !sv.disabled &&
    !wc.readonly &&
    (!sv.clearShowWhenHover || hovered || focused || popoverOpen)
  const clearIconDefault = sv.clearIcon === DEFAULT_TEXTAREA_CLEAR_ICON
  const scrollbarColor = sv.autoHideScrollbar && !hovered && !focused ? 'transparent' : sv.scrollbarColor
  const scrollbarTrackColor = sv.scrollbarTrackColor === 'transparent' ? 'transparent' : sv.scrollbarTrackColor
  const scrollbarWidthCss =
    sv.scrollbarWidth === 0
      ? 'none'
      : sv.scrollbarWidthAbsolute
        ? 'auto'
        : sv.scrollbarWidth <= 4
          ? 'thin'
          : 'auto'
  const clearReserve = sv.clearable && !sv.disabled ? sv.clearWidth + sv.clearRightGap + 2 : 0
  const scrollReserve = sv.scrollable && sv.scrollbarGap > 0 ? sv.scrollbarGap : 0
  const textareaStyle: CSSProperties = {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    margin: 0,
    border: 'none',
    outline: 'none',
    background: 'transparent',
    resize: 'none',
    color: sv.textColor,
    caretColor: sv.textColor,
    fontFamily: sv.fontFamily,
    fontSize: px(sv.fontSize),
    fontWeight: sv.fontWeight === 'bold' ? 700 : 400,
    fontStyle: sv.fontStyle,
    textAlign: sv.textAlign,
    lineHeight: `${px(sv.lineHeight)}px`,
    paddingTop: px(sv.paddingTop),
    paddingRight: px(sv.paddingRight + clearReserve + scrollReserve),
    paddingBottom: px(sv.paddingBottom),
    paddingLeft: px(sv.paddingLeft),
    overflowX: 'hidden',
    overflowY: sv.scrollable ? 'auto' : 'hidden',
    cursor: sv.cursor,
    scrollbarColor: `${scrollbarColor} ${scrollbarTrackColor}`,
    scrollbarWidth: scrollbarWidthCss as CSSProperties['scrollbarWidth'],
    scrollbarGutter: sv.scrollable ? 'stable' : undefined,
    touchAction: sv.pannable ? 'pan-y' : 'none',
  }
  ;(textareaStyle as unknown as Record<string, string | number>)['--twin-input-placeholder'] = sv.placeholderColor

  const emit = (nativeEvent: unknown, type: string, nextValue?: string) => {
    runTextareaHandleEvent(node, { type, nativeEvent, value: nextValue })
  }

  useEffect(
    () => () => {
      if (momentumRef.current.raf) cancelAnimationFrame(momentumRef.current.raf)
    },
    [],
  )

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
        const target = e.target as HTMLElement
        if (!sv.disabled && target !== inputRef.current && target.tagName !== 'BUTTON') inputRef.current?.focus()
      }}
      onClick={(e) => {
        emit(e.nativeEvent, 'click', value)
        if (popoverTrigger === 'click') setPopoverOpen((prev) => !prev)
        const target = e.target as HTMLElement
        if (!sv.disabled && target !== inputRef.current && target.tagName !== 'BUTTON') inputRef.current?.focus()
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
      <textarea
        ref={inputRef}
        className="twin-input"
        value={value}
        placeholder={sv.placeholder}
        disabled={sv.disabled}
        readOnly={Boolean(wc.readonly)}
        maxLength={wc.maxLength}
        spellCheck={false}
        style={textareaStyle}
        onChange={(e) => {
          const next = e.target.value
          setTextDraft(next)
          if (instantChange) onUpdateNode?.(node.id, { text: next })
          emit(e.nativeEvent, 'input', next)
          emit(e.nativeEvent, 'change', next)
        }}
        onFocus={(e) => {
          initialValueRef.current = sv.value
          setTextDraft(null)
          setFocused(true)
          if (wc.selectTextOnFocus !== false) e.currentTarget.select()
          emit(e.nativeEvent, 'focus', sv.value)
        }}
        onBlur={(e) => {
          const skipCommit = skipBlurCommitRef.current
          skipBlurCommitRef.current = false
          const draft = textDraft
          if (!skipCommit && !instantChange && draft !== null && draft !== sv.value) {
            onUpdateNode?.(node.id, { text: draft })
          }
          const finalValue = !skipCommit && !instantChange ? (draft ?? sv.value) : sv.value
          setTextDraft(null)
          setFocused(false)
          emit(e.nativeEvent, 'blur', finalValue)
        }}
        onWheel={(e) => {
          if (sv.stopPropagation) e.stopPropagation()
          if (!sv.scrollable) {
            e.preventDefault()
            return
          }
          const target = e.currentTarget
          if (target.scrollHeight <= target.clientHeight) return
          const delta = e.deltaY * sv.scrollSpeed
          if (sv.momentumScroll) {
            e.preventDefault()
            const state = momentumRef.current
            state.vy += delta * 0.45
            if (!state.raf) {
              const tick = () => {
                state.vy *= 0.9
                target.scrollTop += state.vy
                if (Math.abs(state.vy) > 0.3) {
                  state.raf = requestAnimationFrame(tick)
                } else {
                  state.vy = 0
                  state.raf = 0
                }
              }
              state.raf = requestAnimationFrame(tick)
            }
          } else if (sv.scrollSpeed !== 1) {
            target.scrollTop += delta
            e.preventDefault()
          }
        }}
        onKeyDown={(e) => {
          emit(e.nativeEvent, 'keydown', e.currentTarget.value)
          if (e.key === 'Escape' && wc.escCancelable !== false) {
            skipBlurCommitRef.current = true
            const restored = initialValueRef.current
            setTextDraft(null)
            onUpdateNode?.(node.id, { text: restored })
            emit(e.nativeEvent, 'change', restored)
            e.currentTarget.blur()
          }
        }}
      />
      {showClear ? (
        <button
          type="button"
          aria-label="clear"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation()
            setTextDraft('')
            onUpdateNode?.(node.id, { text: '' })
            emit(e.nativeEvent, 'clear', '')
            emit(e.nativeEvent, 'change', '')
            inputRef.current?.focus()
          }}
          style={{
            position: 'absolute',
            right: px(sv.clearRightGap + (sv.scrollable ? sv.scrollbarGap : 0)),
            top: '50%',
            transform: 'translateY(-50%)',
            width: px(sv.clearWidth),
            height: px(sv.clearHeight),
            flexShrink: 0,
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
          {clearIconDefault ? (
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
    </div>
  )
}
