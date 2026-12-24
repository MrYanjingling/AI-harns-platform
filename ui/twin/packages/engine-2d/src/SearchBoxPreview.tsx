import type { Node2D } from '@twin-studio/schema'
import { useRef, useState, type CSSProperties } from 'react'

import { DEFAULT_SEARCH_CLEAR_ICON, cssTransitionEasing, resolveSearchBoxVisual, runSearchHandleEvent } from './searchBoxStyle'

function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:)/i.test(raw.trim())
}

export function SearchBoxPreview({
  node,
  scale,
  onUpdateNode,
}: {
  node: Node2D
  scale: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
}) {
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const initialValueRef = useRef('')
  const wc = node.widgetConfig ?? {}
  const keepInput = Boolean(wc.searchKeep)
  const sv = resolveSearchBoxVisual(node, { hovered, focused, editing: focused })
  const S = scale || 1
  const px = (value: number) => value * S
  const rawValue = node.text ?? ''
  const displayValue = focused ? rawValue : sv.value
  const placeholder = sv.placeholder
  const emit = (e: { nativeEvent?: unknown }, type: string, value?: string) => {
    runSearchHandleEvent(node, { type, nativeEvent: e.nativeEvent, value })
  }

  const prefixIconRaw = sv.prefixIcon.trim()
  const showClear =
    sv.clearable &&
    Boolean(sv.clearIcon.trim()) &&
    !sv.disabled &&
    !Boolean(wc.readonly) &&
    (!sv.clearShowWhenHover || hovered)
  const showBuiltinSearch = sv.showBuiltinSearch && !sv.disabled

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
    color: sv.textColor,
    paddingTop: px(sv.paddingTop),
    paddingRight: px(sv.paddingRight),
    paddingBottom: px(sv.paddingBottom),
    paddingLeft: px(sv.paddingLeft),
    borderRadius: px(sv.cornerRadius),
    cursor: sv.cursor,
    overflow: 'hidden',
  } as CSSProperties
  if (node.shadowBlur || node.shadowOffsetX || node.shadowOffsetY) {
    rootStyle.boxShadow = `${px(node.shadowOffsetX ?? 0)}px ${px(node.shadowOffsetY ?? 0)}px ${px(node.shadowBlur ?? 0)}px ${node.shadowColor ?? 'rgba(0,0,0,0.3)'}`
  }
  const transitionMs = sv.transitionDuration > 0 ? sv.transitionDuration : sv.transitionFrames > 0 ? sv.transitionFrames * 16 : 0
  if (sv.transitionEnabled && transitionMs > 0) {
    rootStyle.transition = `background-color ${transitionMs}ms ${cssTransitionEasing(sv.transitionEasing)}, border-color ${transitionMs}ms ${cssTransitionEasing(sv.transitionEasing)}, color ${transitionMs}ms ${cssTransitionEasing(sv.transitionEasing)}, box-shadow ${transitionMs}ms ${cssTransitionEasing(sv.transitionEasing)}`
  }
  ;(rootStyle as unknown as Record<string, string | number>)['--twin-search-placeholder'] = sv.placeholderColor

  const labelFontStyle = sv.fontStyle === 'italic' ? 'italic' : 'normal'
  const labelWeight = sv.fontWeight === 'bold' ? 700 : 400
  const prefixFontWeight = sv.prefixFontWeight === 'bold' ? 700 : 400
  const ifWeight = prefixFontWeight
  const prefixFontStyle = sv.prefixFontStyle

  const textShadow =
    sv.textShadowBlur > 0 || sv.textShadowOffsetX !== 0 || sv.textShadowOffsetY !== 0
      ? `${px(sv.textShadowOffsetX)}px ${px(sv.textShadowOffsetY)}px ${px(sv.textShadowBlur)}px ${sv.textShadowColor}`
      : undefined

  const prefixTextStyle: CSSProperties = {
    color: sv.prefixColor,
    fontFamily: sv.prefixFontFamily,
    fontSize: px(sv.prefixFontSize),
    fontWeight: ifWeight,
    fontStyle: prefixFontStyle,
    background: sv.prefixTextBgColor && sv.prefixTextBgColor !== 'transparent' ? sv.prefixTextBgColor : undefined,
    paddingLeft: px(sv.prefixTextLeftGap),
    paddingRight: px(sv.prefixTextRightGap),
    whiteSpace: 'nowrap',
    lineHeight: 1,
    flexShrink: 0,
  }

  return (
    <div
      style={rootStyle}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onMouseDown={(e) => {
        if (!sv.disabled && e.target !== inputRef.current) inputRef.current?.focus()
      }}
      onClick={(e) => {
        emit(e, 'click', rawValue)
        if (!sv.disabled && e.target !== inputRef.current) inputRef.current?.focus()
      }}
    >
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
              strokeDasharray={sv.borderDash?.map((d) => px(d)).join(' ') || undefined}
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
              strokeDasharray={sv.borderDash?.map((d) => px(d)).join(' ') || undefined}
              strokeDashoffset={px(sv.borderDashOffset)}
              strokeLinecap={sv.borderCap}
              strokeLinejoin={sv.borderJoin}
            />
          )}
        </svg>
      ) : null}
      {sv.prefixText ? <span style={prefixTextStyle}>{sv.prefixText}</span> : null}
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
              fontSize: px(Math.max(8, Math.min(sv.prefixIconWidth, sv.prefixIconHeight) * 0.82)),
              lineHeight: 1,
              flexShrink: 0,
              pointerEvents: 'none',
            }}
          >
            {prefixIconRaw}
          </span>
        )
      ) : null}
      <input
        ref={inputRef}
        type="text"
        className="twin-search-input"
        value={displayValue}
        placeholder={placeholder}
        disabled={sv.disabled}
        readOnly={Boolean(wc.readonly)}
        maxLength={wc.maxLength}
        onChange={(e) => {
          const next = e.target.value
          onUpdateNode?.(node.id, { text: next })
          runSearchHandleEvent(node, { type: 'input', nativeEvent: e.nativeEvent, value: next })
          runSearchHandleEvent(node, { type: 'change', nativeEvent: e.nativeEvent, value: next })
        }}
        onFocus={(e) => {
          initialValueRef.current = node.text ?? ''
          setFocused(true)
          if (wc.selectTextOnFocus !== false) e.currentTarget.select()
          runSearchHandleEvent(node, { type: 'focus', nativeEvent: e.nativeEvent, value: rawValue })
        }}
        onBlur={(e) => {
          setFocused(false)
          runSearchHandleEvent(node, { type: 'blur', nativeEvent: e.nativeEvent, value: node.text ?? '' })
        }}
        onKeyDown={(e) => {
          runSearchHandleEvent(node, { type: 'keydown', nativeEvent: e.nativeEvent, value: e.currentTarget.value })
          if (e.key === 'Enter' && wc.enterEndable !== false) {
            if (!keepInput) e.currentTarget.blur()
          } else if (e.key === 'Escape' && wc.escCancelable !== false) {
            onUpdateNode?.(node.id, { text: initialValueRef.current })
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
          fontWeight: labelWeight,
          fontStyle: labelFontStyle,
          textAlign: sv.textAlign,
          textOverflow: sv.textOverflow,
          textShadow,
          transition: sv.transitionEnabled && transitionMs > 0
            ? `color ${transitionMs}ms ${cssTransitionEasing(sv.transitionEasing)}, background-color ${transitionMs}ms ${cssTransitionEasing(sv.transitionEasing)}`
            : undefined,
        }}
      />
      {showClear ? (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => {
            e.stopPropagation()
            onUpdateNode?.(node.id, { text: '' })
            runSearchHandleEvent(node, { type: 'clear', nativeEvent: e.nativeEvent, value: '' })
            inputRef.current?.focus()
          }}
          aria-label="clear"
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
          {sv.clearIcon === DEFAULT_SEARCH_CLEAR_ICON ? (
            <svg width="100%" height="100%" viewBox="0 0 16 16" fill="none" aria-hidden="true" style={{ pointerEvents: 'none' }}>
              <line x1="4.5" y1="4.5" x2="11.5" y2="11.5" stroke={sv.clearColor} strokeWidth="1.6" strokeLinecap="round" />
              <line x1="11.5" y1="4.5" x2="4.5" y2="11.5" stroke={sv.clearColor} strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          ) : isUrl(sv.clearIcon) ? (
            <img
              src={sv.clearIcon}
              alt=""
              draggable={false}
              style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }}
            />
          ) : (
            <span
              style={{
                fontSize: px(Math.max(8, Math.min(sv.clearWidth, sv.clearHeight) * 0.88)),
                lineHeight: 1,
                fontWeight: 700,
                pointerEvents: 'none',
              }}
            >
              {sv.clearIcon}
            </span>
          )}
        </button>
      ) : null}
      {showBuiltinSearch ? (
        <svg
          width={px(16)}
          height={px(16)}
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          style={{ flexShrink: 0, marginLeft: px(4), pointerEvents: 'none' }}
        >
          <circle cx="7" cy="7" r="4.5" stroke={sv.builtinSearchColor} strokeWidth="1.6" />
          <line x1="10.5" y1="10.5" x2="14" y2="14" stroke={sv.builtinSearchColor} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      ) : null}
    </div>
  )
}
