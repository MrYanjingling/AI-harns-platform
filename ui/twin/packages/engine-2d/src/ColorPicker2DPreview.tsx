import type { Node2D, NodeEventTrigger } from '@twin-studio/schema'
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'

import { runNodeComponentEvent } from './component-event'
import { paintToBackgroundStyle, paintToCss } from './GradientColorPicker'
import {
  colorPickerHexString,
  colorPickerPadding,
  colorPickerRgbaString,
  hsvToRgb,
  parseColorPickerFont,
  parseCssColor,
  resolveColorPickerConfig,
  rgbToHsv,
  type ColorPickerConfig,
} from './colorPickerStyle'

function record(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}
function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}
function isUrl(raw: string): boolean {
  return /^(https?:|data:|blob:|\/|\.{0,2}\/)/i.test(raw.trim())
}
function isGradient(raw: string): boolean {
  const t = raw.trim().toLowerCase()
  return t.startsWith('linear-gradient') || t.startsWith('radial-gradient') || t.startsWith('gradient')
}
function cssColorForDisplay(raw: string, fallback = '#38bdf8'): string {
  const c = parseCssColor(raw, fallback)
  return `rgba(${c.r}, ${c.g}, ${c.b}, ${Math.round(c.a * 1000) / 1000})`
}
const CHECKER_BG =
  'linear-gradient(45deg, rgba(204,204,204,0.55) 25%, transparent 25%, transparent 75%, rgba(204,204,204,0.55) 75%), linear-gradient(45deg, rgba(204,204,204,0.55) 25%, transparent 25%, transparent 75%, rgba(204,204,204,0.55) 75%)'
function checkerStyle(size = 8): CSSProperties {
  return {
    backgroundImage: CHECKER_BG,
    backgroundSize: `${size}px ${size}px`,
    backgroundPosition: `0 0, ${size / 2}px ${size / 2}px`,
    backgroundColor: '#ffffff',
  }
}
function transitionCss(config: ColorPickerConfig): string | undefined {
  const tr = record(config.transition)
  if (!bool(tr.enabled, true)) return undefined
  const frames = Math.max(0, num(tr.frames, 0))
  const ms = frames > 0 ? frames * 16 : Math.max(0, num(tr.duration, 500))
  const easingMap: Record<string, string> = {
    '': 'linear',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeBoth: 'ease-in-out',
    easeInStrong: 'cubic-bezier(0.55, 0.085, 0.68, 0.53)',
    easeOutStrong: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    easeBothStrong: 'cubic-bezier(0.455, 0.03, 0.515, 0.955)',
    elasticIn: 'cubic-bezier(0.55, -0.45, 0.6, 1.45)',
    elasticOut: 'cubic-bezier(0.25, 1.25, 0.45, 1)',
    elasticBoth: 'cubic-bezier(0.45, -0.35, 0.55, 1.35)',
    backIn: 'cubic-bezier(0.6, -0.28, 0.735, 0.045)',
    backOut: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
    backBoth: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    bounceIn: 'cubic-bezier(0.55, 0.055, 0.675, 0.19)',
    bounceOut: 'cubic-bezier(0.215, 0.61, 0.355, 1)',
    bounceBoth: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  }
  const easing = easingMap[String(tr.easing ?? '')] ?? 'ease-out'
  return `background-color ${ms}ms ${easing}, border-color ${ms}ms ${easing}, color ${ms}ms ${easing}, box-shadow ${ms}ms ${easing}, opacity ${ms}ms ${easing}`
}

interface RgbaColor {
  r: number
  g: number
  b: number
  a: number
}

export function ColorPicker2DPreview({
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
  const wc = record(node.widgetConfig)
  const config = useMemo(() => resolveColorPickerConfig(wc), [wc])
  const dd = config.dropdownProperties
  const disabled = Boolean(node.disabled || config.disabled)
  const readonly = Boolean(config.readonly)
  const warning = Boolean(config.warning) && !disabled
  const showAlpha = bool(config.showAlpha, true)
  const instant = bool(config.instant, true)
  const S = scale || 1
  const px = (v: number) => v * S
  const pad = colorPickerPadding(config.padding)
  const rootRef = useRef<HTMLDivElement | null>(null)
  const svRef = useRef<HTMLDivElement | null>(null)
  const hueRef = useRef<HTMLDivElement | null>(null)
  const alphaRef = useRef<HTMLDivElement | null>(null)
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const [open, setOpen] = useState(false)
  const [popupRect, setPopupRect] = useState<{ left: number; top: number; width: number } | null>(null)
  const [hue, setHue] = useState(0)
  const [sat, setSat] = useState(0)
  const [val, setVal] = useState(100)
  const [alpha, setAlpha] = useState(1)
  const [dragMode, setDragMode] = useState<'sv' | 'hue' | 'alpha' | null>(null)
  const [paletteIndex, setPaletteIndex] = useState(0)
  const liveRef = useRef({ h: 0, s: 0, v: 100, a: 1, instant, showAlpha, hueRef, alphaRef, svRef })
  liveRef.current = { h: hue, s: sat, v: val, a: alpha, instant, showAlpha, hueRef, alphaRef, svRef }

  const syncFromColor = (raw: string) => {
    const parsed = parseCssColor(raw, '#38bdf8')
    const hsv = rgbToHsv(parsed.r, parsed.g, parsed.b)
    setHue(hsv.h)
    setSat(hsv.s)
    setVal(hsv.v)
    setAlpha(parsed.a)
  }

  useEffect(() => {
    syncFromColor(str(node.stroke, '#38bdf8'))
  }, [node.stroke])

  const currentRgba: RgbaColor = useMemo(() => {
    const rgb = hsvToRgb(hue, sat, val)
    return { r: rgb.r, g: rgb.g, b: rgb.b, a: showAlpha ? alpha : 1 }
  }, [hue, sat, val, alpha, showAlpha])
  const currentCss = colorPickerRgbaString(currentRgba)
  const displayValue = str(node.stroke, '').trim()

  const commit = (color: RgbaColor, event?: unknown) => {
    const prev = str(node.stroke, '')
    const next = colorPickerHexString(color, showAlpha)
    onUpdateNode?.(node.id, { stroke: next })
    onEvent?.('valueChange')
    runNodeComponentEvent(
      node,
      { kind: 'change', type: 'change', oldValue: prev, newValue: next, value: next },
      { width: node.width, height: node.height, id: node.id, name: node.name },
    )
    void event
  }

  const applyRgbAndMaybeCommit = (nextHue: number, nextSat: number, nextVal: number, nextAlpha: number) => {
    const rgb = hsvToRgb(nextHue, nextSat, nextVal)
    const nextColor: RgbaColor = { r: rgb.r, g: rgb.g, b: rgb.b, a: showAlpha ? nextAlpha : 1 }
    if (instant) commit(nextColor)
  }

  const setHsv = (next: { h?: number; s?: number; v?: number; a?: number }) => {
    const nh = next.h ?? hue
    const ns = Math.max(0, Math.min(100, next.s ?? sat))
    const nv = Math.max(0, Math.min(100, next.v ?? val))
    const na = Math.max(0, Math.min(1, next.a ?? alpha))
    setHue(nh)
    setSat(ns)
    setVal(nv)
    setAlpha(na)
    applyRgbAndMaybeCommit(nh, ns, nv, na)
  }

  const applyColorString = (raw: string) => {
    const parsed = parseCssColor(raw, '#38bdf8')
    const hsv = rgbToHsv(parsed.r, parsed.g, parsed.b)
    setHue(hsv.h)
    setSat(hsv.s)
    setVal(hsv.v)
    setAlpha(parsed.a)
    if (instant) commit({ ...parsed, a: showAlpha ? parsed.a : 1 })
  }

  const updatePopupRect = () => {
    const el = rootRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const width = Math.max(140, num(dd['box.width'], 0) > 0 ? num(dd['box.width'], 0) * S : num(dd.panelWidth, 223) * S)
    const align = dd['box.align'] === 'center' ? 'center' : dd['box.align'] === 'right' ? 'right' : 'left'
    let left = rect.left
    if (align === 'center') left = rect.left + (rect.width - width) / 2
    else if (align === 'right') left = rect.right - width
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8))
    const gap = Math.max(0, num(dd['box.popupGap'], 4)) * S
    const estimatedHeight = Math.max(260, num(dd.panelHeight, 262) * S)
    let top = rect.bottom + gap
    if (dd['box.popupDirection'] === 'top') top = rect.top - gap - estimatedHeight
    top = Math.max(8, Math.min(top, window.innerHeight - Math.min(estimatedHeight, 420) - 8))
    setPopupRect({ left, top, width })
  }

  useEffect(() => {
    if (!open) return
    updatePopupRect()
    const onDown = (event: MouseEvent) => {
      if (rootRef.current?.contains(event.target as Node)) return
      const menu = document.querySelector<HTMLElement>('[data-twin-color-picker-popup="true"]')
      if (menu?.contains(event.target as Node)) return
      setOpen(false)
    }
    const onResize = () => updatePopupRect()
    document.addEventListener('mousedown', onDown)
    window.addEventListener('resize', onResize)
    return () => {
      document.removeEventListener('mousedown', onDown)
      window.removeEventListener('resize', onResize)
    }
  }, [open, S, config])

  useEffect(() => {
    if (!dragMode) return
    const onMove = (e: PointerEvent) => {
      const live = liveRef.current
      if (dragMode === 'sv' && svRef.current) {
        const rect = svRef.current.getBoundingClientRect()
        const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)))
        const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
        setHsv({ s: x * 100, v: (1 - y) * 100 })
      } else if (dragMode === 'hue' && hueRef.current) {
        const rect = hueRef.current.getBoundingClientRect()
        const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
        setHsv({ h: y * 360 })
      } else if (dragMode === 'alpha' && alphaRef.current) {
        const rect = alphaRef.current.getBoundingClientRect()
        const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
        setHsv({ a: 1 - y })
      }
      void live
    }
    const onUp = () => setDragMode(null)
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
    }
  }, [dragMode, hue, sat, val, alpha])

  const openPopup = () => {
    if (disabled || readonly) return
    syncFromColor(str(node.stroke, '#38bdf8'))
    setOpen((prev) => !prev)
  }

  const clearValue = () => {
    if (disabled || readonly) return
    const prev = str(node.stroke, '')
    onUpdateNode?.(node.id, { stroke: '' })
    onEvent?.('valueChange')
    runNodeComponentEvent(
      node,
      { kind: 'change', type: 'clear', oldValue: prev, newValue: '', value: '' },
      { width: node.width, height: node.height, id: node.id, name: node.name },
    )
    setOpen(false)
  }

  const stateStyle = disabled
    ? config.disabledStyle
    : warning
      ? config.warnStyle
      : open || focused
        ? config.selectStyle
        : hovered
          ? config.hoverStyle
          : {}
  const stateRec = record(stateStyle)
  const bg = str(stateRec.background, '') || config.background
  const bgImage = str(stateRec.backgroundImage, '') || config.backgroundImage
  const borderColor = str(stateRec.borderColor, '') || str(config.borderStyle.color, 'rgba(91,181,249,0.2)')
  const borderWidth = Math.max(0, num(config.borderStyle.width, 1))
  const borderDash = Array.isArray(config.borderStyle.pattern) && config.borderStyle.pattern.length > 0 ? 'dashed' : 'solid'
  const borderSimpleMode = Boolean(config.borderStyle.simpleMode)
  const cornerRadius = Math.max(0, num(config.borderStyle.cornerRadius, 3))
  const labelColor = disabled
    ? str(config.disabledStyle.labelColor, 'rgba(120,128,136,0.6)')
    : str(stateRec.labelColor, '') || str(config.labelStyle.color, 'rgb(255,255,255)')
  const dropdown = record(config.dropdownIconStyle)
  const clearButton = record(config.clearButtonStyle)
  const colorIcon = record(config.colorIconStyle)
  const iconW = Math.max(4, num(colorIcon.width, 18))
  const iconH = Math.max(4, num(colorIcon.height, 18))
  const iconRadius = Math.max(0, num(colorIcon.cornerRadius, 4))
  const iconOffsetX = num(colorIcon.offsetX, 0)
  const iconOffsetY = num(colorIcon.offsetY, 0)
  const labelGap = Math.max(0, num(config.iconLabelGap, 8))
  const clearIconRaw = str(clearButton.icon, '').trim()
  const dropdownIconRaw = str(dropdown.icon, '').trim()
  const dropdownColor = disabled ? str(config.disabledStyle.dropdownIconColor, 'rgba(145,175,255,0.3)') : str(dropdown.color, '#5bb5f9')
  const showClear = config.clearable && !disabled && !readonly && Boolean(displayValue)
  const showClearButton = showClear && (!bool(clearButton.showWhenHover, true) || hovered || open)
  const cursor = disabled ? str(config.disabledStyle.cursor, 'not-allowed') : str(stateRec.cursor, '') || str(config.hoverStyle.cursor, 'text')
  const fullMode = bool(config.fullMode, false)
  const labelFont = parseColorPickerFont(config.labelStyle.font, 14)
  const rootStyle: CSSProperties = fullMode && displayValue && !isGradient(displayValue)
    ? {
        ...paintToBackgroundStyle(displayValue, 'transparent'),
        position: 'relative',
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        border: borderWidth > 0 && !borderSimpleMode ? `${px(borderWidth)}px ${borderDash} ${paintToCss(borderColor, '#5bb5f9')}` : 'none',
        borderBottom: borderWidth > 0 && borderSimpleMode ? `${px(borderWidth)}px ${borderDash} ${paintToCss(borderColor, '#5bb5f9')}` : undefined,
        borderRadius: px(cornerRadius),
        paddingTop: px(pad[0]),
        paddingRight: px(Math.max(pad[1], num(dropdown.rightGap, 8) + num(dropdown.width, 12))),
        paddingBottom: px(pad[2]),
        paddingLeft: px(pad[3]),
        color: paintToCss(labelColor, '#ffffff'),
        fontFamily: labelFont.fontFamily,
        fontSize: px(labelFont.fontSize),
        fontWeight: labelFont.fontWeight === 'bold' ? 700 : 400,
        fontStyle: labelFont.fontStyle,
        cursor,
        userSelect: 'none',
        transition: transitionCss(config),
      }
    : {
        ...paintToBackgroundStyle(bg, 'transparent'),
        position: 'relative',
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        backgroundImage: bgImage ? `url("${bgImage}")` : undefined,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        border: borderWidth > 0 && !borderSimpleMode ? `${px(borderWidth)}px ${borderDash} ${paintToCss(borderColor, '#5bb5f9')}` : 'none',
        borderBottom: borderWidth > 0 && borderSimpleMode ? `${px(borderWidth)}px ${borderDash} ${paintToCss(borderColor, '#5bb5f9')}` : undefined,
        borderRadius: px(cornerRadius),
        paddingTop: px(pad[0]),
        paddingRight: px(Math.max(pad[1], num(dropdown.rightGap, 8) + num(dropdown.width, 12))),
        paddingBottom: px(pad[2]),
        paddingLeft: px(pad[3]),
        color: paintToCss(labelColor, '#ffffff'),
        fontFamily: labelFont.fontFamily,
        fontSize: px(labelFont.fontSize),
        fontWeight: labelFont.fontWeight === 'bold' ? 700 : 400,
        fontStyle: labelFont.fontStyle,
        cursor,
        userSelect: 'none',
        transition: transitionCss(config),
      }

  const panelPadding = colorPickerPadding(dd.panelPadding, [8, 8, 8, 8]).map((v) => v * S) as [number, number, number, number]
  const boxBorderWidth = Math.max(0, num(dd['box.borderWidth'], 1))
  const boxCornerRadius = Math.max(0, num(dd['box.cornerRadius'], 0))
  const boxMinHeight = Math.max(0, num(dd['box.minHeight'], 0) * S)
  const boxMaxHeight = Math.max(0, num(dd['box.maxHeight'], 0) * S)
  const panelMinHeight = Math.max(boxMinHeight, num(dd.panelHeight, 262) * S)
  const popupStyle: CSSProperties | undefined = popupRect
    ? {
        position: 'fixed',
        left: popupRect.left,
        top: popupRect.top,
        width: popupRect.width,
        minHeight: boxMaxHeight > 0 ? Math.min(panelMinHeight, boxMaxHeight) : panelMinHeight,
        maxHeight: boxMaxHeight > 0 ? boxMaxHeight : undefined,
        zIndex: 100001,
        boxSizing: 'border-box',
        ...paintToBackgroundStyle(str(dd['box.background'], '#0b1b33'), '#0b1b33'),
        border: boxBorderWidth > 0 ? `${px(boxBorderWidth)}px solid ${paintToCss(str(dd['box.borderColor'], 'rgba(91,181,249,0.2)'), 'rgba(91,181,249,0.2)')}` : 'none',
        borderRadius: px(boxCornerRadius),
        boxShadow: bool(dd['box.shadow'], true)
          ? `${px(num(dd['box.shadowOffsetX'], 0))}px ${px(num(dd['box.shadowOffsetY'], 4))}px ${px(num(dd['box.shadowBlur'], 12))}px ${paintToCss(str(dd['box.shadowColor'], 'rgba(9,18,41,0.8)'), 'rgba(9,18,41,0.8)')}`
          : undefined,
        padding: `${px(panelPadding[0])}px ${px(panelPadding[1])}px ${px(panelPadding[2])}px ${px(panelPadding[3])}px`,
        display: 'flex',
        flexDirection: 'column',
        gap: px(6),
        overflowY: 'auto',
        overflowX: 'hidden',
      }
    : undefined

  const svW = Math.max(60, num(dd.satValWidth, 128) * S)
  const svH = Math.max(60, num(dd.satValHeight, 128) * S)
  const sliderW = Math.max(8, num(dd.sliderWidth, 14) * S)
  const sliderH = Math.max(60, num(dd.sliderHeight, 128) * S)
  const sliderGap = Math.max(2, num(dd.sliderGap, 6) * S)
  const hueColor = hsvToRgb(hue, 100, 100)
  const hueCss = `rgb(${hueColor.r}, ${hueColor.g}, ${hueColor.b})`
  const panelLabelFont = parseColorPickerFont(dd.labelFont, 12)
  const panelLabelColor = paintToCss(str(dd.labelColor, '#ffffff'), '#ffffff')
  const inputBg = str(dd.inputBackground, 'rgba(255,255,255,0.08)')
  const inputBorder = paintToCss(str(dd.inputBorderColor, 'rgba(145,175,255,0.3)'), 'rgba(145,175,255,0.3)')
  const inputColor = paintToCss(str(dd.inputColor, '#ffffff'), '#ffffff')
  const inputFont = parseColorPickerFont(dd.inputFont, 12)
  const inputStyle: CSSProperties = {
    height: px(Math.max(16, num(dd.inputHeight, 20))),
    background: inputBg,
    border: `${Math.max(1, px(1))}px solid ${inputBorder}`,
    borderRadius: px(2),
    color: inputColor,
    fontFamily: inputFont.fontFamily,
    fontSize: px(inputFont.fontSize),
    fontWeight: inputFont.fontWeight === 'bold' ? 700 : 400,
    fontStyle: inputFont.fontStyle,
    outline: 'none',
    boxSizing: 'border-box',
    padding: `0 ${px(4)}`,
    minWidth: 0,
  }
  const panelLabelGap = Math.max(0, num(dd.labelGap, 4) * S)
  const buttonGap = Math.max(0, num(dd.buttonGap, 6) * S)
  const numberInputWidth = Math.max(16, num(dd.inputWidth, 28) * S)
  const paletteGroups = Array.isArray(dd.paletteColors) ? dd.paletteColors.filter((g: any) => g && typeof g === 'object') : []
  const activePalette = paletteGroups[Math.min(paletteIndex, Math.max(0, paletteGroups.length - 1))]
  const paletteColors = Array.isArray(activePalette?.colors) ? activePalette.colors : Array.isArray(activePalette) ? activePalette : []
  const paletteColorSize = Math.max(10, num(dd.paletteColorSize, 20) * S)
  const paletteGap = Math.max(2, num(dd.paletteGap, 5) * S)
  const paletteBorder = paintToCss(str(dd.paletteBorderColor, 'rgba(145,175,255,0.3)'), 'rgba(145,175,255,0.3)')
  const previewW = Math.max(24, num(dd.previewWidth, 40) * S)
  const previewH = Math.max(14, num(dd.previewHeight, 20) * S)
  const sliderColor = paintToCss(str(dd.sliderColor, '#5bb5f9'), '#5bb5f9')
  const pointerStyle = (left: number, top: number): CSSProperties => ({ position: 'absolute', width: px(8), height: px(8), borderRadius: '50%', border: '1px solid #ffffff', background: 'transparent', boxShadow: '0 0 0 1px rgba(0,0,0,0.65)', transform: `translate(${px(left)}px, ${px(top)}px)`, pointerEvents: 'none' })
  const buttonBase: CSSProperties = {
    height: px(Math.max(18, num(dd.buttonHeight, 24))),
    width: px(Math.max(34, num(dd.buttonWidth, 52))),
    border: 'none',
    borderRadius: px(4),
    cursor: 'pointer',
    fontSize: px(12),
    fontFamily: panelLabelFont.fontFamily,
    fontWeight: 500,
  }

  const renderPopup = (): ReactNode => {
    if (!open || !popupRect || !popupStyle) return null
    const hexValue = colorPickerHexString(currentRgba, showAlpha)
    return (
      <div data-twin-color-picker-popup="true" style={popupStyle} onMouseDown={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', gap: px(sliderGap), alignItems: 'stretch' }}>
          <div
            ref={svRef}
            style={{
              position: 'relative',
              width: px(svW),
              height: px(svH),
              flexShrink: 0,
              cursor: 'crosshair',
              borderRadius: px(2),
              border: `${Math.max(1, px(1))}px solid rgba(0,0,0,0.65)`,
              backgroundColor: hueCss,
              backgroundImage: 'linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, transparent)',
              boxSizing: 'border-box',
              touchAction: 'none',
            }}
            onPointerDown={(e) => {
              e.preventDefault()
              if (disabled || readonly) return
              ;(e.currentTarget as HTMLDivElement).setPointerCapture?.(e.pointerId)
              setDragMode('sv')
              const rect = e.currentTarget.getBoundingClientRect()
              const x = Math.max(0, Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)))
              const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
              setHsv({ s: x * 100, v: (1 - y) * 100 })
            }}
          >
            <div style={pointerStyle((sat / 100) * svW - 4, (1 - val / 100) * svH - 4)} />
          </div>
          <div style={{ display: 'flex', gap: px(sliderGap), flexShrink: 0 }}>
            <div
              ref={hueRef}
              style={{
                position: 'relative',
                width: px(sliderW),
                height: px(sliderH),
                borderRadius: px(sliderW / 2),
                background: 'linear-gradient(to bottom, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)',
                border: `${Math.max(1, px(1))}px solid ${sliderColor}`,
                boxSizing: 'border-box',
                cursor: 'pointer',
                touchAction: 'none',
              }}
              onPointerDown={(e) => {
                e.preventDefault()
                if (disabled || readonly) return
                setDragMode('hue')
                const rect = e.currentTarget.getBoundingClientRect()
                const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
                setHsv({ h: y * 360 })
              }}
            >
              <div style={{ ...pointerStyle(0, (hue / 360) * sliderH - 4), left: 0, width: px(sliderW), height: px(6), borderRadius: px(3), background: '#fff', border: '1px solid rgba(0,0,0,0.5)', transform: `translateY(${px((hue / 360) * sliderH - 3)}px)` }} />
            </div>
            {showAlpha ? (
              <div
                ref={alphaRef}
                style={{
                  position: 'relative',
                  width: px(sliderW),
                  height: px(sliderH),
                  borderRadius: px(sliderW / 2),
                  ...checkerStyle(6),
                  overflow: 'hidden',
                  border: `${Math.max(1, px(1))}px solid ${sliderColor}`,
                  boxSizing: 'border-box',
                  cursor: 'pointer',
                  touchAction: 'none',
                }}
                onPointerDown={(e) => {
                  e.preventDefault()
                  if (disabled || readonly) return
                  setDragMode('alpha')
                  const rect = e.currentTarget.getBoundingClientRect()
                  const y = Math.max(0, Math.min(1, (e.clientY - rect.top) / Math.max(1, rect.height)))
                  setHsv({ a: 1 - y })
                }}
              >
                <div style={{ position: 'absolute', inset: 0, borderRadius: 'inherit', background: `linear-gradient(to bottom, ${hueCss}, ${hueCss}00)` }} />
                <div style={{ ...pointerStyle(0, (1 - alpha) * sliderH - 4), left: 0, width: px(sliderW), height: px(6), borderRadius: px(3), background: '#fff', border: '1px solid rgba(0,0,0,0.5)', transform: `translateY(${px((1 - alpha) * sliderH - 3)}px)` }} />
              </div>
            ) : null}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: px(6) }}>
          <div style={{ position: 'relative', width: px(previewW), height: px(previewH), flexShrink: 0, ...checkerStyle(6), border: `${Math.max(1, px(1))}px solid ${paintToCss(str(dd.previewBorderColor, '#000000'), '#000000')}`, boxSizing: 'border-box', borderRadius: px(2), overflow: 'hidden' }}>
            <div style={{ position: 'absolute', inset: 0, background: currentCss }} />
          </div>
          <input
            type="text"
            value={hexValue}
            disabled={disabled || readonly}
            onChange={(e) => applyColorString(e.target.value)}
            style={{ ...inputStyle, flex: 1 }}
            aria-label="HEX"
          />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: showAlpha ? 'repeat(4, minmax(0, 1fr))' : 'repeat(3, minmax(0, 1fr))', gap: px(4) }}>
          {(
            [
              ['R', currentRgba.r, (n: number) => applyColorString(`rgba(${n}, ${currentRgba.g}, ${currentRgba.b}, ${currentRgba.a})`)],
              ['G', currentRgba.g, (n: number) => applyColorString(`rgba(${currentRgba.r}, ${n}, ${currentRgba.b}, ${currentRgba.a})`)],
              ['B', currentRgba.b, (n: number) => applyColorString(`rgba(${currentRgba.r}, ${currentRgba.g}, ${n}, ${currentRgba.a})`)],
              ...(showAlpha ? [['A', currentRgba.a, (n: number) => applyColorString(`rgba(${currentRgba.r}, ${currentRgba.g}, ${currentRgba.b}, ${Math.max(0, Math.min(1, n))})`)] as const] : []),
            ] as Array<readonly [string, number, (n: number) => void]>
          ).map(([label, value, onChange]) => (
            <label key={label} style={{ display: 'flex', alignItems: 'center', gap: px(panelLabelGap), minWidth: 0, color: panelLabelColor, fontFamily: panelLabelFont.fontFamily, fontSize: px(panelLabelFont.fontSize) }}>
              <span style={{ width: px(8), flexShrink: 0 }}>{label}</span>
              <input
                type="number"
                value={label === 'A' ? Math.round(Number(value) * 100) / 100 : Math.round(Number(value))}
                min={label === 'A' ? 0 : 0}
                max={label === 'A' ? 1 : 255}
                step={label === 'A' ? 0.1 : 1}
                disabled={disabled || readonly}
                onChange={(e) => onChange(Number(e.target.value))}
                style={{ ...inputStyle, width: px(numberInputWidth), padding: `0 ${px(2)}` }}
                aria-label={label}
              />
            </label>
          ))}
        </div>

        {bool(dd.paletteVisible, true) && paletteColors.length > 0 ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: px(4) }}>
            {paletteGroups.length > 1 ? (
              <select
                value={paletteIndex}
                onChange={(e) => setPaletteIndex(Number(e.target.value))}
                style={{ ...inputStyle, width: '100%' }}
                aria-label="Palette"
              >
                {paletteGroups.map((group: any, idx: number) => (
                  <option key={idx} value={idx}>{str(group?.name, `Palette ${idx + 1}`)}</option>
                ))}
              </select>
            ) : null}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: px(paletteGap) }}>
              {paletteColors.map((color: string | null, idx: number) => (
                <button
                  key={`${String(color)}-${idx}`}
                  type="button"
                  disabled={!color || disabled || readonly}
                  title={color ?? ''}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => color && applyColorString(color)}
                  style={{
                    width: px(paletteColorSize),
                    height: px(paletteColorSize),
                    padding: 0,
                    border: `${Math.max(1, px(1))}px solid ${paletteBorder}`,
                    borderRadius: px(2),
                    background: color ?? 'transparent',
                    ...(color ? {} : checkerStyle(4)),
                    boxSizing: 'border-box',
                    cursor: color ? 'pointer' : 'default',
                  }}
                />
              ))}
            </div>
          </div>
        ) : null}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: px(buttonGap) }}>
          {bool(dd.clearButtonVisible, true) ? (
            <button
              type="button"
              disabled={disabled || readonly}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => { e.stopPropagation(); clearValue() }}
              style={{ ...buttonBase, ...paintToBackgroundStyle(str(dd.buttonBackground, 'rgba(255,255,255,0.1)'), 'rgba(255,255,255,0.1)'), color: paintToCss(str(dd.buttonColor, '#fff'), '#fff') }}
            >
              {str(dd.clearButtonLabel, str(record(dd.locales).clear, '清空')) || '清空'}
            </button>
          ) : <span />}
          {bool(dd.okButtonVisible, true) ? (
            <button
              type="button"
              disabled={disabled || readonly}
              onMouseDown={(e) => e.preventDefault()}
              onClick={(e) => {
                e.stopPropagation()
                if (disabled || readonly) return
                if (!instant) commit(currentRgba)
                setOpen(false)
              }}
              style={{ ...buttonBase, ...paintToBackgroundStyle(str(dd.okButtonBackground, '#5bb5f9'), '#5bb5f9'), color: paintToCss(str(dd.okButtonColor, '#fff'), '#fff') }}
            >
              {str(dd.okButtonLabel, str(record(dd.locales).ok, '确定')) || '确定'}
            </button>
          ) : null}
        </div>
      </div>
    )
  }

  return (
    <>
      <div
        ref={rootRef}
        style={rootStyle}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onMouseDown={(e) => { e.stopPropagation(); if (!disabled && !readonly) setFocused(true) }}
        onBlur={(e) => { if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setFocused(false) }}
        onClick={(e) => { e.stopPropagation(); if (disabled || readonly) return; openPopup(); onEvent?.('click') }}
      >
        {!fullMode || !displayValue ? (
          <span
            style={{
              width: px(iconW),
              height: px(iconH),
              marginLeft: px(iconOffsetX),
              marginRight: px(labelGap),
              flexShrink: 0,
              borderRadius: px(iconRadius),
              background: displayValue ? (isGradient(displayValue) ? displayValue : displayValue) : 'transparent',
              border: displayValue ? '1px solid rgba(148,163,184,0.65)' : '1px dashed rgba(148,163,184,0.45)',
              transform: `translateY(${px(iconOffsetY)}px)`,
              boxSizing: 'border-box',
              ...(displayValue && parseCssColor(displayValue).a < 1 ? checkerStyle(5) : {}),
              overflow: 'hidden',
            }}
          >
            {displayValue && parseCssColor(displayValue).a < 1 ? <span style={{ display: 'block', width: '100%', height: '100%', background: displayValue }} /> : null}
          </span>
        ) : null}
        <span
          style={{
            flex: 1,
            minWidth: 0,
            overflow: 'hidden',
            textOverflow: str(config.labelStyle.textOverflow, 'clip') === 'ellipsis' ? 'ellipsis' : 'clip',
            whiteSpace: 'nowrap',
            textAlign: str(config.labelStyle.align, 'left') === 'center' ? 'center' : str(config.labelStyle.align, 'left') === 'right' ? 'right' : 'left',
            color: paintToCss(labelColor, '#ffffff'),
            fontFamily: labelFont.fontFamily,
            fontSize: px(labelFont.fontSize),
            fontWeight: labelFont.fontWeight === 'bold' ? 700 : 400,
            fontStyle: labelFont.fontStyle,
            pointerEvents: 'none',
          }}
        >
          {displayValue ? (isGradient(displayValue) ? (str(config.labelStyle.align) ? '渐变' : 'Gradient') : cssColorForDisplay(displayValue)) : ''}
        </span>
        {showClearButton ? (
          <button
            type="button"
            onMouseDown={(e) => { e.preventDefault(); e.stopPropagation() }}
            onClick={(e) => { e.stopPropagation(); clearValue() }}
            style={{ position: 'absolute', right: px(num(dropdown.rightGap, 8) + num(dropdown.width, 12) + num(clearButton.rightGap, 12)), top: '50%', transform: 'translateY(-50%)', width: px(num(clearButton.width, 16)), height: px(num(clearButton.height, 16)), padding: 0, border: 'none', background: 'transparent', color: str(clearButton.color, '#94a3b8'), cursor: str(clearButton.cursor, 'pointer'), display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: px(13), lineHeight: 1 }}
          >
            {clearIconRaw && isUrl(clearIconRaw) ? (
              <img src={clearIconRaw} alt="" draggable={false} style={{ width: '100%', height: '100%', objectFit: 'contain', pointerEvents: 'none' }} />
            ) : clearIconRaw && !clearIconRaw.startsWith('drawing.') ? (
              <span style={{ pointerEvents: 'none' }}>{clearIconRaw}</span>
            ) : (
              '×'
            )}
          </button>
        ) : null}
        {dropdownIconRaw && isUrl(dropdownIconRaw) ? (
          <img src={dropdownIconRaw} alt="" draggable={false} style={{ position: 'absolute', right: px(num(dropdown.rightGap, 8)), top: '50%', transform: 'translateY(-50%)', width: px(num(dropdown.width, 12)), height: px(num(dropdown.height, 12)), objectFit: 'contain', pointerEvents: 'none' }} />
        ) : dropdownIconRaw && !dropdownIconRaw.startsWith('drawing.') ? (
          <span style={{ position: 'absolute', right: px(num(dropdown.rightGap, 8)), top: '50%', transform: 'translateY(-50%)', width: px(num(dropdown.width, 12)), height: px(num(dropdown.height, 12)), color: paintToCss(dropdownColor, '#5bb5f9'), fontSize: px(num(dropdown.width, 12)), lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>{dropdownIconRaw}</span>
        ) : (
          <svg width={px(num(dropdown.width, 12))} height={px(num(dropdown.height, 12))} viewBox="0 0 16 16" fill="none" style={{ position: 'absolute', right: px(num(dropdown.rightGap, 8)), top: '50%', transform: 'translateY(-50%)', color: paintToCss(dropdownColor, '#5bb5f9'), pointerEvents: 'none' }}>
            <path d="M8 1.7a6.3 6.3 0 1 0 0 12.6c1 0 1.6-.6 1.6-1.4 0-.5-.2-.9-.5-1.2-.3-.3-.5-.6-.5-1 0-.8.6-1.4 1.4-1.4h1.4A2.8 2.8 0 0 0 14.3 6.5C13.8 3.7 11.1 1.7 8 1.7Z" stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" />
            <circle cx="4.8" cy="6.2" r=".9" fill="currentColor" />
            <circle cx="7" cy="4.1" r=".9" fill="currentColor" />
            <circle cx="10" cy="4.4" r=".9" fill="currentColor" />
            <circle cx="11.9" cy="6.9" r=".9" fill="currentColor" />
          </svg>
        )}
      </div>
      {renderPopup()}
    </>
  )
}
