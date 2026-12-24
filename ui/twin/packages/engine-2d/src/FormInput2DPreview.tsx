import type { NodeEventTrigger, Node2D } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent as ReactMouseEvent } from 'react'

import { paintToBackgroundStyle } from './GradientColorPicker'
import {
  parseFormInputFont,
  resolveFormInputConfig,
  resolveFormInputLayout,
  runFormInputHandleEvent,
  validateFormInputValue,
} from './formInputStyle'

const CLEAR_ICON_URI = `data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="rgb(99,164,255)" stroke-width="1.6" stroke-linecap="round"/></svg>')}`

function isUrl(raw: string | undefined): boolean {
  const value = (raw ?? '').trim()
  return /^(https?:|data:|blob:|\/|\.\/)/i.test(value)
}

export function FormInput2DPreview({
  node,
  scale = 1,
  onUpdateNode,
  onEvent,
}: {
  node: Node2D
  scale?: number
  onUpdateNode?: (id: string, patch: Partial<Node2D>) => void
  onEvent?: (trigger: NodeEventTrigger, eventData?: Record<string, unknown>) => void
}) {
  const S = scale || 1
  const config = useMemo(() => resolveFormInputConfig(node.widgetConfig ?? {}), [node.widgetConfig])
  const [draft, setDraft] = useState(config.value)
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [errorText, setErrorText] = useState('')
  const [clearHover, setClearHover] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)
  const initFiredRef = useRef<string | null>(null)
  const layout = useMemo(() => resolveFormInputLayout(node, errorText), [node, errorText])
  const { controlRect, labelRect } = layout
  const labelFont = parseFormInputFont(config.labelFont)
  const valueFont = parseFormInputFont(String(config.labelStyle.font || '14px arial, sans-serif'))
  const prefix = config.prefixStyle
  const prefixText = String(prefix.text || '')
  const prefixFont = parseFormInputFont(String(prefix.textFont || '12px sans-serif, Arial'))
  const prefixTextWidth = prefixText ? prefixFont.fontSize * prefixText.length * 0.62 + Number(prefix.textLeftGap || 0) + Number(prefix.textRightGap || 0) : 0
  const prefixIconWidth = prefix.icon ? Number(prefix.iconLeftGap || 0) + Number(prefix.iconWidth || 12) + Number(prefix.iconRightGap || 0) : 0
  const prefixWidth = prefixTextWidth + prefixIconWidth
  const clearW = Number(config.clearButtonStyle.width) || 16
  const clearH = Number(config.clearButtonStyle.height) || 16
  const clearGap = Number(config.clearButtonStyle.rightGap) || 0
  const showClear = !config.disabled && Boolean(config.clearButtonStyle.icon) && draft.length > 0 && (!config.clearButtonStyle.showWhenHover || hovered)
  const stateStyle = config.disabled ? config.disabledStyle : focused ? config.selectStyle : config.warning ? config.warnStyle : hovered ? config.hoverStyle : {}
  const background = String(stateStyle.background || config.background || '')
  const borderColor = String(stateStyle.borderColor || config.borderStyle.color || 'rgba(0,138,255,0.00)')
  const borderWidth = Math.max(0, Number(config.borderStyle.width) || 0)
  const borderPattern = Array.isArray(config.borderStyle.pattern) ? config.borderStyle.pattern.map(Number).filter((v: number) => Number.isFinite(v) && v > 0) : []
  const cornerRadius = Math.max(0, Number(config.borderStyle.cornerRadius) || 0)
  const errorPos = config.errorMsgPosition
  const errorFont = parseFormInputFont(config.errorMsgFont)

  useEffect(() => { setDraft(config.value) }, [config.value])

  const dispatch = (trigger: NodeEventTrigger, payload: Record<string, unknown> = {}, nextValue = draft) => {
    const wc = (node.widgetConfig ?? {}) as Record<string, any>
    const rawCfg = wc.formInputConfig && typeof wc.formInputConfig === 'object' ? { ...(wc.formInputConfig as Record<string, any>) } : {}
    const activeNode: Node2D = { ...node, widgetConfig: { ...wc, formInputConfig: { ...rawCfg, value: nextValue } } as Node2D['widgetConfig'] }
    const eventObj = { kind: trigger, type: trigger, trigger, value: nextValue, key: config.key, ...payload }
    runFormInputHandleEvent(activeNode, eventObj)
    onEvent?.(trigger, eventObj)
  }

  useEffect(() => {
    if (initFiredRef.current === node.id) return
    initFiredRef.current = node.id
    dispatch('init', { value: config.value }, config.value)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id])

  const commit = (nextValue: string) => {
    const oldValue = config.value
    const validationError = validateFormInputValue(config, nextValue)
    setErrorText(validationError)
    if (nextValue === oldValue) return
    const wc = (node.widgetConfig ?? {}) as Record<string, any>
    const rawCfg = wc.formInputConfig && typeof wc.formInputConfig === 'object' ? { ...(wc.formInputConfig as Record<string, any>) } : {}
    onUpdateNode?.(node.id, {
      widgetConfig: { ...wc, formInputConfig: { ...rawCfg, value: nextValue } } as Node2D['widgetConfig'],
    })
    dispatch('valueChange', { oldValue, newValue: nextValue, value: nextValue }, nextValue)
  }

  const clearValue = (event: ReactMouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    const oldValue = config.value
    setDraft('')
    setErrorText('')
    const wc = (node.widgetConfig ?? {}) as Record<string, any>
    const rawCfg = wc.formInputConfig && typeof wc.formInputConfig === 'object' ? { ...(wc.formInputConfig as Record<string, any>) } : {}
    onUpdateNode?.(node.id, {
      widgetConfig: { ...wc, formInputConfig: { ...rawCfg, value: '' } } as Node2D['widgetConfig'],
    })
    dispatch('clear', { oldValue, newValue: '' }, '')
    if (oldValue !== '') dispatch('valueChange', { oldValue, newValue: '' }, '')
  }

  const rootStyle: CSSProperties = {
    position: 'relative',
    width: '100%',
    height: '100%',
    boxSizing: 'border-box',
    userSelect: 'none',
    overflow: 'visible',
  }

  const controlStyle: CSSProperties = {
    position: 'absolute',
    left: controlRect.x * S,
    top: controlRect.y * S,
    width: controlRect.width * S,
    height: controlRect.height * S,
    boxSizing: 'border-box',
    borderRadius: cornerRadius * S,
    border: borderWidth > 0 ? `${borderWidth * S}px ${borderPattern.length ? 'dashed' : 'solid'} ${borderColor}` : 'none',
    background: 'transparent',
    ...paintToBackgroundStyle(background, 'transparent'),
    cursor: config.disabled ? String(config.disabledStyle.cursor || 'not-allowed') : String(config.hoverStyle.cursor || 'text'),
    overflow: 'hidden',
    display: 'flex',
    alignItems: 'stretch',
    transition: config.transition?.enabled
      ? `background ${Number(config.transition.duration) || 0}ms ${String(config.transition.easing || 'ease')}, border-color ${Number(config.transition.duration) || 0}ms ${String(config.transition.easing || 'ease')}`
      : undefined,
  }
  if (config.backgroundImage) {
    controlStyle.backgroundImage = `url(${config.backgroundImage})`
    controlStyle.backgroundSize = '100% 100%'
  }
  if (focused && config.selectStyle.backgroundImage) {
    controlStyle.backgroundImage = `url(${config.selectStyle.backgroundImage})`
  }

  return (
    <div
      style={rootStyle}
      onClick={(e) => {
        if (!config.disabled) {
          inputRef.current?.focus()
          dispatch('click', { nativeEvent: e.nativeEvent })
        }
      }}
      onMouseEnter={(e) => { setHovered(true); dispatch('mouseenter', { nativeEvent: e.nativeEvent }) }}
      onMouseLeave={(e) => { setHovered(false); setClearHover(false); dispatch('mouseleave', { nativeEvent: e.nativeEvent }) }}
    >
      {labelRect && layout.labelText ? (
        <div
          style={{
            position: 'absolute',
            left: labelRect.x * S,
            top: labelRect.y * S,
            width: labelRect.width * S,
            height: labelRect.height * S,
            display: 'flex',
            alignItems: config.labelVAlign === 'top' ? 'flex-start' : config.labelVAlign === 'bottom' ? 'flex-end' : 'center',
            justifyContent: config.labelAlign === 'center' ? 'center' : config.labelAlign === 'right' ? 'flex-end' : 'flex-start',
            fontFamily: labelFont.fontFamily,
            fontSize: labelFont.fontSize * S,
            color: config.labelColor,
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          {layout.requiredMark ? <span style={{ color: 'red', marginRight: 2 }}>*</span> : null}
          <span>{layout.labelText}</span>
        </div>
      ) : null}
      <div style={controlStyle}>
        {prefixWidth > 0 ? (
          <div
            style={{
              flex: `0 0 ${prefixWidth * S}px`,
              display: 'flex',
              alignItems: 'center',
              background: String(prefix.textBackground || 'transparent'),
              borderRadius: `${cornerRadius * S}px 0 0 ${cornerRadius * S}px`,
              paddingLeft: Number(prefix.textLeftGap) * S,
              paddingRight: Number(prefix.textRightGap) * S,
              gap: Number(prefix.iconLeftGap) * S,
              fontFamily: prefixFont.fontFamily,
              fontSize: prefixFont.fontSize * S,
              color: String(prefix.textColor || 'rgb(0,0,0)'),
              whiteSpace: 'nowrap',
              pointerEvents: 'none',
            }}
          >
            {prefixText ? <span>{prefixText}</span> : null}
            {prefix.icon ? (
              <img
                src={isUrl(String(prefix.icon)) ? String(prefix.icon) : String(prefix.icon)}
                alt=""
                draggable={false}
                style={{ width: Number(prefix.iconWidth) * S, height: Number(prefix.iconHeight) * S, objectFit: 'contain', display: 'block' }}
              />
            ) : null}
          </div>
        ) : null}
        <div style={{ position: 'relative', flex: 1, minWidth: 0 }}>
          <input
            ref={inputRef}
            type="text"
            value={draft}
            disabled={config.disabled}
            placeholder={config.placeholder}
            maxLength={config.maxLength > 0 ? config.maxLength : undefined}
            onChange={(e) => {
              const next = e.target.value
              setDraft(next)
              if (config.instant) commit(next)
            }}
            onFocus={(e) => {
              setFocused(true)
              if (config.selectTextOnFocus) e.currentTarget.select()
              dispatch('selectionChange', { selected: true, nativeEvent: e.nativeEvent })
            }}
            onBlur={(e) => {
              setFocused(false)
              if (!config.instant) commit(draft)
              dispatch('selectionChange', { selected: false, nativeEvent: e.nativeEvent })
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && config.enterEndable) {
                e.preventDefault()
                commit(draft)
                e.currentTarget.blur()
              } else if (e.key === 'Escape' && config.escCancelable) {
                e.preventDefault()
                setDraft(config.value)
                setErrorText('')
                e.currentTarget.blur()
              }
            }}
            style={{
              width: '100%',
              height: '100%',
              boxSizing: 'border-box',
              border: 'none',
              outline: 'none',
              background: 'transparent',
              padding: `${Number(config.padding[0]) * S}px ${Number(config.padding[1]) * S + (showClear ? clearW * S + clearGap * S : 0)}px ${Number(config.padding[2]) * S}px ${Number(config.padding[3]) * S}px`,
              color: config.disabled ? String(config.disabledStyle.labelColor || config.labelStyle.color) : String(config.selectStyle.labelColor || config.labelStyle.color),
              fontFamily: valueFont.fontFamily,
              fontSize: valueFont.fontSize * S,
              textAlign: String(config.labelStyle.align || 'left') as CSSProperties['textAlign'],
              textOverflow: String(config.labelStyle.textOverflow || 'clip') === 'ellipsis' ? 'ellipsis' : 'clip',
              cursor: config.disabled ? String(config.disabledStyle.cursor || 'not-allowed') : 'inherit',
              opacity: 1,
            }}
          />
          <style>{`input::placeholder { color: ${config.disabled ? String(config.disabledStyle.labelColor || config.placeholderLabelColor) : config.placeholderLabelColor}; opacity: 1; }`}</style>
        </div>
        {showClear ? (
          <button
            type="button"
            onMouseEnter={() => setClearHover(true)}
            onMouseLeave={() => setClearHover(false)}
            onClick={clearValue}
            style={{
              position: 'absolute',
              right: clearGap * S,
              top: '50%',
              transform: 'translateY(-50%)',
              width: clearW * S,
              height: clearH * S,
              padding: 0,
              border: 'none',
              background: 'transparent',
              cursor: String(config.clearButtonStyle.cursor || 'pointer'),
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: clearHover ? 1 : 0.9,
            }}
          >
            <img
              src={isUrl(String(config.clearButtonStyle.icon)) ? String(config.clearButtonStyle.icon) : CLEAR_ICON_URI}
              alt=""
              draggable={false}
              style={{ width: clearW * S, height: clearH * S, objectFit: 'contain', display: 'block', pointerEvents: 'none' }}
            />
          </button>
        ) : null}
      </div>
      {config.errorMsgVisible && errorText ? (
        <div
          style={{
            position: 'absolute',
            left: errorPos === 'left' ? (controlRect.x - 184) * S : errorPos === 'right' ? (controlRect.x + controlRect.width + 4) * S : controlRect.x * S,
            top: errorPos === 'top' ? (controlRect.y - errorFont.fontSize - 4) * S : errorPos === 'bottom' ? (controlRect.y + controlRect.height + 4) * S : (controlRect.y + controlRect.height / 2 - errorFont.fontSize / 2) * S,
            width: (errorPos === 'left' || errorPos === 'right' ? 180 : controlRect.width) * S,
            fontFamily: errorFont.fontFamily,
            fontSize: errorFont.fontSize * S,
            lineHeight: `${errorFont.fontSize * S}px`,
            color: config.errorMsgColor,
            textAlign: errorPos === 'left' ? 'right' : 'left',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          {errorText}
        </div>
      ) : null}
    </div>
  )
}
