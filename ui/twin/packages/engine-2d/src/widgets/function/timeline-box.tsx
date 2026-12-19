import { useEffect, useMemo, useRef, useState } from 'react'
import { Circle, Group, Image as KonvaImage, Line, Rect, Text } from 'react-konva'

import { parsePaint } from '../../GradientColorPicker'
import {
  findTimelineActiveIndex,
  formatTimelineTime,
  normalizeTimelinePadding,
  parseTimelineFont,
  resolveTimelineConfig,
  timelineNum,
  timelineStr,
  type TimelineItem,
  type TimelineStyleRecord,
} from '../../timelineStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

type TimelineBoxCanvasProps = Pick<WidgetCanvasContext, 'node' | 'w' | 'h' | 'commonProps'> &
  Partial<Pick<WidgetCanvasContext, 'mode' | 'effectiveFill' | 'effectiveStroke' | 'effectiveStrokeWidth' | 'shapeShadowProps' | 'updateNode' | 'canvasScale'>>

type TimelinePoint = { x: number; y: number }
type TimelineRect = { x: number; y: number; width: number; height: number }

function asRecord(value: unknown): TimelineStyleRecord {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as TimelineStyleRecord) : {}
}
function mergeStyle(base: TimelineStyleRecord, ...rest: unknown[]): TimelineStyleRecord {
  return rest.reduce<TimelineStyleRecord>((acc, cur) => ({ ...acc, ...asRecord(cur) }), { ...base })
}
function num(value: unknown, fallback: number) { return timelineNum(value, fallback) }
function str(value: unknown, fallback: string) { return timelineStr(value, fallback) }
function bool(value: unknown, fallback: boolean) { return typeof value === 'boolean' ? value : fallback }
function clamp(v: number, min: number, max: number) { return Math.min(max, Math.max(min, v)) }
function resolveSolidColor(value: unknown, fallback: string): string {
  const raw = typeof value === 'string' ? value : ''
  if (!raw.trim()) return fallback
  const paint = parsePaint(raw, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color.trim() || fallback
}
function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\/|\.\/)/i.test(value.trim())
}
function measureTextWidth(font: string, text: string) {
  if (!text) return 0
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.font = font
        return ctx.measureText(text).width
      }
    } catch {
      // ignore measurement failures
    }
  }
  const parsed = parseTimelineFont(font)
  return text.length * parsed.fontSize * 0.62
}
function lineHeightPx(style: TimelineStyleRecord, font: string) {
  const parsed = parseTimelineFont(font)
  const raw = num(style.lineHeight, 0)
  if (raw <= 0) return parsed.fontSize * 1.2
  return raw <= 3 ? parsed.fontSize * raw : raw
}
function getStrokeProps(style: TimelineStyleRecord, fallbackColor: string) {
  const color = resolveSolidColor(style.color, fallbackColor)
  const pattern = Array.isArray(style.pattern)
    ? (style.pattern as unknown[]).map((v) => num(v, 0)).filter((v) => v > 0)
    : []
  return {
    stroke: color,
    strokeWidth: Math.max(0, num(style.width, 0)),
    dash: pattern.length > 0 ? pattern : undefined,
    lineCap: (bool(style.roundLinecap, false) ? 'round' : 'butt') as 'round' | 'butt',
  }
}

function useLoadedImage(src: string | undefined) {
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
    el.onload = () => { if (alive) setImg(el) }
    el.onerror = () => { if (alive) setImg(null) }
    el.src = raw
    return () => { alive = false }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}

function TimelineImage({ src, x, y, width, height }: { src: string; x: number; y: number; width: number; height: number }) {
  const img = useLoadedImage(src)
  if (!img) return null
  return <KonvaImage image={img} x={x} y={y} width={width} height={height} listening={false} />
}

function ClockIcon({ width, height, color }: { width: number; height: number; color: string }) {
  const size = Math.max(4, Math.min(width, height))
  const r = Math.max(1, size / 2 - Math.max(1, size * 0.09))
  const cx = width / 2
  const cy = height / 2
  const sw = Math.max(1, size * 0.098)
  return (
    <Group listening={false}>
      <Circle x={cx} y={cy} radius={r} stroke={color} strokeWidth={sw} />
      <Line points={[cx, cy - r * 0.56, cx, cy, cx + r * 0.42, cy + r * 0.25]} stroke={color} strokeWidth={sw} lineCap="round" lineJoin="round" />
      <Line points={[cx, cy - r - sw, cx, cy - r + sw * 0.2]} stroke={color} strokeWidth={sw * 0.8} lineCap="round" />
      <Line points={[cx, cy + r - sw * 0.2, cx, cy + r + sw]} stroke={color} strokeWidth={sw * 0.8} lineCap="round" />
      <Line points={[cx - r - sw, cy, cx - r + sw * 0.2, cy]} stroke={color} strokeWidth={sw * 0.8} lineCap="round" />
      <Line points={[cx + r - sw * 0.2, cy, cx + r + sw, cy]} stroke={color} strokeWidth={sw * 0.8} lineCap="round" />
    </Group>
  )
}

function TimelineIconVisual({
  icon,
  width,
  height,
  color,
}: {
  icon: string
  width: number
  height: number
  color: string
}) {
  const raw = icon.trim()
  if (!raw || raw === 'drawing.time') {
    return <ClockIcon width={width} height={height} color={color} />
  }
  if (isImageUrl(raw)) {
    return <TimelineImage src={raw} x={0} y={0} width={width} height={height} />
  }
  return <ClockIcon width={width} height={height} color={color} />
}

function TimelineCustomDraw({
  code,
  width,
  height,
  dataInfo,
  dataModel,
  params,
  view,
  backgroundImageSrc,
  defaultDraw,
}: {
  code: string
  width: number
  height: number
  dataInfo: Record<string, unknown>
  dataModel: Record<string, unknown>
  params: Record<string, unknown>
  view: Record<string, unknown>
  backgroundImageSrc?: string
  defaultDraw?: (ctx: CanvasRenderingContext2D, bgImage: HTMLImageElement | null) => void
}) {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  const defaultRef = useRef(defaultDraw)
  defaultRef.current = defaultDraw
  const dataRef = useRef({ dataInfo, dataModel, params, view })
  dataRef.current = { dataInfo, dataModel, params, view }
  const dataKey = JSON.stringify({ dataInfo, dataModel, params, view })

  useEffect(() => {
    const rawCode = code.trim()
    if (!rawCode || width <= 0 || height <= 0) {
      setImg(null)
      return
    }
    let alive = true
    const drawCanvas = (bgImage: HTMLImageElement | null) => {
      if (!alive) return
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
        const current = dataRef.current
        const runner = new Function('ctx', 'info', 'data', 'view', rawCode)
        runner(
          ctx,
          {
            rect: { x: 0, y: 0, width, height },
            data: current.dataInfo,
            params: current.params,
            defaultDraw: () => defaultRef.current?.(ctx, bgImage),
          },
          current.dataModel,
          current.view,
        )
        const next = new window.Image()
        next.onload = () => { if (alive) setImg(next) }
        next.onerror = () => { if (alive) setImg(null) }
        next.src = canvas.toDataURL('image/png')
      } catch (error) {
        console.warn('[timeline-box] draw failed:', error)
        if (alive) setImg(null)
      }
    }
    const bgSrc = (backgroundImageSrc ?? '').trim()
    if (bgSrc && isImageUrl(bgSrc)) {
      const bg = new window.Image()
      bg.crossOrigin = 'anonymous'
      bg.onload = () => drawCanvas(bg)
      bg.onerror = () => drawCanvas(null)
      bg.src = bgSrc
    } else {
      drawCanvas(null)
    }
    return () => { alive = false }
  }, [code, width, height, dataKey, backgroundImageSrc])

  if (!img) return null
  return <KonvaImage image={img} x={0} y={0} width={width} height={height} listening={false} />
}

function TimelineLabelVisual({
  style,
  text,
  rect,
  dataInfo,
  dataModel,
  params,
  view,
  kind,
}: {
  style: TimelineStyleRecord
  text: string
  rect: TimelineRect
  dataInfo: Record<string, unknown>
  dataModel: Record<string, unknown>
  params: Record<string, unknown>
  view: Record<string, unknown>
  kind: 'label' | 'time'
}) {
  const font = str(style.font, kind === 'time' ? '14px arial, sans-serif' : '12px arial, sans-serif')
  const parsedFont = parseTimelineFont(font)
  const color = resolveSolidColor(style.color, kind === 'time' ? '#5bb5f9' : 'rgba(163,215,255,0.6)')
  const backgroundImage = str(style.backgroundImage, '')
  const offsetX = num(style.backgroundImageOffsetX, 0)
  const offsetY = num(style.backgroundImageOffsetY, 0)
  const padding = normalizeTimelinePadding(style.backgroundImagePadding, [0, 0, 0, 0])
  const drawCode = str(style.draw, '')
  const icon = str(style.icon, '')
  const width = Math.max(0, rect.width)
  const height = Math.max(0, rect.height)
  const box = {
    x: padding[3],
    y: padding[0],
    width: Math.max(0, width - padding[1] - padding[3]),
    height: Math.max(0, height - padding[0] - padding[2]),
  }
  const defaultDraw = (ctx: CanvasRenderingContext2D, bgImage: HTMLImageElement | null) => {
    if (bgImage) ctx.drawImage(bgImage, offsetX, offsetY, width, height)
    if (!text || !color) return
    ctx.font = parsedFont.css
    ctx.fillStyle = color
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, box.x + box.width / 2, box.y + box.height / 2)
  }
  if (drawCode.trim()) {
    return (
      <Group x={rect.x} y={rect.y} listening={false}>
        <TimelineCustomDraw
          code={drawCode}
          width={width}
          height={height}
          dataInfo={dataInfo}
          dataModel={dataModel}
          params={params}
          view={view}
          backgroundImageSrc={backgroundImage}
          defaultDraw={defaultDraw}
        />
      </Group>
    )
  }
  if (icon.trim()) {
    return (
      <Group x={rect.x} y={rect.y} width={width} height={height} listening={false}>
        <TimelineIconVisual icon={icon} width={width} height={height} color={color} />
      </Group>
    )
  }
  return (
    <Group x={rect.x} y={rect.y} listening={false}>
      {backgroundImage && isImageUrl(backgroundImage) ? (
        <TimelineImage src={backgroundImage} x={offsetX} y={offsetY} width={width} height={height} />
      ) : null}
      {text && box.width > 0 && box.height > 0 ? (
        <Text
          x={box.x}
          y={box.y}
          width={box.width}
          height={box.height}
          align="center"
          verticalAlign="middle"
          text={text}
          fill={color}
          fontFamily={parsedFont.fontFamily}
          fontSize={parsedFont.fontSize}
          fontStyle={parsedFont.konvaFontStyle}
          wrap="none"
          ellipsis
          listening={false}
        />
      ) : null}
    </Group>
  )
}

function TimelineIconNode({
  style,
  selectedIcon,
  rect,
  dataInfo,
  dataModel,
  params,
  view,
  color,
}: {
  style: TimelineStyleRecord
  selectedIcon: string
  rect: TimelineRect
  dataInfo: Record<string, unknown>
  dataModel: Record<string, unknown>
  params: Record<string, unknown>
  view: Record<string, unknown>
  color: string
}) {
  const drawCode = str(style.draw, '')
  const width = Math.max(0, rect.width)
  const height = Math.max(0, rect.height)
  if (drawCode.trim()) {
    return (
      <Group x={rect.x} y={rect.y} listening={false}>
        <TimelineCustomDraw
          code={drawCode}
          width={width}
          height={height}
          dataInfo={dataInfo}
          dataModel={dataModel}
          params={params}
          view={view}
          defaultDraw={() => undefined}
        />
      </Group>
    )
  }
  const icon = selectedIcon || str(style.icon, 'drawing.time')
  return (
    <Group x={rect.x} y={rect.y} width={width} height={height} listening={false}>
      <TimelineIconVisual icon={icon} width={width} height={height} color={color} />
    </Group>
  )
}

export function TimelineBoxCanvas({
  node,
  w,
  h,
  mode = 'edit',
  commonProps,
  updateNode,
  canvasScale = 1,
}: TimelineBoxCanvasProps) {
  const config = useMemo(() => resolveTimelineConfig(node), [node.widgetConfig])
  const scrollbarStyle = config.scrollbarStyle
  const items = config.items
  const itemsKey = JSON.stringify(items)
  const [activeIdx, setActiveIdx] = useState(() => findTimelineActiveIndex(items, node.selectedOption))
  const [animIdx, setAnimIdx] = useState(() => (findTimelineActiveIndex(items, node.selectedOption) >= 0 ? findTimelineActiveIndex(items, node.selectedOption) : 0))
  const prevActiveRef = useRef(activeIdx)
  const [hovering, setHovering] = useState(false)
  const [manualOffset, setManualOffset] = useState(0)
  const dragRef = useRef<{ x: number; y: number; baseTranslate: number } | null>(null)
  const wheelRafRef = useRef<number | null>(null)

  const rootDisabled = Boolean(node.disabled)
  const vertical = config.vertical
  const gap = config.gap
  const [padTop, padRight, padBottom, padLeft] = config.padding
  const itemCount = items.length
  const span = Math.max(0, itemCount - 1) * gap

  useEffect(() => {
    const idx = findTimelineActiveIndex(items, node.selectedOption)
    setActiveIdx(idx)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.selectedOption, itemsKey])

  useEffect(() => {
    const from = prevActiveRef.current >= 0 ? prevActiveRef.current : 0
    const to = activeIdx >= 0 ? activeIdx : from
    prevActiveRef.current = activeIdx
    if (config.slideTime <= 0 || Math.abs(to - from) < 0.0001) {
      setAnimIdx(to)
      return
    }
    let raf = 0
    const start = performance.now()
    const tick = () => {
      const t = clamp((performance.now() - start) / config.slideTime, 0, 1)
      setAnimIdx(from + (to - from) * t)
      if (t < 1) raf = window.requestAnimationFrame(tick)
    }
    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [activeIdx, config.slideTime])

  useEffect(() => {
    setManualOffset(0)
  }, [activeIdx, itemsKey])

  useEffect(() => {
    if (!config.autoSlide || mode !== 'preview' || rootDisabled || itemCount < 2 || hovering) return
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => {
        const next = prev < 0 ? 0 : (prev + 1) % itemCount
        const item = items[next]
        if (item) updateNode?.({ selectedOption: item.displayName })
        return next
      })
    }, config.autoSlideTimeGap)
    return () => window.clearInterval(timer)
  }, [config.autoSlide, config.autoSlideTimeGap, mode, rootDisabled, itemCount, items, hovering, updateNode])

  useEffect(() => {
    return () => {
      if (wheelRafRef.current !== null) window.cancelAnimationFrame(wheelRafRef.current)
    }
  }, [])

  const centerDelta = vertical ? (h - padTop - padBottom) / 2 : (w - padLeft - padRight) / 2
  const effectiveIndex = activeIdx >= 0 ? animIdx : 0
  const autoOffset = config.autoScrollToSelected && activeIdx >= 0
    ? -effectiveIndex * gap + (config.scrollToMiddle ? centerDelta : 0)
    : 0
  const translate = autoOffset + manualOffset
  const totalExtent = vertical ? padTop + padBottom + span : padLeft + padRight + span
  const visibleExtent = vertical ? h : w
  const overflow = Math.max(0, totalExtent - visibleExtent)
  const minTranslate = -overflow
  const maxTranslate = 0
  const autoScrollConfig = asRecord(scrollbarStyle.autoScrollStyle)
  const autoScrollDir = str(autoScrollConfig.direction, '')
  const autoScrollStep = Math.max(0, num(autoScrollConfig.step, 1))
  const autoScrollWalkDistance = Math.max(1, num(autoScrollConfig.walkDistance, 20))
  const autoScrollPauseDuration = Math.max(0, num(autoScrollConfig.pauseDuration, 1000))
  const autoScrollAnimationType = str(autoScrollConfig.animationType, 'loop')
  const autoScrollPauseWhenHover = bool(autoScrollConfig.pauseWhenHover, true)
  const autoScrollEnabled = mode === 'preview' && !rootDisabled && overflow > 0.5 && autoScrollStep > 0 &&
    ((autoScrollDir === 'h' && !vertical) || (autoScrollDir === 'v' && vertical))
  const autoScrollStateRef = useRef({ dir: -1, walked: 0, pauseUntil: 0 })
  const autoScrollLiveRef = useRef({
    autoOffset, manualOffset, minTranslate, maxTranslate,
    step: autoScrollStep, walkDistance: autoScrollWalkDistance,
    pauseDuration: autoScrollPauseDuration, animationType: autoScrollAnimationType,
    pauseWhenHover: autoScrollPauseWhenHover, hovering,
  })
  autoScrollLiveRef.current = {
    autoOffset, manualOffset, minTranslate, maxTranslate,
    step: autoScrollStep, walkDistance: autoScrollWalkDistance,
    pauseDuration: autoScrollPauseDuration, animationType: autoScrollAnimationType,
    pauseWhenHover: autoScrollPauseWhenHover, hovering,
  }

  useEffect(() => {
    if (!autoScrollEnabled) return
    const timer = window.setInterval(() => {
      const cfg = autoScrollLiveRef.current
      const state = autoScrollStateRef.current
      if (cfg.pauseWhenHover && cfg.hovering) return
      const now = performance.now()
      if (now < state.pauseUntil) return
      const nextTranslate = clamp(cfg.autoOffset + cfg.manualOffset + state.dir * cfg.step, cfg.minTranslate, cfg.maxTranslate)
      const nextManual = nextTranslate - cfg.autoOffset
      const reachedEdge = Math.abs(nextManual - cfg.manualOffset) < 0.01
      if (reachedEdge) {
        if (cfg.animationType === 'pingpong') {
          state.dir *= -1
        } else if (cfg.animationType === 'walk-stop') {
          state.dir *= -1
          state.walked = 0
          state.pauseUntil = now + cfg.pauseDuration
        } else {
          state.dir = -1
          state.walked = 0
          state.pauseUntil = now + Math.min(cfg.pauseDuration, 120)
          setManualOffset(clamp(0, cfg.minTranslate, cfg.maxTranslate) - cfg.autoOffset)
        }
        return
      }
      state.walked += Math.abs(nextManual - cfg.manualOffset)
      if (cfg.animationType === 'walk-stop' && state.walked >= cfg.walkDistance) {
        state.walked = 0
        state.dir *= -1
        state.pauseUntil = now + cfg.pauseDuration
      }
      setManualOffset(nextManual)
    }, 30)
    return () => window.clearInterval(timer)
  }, [autoScrollEnabled])

  const lineX = vertical
    ? config.timeLineStyle.position === 'vLeft'
      ? padLeft
      : config.timeLineStyle.position === 'vRight'
        ? w - padRight - num(config.timeLineStyle.width, 2)
        : w / 2 - num(config.timeLineStyle.width, 2) / 2
    : padLeft + translate
  const lineY = vertical
    ? padTop + translate
    : config.timeLineStyle.position === 'hTop'
      ? padTop
      : config.timeLineStyle.position === 'hBottom'
        ? h - padBottom - num(config.timeLineStyle.width, 2)
        : h / 2 - num(config.timeLineStyle.width, 2) / 2
  const timelineRect: TimelineRect = vertical
    ? { x: lineX, y: lineY, width: Math.max(0, num(config.timeLineStyle.width, 2)), height: span }
    : { x: lineX, y: lineY, width: span, height: Math.max(0, num(config.timeLineStyle.width, 2)) }

  const dataModelView = useMemo(() => ({ width: w, height: h }), [w, h])
  const paramsView = useMemo(
    () => ({
      width: w,
      height: h,
      vertical,
      gap,
      padding: config.padding,
      labelStyle: config.labelStyle,
      timeLabelStyle: config.timeLabelStyle,
      iconStyle: config.iconStyle,
      connectLineStyle: config.connectLineStyle,
      timeLineStyle: config.timeLineStyle,
      progressLineStyle: config.progressLineStyle,
      selectStyle: config.selectStyle,
      scrollbarStyle: config.scrollbarStyle,
      autoScrollToSelected: config.autoScrollToSelected,
      scrollToMiddle: config.scrollToMiddle,
      autoSlide: config.autoSlide,
      autoSlideTimeGap: config.autoSlideTimeGap,
      slideTime: config.slideTime,
    }),
    [w, h, vertical, gap, config],
  )

  const getDrawData = (item: TimelineItem, index: number, labelText?: string) => ({
    ...(item.extra ?? {}),
    displayName: item.displayName,
    name: item.name ?? item.displayName,
    time: item.time,
    label: labelText ?? item.displayName,
    raw: item.raw,
    index,
    tag: item.tag,
    icon: item.icon,
  })

  const getLabelText = (item: TimelineItem, index: number) => {
    const code = config.getContent.trim()
    const info = { data: getDrawData(item, index), ...getDrawData(item, index) }
    if (!code) return item.displayName
    try {
      const body = /\breturn\b|;|\n/.test(code) ? code : `return (${code})`
      const fn = new Function('info', 'data', 'view', body)
      const res = fn(info, { items, dataModel: items }, dataModelView)
      if (res !== undefined && res !== null && String(res).trim() !== '') return String(res)
    } catch (error) {
      console.warn('[timeline-box] getContent failed:', error)
    }
    return item.displayName
  }

  type ItemLayout = {
    item: TimelineItem
    index: number
    labelStyle: TimelineStyleRecord
    timeStyle: TimelineStyleRecord
    iconStyle: TimelineStyleRecord
    connectStyle: TimelineStyleRecord
    labelText: string
    timeText: string
    contentRect: TimelineRect
    timeRect: TimelineRect
    iconRect: TimelineRect
    nodeCenter: TimelinePoint
  }

  const layouts: ItemLayout[] = items.map((item, index) => {
    const isSelected = index === activeIdx
    const selectStyle = config.selectStyle
    const connectStyle = mergeStyle(config.connectLineStyle, item.connectLineStyle)
    let labelStyle = mergeStyle(config.labelStyle, item.labelStyle)
    let timeStyle = mergeStyle(config.timeLabelStyle, item.timeLabelStyle)
    let iconStyle = mergeStyle(config.iconStyle, item.iconStyle)
    if (isSelected) {
      if (str(selectStyle.contentLabelFont, '')) labelStyle = { ...labelStyle, font: selectStyle.contentLabelFont }
      if (str(selectStyle.contentLabelColor, '')) labelStyle = { ...labelStyle, color: selectStyle.contentLabelColor }
      if (str(selectStyle.timeLabelFont, '')) timeStyle = { ...timeStyle, font: selectStyle.timeLabelFont }
      if (str(selectStyle.timeLabelColor, '')) timeStyle = { ...timeStyle, color: selectStyle.timeLabelColor }
      if (selectStyle.icon !== undefined && str(selectStyle.icon, '').trim()) iconStyle = { ...iconStyle, icon: selectStyle.icon }
      if (typeof selectStyle.width === 'number') iconStyle = { ...iconStyle, width: selectStyle.width }
      if (typeof selectStyle.height === 'number') iconStyle = { ...iconStyle, height: selectStyle.height }
    }
    const labelText = getLabelText(item, index)
    const timeText = formatTimelineTime(item.time, str(timeStyle.formatter, ''))
    const labelFont = str(labelStyle.font, '12px arial, sans-serif')
    const timeFont = str(timeStyle.font, '14px arial, sans-serif')
    const labelLineH = lineHeightPx(labelStyle, labelFont)
    const timeLineH = lineHeightPx(timeStyle, timeFont)
    const labelPadding = normalizeTimelinePadding(labelStyle.backgroundImagePadding, [0, 0, 0, 0])
    const timePadding = normalizeTimelinePadding(timeStyle.backgroundImagePadding, [0, 0, 0, 0])
    const labelIcon = str(labelStyle.icon, '').trim()
    const timeIcon = str(timeStyle.icon, '').trim()
    const labelHasBg = Boolean(str(labelStyle.backgroundImage, '').trim())
    const timeHasBg = Boolean(str(timeStyle.backgroundImage, '').trim())
    const labelIconW = Math.max(0, num(labelStyle.iconWidth, 12))
    const labelIconH = Math.max(0, num(labelStyle.iconHeight, 12))
    const timeIconW = Math.max(0, num(timeStyle.iconWidth, 12))
    const timeIconH = Math.max(0, num(timeStyle.iconHeight, 12))
    const contentWidth = labelIcon
      ? labelIconW
      : (labelHasBg ? labelPadding[3] + labelPadding[1] : 0) + measureTextWidth(labelFont, labelText)
    const contentHeight = labelIcon
      ? labelIconH
      : (labelHasBg ? labelPadding[0] + labelPadding[2] : 0) + labelLineH
    const timeWidth = timeIcon
      ? timeIconW
      : (timeHasBg ? timePadding[3] + timePadding[1] : 0) + measureTextWidth(timeFont, timeText)
    const timeHeight = timeIcon
      ? timeIconH
      : (timeHasBg ? timePadding[0] + timePadding[2] : 0) + timeLineH

    const lineW = Math.max(0, num(config.timeLineStyle.width, 2))
    const nodeCenter: TimelinePoint = vertical
      ? { x: timelineRect.x + lineW / 2, y: padTop + translate + index * gap }
      : { x: padLeft + translate + index * gap, y: timelineRect.y + lineW / 2 }

    const alignX = (align: string, width: number) => {
      if (vertical) {
        if (align === 'left') return timelineRect.x + lineW + padRight
        if (align === 'right') return timelineRect.x - padRight - width
        return timelineRect.x + lineW / 2 - width / 2
      }
      if (align === 'left') return nodeCenter.x
      if (align === 'right') return nodeCenter.x - width
      return nodeCenter.x - width / 2
    }
    const alignY = (vAlign: string, height: number) => {
      if (vertical) {
        if (vAlign === 'top') return nodeCenter.y
        if (vAlign === 'bottom') return nodeCenter.y - height
        return nodeCenter.y - height / 2
      }
      if (vAlign === 'top') return timelineRect.y + lineW + padBottom
      if (vAlign === 'bottom') return timelineRect.y - padTop - height
      return timelineRect.y + lineW / 2 - height / 2
    }
    const timeRect: TimelineRect = {
      x: alignX(str(timeStyle.align, 'center'), timeWidth) + num(timeStyle.offsetX, 0),
      y: alignY(str(timeStyle.vAlign, vertical ? 'middle' : 'bottom'), timeHeight) + num(timeStyle.offsetY, 0),
      width: timeWidth,
      height: timeHeight,
    }
    const contentRect: TimelineRect = {
      x: alignX(str(labelStyle.align, 'center'), contentWidth) + num(labelStyle.offsetX, 0),
      y: alignY(str(labelStyle.vAlign, vertical ? 'middle' : 'top'), contentHeight) + num(labelStyle.offsetY, 0),
      width: contentWidth,
      height: contentHeight,
    }
    const iconW = Math.max(0, num(iconStyle.width, 12))
    const iconH = Math.max(0, num(iconStyle.height, 12))
    const iconRect: TimelineRect = {
      x: nodeCenter.x - iconW / 2,
      y: nodeCenter.y - iconH / 2,
      width: iconW,
      height: iconH,
    }
    return { item, index, labelStyle, timeStyle, iconStyle, connectStyle, labelText, timeText, contentRect, timeRect, iconRect, nodeCenter }
  })

  const progress = activeIdx >= 0 && itemCount > 1 ? clamp((activeIdx >= 0 ? animIdx : 0) / (itemCount - 1), 0, 1) : 0
  const progressW = Math.max(0, num(config.progressLineStyle.width, 2))
  const progressColor = str(config.progressLineStyle.color, '').trim()
  const progressPattern = Array.isArray(config.progressLineStyle.pattern)
    ? (config.progressLineStyle.pattern as unknown[]).map((v) => num(v, 0)).filter((v) => v > 0)
    : []

  const mustShowScrollbar = bool(scrollbarStyle.scrollable, true) && overflow > 0.5
  const autoHideScrollbar = bool(scrollbarStyle.autoHideScrollbar, false)
  const showScrollbar = mustShowScrollbar && (!autoHideScrollbar || hovering || dragRef.current !== null)
  const maxAbs = Math.max(0, overflow)
  const scrollRatio = maxAbs <= 0 ? 0 : clamp((translate - minTranslate) / (maxTranslate - minTranslate || 1), 0, 1)

  const setCursor = (e: { target: { getStage: () => { container: () => { style: { cursor: string } } } | null } }, value: string) => {
    const stage = e.target.getStage()
    if (stage) stage.container().style.cursor = value
  }

  const fireEvent = (kind: string, item: TimelineItem, index: number, nativeEvent?: Event) => {
    const code = config.eventHandler.trim()
    if (!code) return
    try {
      const labelText = getLabelText(item, index)
      const data = getDrawData(item, index, labelText)
      const runner = new Function('event', 'data', 'view', code)
      runner(
        { kind, type: kind, data, index, nativeEvent },
        { items, dataModel: items, selectedOption: node.selectedOption ?? '' },
        { ...dataModelView, id: node.id, name: node.name, type: node.type },
      )
    } catch (error) {
      console.warn('[timeline-box] event handler failed:', error)
    }
  }

  const selectItem = (item: TimelineItem, index: number, eventKind: string, nativeEvent?: Event) => {
    if (rootDisabled) return
    setActiveIdx(index)
    updateNode?.({ selectedOption: item.displayName })
    fireEvent(eventKind, item, index, nativeEvent)
  }

  const applyManualTranslate = (targetTranslate: number, animateMomentum = false) => {
    if (overflow <= 0.5) return
    const clamped = clamp(targetTranslate, minTranslate, maxTranslate)
    const targetManual = clamped - autoOffset
    if (!animateMomentum || !bool(scrollbarStyle.momentumScroll, true)) {
      setManualOffset(targetManual)
      return
    }
    if (wheelRafRef.current !== null) window.cancelAnimationFrame(wheelRafRef.current)
    const start = performance.now()
    const from = manualOffset
    const duration = 180
    const tick = () => {
      const t = clamp((performance.now() - start) / duration, 0, 1)
      const eased = 1 - Math.pow(1 - t, 2)
      setManualOffset(from + (targetManual - from) * eased)
      if (t < 1) wheelRafRef.current = window.requestAnimationFrame(tick)
      else wheelRafRef.current = null
    }
    wheelRafRef.current = window.requestAnimationFrame(tick)
  }

  const baseCommon = commonProps as Record<string, unknown>
  const baseMouseEnter = baseCommon.onMouseEnter as ((e: any) => void) | undefined
  const baseMouseLeave = baseCommon.onMouseLeave as ((e: any) => void) | undefined
  const baseMouseDown = baseCommon.onMouseDown as ((e: any) => void) | undefined
  const baseMouseUp = baseCommon.onMouseUp as ((e: any) => void) | undefined

  const handleWheel = (e: any) => {
    if (mode !== 'preview' || rootDisabled || overflow <= 0.5) return
    const scrollable = bool(scrollbarStyle.scrollable, true)
    const pannable = bool(scrollbarStyle.pannable, true)
    if (!scrollable && !pannable) return
    if (bool(scrollbarStyle.stopPropagation, false)) e.cancelBubble = true
    const rawDelta = vertical
      ? Number(e.evt?.deltaY ?? 0)
      : Math.abs(Number(e.evt?.deltaX ?? 0)) > Math.abs(Number(e.evt?.deltaY ?? 0))
        ? Number(e.evt?.deltaX ?? 0)
        : Number(e.evt?.deltaY ?? 0)
    if (!Number.isFinite(rawDelta) || rawDelta === 0) return
    const speed = Math.max(0, num(scrollbarStyle.scrollSpeed, 1))
    applyManualTranslate(translate - rawDelta * speed, true)
  }

  const handleMouseDown = (e: any) => {
    baseMouseDown?.(e)
    if (mode !== 'preview' || rootDisabled || overflow <= 0.5) return
    if (!bool(scrollbarStyle.pannable, true)) return
    if (bool(scrollbarStyle.stopPropagation, false)) e.cancelBubble = true
    dragRef.current = {
      x: Number(e.evt?.clientX ?? 0),
      y: Number(e.evt?.clientY ?? 0),
      baseTranslate: translate,
    }
  }
  const handleMouseMove = (e: any) => {
    if (!dragRef.current || mode !== 'preview') return
    const delta = vertical ? Number(e.evt?.clientY ?? 0) - dragRef.current.y : Number(e.evt?.clientX ?? 0) - dragRef.current.x
    applyManualTranslate(dragRef.current.baseTranslate + delta, false)
  }
  const handleMouseUp = (e: any) => {
    baseMouseUp?.(e)
    dragRef.current = null
  }

  const handlePointerEnter = (e: any) => {
    baseMouseEnter?.(e)
    setHovering(true)
  }
  const handlePointerLeave = (e: any) => {
    baseMouseLeave?.(e)
    setHovering(false)
    dragRef.current = null
    if (mode === 'preview') setCursor(e, 'default')
  }

  const renderScrollbar = () => {
    if (!showScrollbar) return null
    const sbPad = normalizeTimelinePadding(scrollbarStyle.padding, [0, 0, 0, 0])
    const scale = Math.max(0.0001, canvasScale || 1)
    const rawWidth = Math.max(0, num(scrollbarStyle.scrollbarWidth, 6))
    const sbWidth = bool(scrollbarStyle.scrollbarWidthAbsolute, false) ? rawWidth : rawWidth / scale
    const gap = num(scrollbarStyle.scrollbarGap, 0)
    const track = asRecord(scrollbarStyle.trackStyle)
    const extend = Math.max(0, num(track.extendSize, 0))
    const color = resolveSolidColor(scrollbarStyle.scrollbarColor, '#0097f7')
    const trackColorRaw = str(track.color, '').trim()
    const trackColor = trackColorRaw ? resolveSolidColor(trackColorRaw, 'transparent') : ''
    const radius = Math.max(0, num(track.cornerRadius, 0))
    const minThumb = 10
    if (vertical) {
      const trackW = sbWidth + extend * 2
      const trackX = w - sbPad[1] - trackW - gap
      const trackY = sbPad[0]
      const trackH = Math.max(0, h - sbPad[0] - sbPad[2])
      if (trackH <= 0) return null
      const ratio = clamp(visibleExtent / Math.max(1, totalExtent), 0.02, 1)
      const thumbH = Math.max(minThumb, trackH * ratio)
      const thumbY = trackY + (trackH - thumbH) * scrollRatio
      const interactiveSize = Math.max(trackW, num(scrollbarStyle.scrollbarInteractiveSize, trackW))
      const hitX = trackX + trackW / 2 - interactiveSize / 2
      return (
        <Group listening={false}>
          {trackColor ? <Rect x={trackX} y={trackY} width={trackW} height={trackH} fill={trackColor} cornerRadius={radius} listening={false} /> : null}
          <Rect x={trackX} y={thumbY} width={trackW} height={thumbH} fill={color} cornerRadius={radius} listening={false} />
          {mode === 'preview' ? (
            <Rect x={hitX} y={trackY} width={interactiveSize} height={trackH} fill="rgba(0,0,0,0.001)" listening={bool(scrollbarStyle.pannable, true)} />
          ) : null}
        </Group>
      )
    }
    const trackH = sbWidth + extend * 2
    const trackX = sbPad[3]
    const trackW = Math.max(0, w - sbPad[3] - sbPad[1])
    const trackY = h - sbPad[2] - trackH - gap
    if (trackW <= 0) return null
    const ratio = clamp(visibleExtent / Math.max(1, totalExtent), 0.02, 1)
    const thumbW = Math.max(minThumb, trackW * ratio)
    const thumbX = trackX + (trackW - thumbW) * scrollRatio
    const interactiveSize = Math.max(trackH, num(scrollbarStyle.scrollbarInteractiveSize, trackH))
    const hitY = trackY + trackH / 2 - interactiveSize / 2
    return (
      <Group listening={false}>
        {trackColor ? <Rect x={trackX} y={trackY} width={trackW} height={trackH} fill={trackColor} cornerRadius={radius} listening={false} /> : null}
        <Rect x={thumbX} y={trackY} width={thumbW} height={trackH} fill={color} cornerRadius={radius} listening={false} />
        {mode === 'preview' ? (
          <Rect x={trackX} y={hitY} width={trackW} height={interactiveSize} fill="rgba(0,0,0,0.001)" listening={bool(scrollbarStyle.pannable, true)} />
        ) : null}
      </Group>
    )
  }

  const timelineLineProps = getStrokeProps(config.timeLineStyle, 'rgba(91,181,249,0.2)')
  const lineW = Math.max(0, num(config.timeLineStyle.width, 2))

  return (
    <Group
      {...commonProps}
      onMouseEnter={handlePointerEnter}
      onMouseLeave={handlePointerLeave}
      onWheel={handleWheel}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
    >
      <Rect width={w} height={h} fill="transparent" listening />
      <Group clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
        {layouts.map((layout) => {
          const { item, index, labelStyle, timeStyle, connectStyle, labelText, timeText, contentRect, timeRect, iconRect, nodeCenter } = layout
          const drawData = getDrawData(item, index, labelText)
          const connect = getStrokeProps(connectStyle, 'rgba(91,181,249,0.2)')
          const showConnect = connect.strokeWidth > 0 && connect.stroke
          const connectLine = (() => {
            if (!showConnect) return null
            if (vertical) {
              const align = str(labelStyle.align, 'center')
              if (align === 'left') {
                return (
                  <Line
                    points={[nodeCenter.x, nodeCenter.y, contentRect.x, nodeCenter.y]}
                    {...connect}
                    listening={false}
                  />
                )
              }
              if (align === 'right') {
                return (
                  <Line
                    points={[nodeCenter.x, nodeCenter.y, contentRect.x + contentRect.width, nodeCenter.y]}
                    {...connect}
                    listening={false}
                  />
                )
              }
              return null
            }
            const vAlign = str(labelStyle.vAlign, 'top')
            if (vAlign === 'middle') return null
            const endY = vAlign === 'top' ? contentRect.y : contentRect.y + contentRect.height
            return (
              <Line
                points={[nodeCenter.x, nodeCenter.y, nodeCenter.x, endY]}
                {...connect}
                listening={false}
              />
            )
          })()
          return (
            <Group key={`${item.displayName}-${item.time}-${index}`}>
              {connectLine}
              <TimelineLabelVisual
                style={timeStyle}
                text={timeText}
                rect={timeRect}
                dataInfo={drawData}
                dataModel={{ items, dataModel: items }}
                params={paramsView}
                view={dataModelView}
                kind="time"
              />
              <TimelineLabelVisual
                style={labelStyle}
                text={labelText}
                rect={contentRect}
                dataInfo={drawData}
                dataModel={{ items, dataModel: items }}
                params={paramsView}
                view={dataModelView}
                kind="label"
              />
              {mode === 'preview' ? (
                <>
                  {timeRect.width > 0 && timeRect.height > 0 ? (
                    <Rect
                      x={timeRect.x}
                      y={timeRect.y}
                      width={timeRect.width}
                      height={timeRect.height}
                      fill="rgba(0,0,0,0.001)"
                      listening
                      onMouseEnter={(e) => { if (!rootDisabled) setCursor(e, 'pointer') }}
                      onMouseLeave={(e) => setCursor(e, 'default')}
                      onClick={(e) => {
                        e.cancelBubble = true
                        selectItem(item, index, 'clickTime', e.evt)
                      }}
                    />
                  ) : null}
                  {contentRect.width > 0 && contentRect.height > 0 ? (
                    <Rect
                      x={contentRect.x}
                      y={contentRect.y}
                      width={contentRect.width}
                      height={contentRect.height}
                      fill="rgba(0,0,0,0.001)"
                      listening
                      onMouseEnter={(e) => { if (!rootDisabled) setCursor(e, 'pointer') }}
                      onMouseLeave={(e) => setCursor(e, 'default')}
                      onClick={(e) => {
                        e.cancelBubble = true
                        selectItem(item, index, 'clickContent', e.evt)
                      }}
                    />
                  ) : null}
                  {iconRect.width > 0 && iconRect.height > 0 ? (
                    <Rect
                      x={iconRect.x}
                      y={iconRect.y}
                      width={iconRect.width}
                      height={iconRect.height}
                      fill="rgba(0,0,0,0.001)"
                      listening
                      onMouseEnter={(e) => { if (!rootDisabled) setCursor(e, 'pointer') }}
                      onMouseLeave={(e) => setCursor(e, 'default')}
                      onClick={(e) => {
                        e.cancelBubble = true
                        selectItem(item, index, 'clickIcon', e.evt)
                      }}
                    />
                  ) : null}
                </>
              ) : null}
            </Group>
          )
        })}
        {lineW > 0 && timelineLineProps.stroke ? (
          vertical ? (
            <Line
              points={[timelineRect.x + lineW / 2, timelineRect.y, timelineRect.x + lineW / 2, timelineRect.y + timelineRect.height]}
              stroke={timelineLineProps.stroke}
              strokeWidth={lineW}
              dash={timelineLineProps.dash}
              lineCap={timelineLineProps.lineCap}
              listening={false}
            />
          ) : (
            <Line
              points={[timelineRect.x, timelineRect.y + lineW / 2, timelineRect.x + timelineRect.width, timelineRect.y + lineW / 2]}
              stroke={timelineLineProps.stroke}
              strokeWidth={lineW}
              dash={timelineLineProps.dash}
              lineCap={timelineLineProps.lineCap}
              listening={false}
            />
          )
        ) : null}
        {progressW > 0 && progressColor && itemCount > 1 ? (
          vertical ? (
            <Line
              points={[timelineRect.x + lineW / 2, timelineRect.y, timelineRect.x + lineW / 2, timelineRect.y + timelineRect.height * progress]}
              stroke={resolveSolidColor(progressColor, '#5bb5f9')}
              strokeWidth={progressW}
              dash={progressPattern.length > 0 ? progressPattern : undefined}
              lineCap={bool(config.progressLineStyle.roundLinecap, false) ? 'round' : 'butt'}
              listening={false}
            />
          ) : (
            <Line
              points={[timelineRect.x, timelineRect.y + lineW / 2, timelineRect.x + timelineRect.width * progress, timelineRect.y + lineW / 2]}
              stroke={resolveSolidColor(progressColor, '#5bb5f9')}
              strokeWidth={progressW}
              dash={progressPattern.length > 0 ? progressPattern : undefined}
              lineCap={bool(config.progressLineStyle.roundLinecap, false) ? 'round' : 'butt'}
              listening={false}
            />
          )
        ) : null}
        {layouts.map((layout) => {
          const { item, index, labelText, iconRect, iconStyle } = layout
          const selected = index === activeIdx
          const drawData = getDrawData(item, index, labelText)
          return (
            <TimelineIconNode
              key={`icon-${index}-${item.displayName}`}
              style={iconStyle}
              selectedIcon={selected ? str(config.selectStyle.icon, '') : ''}
              rect={iconRect}
              dataInfo={drawData}
              dataModel={{ items, dataModel: items }}
              params={paramsView}
              view={dataModelView}
              color={selected ? str(config.selectStyle.timeLabelColor, '#5bb5f9') : '#5bb5f9'}
            />
          )
        })}
      </Group>
      {renderScrollbar()}
    </Group>
  )
}

export const timelineBoxWidget: WidgetDefinition = {
  type: 'timeline-box',
  label: '时间轴',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 80 },
  dataEditorKind: 'timeline-items',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><line x1="8" y1="5" x2="8" y2="23" stroke="currentColor" strokeWidth="1.6" /><circle cx="8" cy="8" r="2.2" fill="currentColor" /><line x1="13" y1="8" x2="23" y2="8" stroke="currentColor" strokeWidth="1.6" /><circle cx="8" cy="15" r="2.2" fill="#34d399" /><line x1="13" y1="15" x2="21" y2="15" stroke="currentColor" strokeWidth="1.6" /><circle cx="8" cy="21" r="2.2" fill="#f59e0b" /><line x1="13" y1="21" x2="19" y2="21" stroke="currentColor" strokeWidth="1.6" /></svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <TimelineBoxCanvas {...ctx} />,
}
