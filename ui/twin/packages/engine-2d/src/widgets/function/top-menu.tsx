import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { parsePaint } from '../../GradientColorPicker'
import { paintToKonvaProps } from '../../weatherStyle'
import { createDefaultTopMenuData, normalizeTopMenuData, type TopMenuDataNode } from '../../topMenuData'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

type MenuItem = {
  label: string
  tag: string
  disabled: boolean
  visible: boolean
  icon: string
  sceneURL: string
  permission?: string
  refDatas: string[]
  children: MenuItem[]
  itemStyle?: Record<string, unknown>
  iconStyle?: Record<string, unknown>
  labelStyle?: Record<string, unknown>
  badgeStyle?: Record<string, unknown>
  dropDownIconStyle?: Record<string, unknown>
}

const MENU_BG = 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)'
const DROPDOWN_BG = 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)'
const DROPDOWN_HOVER_BG = 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.20) 100%)'
const DROPDOWN_SELECT_BG = 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)'
const DROPDOWN_TITLE_BG = 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(78,156,240,0.3) 12%, rgba(66,136,235,0.2) 88%, rgba(72,149,238,0.3) 100%)'

const DEFAULT_ITEM: Record<string, unknown> = { width: 0, height: 28, leftGap: 20, rightGap: 20, cornerRadius: 4, background: '', backgroundImage: '', draw: '' }
const DEFAULT_ICON: Record<string, unknown> = { icon: '', width: 10, height: 10, blendColor: '' }
const DEFAULT_BADGE: Record<string, unknown> = { icon: '', width: 10, height: 10 }
const DEFAULT_LABEL: Record<string, unknown> = { visible: true, font: '14px arial, sans-serif', color: 'rgba(163,215,255,0.6)', lineHeight: 0 }
const DEFAULT_DROPDOWN_ICON: Record<string, unknown> = { visible: true, icon: 'drawing.triangle', blendColor: '', width: 10, height: 10, leftGap: 8 }
const DEFAULT_BOTTOM_LINE: Record<string, unknown> = { width: 0, color: '' }
const DEFAULT_HOVER: Record<string, unknown> = {
  labelColor: '#5bb5f9', iconBlendColor: '', itemBackground: '', itemBackgroundImage: '',
  itemStateLineWidth: 1, itemStateLineColor: '#5bb5f9', itemStateLineFull: false, itemStateLineOverSize: 0,
  cursor: 'pointer', drawItem: '',
}
const DEFAULT_SELECT: Record<string, unknown> = {
  labelColor: '#ffffff', iconBlendColor: '', itemBackground: '', itemBackgroundImage: '',
  itemStateLineWidth: 1, itemStateLineColor: '#5bb5f9', itemStateLineFull: false, itemStateLineOverSize: 0, drawItem: '',
}
const DEFAULT_DISABLED: Record<string, unknown> = {
  triggerEvent: false, labelColor: 'rgba(120,128,136,0.6)', iconBlendColor: '', itemBackground: '', itemBackgroundImage: '',
  itemStateLineWidth: 0, itemStateLineColor: '', itemStateLineFull: false, itemStateLineOverSize: 0,
  cursor: 'not-allowed', drawItem: '',
}
const DEFAULT_SCROLL: Record<string, unknown> = {
  scrollbarColor: '#0097f7', scrollbarGap: 0, scrollbarWidth: 5, scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 0, scrollSpeed: 1, padding: 0, trackStyle: {}, autoScrollStyle: {},
  scrollable: true, autoHideScrollbar: false, momentumScroll: true, stopPropagation: false,
}
const DEFAULT_DROPDOWN: Record<string, unknown> = {
  'box.align': 'left', 'box.widthFollow': false, 'box.nextArrowImage': '',
  'box.borderWidth': 1, 'box.borderColor': '', 'box.cornerRadius': 4, 'box.background': DROPDOWN_BG,
  'box.shadow': true, 'box.shadowColor': 'rgba(9,18,41,0.8)', 'box.shadowBlur': 12,
  'box.shadowOffsetX': 0, 'box.shadowOffsetY': 4,
  rowHeight: 32,
  rowBackgroundPattern: ['', 'linear-gradient(180deg, rgba(91,181,249,0.10) 0%, rgba(66,136,235,0.10) 100%)'],
  rowPadding: [0, 20],
  transition: { enabled: false, duration: 500 },
  labelStyle: { color: '#5bb5f9', font: '14px arial, sans-serif', align: 'left', overflow: 'clip' },
  hoverStyle: { labelColor: '#5bb5f9', background: DROPDOWN_HOVER_BG },
  selectStyle: { labelColor: '#ffffff', background: DROPDOWN_SELECT_BG },
  disabledStyle: { labelColor: 'rgba(120,128,136,0.6)', background: '', cursor: 'not-allowed' },
  iconStyle: { width: 12, height: 12, rightGap: 4, offsetX: 0, offsetY: 0, mask: true },
  badgeStyle: { width: 16, height: 16, gap: 6, rightGap: 10 },
  separatorStyle: { width: 1, color: 'rgba(138,204,255,0.2)', cap: 'round', padding: [8, 20] },
  titleStyle: { color: 'rgba(163,215,255,0.6)', indent: 0, rowHeight: 40, background: DROPDOWN_TITLE_BG },
  emptyStyle: { image: 'drawing.emptyList', width: 130, height: 135 },
  rowDragStyle: { cursor: 'move', draggingRowOpacity: 0.5, dropLineColor: '#5bb5f9' },
  scrollbarStyle: {
    scrollbarColor: 'rgba(255,255,255,0.1)', scrollbarGap: 0, scrollbarWidth: 6, scrollbarWidthAbsolute: false,
    scrollSpeed: 1, scrollable: true, pannable: true, autoHideScrollbar: false, momentumScroll: true,
    stopPropagation: false, resetWhenClear: true,
  },
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function num(value: unknown, fallback: number) { const n = Number(value); return Number.isFinite(n) ? n : fallback }
function bool(value: unknown, fallback: boolean) { return typeof value === 'boolean' ? value : fallback }
function str(value: unknown, fallback: string) { return typeof value === 'string' ? value : fallback }
function mergeStyle(base: Record<string, unknown>, ...rest: unknown[]): Record<string, unknown> {
  return rest.reduce<Record<string, unknown>>((acc, cur) => ({ ...acc, ...asRecord(cur) }), { ...base })
}
function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\/|\.\/)/i.test(value.trim())
}
function parseFont(font: string | undefined) {
  const raw = (font ?? '').trim() || '14px arial, sans-serif'
  let fontSize = 14
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  const rest: string[] = []
  for (const token of raw.split(/\s+/)) {
    if (/^\d+(?:\.\d+)?px$/i.test(token)) fontSize = parseFloat(token)
    else if (token.toLowerCase() === 'bold' || /^[6-9]00$/.test(token)) fontWeight = 'bold'
    else if (token.toLowerCase() === 'italic' || token.toLowerCase() === 'oblique') fontStyle = 'italic'
    else rest.push(token)
  }
  return {
    fontFamily: rest.join(' ') || 'arial, sans-serif',
    fontSize: Math.max(6, fontSize),
    fontStyle: `${fontStyle === 'italic' ? 'italic ' : ''}${fontWeight === 'bold' ? 'bold' : ''}`.trim() || 'normal',
    fontCss: `${fontStyle === 'italic' ? 'italic ' : ''}${fontWeight === 'bold' ? 'bold ' : ''}${Math.max(6, fontSize)}px ${rest.join(' ') || 'arial, sans-serif'}`,
  }
}
function resolveSolidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color.trim() || fallback
}
function clamp(v: number, min: number, max: number) { return Math.max(min, Math.min(max, v)) }

let measureCanvas: HTMLCanvasElement | null = null
function measureText(text: string, fontCss: string): number {
  if (typeof document === 'undefined') return text.length * 8
  try {
    measureCanvas ??= document.createElement('canvas')
    const ctx = measureCanvas.getContext('2d')
    if (!ctx) return text.length * 8
    ctx.font = fontCss
    return ctx.measureText(text).width
  } catch {
    return text.length * 8
  }
}

function toMenuItem(node: TopMenuDataNode, index: number): MenuItem {
  return {
    label: node.displayName || `Menu${index + 1}`,
    tag: node.tag ?? '',
    disabled: Boolean(node.disabled),
    visible: node.visible !== false,
    icon: node.icon ?? '',
    sceneURL: node.sceneURL ?? '',
    permission: node.permission === undefined ? undefined : String(node.permission),
    refDatas: Array.isArray(node.refDatas) ? node.refDatas.map(String) : [],
    children: (node.children ?? []).map((child, idx) => toMenuItem(child, idx)),
    itemStyle: asRecord(node.itemStyle),
    iconStyle: asRecord(node.iconStyle),
    labelStyle: asRecord(node.labelStyle),
    badgeStyle: asRecord(node.badgeStyle),
    dropDownIconStyle: asRecord(node.dropDownIconStyle),
  }
}

function parseMenuItems(raw: unknown): MenuItem[] {
  const nodes = normalizeTopMenuData(raw, createDefaultTopMenuData())
  return nodes.map((node, idx) => toMenuItem(node, idx))
}

function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw || raw.startsWith('drawing.') || !isImageUrl(raw)) {
      setImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => { if (alive) setImg(el) }
    el.onerror = () => { if (alive) setImg(null) }
    el.src = raw
    return () => { alive = false }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}
function useBlendedImage(src: string | undefined, blendColor: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw || raw.startsWith('drawing.') || !isImageUrl(raw)) {
      setImg(null)
      return
    }
    let alive = true
    const base = new window.Image()
    base.crossOrigin = 'anonymous'
    const finish = (el: HTMLImageElement | null) => { if (alive) setImg(el) }
    base.onload = () => {
      try {
        const color = blendColor.trim()
        if (!color) { finish(base); return }
        const canvas = document.createElement('canvas')
        canvas.width = base.naturalWidth || 1
        canvas.height = base.naturalHeight || 1
        const ctx = canvas.getContext('2d')
        if (!ctx) { finish(base); return }
        ctx.drawImage(base, 0, 0)
        ctx.globalCompositeOperation = 'source-in'
        ctx.fillStyle = resolveSolidColor(color, '#ffffff')
        ctx.fillRect(0, 0, canvas.width, canvas.height)
        const out = new window.Image()
        out.onload = () => finish(out)
        out.onerror = () => finish(base)
        out.src = canvas.toDataURL('image/png')
      } catch {
        finish(base)
      }
    }
    base.onerror = () => finish(null)
    base.src = raw
    return () => { alive = false }
  }, [src, blendColor])
  return img && img.naturalWidth > 0 ? img : null
}
function useCustomDraw(code: string, width: number, height: number, dataInfo: Record<string, unknown>): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const dataKey = JSON.stringify(dataInfo)
  useEffect(() => {
    const raw = code.trim()
    if (!raw || width <= 0 || height <= 0) { setImg(null); return }
    let alive = true
    try {
      const canvas = document.createElement('canvas')
      const ratio = typeof window !== 'undefined' && window.devicePixelRatio ? Math.min(2, Math.max(1, window.devicePixelRatio)) : 1
      canvas.width = Math.max(1, Math.ceil(width * ratio))
      canvas.height = Math.max(1, Math.ceil(height * ratio))
      const ctx = canvas.getContext('2d')
      if (!ctx) { setImg(null); return }
      ctx.scale(ratio, ratio)
      const runner = new Function('ctx', 'info', 'data', 'view', raw)
      runner(ctx, { rect: { x: 0, y: 0, width, height }, data: dataInfo }, dataInfo, { width, height })
      const el = new window.Image()
      el.onload = () => { if (alive) setImg(el) }
      el.onerror = () => { if (alive) setImg(null) }
      el.src = canvas.toDataURL('image/png')
    } catch (error) {
      console.warn('[top-menu] draw failed:', error)
      if (alive) setImg(null)
    }
    return () => { alive = false }
  }, [code, width, height, dataKey])
  return img
}

function MenuGlyph({ token, width, height, color, rotate = 0 }: { token: string; width: number; height: number; color: string; rotate?: number }) {
  const key = token.replace(/^drawing\./i, '').toLowerCase()
  if (key === 'triangle' || key === 'triangleTransparent'.toLowerCase()) {
    return (
      <Group x={width / 2} y={height / 2} rotation={rotate} listening={false}>
        <Line points={[-width * 0.36, -height * 0.2, width * 0.36, -height * 0.2, 0, height * 0.3]} closed fill={color} listening={false} />
      </Group>
    )
  }
  if (key === 'check') {
    return <Line points={[width * 0.18, height * 0.55, width * 0.44, height * 0.78, width * 0.85, height * 0.22]} stroke={color} strokeWidth={Math.max(1.2, width * 0.1)} lineCap="round" lineJoin="round" listening={false} />
  }
  return <Rect x={width * 0.15} y={height * 0.15} width={width * 0.7} height={height * 0.7} cornerRadius={2} stroke={color} strokeWidth={1.2} listening={false} />
}

function MenuIconView({ icon, blendColor, width, height }: { icon: string; blendColor: string; width: number; height: number }) {
  const raw = icon.trim()
  const isToken = raw.startsWith('drawing.')
  const img = useBlendedImage(isToken ? '' : raw, blendColor)
  if (isToken) return <MenuGlyph token={raw} width={width} height={height} color={resolveSolidColor(blendColor, '#5bb5f9')} />
  if (!img) return null
  const fit = Math.min(width / img.naturalWidth, height / img.naturalHeight)
  const dw = img.naturalWidth * fit
  const dh = img.naturalHeight * fit
  return <KonvaImage image={img} x={(width - dw) / 2} y={(height - dh) / 2} width={dw} height={dh} listening={false} />
}

function MenuItemVisual({
  item,
  width,
  height,
  iconStyle,
  labelStyle,
  badgeStyle,
  dropdownIconStyle,
  stateStyle,
  itemStyle,
  open,
  contentWidth,
  centerContent,
  dataInfo,
}: {
  item: MenuItem
  width: number
  height: number
  iconStyle: Record<string, unknown>
  labelStyle: Record<string, unknown>
  badgeStyle: Record<string, unknown>
  dropdownIconStyle: Record<string, unknown>
  stateStyle: Record<string, unknown>
  itemStyle: Record<string, unknown>
  open: boolean
  contentWidth: number
  centerContent: boolean
  dataInfo: Record<string, unknown>
}) {
  const drawCode = str(stateStyle.drawItem, '') || str(itemStyle.draw, '')
  const drawImg = useCustomDraw(drawCode, width, height, dataInfo)
  const background = str(stateStyle.itemBackground, '') || str(itemStyle.background, '')
  const backgroundImage = str(stateStyle.itemBackgroundImage, '') || str(itemStyle.backgroundImage, '')
  const bgImg = useHtmlImage(backgroundImage)
  const icon = item.icon || str(iconStyle.icon, '')
  const iconBlend = str(stateStyle.iconBlendColor, '') || str(iconStyle.blendColor, '')
  const iconW = icon ? Math.max(0, num(iconStyle.width, 10)) : 0
  const iconH = icon ? Math.max(0, num(iconStyle.height, 10)) : 0
  const labelVisible = bool(labelStyle.visible, true)
  const font = parseFont(str(labelStyle.font, '14px arial, sans-serif'))
  const lineHeight = num(labelStyle.lineHeight, 0) > 0 ? num(labelStyle.lineHeight, 0) : font.fontSize * 1.2
  const labelColor = str(stateStyle.labelColor, '') || str(labelStyle.color, 'rgba(163,215,255,0.6)')
  const iconLabelGap = num(dataInfo.iconLabelGap, 6)
  const badgeIcon = str(badgeStyle.icon, '')
  const badgeW = badgeIcon ? Math.max(0, num(badgeStyle.width, 10)) : 0
  const badgeH = badgeIcon ? Math.max(0, num(badgeStyle.height, 10)) : 0
  const badgeGap = num(dataInfo.badgeLabelGap, 6)
  const badgeTopGapRaw = badgeStyle.topGap
  const badgeY = badgeTopGapRaw === undefined || badgeTopGapRaw === null || badgeTopGapRaw === '' ? (height - badgeH) / 2 : Math.max(0, num(badgeTopGapRaw, 0))
  const ddVisible = bool(dropdownIconStyle.visible, true) && item.children.length > 0
  const ddW = ddVisible ? Math.max(0, num(dropdownIconStyle.width, 10)) : 0
  const ddH = ddVisible ? Math.max(0, num(dropdownIconStyle.height, 10)) : 0
  const ddLeftGap = ddVisible ? Math.max(0, num(dropdownIconStyle.leftGap, 8)) : 0
  const leftGap = Math.max(0, num(itemStyle.leftGap, 20))
  const startX = centerContent ? Math.max(0, (width - contentWidth) / 2) : leftGap
  const labelTextW = labelVisible ? measureText(item.label, font.fontCss) : 0
  let cursor = startX
  const iconX = cursor
  if (iconW > 0) cursor += iconW + (labelVisible ? iconLabelGap : 0)
  const labelX = cursor
  if (labelVisible) cursor += labelTextW
  const badgeX = cursor + (badgeIcon ? badgeGap : 0)
  if (badgeIcon) cursor += badgeGap + badgeW
  const ddX = cursor + ddLeftGap
  const cornerRadius = normalizeRadius(itemStyle.cornerRadius, 4)
  const lineW = Math.max(0, num(stateStyle.itemStateLineWidth, 0))
  const lineColor = str(stateStyle.itemStateLineColor, '')
  const lineFull = bool(stateStyle.itemStateLineFull, false)
  const lineOver = Math.max(0, num(stateStyle.itemStateLineOverSize, 0))
  const lineWidthCalc = lineFull ? width : Math.max(0, contentWidth + lineOver * 2)
  const lineX = lineFull ? 0 : Math.max(0, (width - lineWidthCalc) / 2)
  const imgPad = Math.min(4, width / 4, height / 4)
  const labelProps = paintToKonvaProps(labelColor, labelX, 0, Math.max(8, labelTextW), height, 'rgba(163,215,255,0.6)')
  return (
    <>
      <Rect width={width} height={height} fill="rgba(0,0,0,0.001)" listening />
      {drawCode ? (
        drawImg ? <KonvaImage image={drawImg} x={0} y={0} width={width} height={height} listening={false} /> : null
      ) : (
        <>
          {bgImg ? (
            <KonvaImage image={bgImg} x={imgPad} y={imgPad} width={Math.max(0, width - imgPad * 2)} height={Math.max(0, height - imgPad * 2)} listening={false} />
          ) : background ? (
            <Rect width={width} height={height} cornerRadius={cornerRadius} {...paintToKonvaProps(background, 0, 0, width, height, MENU_BG)} listening={false} />
          ) : null}
          {iconW > 0 ? (
            <Group x={iconX} y={(height - iconH) / 2}>
              <MenuIconView icon={icon} blendColor={iconBlend} width={iconW} height={iconH} />
            </Group>
          ) : null}
          {labelVisible ? (
            <Text
              x={labelX}
              y={(height - lineHeight) / 2}
              width={Math.max(8, labelTextW)}
              height={lineHeight}
              text={item.label}
              {...labelProps}
              fontFamily={font.fontFamily}
              fontSize={font.fontSize}
              fontStyle={font.fontStyle}
              align="left"
              verticalAlign="middle"
              ellipsis={false}
              wrap="none"
              listening={false}
            />
          ) : null}
          {badgeIcon ? (
            <Group x={badgeX} y={badgeY}>
              <MenuIconView icon={badgeIcon} blendColor={iconBlend} width={badgeW} height={badgeH} />
            </Group>
          ) : null}
          {ddVisible ? (
            <Group x={ddX} y={(height - ddH) / 2}>
              {ddLeftGap > 0 ? null : null}
              <DropDownIcon icon={str(dropdownIconStyle.icon, '')} blendColor={str(dropdownIconStyle.blendColor, '') || labelColor} width={ddW} height={ddH} open={open} />
            </Group>
          ) : null}
          {lineW > 0 && lineColor ? (
            <Rect x={lineX} y={Math.max(0, height - lineW)} width={Math.min(width, lineWidthCalc)} height={lineW} fill={resolveSolidColor(lineColor, '#5bb5f9')} listening={false} />
          ) : null}
        </>
      )}
    </>
  )
}
function normalizeRadius(value: unknown, fallback: number): number | [number, number, number, number] {
  if (Array.isArray(value) && value.length > 0) {
    const n = value.map((v) => num(v, fallback))
    if (n.length === 1) return [n[0]!, n[0]!, n[0]!, n[0]!]
    if (n.length === 2) return [n[0]!, n[1]!, n[0]!, n[1]!]
    if (n.length === 3) return [n[0]!, n[1]!, n[2]!, n[1]!]
    return [n[0] ?? fallback, n[1] ?? fallback, n[2] ?? fallback, n[3] ?? fallback]
  }
  return Math.max(0, num(value, fallback))
}
function DropDownIcon({ icon, blendColor, width, height, open }: { icon: string; blendColor: string; width: number; height: number; open: boolean }) {
  const img = useBlendedImage(icon.startsWith('drawing.') ? '' : icon, blendColor)
  if (img) {
    return (
      <KonvaImage image={img} x={0} y={0} width={width} height={height} rotation={open ? 180 : 0} offsetX={open ? width / 2 : 0} offsetY={open ? height / 2 : 0} listening={false} />
    )
  }
  return <MenuGlyph token={icon || 'drawing.triangle'} width={width} height={height} color={resolveSolidColor(blendColor, '#5bb5f9')} rotate={open ? 180 : 0} />
}

function applyTransitionEasing(name: string, t: number): number {
  const x = clamp(t, 0, 1)
  switch (name) {
    case 'easeIn': return x * x
    case 'easeOut': return 1 - (1 - x) * (1 - x)
    case 'easeBoth': return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2
    case 'easeInStrong': return x * x * x
    case 'easeOutStrong': return 1 - Math.pow(1 - x, 3)
    case 'easeBothStrong': return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2
    case 'elasticIn': return x === 0 ? 0 : x === 1 ? 1 : -Math.pow(2, 10 * x - 10) * Math.sin((x * 10 - 10.75) * ((2 * Math.PI) / 3))
    case 'elasticOut': return x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1
    case 'elasticBoth': return x === 0 ? 0 : x === 1 ? 1 : x < 0.5 ? -(Math.pow(2, 20 * x - 10) * Math.sin((20 * x - 11.125) * ((2 * Math.PI) / 4.5))) / 2 : (Math.pow(2, -20 * x + 10) * Math.sin((20 * x - 11.125) * ((2 * Math.PI) / 4.5))) / 2 + 1
    case 'backIn': { const c = 1.70158; return (c + 1) * x * x * x - c * x * x }
    case 'backOut': { const c = 1.70158; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2) }
    case 'backBoth': { const c = 1.70158 * 1.525; return x < 0.5 ? (Math.pow(2 * x, 2) * ((c + 1) * 2 * x - c)) / 2 : (Math.pow(2 * x - 2, 2) * ((c + 1) * (x * 2 - 2) + c) + 2) / 2 }
    case 'bounceIn': return 1 - applyTransitionEasing('bounceOut', 1 - x)
    case 'bounceOut': {
      const n = 7.5625
      const d = 2.75
      if (x < 1 / d) return n * x * x
      if (x < 2 / d) { const y = x - 1.5 / d; return n * y * y + 0.75 }
      if (x < 2.5 / d) { const y = x - 2.25 / d; return n * y * y + 0.9375 }
      const y = x - 2.625 / d
      return n * y * y + 0.984375
    }
    case 'bounceBoth': return x < 0.5 ? (1 - applyTransitionEasing('bounceOut', 1 - 2 * x)) / 2 : (1 + applyTransitionEasing('bounceOut', 2 * x - 1)) / 2
    default: return x
  }
}

function TopMenuCanvas({ node, w, h, mode, commonProps, updateNode }: WidgetCanvasContext) {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const items = useMemo(() => parseMenuItems(wc.topMenuData ?? wc.items), [wc.topMenuData, wc.items])
  const background = str(wc.background, MENU_BG)
  const gap = Math.max(0, num(wc.gap, 0))
  const iconLabelGap = Math.max(0, num(wc.iconLabelGap, 6))
  const badgeLabelGap = Math.max(0, num(wc.badgeLabelGap, 6))
  const align = str(wc.align, 'left') as 'left' | 'center' | 'right'
  const vAlign = str(wc.vAlign, 'top') as 'top' | 'middle' | 'bottom'
  const rootIconStyle = mergeStyle(DEFAULT_ICON, wc.iconStyle)
  const rootBadgeStyle = mergeStyle(DEFAULT_BADGE, wc.badgeStyle)
  const rootLabelStyle = mergeStyle(DEFAULT_LABEL, wc.labelStyle)
  const rootDropdownIconStyle = mergeStyle(DEFAULT_DROPDOWN_ICON, wc.dropDownIconStyle)
  const bottomLine = mergeStyle(DEFAULT_BOTTOM_LINE, wc.bottomLineStyle)
  const hoverStyle = mergeStyle(DEFAULT_HOVER, wc.hoverStyle)
  const selectStyle = mergeStyle(DEFAULT_SELECT, wc.selectStyle)
  const disabledStyle = mergeStyle(DEFAULT_DISABLED, wc.disabledStyle)
  const scrollStyle = mergeStyle(DEFAULT_SCROLL, wc.scrollbarStyle)
  const rootTransition = mergeStyle({ enabled: false, duration: 0, frames: 0, easing: 'easeOut' }, wc.transition)
  const rootDisabled = Boolean(node.disabled)
  const selectedOption = node.selectedOption ?? ''

  const [hoverIdx, setHoverIdx] = useState<number | null>(null)
  const [openIdx, setOpenIdx] = useState<number | null>(null)
  const [hoverRow, setHoverRow] = useState<number | null>(null)
  const [scrollX, setScrollX] = useState(0)
  const [hoverScroll, setHoverScroll] = useState(false)
  const [domPopup, setDomPopup] = useState<{ x: number; y: number; item: MenuItem } | null>(null)
  const [ddProgress, setDdProgress] = useState(1)
  const [tooltipTarget, setTooltipTarget] = useState<{ label: string; data: MenuItem; rect: { x: number; y: number; w: number; h: number } } | null>(null)
  const lastClickRef = useRef(0)
  const closeTimerRef = useRef<number | null>(null)
  const cancelClose = () => {
    if (closeTimerRef.current !== null && typeof window !== 'undefined') {
      window.clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }
  const scheduleClose = () => {
    if (typeof window === 'undefined') return
    cancelClose()
    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null
      setOpenIdx(null)
      setHoverRow(null)
    }, 160)
  }
  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== null && typeof window !== 'undefined') {
        window.clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  const isVisibleCode = String(wc.isVisible ?? '').trim()
  const visibleItems = useMemo(() => {
    const check = (item: MenuItem, idx: number): boolean => {
      if (!item.visible) return false
      if (!isVisibleCode) return true
      try {
        const res = new Function('info', 'data', 'view', isVisibleCode)(
          { data: item, label: item.label, index: idx, items: items.map((it) => it.label) },
          { selected: selectedOption, items: items.map((it) => it.label) },
          { width: w, height: h },
        )
        return res !== false
      } catch (error) {
        console.warn('[top-menu] isVisible failed:', error)
        return true
      }
    }
    return items
      .map((item, idx) => ({ item, idx }))
      .filter(({ item, idx }) => check(item, idx))
      .map(({ item, idx }) => ({
        ...item,
        children: item.children.filter((child, cidx) => {
          try {
            if (!child.visible) return false
            if (!isVisibleCode) return true
            const res = new Function('info', 'data', 'view', isVisibleCode)(
              { data: child, label: child.label, index: cidx, parent: item.label },
              { selected: selectedOption, items: items.map((it) => it.label) },
              { width: w, height: h },
            )
            return res !== false
          } catch {
            return true
          }
        }),
        __index: idx,
      }))
  }, [items, isVisibleCode, selectedOption, w, h])

  useEffect(() => {
    if (openIdx !== null && openIdx >= visibleItems.length) setOpenIdx(null)
    setScrollX((prev) => clamp(prev, 0, 0))
  }, [visibleItems.length, openIdx])

  useEffect(() => {
    const enabled = bool(rootTransition.enabled, true)
    const frames = Math.max(0, num(rootTransition.frames, 0))
    const duration = frames > 0 ? (frames * 1000) / 60 : Math.max(0, num(rootTransition.duration, 500))
    const easing = str(rootTransition.easing, 'easeOut')
    if (openIdx === null || !enabled || duration <= 0 || !easing) {
      setDdProgress(1)
      return
    }
    let raf = 0
    let start = 0
    setDdProgress(0)
    const tick = (now: number) => {
      if (!start) start = now
      const raw = Math.min(1, (now - start) / duration)
      setDdProgress(applyTransitionEasing(easing, raw))
      if (raw < 1) raf = window.requestAnimationFrame(tick)
    }
    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [openIdx, rootTransition.enabled, rootTransition.duration, rootTransition.frames, rootTransition.easing])

  const selectedMatch = (item: MenuItem): boolean => {
    if (!selectedOption) return false
    if (item.label === selectedOption) return true
    return item.children.some((child) => child.label === selectedOption)
  }

  const itemLayouts = visibleItems.map((item) => {
    const itemStyle = mergeStyle(DEFAULT_ITEM, item.itemStyle, wc.itemStyle)
    const iconStyle = mergeStyle(rootIconStyle, item.iconStyle)
    const labelStyle = mergeStyle(rootLabelStyle, item.labelStyle)
    const badgeStyle = mergeStyle(rootBadgeStyle, item.badgeStyle)
    const dropdownIconStyle = mergeStyle(rootDropdownIconStyle, item.dropDownIconStyle)
    const font = parseFont(str(labelStyle.font, '14px arial, sans-serif'))
    const icon = item.icon || str(iconStyle.icon, '')
    const iconW = icon ? Math.max(0, num(iconStyle.width, 10)) : 0
    const labelVisible = bool(labelStyle.visible, true)
    const textW = labelVisible ? measureText(item.label, font.fontCss) : 0
    const badgeIcon = str(badgeStyle.icon, '')
    const badgeW = badgeIcon ? Math.max(0, num(badgeStyle.width, 10)) : 0
    const badgeRightGapSet = badgeStyle.rightGap !== undefined
    const badgeExtra = badgeIcon && !badgeRightGapSet ? badgeLabelGap + badgeW : 0
    const ddVisible = bool(dropdownIconStyle.visible, true) && item.children.length > 0
    const ddExtra = ddVisible ? Math.max(0, num(dropdownIconStyle.width, 10)) + Math.max(0, num(dropdownIconStyle.leftGap, 8)) : 0
    const contentW = iconW + (icon && labelVisible ? iconLabelGap : 0) + textW + badgeExtra + ddExtra
    const leftGap = Math.max(0, num(itemStyle.leftGap, 20))
    const rightGap = Math.max(0, num(itemStyle.rightGap, 20))
    const explicitWidth = num(itemStyle.width, 0)
    const itemW = explicitWidth > 0 ? Math.max(8, explicitWidth) : leftGap + contentW + rightGap
    const rawItemH = Math.max(1, num(itemStyle.height, 28))
    const itemH = h > 0 ? Math.min(rawItemH, h) : rawItemH
    return {
      item,
      index: (item as MenuItem & { __index?: number }).__index ?? 0,
      itemStyle,
      iconStyle,
      labelStyle,
      badgeStyle,
      dropdownIconStyle,
      contentW,
      explicitWidth: explicitWidth > 0,
      itemW,
      itemH,
    }
  })

  const totalW = itemLayouts.reduce((sum, l) => sum + l.itemW, 0) + gap * Math.max(0, itemLayouts.length - 1)
  const startX = align === 'center' ? Math.max(0, (w - totalW) / 2) : align === 'right' ? Math.max(0, w - totalW) : 0
  let cursorX = startX
  const positioned = itemLayouts.map((layout) => {
    const x = cursorX
    cursorX += layout.itemW + gap
    const itemY = vAlign === 'middle' ? (h - layout.itemH) / 2 : vAlign === 'bottom' ? h - layout.itemH : 0
    return { ...layout, x, y: itemY }
  })
  const overflow = totalW > w
  const scrollable = bool(scrollStyle.scrollable, true)
  const maxScroll = Math.max(0, totalW - w)
  const effectiveScrollX = overflow && scrollable ? clamp(scrollX, 0, maxScroll) : 0

  const fireEvent = (kind: string, detail: Record<string, unknown>) => {
    const code = String(wc.menuEventHandler ?? '').trim()
    if (!code) return
    try {
      const runner = new Function('event', 'data', 'view', code)
      runner(
        { kind, type: kind, ...detail },
        { items: items.map((it) => it.label), selectedOption, states: items },
        { width: w, height: h, id: node.id, name: node.name, type: node.type },
      )
    } catch (error) {
      console.warn('[top-menu] event handler failed:', error)
    }
  }
  const throttledUpdate = (label: string) => {
    const now = Date.now()
    if (now - lastClickRef.current < 0) return
    lastClickRef.current = now
    updateNode?.({ selectedOption: label })
  }
  const setCursor = (e: { target: { getStage: () => { container: () => { style: { cursor: string } } } | null } }, value: string) => {
    const stage = e.target.getStage()
    if (stage) stage.container().style.cursor = value
  }
  const cursorOf = (value: unknown, fallback: string) => {
    const raw = str(value, fallback)
    return !raw || raw === 'default' ? 'default' : raw
  }

  const openLayout = openIdx !== null ? positioned[openIdx] : undefined
  const openItem = openLayout?.item
  const ddRig = mergeStyle(DEFAULT_DROPDOWN, wc.dropdownProperties)
  const ddRowH = Math.max(12, num(ddRig.rowHeight, 32))
  const ddLabelStyle = mergeStyle({ color: '#5bb5f9', font: '14px arial, sans-serif', align: 'left', overflow: 'clip' }, ddRig.labelStyle)
  const ddHoverStyle = mergeStyle({ labelColor: '#5bb5f9', background: DROPDOWN_HOVER_BG }, ddRig.hoverStyle)
  const ddSelectStyle = mergeStyle({ labelColor: '#ffffff', background: DROPDOWN_SELECT_BG }, ddRig.selectStyle)
  const ddDisabledStyle = mergeStyle({ labelColor: 'rgba(120,128,136,0.6)', background: '', cursor: 'not-allowed' }, ddRig.disabledStyle)
  const ddIconStyle = mergeStyle({ width: 12, height: 12, rightGap: 4, offsetX: 0, offsetY: 0, mask: true }, ddRig.iconStyle)
  const ddSeparator = mergeStyle({ width: 1, color: 'rgba(138,204,255,0.2)', cap: 'round', padding: [8, 20] }, ddRig.separatorStyle)
  const ddTitleStyle = mergeStyle({ color: 'rgba(163,215,255,0.6)', indent: 0, rowHeight: 40, background: DROPDOWN_TITLE_BG }, ddRig.titleStyle)
  const ddScrollbar = mergeStyle(DEFAULT_SCROLL, ddRig.scrollbarStyle)
  const rowPadding = Array.isArray(ddRig.rowPadding) ? (ddRig.rowPadding as unknown[]).map((v) => num(v, 0)) : [0, num(ddRig.rowPadding, 20)]
  const rowPadX = Math.max(0, rowPadding.length > 1 ? rowPadding[1]! : rowPadding[0] ?? 20)
  const rowPattern = Array.isArray(ddRig.rowBackgroundPattern) ? (ddRig.rowBackgroundPattern as unknown[]).filter((v): v is string => typeof v === 'string') : []
  const ddRows = openItem?.children ?? []
  const ddLabelFont = parseFont(str(ddLabelStyle.font, '14px arial, sans-serif'))
  const ddContentWidth = ddRows.reduce((maxW, child) => {
    const iconW = child.icon ? Math.max(0, num(ddIconStyle.width, 12)) + Math.max(0, num(ddIconStyle.rightGap, 4)) : 0
    const textW = measureText(child.label, ddLabelFont.fontCss)
    return Math.max(maxW, iconW + textW + rowPadX * 2)
  }, 0)
  const ddBoxW = openLayout
    ? bool(ddRig['box.widthFollow'], false)
      ? openLayout.itemW
      : Math.max(80, ddContentWidth)
    : 0
  const ddBoxH = ddRows.length * ddRowH
  const ddAlign = str(ddRig['box.align'], 'left')
  const ddX = openLayout ? Math.max(0, ddAlign === 'right' ? openLayout.x + openLayout.itemW - ddBoxW : openLayout.x) : 0
  const ddYRaw = openLayout ? openLayout.y + openLayout.itemH : 0
  const ddY = Math.max(0, ddYRaw)
  const ddBackground = str(ddRig['box.background'], DROPDOWN_BG)
  const ddCornerRadius = Math.max(0, num(ddRig['box.cornerRadius'], 4))
  const ddBorderWidth = Math.max(0, num(ddRig['box.borderWidth'], 1))
  const ddBorderColor = str(ddRig['box.borderColor'], '')
  const ddShadow = bool(ddRig['box.shadow'], true)

  const scrollbarWidth = Math.max(1, num(scrollStyle.scrollbarWidth, 5))
  const scrollbarGap = Math.max(0, num(scrollStyle.scrollbarGap, 0))
  const scrollbarColor = str(scrollStyle.scrollbarColor, '#0097f7')
  const showScrollbar = overflow && scrollable && !(bool(scrollStyle.autoHideScrollbar, false) && !hoverScroll)
  const thumbW = overflow ? Math.max(16, (w / totalW) * Math.max(0, w - scrollbarGap * 2)) : 0
  const thumbX = overflow ? scrollbarGap + (effectiveScrollX / Math.max(1, maxScroll)) * (w - scrollbarGap * 2 - thumbW) : 0

  const tooltipEnabled = bool(wc.toolTipEnabled, true)
  const tooltipImageSrc = str(wc.toolTipImage, '')
  const tooltipImg = useHtmlImage(tooltipImageSrc)
  const resolveTooltip = () => {
    if (!tooltipEnabled || mode !== 'preview' || !tooltipTarget) return null
    const { label, data: item } = tooltipTarget
    const info = { value: label, label, name: label, data: item }
    const view = { width: w, height: h }
    let text = ''
    const fmtCode = String(wc.getToolTipFormatter ?? '').trim()
    if (fmtCode) {
      try {
        const res = new Function('info', 'data', 'view', fmtCode)(info, item, view)
        if (typeof res === 'string') text = res
        else if (res && typeof res === 'object') text = String((res as Record<string, unknown>).text ?? (res as Record<string, unknown>).label ?? '')
      } catch (error) {
        console.warn('[top-menu] getToolTipFormatter failed:', error)
      }
    }
    if (!text) {
      const tpl = String(wc.toolTipFormatter ?? '').trim()
      text = tpl
        ? tpl.replace(/\{a\}/g, label).replace(/\{label\}/g, label).replace(/\{name\}/g, label)
        : label
    }
    let tipW = Math.max(36, Math.min(260, text.length * 8 + 18))
    let tipH = 32
    const sizeCode = String(wc.getToolTipSize ?? '').trim()
    if (sizeCode) {
      try {
        const res = new Function('info', 'data', 'view', sizeCode)(info, item, view)
        if (res && typeof res === 'object') {
          const rw = Number((res as Record<string, unknown>).width)
          const rh = Number((res as Record<string, unknown>).height)
          if (Number.isFinite(rw) && rw > 0) tipW = rw
          if (Number.isFinite(rh) && rh > 0) tipH = rh
        }
      } catch (error) {
        console.warn('[top-menu] getToolTipSize failed:', error)
      }
    }
    const style: Record<string, unknown> = {
      background: 'rgba(15,23,42,0.92)', color: '#ffffff', borderColor: 'rgba(91,181,249,0.55)', borderWidth: 1,
      cornerRadius: 4, font: '12px Arial, sans-serif',
    }
    const attrCode = String(wc.getToolTipAttr ?? '').trim()
    if (attrCode) {
      try {
        const res = new Function('info', 'data', 'view', attrCode)(info, item, view)
        if (res && typeof res === 'object') Object.assign(style, res)
      } catch (error) {
        console.warn('[top-menu] getToolTipAttr failed:', error)
      }
    }
    return { text, width: tipW, height: tipH, style, font: parseFont(String(style.font ?? '12px Arial, sans-serif')) }
  }
  const tooltip = resolveTooltip()

  const handleItemClick = (layout: (typeof positioned)[number], nativeEvent?: MouseEvent) => {
    if (mode !== 'preview') return
    const { item, index } = layout
    if (rootDisabled || item.disabled) {
      if (bool(disabledStyle.triggerEvent, false)) fireEvent('clickData', { data: item, index, label: item.label })
      return
    }
    throttledUpdate(item.label)
    if (item.children.length > 0) {
      if (bool(wc.popupByDOM, false)) {
        setOpenIdx(null)
        setDomPopup({ x: nativeEvent?.clientX ?? 0, y: nativeEvent?.clientY ?? 0, item })
      } else {
        cancelClose()
        setDomPopup(null)
        const next = visibleItems.findIndex((it) => it.label === item.label)
        setOpenIdx(next >= 0 ? next : null)
      }
    } else {
      cancelClose()
      setOpenIdx(null)
      setDomPopup(null)
    }
    fireEvent('clickData', { data: item, index, label: item.label })
  }

  const handleRowClick = (child: MenuItem, rowIndex: number, parentLabel: string) => {
    if (mode !== 'preview') return
    const childDisabled = rootDisabled || child.disabled
    if (childDisabled) {
      if (bool(disabledStyle.triggerEvent, false)) fireEvent('clickData', { data: child, index: rowIndex, label: child.label, parent: parentLabel })
      return
    }
    throttledUpdate(child.label)
    cancelClose()
    setOpenIdx(null)
    setHoverRow(null)
    setTooltipTarget(null)
    fireEvent('clickData', { data: child, index: rowIndex, label: child.label, parent: parentLabel })
  }

  const labelPropsForTooltip = tooltip ? tooltip.font : null

  const domPopupNode = domPopup && mode === 'preview' && typeof document !== 'undefined' ? createPortal(
    <div
      style={{ position: 'fixed', inset: 0, zIndex: 9999 }}
      onMouseDown={() => setDomPopup(null)}
    >
      <div
        style={{
          position: 'fixed',
          left: Math.max(4, Math.min(domPopup.x, (window.innerWidth || 1024) - Math.max(120, ddBoxW) - 4)),
          top: Math.max(4, Math.min(domPopup.y, (window.innerHeight || 768) - Math.max(40, domPopup.item.children.length * ddRowH + 8))),
          minWidth: Math.max(80, ddBoxW),
          overflow: 'hidden',
          borderRadius: ddCornerRadius,
          border: ddBorderWidth > 0 ? `${ddBorderWidth}px solid ${ddBorderColor || 'rgba(145,175,255,0.30)'}` : undefined,
          background: ddBackground,
          boxShadow: ddShadow ? `${num(ddRig['box.shadowOffsetX'], 0)}px ${num(ddRig['box.shadowOffsetY'], 4)}px ${Math.max(0, num(ddRig['box.shadowBlur'], 12))}px ${str(ddRig['box.shadowColor'], 'rgba(9,18,41,0.8)')}` : undefined,
          color: str(ddLabelStyle.color, '#5bb5f9'),
          font: str(ddLabelStyle.font, '14px arial, sans-serif'),
          userSelect: 'none',
        }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {domPopup.item.children.map((child, rIdx) => {
          const disabled = rootDisabled || child.disabled
          const selected = selectedOption === child.label
          const isSep = child.label === '---' || child.tag === 'separator'
          const patternBg = rowPattern.length > 0 ? rowPattern[rIdx % rowPattern.length]! : ''
          const bg = selected ? str(ddSelectStyle.background, DROPDOWN_SELECT_BG) : disabled ? str(ddDisabledStyle.background, '') : patternBg
          const color = disabled ? str(ddDisabledStyle.labelColor, 'rgba(120,128,136,0.6)') : selected ? str(ddSelectStyle.labelColor, '#ffffff') : str(ddLabelStyle.color, '#5bb5f9')
          if (isSep) {
            const sepPad = Array.isArray(ddSeparator.padding) ? (ddSeparator.padding as unknown[]).map((v) => num(v, 0)) : [8, 20]
            const padX = sepPad.length > 1 ? sepPad[1]! : 20
            return (
              <div key={`dom-sep-${rIdx}`} style={{ height: ddRowH, display: 'flex', alignItems: 'center', padding: `0 ${padX}px` }}>
                <div style={{ width: '100%', height: Math.max(0, num(ddSeparator.width, 1)), background: resolveSolidColor(str(ddSeparator.color, 'rgba(138,204,255,0.2)'), 'rgba(138,204,255,0.2)') }} />
              </div>
            )
          }
          return (
            <button
              key={`dom-row-${rIdx}`}
              type="button"
              disabled={disabled}
              onMouseEnter={(e) => {
                if (!disabled && !selected) e.currentTarget.style.background = str(ddHoverStyle.background, DROPDOWN_HOVER_BG)
                if (!disabled) e.currentTarget.style.color = str(ddHoverStyle.labelColor, '#5bb5f9')
                setCursor({ target: { getStage: () => null } }, disabled ? cursorOf(ddDisabledStyle.cursor, 'not-allowed') : 'pointer')
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = bg
                e.currentTarget.style.color = color
              }}
              onClick={(e) => {
                e.stopPropagation()
                if (disabled) return
                setDomPopup(null)
                handleRowClick(child, rIdx, domPopup.item.label)
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: Math.max(0, num(ddIconStyle.rightGap, 4)),
                width: '100%',
                height: ddRowH,
                padding: `0 ${rowPadX}px`,
                border: 'none',
                outline: 'none',
                background: bg || 'transparent',
                color,
                textAlign: str(ddLabelStyle.align, 'left') as 'left' | 'center' | 'right',
                cursor: disabled ? cursorOf(ddDisabledStyle.cursor, 'not-allowed') : 'pointer',
                font: str(ddLabelStyle.font, '14px arial, sans-serif'),
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {child.icon ? (
                /^https?:|data:image\/|blob:|^\/|\.\//i.test(child.icon) ? (
                  <img src={child.icon} alt="" style={{ width: Math.max(0, num(ddIconStyle.width, 12)), height: Math.max(0, num(ddIconStyle.height, 12)), objectFit: 'contain', flexShrink: 0 }} />
                ) : (
                  <span style={{ display: 'inline-block', width: Math.max(0, num(ddIconStyle.width, 12)), height: Math.max(0, num(ddIconStyle.height, 12)), background: color, clipPath: 'polygon(50% 100%, 0 0, 100% 0)', flexShrink: 0 }} />
                )
              ) : null}
              <span style={{ overflow: 'hidden', textOverflow: str(ddLabelStyle.overflow, 'clip') === 'ellipsis' ? 'ellipsis' : 'clip', whiteSpace: 'nowrap' }}>{child.label}</span>
            </button>
          )
        })}
      </div>
    </div>,
    document.body,
  ) : null

  return (
    <>
    <Group {...commonProps}>
      <Rect width={w} height={h} fill="transparent" listening onClick={() => { if (mode === 'preview') { cancelClose(); setOpenIdx(null); setHoverRow(null) } }} />
      <Rect width={w} height={h} cornerRadius={0} {...paintToKonvaProps(background, 0, 0, w, h, MENU_BG)} listening={false} />
      <Group
        clipX={0}
        clipY={0}
        clipWidth={overflow && scrollable ? w : undefined}
        clipHeight={overflow && scrollable ? h : undefined}
        onMouseEnter={() => {
          cancelClose()
          setHoverScroll(true)
        }}
        onMouseLeave={(e) => {
          setHoverIdx(null)
          setHoverScroll(false)
          setCursor(e, 'default')
          if (mode === 'preview') scheduleClose()
        }}
        onWheel={(e) => {
          if (mode !== 'preview' || !overflow || !scrollable) return
          const delta = Math.abs(e.evt.deltaX) > Math.abs(e.evt.deltaY) ? e.evt.deltaX : e.evt.deltaY
          setScrollX((prev) => clamp(prev + delta, 0, maxScroll))
        }}
      >
        <Group x={-effectiveScrollX}>
          {positioned.map((layout, idx) => {
            const { item, itemStyle, iconStyle, labelStyle, badgeStyle, dropdownIconStyle, itemW, itemH, x, y, contentW, explicitWidth } = layout
            const itemDisabled = rootDisabled || item.disabled
            const selected = selectedMatch(item)
            const hovered = hoverIdx === idx || openIdx === idx
            const stateStyle = itemDisabled ? disabledStyle : selected ? selectStyle : hovered ? hoverStyle : {}
            const stateLabelColor = str(stateStyle.labelColor, '')
            const cursor = itemDisabled ? cursorOf(disabledStyle.cursor, 'not-allowed') : selected ? 'pointer' : cursorOf(hoverStyle.cursor, 'pointer')
            const open = openIdx === idx
            return (
              <Group
                key={`${item.label}-${idx}`}
                x={x}
                y={y}
                width={itemW}
                height={itemH}
                listening={mode === 'preview'}
                onMouseEnter={(e) => {
                  if (mode !== 'preview') return
                  cancelClose()
                  setHoverIdx(idx)
                  setCursor(e, cursor)
                  if (tooltipEnabled) setTooltipTarget({ label: item.label, data: item, rect: { x, y, w: itemW, h: itemH } })
                  if (!itemDisabled && !bool(wc.popupByDOM, false)) {
                    if (item.children.length > 0) setOpenIdx(idx)
                    else {
                      setOpenIdx(null)
                      setHoverRow(null)
                    }
                  }
                }}
                onMouseLeave={(e) => {
                  if (mode !== 'preview') return
                  setHoverIdx((prev) => (prev === idx ? null : prev))
                  setTooltipTarget((prev) => (prev?.label === item.label && prev.rect.x === x ? null : prev))
                  setCursor(e, 'default')
                  scheduleClose()
                }}
                onClick={(e) => {
                  e.cancelBubble = true
                  handleItemClick(layout, e.evt)
                }}
              >
                <MenuItemVisual
                  item={item}
                  width={itemW}
                  height={itemH}
                  iconStyle={iconStyle}
                  labelStyle={labelStyle}
                  badgeStyle={badgeStyle}
                  dropdownIconStyle={dropdownIconStyle}
                  stateStyle={stateStyle}
                  itemStyle={itemStyle}
                  open={open}
                  contentWidth={contentW}
                  centerContent={explicitWidth}
                  dataInfo={{ iconLabelGap, badgeLabelGap, stateLabelColor, index: idx }}
                />
              </Group>
            )
          })}
        </Group>
        {openLayout && openItem && openItem.children.length > 0 ? (
          <Group x={ddX} y={ddY} opacity={ddProgress} onMouseEnter={cancelClose} onMouseLeave={scheduleClose}>
            <Rect
              width={ddBoxW}
              height={ddBoxH}
              cornerRadius={ddCornerRadius}
              {...paintToKonvaProps(ddBackground, 0, 0, ddBoxW, ddBoxH, DROPDOWN_BG)}
              stroke={ddBorderWidth > 0 ? ddBorderColor || 'rgba(145,175,255,0.30)' : undefined}
              strokeWidth={ddBorderWidth}
              shadowColor={ddShadow ? str(ddRig['box.shadowColor'], 'rgba(9,18,41,0.8)') : undefined}
              shadowBlur={ddShadow ? Math.max(0, num(ddRig['box.shadowBlur'], 12)) : 0}
              shadowOffsetX={ddShadow ? num(ddRig['box.shadowOffsetX'], 0) : 0}
              shadowOffsetY={ddShadow ? num(ddRig['box.shadowOffsetY'], 4) : 0}
              listening={false}
            />
            {ddRows.map((child, rIdx) => {
              const rowY = rIdx * ddRowH
              const childDisabled = rootDisabled || child.disabled
              const childSelected = selectedOption === child.label
              const childHovered = hoverRow === rIdx
              const rowState = childDisabled ? ddDisabledStyle : childSelected ? ddSelectStyle : childHovered ? ddHoverStyle : {}
              const isTitleRow = child.tag === 'title'
              const rowBg = str(rowState.background, '') || (isTitleRow ? str(ddTitleStyle.background, DROPDOWN_TITLE_BG) : rowPattern.length > 0 ? rowPattern[rIdx % rowPattern.length]! : '')
              const rowText = str(rowState.labelColor, '') || (isTitleRow ? str(ddTitleStyle.color, 'rgba(163,215,255,0.6)') : str(ddLabelStyle.color, '#5bb5f9'))
              const rowIcon = child.icon
              const iconW = rowIcon ? Math.max(0, num(ddIconStyle.width, 12)) : 0
              const iconH = rowIcon ? Math.max(0, num(ddIconStyle.height, 12)) : 0
              const iconGap = rowIcon ? Math.max(0, num(ddIconStyle.rightGap, 4)) : 0
              const offsetX = num(ddIconStyle.offsetX, 0)
              const offsetY = num(ddIconStyle.offsetY, 0)
              const textAlign = str(ddLabelStyle.align, 'left')
              const textX = rowPadX + (iconW > 0 ? iconW + iconGap : 0)
              const textW = Math.max(8, ddBoxW - textX - rowPadX)
              const rowFont = parseFont(str(ddLabelStyle.font, '14px arial, sans-serif'))
              const isSeparator = child.label === '---' || child.tag === 'separator'
              const sepPadding = Array.isArray(ddSeparator.padding) ? (ddSeparator.padding as unknown[]).map((v) => num(v, 0)) : [8, 20]
              const sepPadX = sepPadding.length > 1 ? sepPadding[1]! : 20
              const rowProps = paintToKonvaProps(rowBg || 'rgba(0,0,0,0.001)', 0, rowY, ddBoxW, ddRowH, 'rgba(0,0,0,0.001)')
              return (
                <Group
                  key={`${child.label}-${rIdx}`}
                  y={rowY}
                  listening={mode === 'preview'}
                  onMouseEnter={(e) => {
                    if (mode !== 'preview') return
                    setHoverRow(rIdx)
                    setCursor(e, childDisabled ? cursorOf(ddDisabledStyle.cursor, 'not-allowed') : 'pointer')
                    if (tooltipEnabled) setTooltipTarget({ label: child.label, data: child, rect: { x: ddX, y: ddY + rowY, w: ddBoxW, h: ddRowH } })
                  }}
                  onMouseLeave={(e) => {
                    if (mode !== 'preview') return
                    setHoverRow((prev) => (prev === rIdx ? null : prev))
                    setTooltipTarget((prev) => (prev?.label === child.label && prev.rect.y === ddY + rowY ? null : prev))
                    setCursor(e, 'default')
                  }}
                  onClick={(e) => {
                    e.cancelBubble = true
                    handleRowClick(child, rIdx, openItem.label)
                  }}
                >
                  <Rect width={ddBoxW} height={ddRowH} {...rowProps} listening />
                  {isSeparator ? (
                    <Rect
                      x={sepPadX}
                      y={Math.max(0, (ddRowH - num(ddSeparator.width, 1)) / 2)}
                      width={Math.max(0, ddBoxW - sepPadX * 2)}
                      height={Math.max(0, num(ddSeparator.width, 1))}
                      fill={resolveSolidColor(str(ddSeparator.color, 'rgba(138,204,255,0.2)'), 'rgba(138,204,255,0.2)')}
                      listening={false}
                    />
                  ) : (
                    <>
                      {iconW > 0 ? (
                        <Group x={rowPadX + offsetX} y={(ddRowH - iconH) / 2 + offsetY}>
                          <MenuIconView icon={rowIcon} blendColor={rowText} width={iconW} height={iconH} />
                        </Group>
                      ) : null}
                      {str(ddLabelStyle.overflow, 'clip') !== 'hidden' ? (
                        <Text
                          x={textX}
                          y={0}
                          width={textW}
                          height={ddRowH}
                          align={textAlign === 'center' ? 'center' : textAlign === 'right' ? 'right' : 'left'}
                          verticalAlign="middle"
                          text={child.label}
                          fill={resolveSolidColor(rowText, '#5bb5f9')}
                          fontFamily={rowFont.fontFamily}
                          fontSize={rowFont.fontSize}
                          fontStyle={rowFont.fontStyle}
                          ellipsis={str(ddLabelStyle.overflow, 'clip') === 'ellipsis'}
                          wrap="none"
                          listening={false}
                        />
                      ) : null}
                    </>
                  )}
                </Group>
              )
            })}
            {ddBoxH > h - ddY + 1 ? (
              <Group listening={false}>
                <Rect
                  x={ddBoxW - Math.max(1, num(ddScrollbar.scrollbarWidth, 6)) - Math.max(0, num(ddScrollbar.scrollbarGap, 0))}
                  y={0}
                  width={Math.max(1, num(ddScrollbar.scrollbarWidth, 6))}
                  height={ddBoxH}
                  fill="rgba(255,255,255,0.03)"
                />
              </Group>
            ) : null}
          </Group>
        ) : null}
        {num(bottomLine.width, 0) > 0 && str(bottomLine.color, '') ? (
          <Rect
            x={startX}
            y={Math.max(0, (positioned[0]?.y ?? 0) + (positioned[0]?.itemH ?? 0))}
            width={Math.max(0, totalW)}
            height={Math.max(0, num(bottomLine.width, 0))}
            fill={resolveSolidColor(str(bottomLine.color, ''), '#5bb5f9')}
            listening={false}
          />
        ) : null}
        {showScrollbar ? (
          <Group listening={false}>
            <Rect x={0} y={Math.max(0, h - scrollbarWidth - scrollbarGap)} width={w} height={scrollbarWidth} fill={str(asRecord(scrollStyle.trackStyle).color, 'rgba(0,0,0,0)')} />
            <Rect x={thumbX} y={Math.max(0, h - scrollbarWidth - scrollbarGap)} width={thumbW} height={scrollbarWidth} cornerRadius={scrollbarWidth / 2} fill={resolveSolidColor(scrollbarColor, '#0097f7')} />
          </Group>
        ) : null}
      </Group>
      {tooltip ? (() => {
        const tipW = Math.max(16, Math.min(tooltip.width, w))
        const tipH = Math.max(16, Math.min(tooltip.height, h))
        const target = tooltipTarget!
        const tx = clamp(target.rect.x + target.rect.w / 2 - tipW / 2, 0, Math.max(0, w - tipW))
        const rawY = target.rect.y - tipH - 6
        const ty = clamp(rawY < 0 ? target.rect.y + target.rect.h + 6 : rawY, 0, Math.max(0, h - tipH))
        const style = tooltip.style
        const imageSize = tooltipImg ? Math.min(24, tipH - 8) : 0
        const padding = 8
        const textX = padding + (imageSize ? imageSize + 6 : 0)
        return (
          <Group x={tx} y={ty} listening={false}>
            <Rect width={tipW} height={tipH} cornerRadius={num(style.cornerRadius, 4)}
              {...paintToKonvaProps(String(style.background ?? 'rgba(15,23,42,0.92)'), 0, 0, tipW, tipH, 'rgba(15,23,42,0.92)')}
              stroke={typeof style.borderColor === 'string' ? style.borderColor : undefined}
              strokeWidth={num(style.borderWidth, 1)}
              listening={false}
            />
            {tooltipImg ? <KonvaImage image={tooltipImg} x={padding} y={(tipH - imageSize) / 2} width={imageSize} height={imageSize} listening={false} /> : null}
            {tooltip.text ? (
              <Text x={textX} y={0} width={Math.max(8, tipW - textX - padding)} height={tipH} align="left" verticalAlign="middle"
                text={tooltip.text} fill={typeof style.color === 'string' ? style.color : '#ffffff'}
                fontFamily={labelPropsForTooltip?.fontFamily} fontSize={labelPropsForTooltip?.fontSize}
                fontStyle={labelPropsForTooltip?.fontStyle} ellipsis wrap="none" listening={false}
              />
            ) : null}
          </Group>
        )
      })() : null}
    </Group>
      {domPopupNode}
    </>
  )
}

export const topMenuWidget: WidgetDefinition = {
  type: 'top-menu',
  label: '顶部导航',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 28 },
  dataEditorKind: 'top-menu-tree',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="2.5" y="6" width="23" height="16" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="4.5" y="8.5" width="5.5" height="4.5" rx="1" fill="currentColor" fillOpacity="0.85" />
      <rect x="11.2" y="8.5" width="5.5" height="4.5" rx="1" fill="currentColor" fillOpacity="0.28" />
      <rect x="18" y="8.5" width="5.5" height="4.5" rx="1" fill="currentColor" fillOpacity="0.28" />
      <line x1="4.5" y1="15.5" x2="10" y2="15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <TopMenuCanvas {...ctx} />,
}
