import { useEffect, useRef, useState } from 'react'
import { Ellipse, Group, Image as KonvaImage, Rect, Text } from 'react-konva'

import { parsePaint } from '../../GradientColorPicker'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

type PanelItem = {
  label: string
  offsetAngle: number
  disabled: boolean
  icon: string
  iconStyle?: Record<string, unknown>
  selectStyle?: Record<string, unknown>
}

const ICON_BG = 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)'
const TRACK_COLOR = 'rgba(91,181,249,0.2)'
const DEFAULT_ICON_STYLE: Record<string, unknown> = {
  icon: '',
  width: 70,
  height: 28,
  draw: '',
  color: '#ffffff',
  font: '14px arial, sans-serif',
  background: ICON_BG,
  cornerRadius: 4,
}
const DEFAULT_TRACK_STYLE: Record<string, unknown> = {
  visible: true,
  color: TRACK_COLOR,
  width: 1,
  pattern: [],
  dashOffset: 0,
}
const DEFAULT_HOVER_STYLE: Record<string, unknown> = { cursor: 'pointer' }
const DEFAULT_SELECT_STYLE: Record<string, unknown> = { icon: '', iconScale: 1.6 }
const DEFAULT_DISABLED_STYLE: Record<string, unknown> = { triggerEvent: false, cursor: 'not-allowed', icon: '' }

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : {}
}
function num(value: unknown, fallback: number) {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback: string) {
  return typeof value === 'string' ? value : fallback
}
function bool(value: unknown, fallback: boolean) {
  return typeof value === 'boolean' ? value : fallback
}
function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\/|\.\/)/i.test(value.trim())
}
function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}
function resolveSolidColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color.trim() || fallback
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
  }
}
function defaultValuePanels(): PanelItem[] {
  const en = typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('en')
  return Array.from({ length: 6 }, (_, i) => ({
    label: en ? `Panel ${i + 1}` : `面板 ${i + 1}`,
    offsetAngle: 0,
    disabled: false,
    icon: '',
  }))
}
function parseItemEntry(entry: unknown, index: number): PanelItem {
  if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
    const rec = entry as Record<string, unknown>
    const label = String(rec.displayName ?? rec.label ?? rec.name ?? rec.title ?? '').trim() || `面板 ${index + 1}`
    return {
      label,
      offsetAngle: num(rec.offsetAngle ?? rec.angle, 0),
      disabled: bool(rec.disabled, false),
      icon: str(rec.icon, ''),
      iconStyle: rec.iconStyle && typeof rec.iconStyle === 'object' ? (rec.iconStyle as Record<string, unknown>) : undefined,
      selectStyle: rec.selectStyle && typeof rec.selectStyle === 'object' ? (rec.selectStyle as Record<string, unknown>) : undefined,
    }
  }
  const raw = String(entry ?? '').trim()
  if (raw.startsWith('{') && raw.endsWith('}')) {
    try {
      return parseItemEntry(JSON.parse(raw) as unknown, index)
    } catch {
      // fall through to plain label parsing
    }
  }
  const sep = raw.indexOf('|')
  if (sep >= 0) {
    const label = raw.slice(0, sep).trim() || `面板 ${index + 1}`
    const angle = Number(raw.slice(sep + 1).trim())
    return { label, offsetAngle: Number.isFinite(angle) ? angle : 0, disabled: false, icon: '' }
  }
  return { label: raw || `面板 ${index + 1}`, offsetAngle: 0, disabled: false, icon: '' }
}
function parsePanels(raw: unknown): PanelItem[] {
  if (Array.isArray(raw) && raw.length > 0) {
    return raw.map((entry, idx) => parseItemEntry(entry, idx)).filter((item) => item.label.length > 0)
  }
  return defaultValuePanels()
}

function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw || !isImageUrl(raw)) {
      setImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => {
      if (alive) setImg(el)
    }
    el.onerror = () => {
      if (alive) setImg(null)
    }
    el.src = raw
    return () => {
      alive = false
    }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}

function useCustomDraw(code: string, width: number, height: number, dataInfo: Record<string, unknown>): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const dataKey = JSON.stringify(dataInfo)
  useEffect(() => {
    const raw = code.trim()
    if (!raw || width <= 0 || height <= 0) {
      setImg(null)
      return
    }
    let alive = true
    try {
      const canvas = document.createElement('canvas')
      const ratio = typeof window !== 'undefined' && window.devicePixelRatio ? Math.min(2, Math.max(1, window.devicePixelRatio)) : 1
      canvas.width = Math.max(1, Math.ceil(width * ratio))
      canvas.height = Math.max(1, Math.ceil(height * ratio))
      const ctx = canvas.getContext('2d')
      if (!ctx) {
        setImg(null)
        return
      }
      ctx.scale(ratio, ratio)
      const runner = new Function('ctx', 'data', 'rect', 'view', raw)
      runner(ctx, dataInfo, { x: 0, y: 0, width, height }, { width, height })
      const el = new window.Image()
      el.onload = () => {
        if (alive) setImg(el)
      }
      el.onerror = () => {
        if (alive) setImg(null)
      }
      el.src = canvas.toDataURL('image/png')
    } catch (error) {
      console.warn('[rotate-panel] draw function failed:', error)
      if (alive) setImg(null)
    }
    return () => {
      alive = false
    }
  }, [code, width, height, dataKey])
  return img
}

function RotatePanelItemVisual({
  item,
  width,
  height,
  selected,
  disabled,
  iconStyle,
  selectStyle,
  disabledStyle,
  dataInfo,
}: {
  item: PanelItem
  width: number
  height: number
  selected: boolean
  disabled: boolean
  iconStyle: Record<string, unknown>
  selectStyle: Record<string, unknown>
  disabledStyle: Record<string, unknown>
  dataInfo: Record<string, unknown>
}) {
  const drawCode = str(iconStyle.draw, '').trim()
  const styledIcon = str(rootOrItemStyle(item, iconStyle, 'icon'), '')
  const itemIcon = str(item.icon, '')
  const effectiveIcon = disabled
    ? str(disabledStyle.icon, '') || itemIcon || styledIcon
    : selected
      ? str(selectStyle.icon, '') || itemIcon || styledIcon
      : itemIcon || styledIcon
  const iconImg = useHtmlImage(drawCode ? undefined : effectiveIcon)
  const drawImg = useCustomDraw(drawCode, width, height, dataInfo)
  const background = paintToKonvaProps(str(iconStyle.background, ICON_BG), 0, 0, width, height, ICON_BG)
  const cornerRadius = Math.max(0, Math.min(num(iconStyle.cornerRadius, 4), width / 2, height / 2))
  const font = parseFont(str(iconStyle.font, '14px arial, sans-serif'))

  if (drawCode) {
    if (!drawImg) return null
    return <KonvaImage image={drawImg} x={0} y={0} width={width} height={height} listening={false} />
  }
  if (effectiveIcon) {
    if (!iconImg) return null
    const fit = Math.min(width / iconImg.naturalWidth, height / iconImg.naturalHeight)
    const drawW = iconImg.naturalWidth * fit
    const drawH = iconImg.naturalHeight * fit
    return (
      <KonvaImage
        image={iconImg}
        x={(width - drawW) / 2}
        y={(height - drawH) / 2}
        width={drawW}
        height={drawH}
        listening={false}
      />
    )
  }
  return (
    <>
      <Rect width={width} height={height} cornerRadius={cornerRadius} {...background} listening={false} />
      <Text
        x={0}
        y={0}
        width={width}
        height={height}
        align="center"
        verticalAlign="middle"
        text={item.label}
        fill={str(iconStyle.color, '#ffffff')}
        fontFamily={font.fontFamily}
        fontSize={font.fontSize}
        fontStyle={font.fontStyle}
        ellipsis
        wrap="none"
        listening={false}
      />
    </>
  )
}

function rootOrItemStyle(item: PanelItem, rootStyle: Record<string, unknown>, key: string): unknown {
  const raw = item.iconStyle?.[key]
  if (key === 'icon' && item.icon && item.iconStyle?.icon === undefined) return item.icon
  return raw !== undefined ? raw : rootStyle[key]
}

function RotatePanelCanvas({ node, w, h, mode, commonProps, updateNode }: WidgetCanvasContext) {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const rootIconStyle = { ...DEFAULT_ICON_STYLE, ...asRecord(wc.iconStyle) }
  const track = { ...DEFAULT_TRACK_STYLE, ...asRecord(wc.trackLineStyle) }
  const hover = { ...DEFAULT_HOVER_STYLE, ...asRecord(wc.hoverStyle) }
  const selectStyle = { ...DEFAULT_SELECT_STYLE, ...asRecord(wc.selectStyle) }
  const disabledStyle = { ...DEFAULT_DISABLED_STYLE, ...asRecord(wc.disabledStyle) }
  const panels = parsePanels(wc.items)
  const panelKey = panels.map((p) => `${p.label}|${p.offsetAngle}|${p.disabled}`).join('\n')

  const initialIndex = node.selectedOption ? panels.findIndex((p) => p.label === node.selectedOption) : -1
  const [activeIdx, setActiveIdx] = useState(initialIndex)
  const animThetaRef = useRef(0)
  const [animTheta, setAnimTheta] = useState(0)
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)

  const setTheta = (next: number) => {
    animThetaRef.current = next
    setAnimTheta(next)
  }

  useEffect(() => {
    if (node.selectedOption !== undefined) {
      const idx = node.selectedOption ? panels.findIndex((p) => p.label === node.selectedOption) : -1
      setActiveIdx(idx)
    }
    setActiveIdx((prev) => (prev < 0 ? -1 : Math.max(0, Math.min(prev, panels.length - 1))))
  }, [node.selectedOption, panelKey, panels.length])

  const centerX = clamp(num(wc.centerX, num(wc.rotateCenterX, 0.5)), 0, 1) * w
  const centerY = clamp(num(wc.centerY, num(wc.rotateCenterY, 0.5)), 0, 1) * h
  const shortAxis = Math.max(1, num(wc.shortAxisRadius, 75))
  const axisRatio = Math.max(0.05, num(wc.lsAxisRatio, 2))
  const radiusX = shortAxis * axisRatio
  const radiusY = shortAxis
  const rollAngle = num(wc.rollAngle, 0)
  const rollRad = (rollAngle * Math.PI) / 180
  const enableNearFar = bool(wc.enableNearFar, false)
  const farMinScale = clamp(num(wc.farMinScale, 0.7), 0.01, 1)
  const backgroundRotateable = bool(wc.backgroundRotateable, true)
  const clockwiseRotate = bool(wc.clockwiseRotate, true)
  const autoRotate = bool(wc.autoRotate, false)
  const rotateSpeed = Math.max(0.1, num(wc.rotateSpeed, 1))
  const isSelectFront = bool(wc.isSelectFront, true)
  const stayTime = Math.max(0, num(wc.selectFrontStayTime, 2000))
  const rootDisabled = Boolean(node.disabled)

  const step = panels.length > 0 ? (Math.PI * 2) / panels.length : Math.PI * 2
  const rotationAngle = Math.PI / 2 + animTheta

  useEffect(() => {
    if (!autoRotate && !isSelectFront) return
    if (!autoRotate && mode !== 'preview' && activeIdx <= 0) return
    let raf = 0
    let stayTimer = 0
    const dir = clockwiseRotate ? 1 : -1
    const twoPi = Math.PI * 2

    if (autoRotate && !isSelectFront) {
      let last = performance.now()
      const tick = (now: number) => {
        const dt = Math.min(64, Math.max(1, now - last))
        last = now
        setTheta(animThetaRef.current + 0.02 * rotateSpeed * dir * (dt / 16.667))
        raf = window.requestAnimationFrame(tick)
      }
      raf = window.requestAnimationFrame(tick)
      return () => window.cancelAnimationFrame(raf)
    }

    if (activeIdx < 0) {
      if (autoRotate && isSelectFront) setActiveIdx(0)
      return
    }
    const start = animThetaRef.current
    const baseTarget = -activeIdx * step
    const target = baseTarget + Math.round((start - baseTarget) / twoPi) * twoPi
    const duration = 500
    let begin = 0

    const animate = (now: number) => {
      if (!begin) begin = now
      const raw = Math.min(1, (now - begin) / duration)
      const eased = raw < 0.5 ? 4 * raw * raw * raw : 1 - Math.pow(-2 * raw + 2, 3) / 2
      setTheta(start + (target - start) * eased)
      if (raw < 1) {
        raf = window.requestAnimationFrame(animate)
        return
      }
      setTheta(target)
      if (autoRotate) {
        stayTimer = window.setTimeout(() => {
          if (panels.length === 0) return
          setActiveIdx((prev) => {
            const next = (prev + dir + panels.length) % panels.length
            if (mode === 'preview') {
              queueMicrotask(() => updateNode?.({ selectedOption: panels[next]?.label ?? '' }))
            }
            return next
          })
        }, stayTime)
      }
    }
    raf = window.requestAnimationFrame(animate)
    return () => {
      window.cancelAnimationFrame(raf)
      window.clearTimeout(stayTimer)
    }
  }, [autoRotate, isSelectFront, clockwiseRotate, rotateSpeed, stayTime, activeIdx, step, mode, panels.length])

  const fireEvent = (kind: string, detail: Record<string, unknown>) => {
    const code = String(wc.rotatePanelEventHandler ?? wc.handleEvent ?? '').trim()
    if (!code) return
    try {
      const runner = new Function('event', 'data', 'view', code)
      runner(
        { kind, type: kind, ...detail },
        { items: panels.map((p) => p.label), states: panels.map((p) => ({ label: p.label, offsetAngle: p.offsetAngle })) },
        { width: w, height: h, id: node.id, name: node.name, type: node.type },
      )
    } catch (error) {
      console.warn('[rotate-panel] event handler failed:', error)
    }
  }

  const positioned = panels
    .map((item, index) => {
      const angle = rotationAngle + index * step + (item.offsetAngle * Math.PI) / 180
      const rawX = centerX + radiusX * Math.cos(angle)
      const rawY = centerY + radiusY * Math.sin(angle)
      const dx = rawX - centerX
      const dy = rawY - centerY
      const x = centerX + dx * Math.cos(rollRad) - dy * Math.sin(rollRad)
      const y = centerY + dx * Math.sin(rollRad) + dy * Math.cos(rollRad)
      const depth = clamp((y - (centerY - radiusY)) / Math.max(1, radiusY * 2), 0, 1)
      const farFactor = enableNearFar ? farMinScale + (1 - farMinScale) * depth : 1
      const isSelected = index === activeIdx && mode != null
      const itemSelect = { ...selectStyle, ...(item.selectStyle ?? {}) }
      const selectScale = isSelected ? Math.max(0.1, num(itemSelect.iconScale, 1.6)) : 1
      return { item, index, x, y, depth, totalScale: farFactor * selectScale }
    })
    .sort((a, b) => a.y - b.y)

  const bgSrc = str(wc.backgroundImage, str((wc as Record<string, unknown>).imageUrl, ''))
  const bgImg = useHtmlImage(bgSrc)
  const tooltipImageSrc = str(wc.toolTipImage, '')
  const tooltipImg = useHtmlImage(tooltipImageSrc)

  const resolveTooltip = (item: PanelItem, index: number) => {
    if (!bool(wc.toolTipEnabled, false)) return null
    const info = { index, label: item.label, name: item.label, displayName: item.label, offsetAngle: item.offsetAngle }
    const view = { width: w, height: h }
    let text = ''
    const formatCode = String(wc.getToolTipFormatter ?? '').trim()
    if (formatCode) {
      try {
        const res = new Function('info', 'data', 'view', formatCode)(info, info, view)
        if (typeof res === 'string') text = res
        else if (res && typeof res === 'object') text = String((res as Record<string, unknown>).text ?? (res as Record<string, unknown>).label ?? '')
      } catch (error) {
        console.warn('[rotate-panel] getToolTipFormatter failed:', error)
      }
    }
    if (!text) {
      const template = String(wc.toolTipFormatter ?? '').trim()
      if (template) {
        text = template
          .replace(/\{a\}/g, item.label)
          .replace(/\{name\}/g, item.label)
          .replace(/\{label\}/g, item.label)
          .replace(/\{index\}/g, String(index + 1))
      } else {
        text = item.label
      }
    }
    if (!text && !tooltipImg) return null

    let tipW = Math.max(36, Math.min(260, text.length * 8 + 18))
    let tipH = 32
    const sizeCode = String(wc.getToolTipSize ?? '').trim()
    if (sizeCode) {
      try {
        const res = new Function('info', 'data', 'view', sizeCode)(info, info, view)
        if (res && typeof res === 'object') {
          const rw = Number((res as Record<string, unknown>).width)
          const rh = Number((res as Record<string, unknown>).height)
          if (Number.isFinite(rw) && rw > 0) tipW = rw
          if (Number.isFinite(rh) && rh > 0) tipH = rh
        }
      } catch (error) {
        console.warn('[rotate-panel] getToolTipSize failed:', error)
      }
    }
    const style: Record<string, unknown> = {
      background: 'rgba(15,23,42,0.92)',
      color: '#ffffff',
      borderColor: 'rgba(91,181,249,0.55)',
      borderWidth: 1,
      cornerRadius: 4,
      font: '12px Arial, sans-serif',
    }
    const attrCode = String(wc.getToolTipAttr ?? '').trim()
    if (attrCode) {
      try {
        const res = new Function('info', 'data', 'view', attrCode)(info, info, view)
        if (res && typeof res === 'object') Object.assign(style, res)
      } catch (error) {
        console.warn('[rotate-panel] getToolTipAttr failed:', error)
      }
    }
    return { text, width: tipW, height: tipH, style, font: parseFont(String(style.font ?? '12px Arial, sans-serif')) }
  }

  const hoveredPosition = hoveredIdx !== null ? positioned.find((p) => p.index === hoveredIdx) : undefined
  const tooltip = hoveredPosition && mode === 'preview' ? resolveTooltip(hoveredPosition.item, hoveredPosition.index) : null

  const cursorOf = (value: unknown, fallback: string) => {
    const raw = str(value, fallback).trim()
    return !raw || raw === 'default' ? 'default' : raw
  }

  return (
    <Group {...commonProps}>
      <Rect width={w} height={h} fill="transparent" listening />
      {bgImg ? (
        <Group x={centerX} y={centerY} rotation={rollAngle} scaleX={axisRatio} scaleY={1} listening={false}>
          <KonvaImage
            image={bgImg}
            x={0}
            y={0}
            offsetX={shortAxis}
            offsetY={shortAxis}
            width={shortAxis * 2}
            height={shortAxis * 2}
            rotation={backgroundRotateable ? (rotationAngle * 180) / Math.PI : 0}
            listening={false}
          />
        </Group>
      ) : null}
      {bool(track.visible, true) && num(track.width, 1) > 0 ? (
        <Ellipse
          x={centerX}
          y={centerY}
          radiusX={radiusX}
          radiusY={radiusY}
          rotation={rollAngle}
          stroke={resolveSolidColor(str(track.color, TRACK_COLOR), TRACK_COLOR)}
          strokeWidth={Math.max(0, num(track.width, 1))}
          dash={Array.isArray(track.pattern) && track.pattern.length > 0 ? (track.pattern as number[]) : undefined}
          dashOffset={num(track.dashOffset, 0)}
          listening={false}
        />
      ) : null}
      {positioned.map(({ item, index, x, y, totalScale }) => {
        const itemDisabled = rootDisabled || item.disabled
        const iconStyle = { ...rootIconStyle, ...(item.iconStyle ?? {}) }
        const itemSelect = { ...selectStyle, ...(item.selectStyle ?? {}) }
        const width = Math.max(1, num(iconStyle.width, 70) * totalScale)
        const height = Math.max(1, num(iconStyle.height, 28) * totalScale)
        return (
          <Group
            key={`${item.label}-${index}`}
            x={x - width / 2}
            y={y - height / 2}
            width={width}
            height={height}
            listening={mode === 'preview'}
            onMouseEnter={(e) => {
              if (mode !== 'preview') return
              setHoveredIdx(index)
              const stage = e.target.getStage()
              if (stage) {
                stage.container().style.cursor = cursorOf(
                  itemDisabled ? disabledStyle.cursor : hover.cursor,
                  itemDisabled ? 'not-allowed' : 'pointer',
                )
              }
            }}
            onMouseLeave={(e) => {
              if (mode !== 'preview') return
              setHoveredIdx((prev) => (prev === index ? null : prev))
              const stage = e.target.getStage()
              if (stage) stage.container().style.cursor = 'default'
            }}
            onClick={(e) => {
              if (mode !== 'preview') return
              e.cancelBubble = true
              if (itemDisabled) {
                if (bool(disabledStyle.triggerEvent, false)) fireEvent('clickData', { data: item, index })
                return
              }
              setActiveIdx(index)
              updateNode?.({ selectedOption: item.label })
              fireEvent('clickData', { data: item, index })
            }}
          >
            <Rect width={width} height={height} fill="rgba(0,0,0,0.001)" listening />
            <RotatePanelItemVisual
              item={item}
              width={width}
              height={height}
              selected={index === activeIdx}
              disabled={itemDisabled}
              iconStyle={iconStyle}
              selectStyle={itemSelect}
              disabledStyle={disabledStyle}
              dataInfo={{ index, name: item.label, displayName: item.label, offsetAngle: item.offsetAngle }}
            />
          </Group>
        )
      })}
      {tooltip && hoveredPosition ? (() => {
        const tipW = Math.max(16, Math.min(tooltip.width, w))
        const tipH = Math.max(16, Math.min(tooltip.height, h))
        const itemH = num(rootIconStyle.height, 28) * hoveredPosition.totalScale
        const rawX = hoveredPosition.x - tipW / 2
        const rawY = hoveredPosition.y - itemH / 2 - tipH - 8
        const tx = clamp(rawX, 0, Math.max(0, w - tipW))
        const ty = clamp(rawY < 0 ? hoveredPosition.y + itemH / 2 + 8 : rawY, 0, Math.max(0, h - tipH))
        const style = tooltip.style
        const imageSize = tooltipImg ? Math.min(24, tipH - 8) : 0
        const padding = 8
        const textX = padding + (imageSize ? imageSize + 6 : 0)
        return (
          <Group x={tx} y={ty} listening={false}>
            <Rect
              width={tipW}
              height={tipH}
              cornerRadius={num(style.cornerRadius, 4)}
              {...paintToKonvaProps(String(style.background ?? 'rgba(15,23,42,0.92)'), 0, 0, tipW, tipH, 'rgba(15,23,42,0.92)')}
              stroke={typeof style.borderColor === 'string' ? style.borderColor : undefined}
              strokeWidth={num(style.borderWidth, 1)}
              listening={false}
            />
            {tooltipImg ? (
              <KonvaImage image={tooltipImg} x={padding} y={(tipH - imageSize) / 2} width={imageSize} height={imageSize} listening={false} />
            ) : null}
            {tooltip.text ? (
              <Text
                x={textX}
                y={0}
                width={Math.max(8, tipW - textX - padding)}
                height={tipH}
                align="left"
                verticalAlign="middle"
                text={tooltip.text}
                fill={typeof style.color === 'string' ? style.color : '#ffffff'}
                fontFamily={tooltip.font.fontFamily}
                fontSize={tooltip.font.fontSize}
                fontStyle={tooltip.font.fontStyle}
                ellipsis
                wrap="none"
                listening={false}
              />
            ) : null}
          </Group>
        )
      })() : null}
    </Group>
  )
}

export const rotatePanelWidget: WidgetDefinition = {
  type: 'rotate-panel',
  label: '旋转面板',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 400, height: 250 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="2.5" y="8" width="6.5" height="10" rx="1.2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.15" />
      <rect x="19" y="8" width="6.5" height="10" rx="1.2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.15" />
      <rect x="8.5" y="5.5" width="11" height="14" rx="1.6" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.45" />
      <path d="M5 21.5c3 2 15 2 18 0" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="2.5 2" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <RotatePanelCanvas {...ctx} />,
}
