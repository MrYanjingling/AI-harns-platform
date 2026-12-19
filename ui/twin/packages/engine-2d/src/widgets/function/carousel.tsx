import type Konva from 'konva'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Group, Image as KonvaImage, Line, Rect, Shape, Text } from 'react-konva'

import { parsePaint } from '../../GradientColorPicker'
import {
  normalizeCarouselItemStyle,
  normalizeCarouselLabelStyle,
  parseCarouselFont,
} from '../../carouselItemStyle'
import { normalizeVBoxSpacing } from '../../vBoxStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

const DEFAULT_SLIDES = ['page1', 'page2', 'page3']
const DEFAULT_ITEM_BG = 'rgba(201,219,255,0.05)'
const DEFAULT_LABEL_COLOR = 'rgb(115,255,253)'
const DEFAULT_NAV_COLOR = 'rgb(101,129,163)'
const DEFAULT_HOVER_BG = 'linear-gradient(228deg, rgba(84,204,255,0.66) 0%, rgba(66,98,255,0.66) 100%)'
const DEFAULT_ACTIVE_BG = 'linear-gradient(228deg, rgb(84,204,255) 0%, rgb(66,98,255) 100%)'
const DEFAULT_DISABLED_COLOR = 'rgb(84,85,99)'

interface FontParts {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

function isImageUrl(value: string): boolean {
  return /^(https?:|data:image\/|blob:|\.{0,2}\/)/i.test(value.trim())
}

function useHtmlImage(src?: string): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    if (!src) {
      setImg(null)
      return
    }
    let alive = true
    const el = new window.Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => alive && setImg(el)
    el.onerror = () => alive && setImg(null)
    el.src = src
    return () => {
      alive = false
    }
  }, [src])
  return img && img.naturalWidth > 0 ? img : null
}

function CarouselSlideMedia({ src, w, h }: { src: string; w: number; h: number }) {
  const img = useHtmlImage(isImageUrl(src) ? src : undefined)
  if (!img) return null
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight)
  const dw = img.naturalWidth * scale
  const dh = img.naturalHeight * scale
  return <KonvaImage image={img} x={(w - dw) / 2} y={(h - dh) / 2} width={dw} height={dh} listening={false} />
}

function parseFontString(raw: string | undefined, fallbackSize = 20): FontParts {
  const value = (raw ?? '').trim() || `${fallbackSize}px sans-serif, Arial`
  const tokens = value.split(/\s+/)
  let fontSize = fallbackSize
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  let familyStart = -1
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i] ?? ''
    const sizeMatch = /^(\d+(?:\.\d+)?)px(?:\/.*)?$/i.exec(token)
    if (sizeMatch) {
      fontSize = Number(sizeMatch[1]) || fallbackSize
      familyStart = i + 1
      break
    }
    if (token.toLowerCase() === 'italic' || token.toLowerCase() === 'oblique') fontStyle = 'italic'
    else if (/^(bold|normal|[1-9]00)$/i.test(token)) {
      const w = token.toLowerCase()
      if (w === 'bold' || Number(w) >= 600) fontWeight = 'bold'
    }
  }
  const fontFamily =
    familyStart >= 0 && familyStart < tokens.length ? tokens.slice(familyStart).join(' ') : 'sans-serif, Arial'
  return { fontSize: Math.max(6, fontSize), fontFamily, fontWeight, fontStyle }
}

function konvaFontStyle(font: Pick<FontParts, 'fontWeight' | 'fontStyle'>): string {
  const parts = [font.fontStyle === 'italic' ? 'italic' : '', font.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean)
  return parts.join(' ') || 'normal'
}

function paintFirstColor(value: string | undefined, fallback: string): string {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  const first = paint.stops[0]?.color?.trim()
  return first || fallback
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value))
}

function formatTooltipTemplate(raw: string, label: string): string {
  return raw
    .replace(/\$\{\s*(?:value|label|data|0)?\s*\}/g, label)
    .replace(/\{\{\s*(?:value|label|data|0)?\s*\}\}/g, label)
    .replace(/#?\{\s*(?:value|label|data|0)?\s*\}/g, label)
    .replace(/%[sd]/g, label)
}

function resolveTooltipText(formatter: string | undefined, slide: string, index: number): string {
  const code = (formatter ?? '').trim()
  if (!code) return slide
  const params = { value: slide, label: slide, data: slide, index }
  const coerce = (value: unknown) =>
    value === null || value === undefined ? slide : formatTooltipTemplate(String(value), slide)
  if (/\breturn\b|=>|^\s*function\b/.test(code)) {
    try {
      const fn = new Function('data', 'index', 'value', 't', code)
      return coerce(fn(slide, index, slide, params))
    } catch {
      // fall through to expression/template handling
    }
  }
  try {
    const fn = new Function('data', 'index', 'value', 't', `return (${code})`)
    return coerce(fn(slide, index, slide, params))
  } catch {
    return formatTooltipTemplate(code, slide)
  }
}

function CarouselArrowIcon({
  src,
  width,
  height,
  color,
  vertical,
  direction,
}: {
  src: string
  width: number
  height: number
  color: string
  vertical: boolean
  direction: 'prev' | 'next'
}) {
  const image = useHtmlImage(isImageUrl(src) ? src : undefined)
  if (image) {
    return (
      <KonvaImage
        image={image}
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        listening={false}
      />
    )
  }
  const halfW = width / 2
  const halfH = height / 2
  const rotation = vertical ? (direction === 'prev' ? -90 : 90) : direction === 'prev' ? 180 : 0
  return (
    <Line
      points={[-halfW * 0.4, -halfH * 0.7, halfW * 0.35, 0, -halfW * 0.4, halfH * 0.7]}
      rotation={rotation}
      stroke={color}
      strokeWidth={Math.max(1.5, Math.min(width, height) * 0.15)}
      lineCap="round"
      lineJoin="round"
      listening={false}
    />
  )
}

function CarouselPaginationIcon({
  src,
  width,
  height,
  color,
  radius,
}: {
  src: string
  width: number
  height: number
  color: string
  radius: number
}) {
  const image = useHtmlImage(isImageUrl(src) ? src : undefined)
  if (image) {
    return (
      <KonvaImage
        image={image}
        x={-width / 2}
        y={-height / 2}
        width={width}
        height={height}
        listening={false}
      />
    )
  }
  return (
    <Rect
      x={-width / 2}
      y={-height / 2}
      width={width}
      height={height}
      cornerRadius={radius}
      fill={paintFirstColor(color, 'rgba(184,203,255,0.22)')}
      listening={false}
    />
  )
}

function CarouselCanvas(ctx: WidgetCanvasContext) {
  const { node, w, h, mode, commonProps, updateNode, onNodeEvent, canvasScale = 1 } = ctx
  const wc = node.widgetConfig ?? {}
  const slides = useMemo(() => {
    const rawItems = (wc.items ?? []).filter((s) => typeof s === 'string' && s.trim().length > 0)
    return rawItems.length > 0 ? rawItems : DEFAULT_SLIDES
  }, [wc.items])
  const frameImages = Array.isArray(wc.frameImages) ? wc.frameImages : []
  const itemStyles = Array.isArray(wc.carouselItemStyles) ? wc.carouselItemStyles : []
  const itemLabelStyles = Array.isArray(wc.carouselItemLabelStyles) ? wc.carouselItemLabelStyles : []
  const itemFallbackImage = typeof wc.carouselItemBackImage === 'string' ? wc.carouselItemBackImage : ''

  const requestedActive = Math.max(
    0,
    slides.findIndex((s) => s === node.selectedOption),
  )
  const [activeIdx, setActiveIdx] = useState(requestedActive)
  const [cursor, setCursor] = useState(requestedActive)
  const cursorRef = useRef(requestedActive)
  const [hoveredItem, setHoveredItem] = useState<number | null>(null)
  const [hoverNav, setHoverNav] = useState<'prev' | 'next' | null>(null)
  const [pressedNav, setPressedNav] = useState<'prev' | 'next' | null>(null)
  const [inside, setInside] = useState(false)
  const [dragDelta, setDragDelta] = useState(0)
  const dragMovedRef = useRef(false)

  useEffect(() => {
    setActiveIdx(requestedActive)
  }, [requestedActive, slides.length])

  useEffect(() => {
    cursorRef.current = cursor
  }, [cursor])

  const loop = Boolean(wc.loop)
  const freeMode = Boolean(wc.freeMode)
  const draggable = wc.draggable !== false
  const vertical = Boolean(wc.vertical)
  const fadeOut = Boolean(wc.fadeOut)
  const fadeOutMaskColor = wc.fadeOutMaskColor || 'rgba(255,255,255,0.5)'
  const blurColor = wc.blurColor || ''
  const gap = Math.max(0, Number(wc.gap ?? 100) || 0)
  const padding = normalizeVBoxSpacing(wc.padding ?? 30)
  const contentX = padding[3]
  const contentY = padding[0]
  const contentW = Math.max(0, w - padding[1] - padding[3])
  const contentH = Math.max(0, h - padding[0] - padding[2])

  const itemW = Math.max(1, Number(wc.carouselItemWidth ?? 400) || 400)
  const itemH = Math.max(1, Number(wc.carouselItemHeight ?? 300) || 300)
  const step = Math.max(1, (vertical ? itemH : itemW) + gap)
  const visualCursor = cursor - dragDelta / step
  const itemOpacity = clamp(Number(wc.carouselItemOpacity ?? 1), 0, 1)
  const selectOpacity = clamp(Number(wc.carouselSelectPagOpacity ?? 1), 0, 1)
  const itemBg = wc.carouselItemBackground || DEFAULT_ITEM_BG

  const effectType = wc.effectType ?? 'slide'
  const effectScaleMin = Math.max(0.05, Number(wc.effectScaleMin ?? 0.7) || 0.7)
  const effectEqualScale = Boolean(wc.effectEqualScale)
  const effectOffsetMax = Number(wc.effectOffsetMax ?? 70) || 0
  const effectRotateMax = Number(wc.effectRotateMax ?? 90) || 0

  const labelVisible = wc.labelVisible !== false
  const labelColorSource = node.textColor || DEFAULT_LABEL_COLOR
  const labelFont: FontParts = {
    fontSize: Math.max(6, Number(node.fontSize ?? 30) || 30),
    fontFamily: node.fontFamily || 'sans-serif, Arial',
    fontWeight: node.fontWeight === 'bold' ? 'bold' : 'normal',
    fontStyle: node.fontStyle === 'italic' ? 'italic' : 'normal',
  }
  const labelOffsetX = Number(wc.carouselLabelOffsetX ?? 0) || 0
  const labelOffsetY = Number(wc.carouselLabelOffsetY ?? 0) || 0

  const paginationVisible = Boolean(wc.paginationVisible)
  const paginationOffset = Math.max(0, Number(wc.paginationOffset ?? 15) || 0)
  const paginationIsIcon = wc.paginationIsIcon !== false
  const paginationIcon = typeof wc.paginationIcon === 'string' ? wc.paginationIcon : ''
  const paginationIconW = Math.max(2, Number(wc.paginationIconWidth ?? 8) || 8)
  const paginationIconH = Math.max(2, Number(wc.paginationIconHeight ?? 8) || 8)
  const paginationIconGap = Math.max(0, Number(wc.paginationIconGap ?? 15) || 0)
  const paginationIconCorner = Math.max(0, Number(wc.paginationIconCornerRadius ?? 6) || 0)
  const paginationIconColor = wc.paginationIconColor || 'rgba(184,203,255,0.22)'
  const legacyFontSize = Number(wc.paginationCurrentFontSize ?? 20) || 20
  const paginationCurrentFont = parseFontString(
    wc.paginationCurrentPageLabelFont || `${legacyFontSize}px sans-serif, Arial`,
    legacyFontSize,
  )
  const paginationTotalFont = parseFontString(
    wc.paginationTotalPageLabelFont || `${legacyFontSize}px sans-serif, Arial`,
    legacyFontSize,
  )
  const paginationSplitFont = parseFontString(
    wc.paginationSplitLabelFont || `${legacyFontSize}px sans-serif, Arial`,
    legacyFontSize,
  )
  const paginationCurrentColor = wc.paginationCurrentColor || 'rgb(0,186,255)'
  const paginationTotalColor = wc.paginationTotalColor || 'rgb(0,186,255)'
  const paginationSplitColor = wc.paginationSplitColor || 'rgb(0,186,255)'
  const selectPagW = Math.max(2, Number(wc.carouselSelectPagWidth ?? 12) || 12)
  const selectPagH = Math.max(2, Number(wc.carouselSelectPagHeight ?? 12) || 12)
  const selectPagIcon = typeof wc.carouselSelectPagIcon === 'string' ? wc.carouselSelectPagIcon : ''
  const selectPagColor = wc.carouselSelectPagColor || 'rgb(64,159,255)'

  const navigationVisible = wc.navigationVisible !== false
  const navigationAutoHide = Boolean(wc.navigationAutoHide)
  const navigationCorner = Math.max(0, Number(wc.navigationIconBackCornerRadius ?? 16) || 0)
  const navigationIconW = Math.max(1, Number(wc.navigationIconWidth ?? 32) || 32)
  const navigationIconH = Math.max(1, Number(wc.navigationIconHeight ?? 32) || 32)
  const navigationOffset = Math.max(0, Number(wc.navigationIconOffset ?? 5) || 0)
  const navigationDefaultIconW = Math.max(1, Number(wc.navigationDefaultIconWidth ?? 16) || 16)
  const navigationDefaultIconH = Math.max(1, Number(wc.navigationDefaultIconHeight ?? 16) || 16)
  const navigationDefaultIconColor = wc.navigationDefaultIconColor || DEFAULT_NAV_COLOR
  const navigationPreIcon = typeof wc.navigationPreIcon === 'string' ? wc.navigationPreIcon : ''
  const navigationNextIcon = typeof wc.navigationNextIcon === 'string' ? wc.navigationNextIcon : ''
  const navigationIconBackground = wc.navigationIconBackground || ''
  const hoverCursor = wc.carouselHoverCursor || 'pointer'
  const hoverNavBg = wc.carouselHoverNavBg || DEFAULT_HOVER_BG
  const hoverNavColor = wc.carouselHoverNavColor || 'rgba(196,218,255,0.82)'
  const hoverPreIcon = typeof wc.carouselHoverNavPreIcon === 'string' ? wc.carouselHoverNavPreIcon : ''
  const hoverNextIcon = typeof wc.carouselHoverNavNextIcon === 'string' ? wc.carouselHoverNavNextIcon : ''
  const activeNavBg = wc.carouselActiveNavBg || DEFAULT_ACTIVE_BG
  const activeNavColor = wc.carouselActiveNavColor || 'rgb(255,255,255)'
  const activePreIcon = typeof wc.carouselActiveNavPreIcon === 'string' ? wc.carouselActiveNavPreIcon : ''
  const activeNextIcon = typeof wc.carouselActiveNavNextIcon === 'string' ? wc.carouselActiveNavNextIcon : ''
  const disabledCursor = wc.carouselDisabledCursor || 'not-allowed'
  const disabledNavBg = wc.carouselDisabledNavBg || ''
  const disabledNavColor = wc.carouselDisabledNavColor || DEFAULT_DISABLED_COLOR
  const disabledPreIcon = typeof wc.carouselDisabledNavPreIcon === 'string' ? wc.carouselDisabledNavPreIcon : ''
  const disabledNextIcon = typeof wc.carouselDisabledNavNextIcon === 'string' ? wc.carouselDisabledNavNextIcon : ''

  const autoSlide = Boolean(wc.autoSlide)
  const autoSlideTimeGap = Math.max(100, Number(wc.autoSlideTimeGap ?? wc.autoSlideGap ?? 2000) || 2000)
  const slideTime = Math.max(0, Number(wc.slideTime ?? 360) || 0)
  const toolTipEnabled = Boolean(wc.toolTipEnabled)

  useEffect(() => {
    const from = cursorRef.current
    if (mode !== 'preview' || slideTime <= 0 || from === activeIdx) {
      setCursor(activeIdx)
      return
    }
    let raf = 0
    const startedAt = performance.now()
    const tick = (now: number) => {
      const raw = Math.min(1, (now - startedAt) / slideTime)
      const eased = raw * raw * (3 - 2 * raw)
      setCursor(from + (activeIdx - from) * eased)
      if (raw < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [activeIdx, slideTime, mode])

  useEffect(() => {
    if (!autoSlide || mode !== 'preview' || slides.length <= 1) return
    const timer = window.setInterval(() => {
      const next = activeIdx + 1
      if (next >= slides.length) {
        if (!loop) return
        setActiveIdx(0)
        updateNode?.({ selectedOption: slides[0] ?? '' })
      } else {
        setActiveIdx(next)
        updateNode?.({ selectedOption: slides[next] ?? '' })
      }
    }, autoSlideTimeGap)
    return () => window.clearInterval(timer)
  }, [activeIdx, autoSlide, autoSlideTimeGap, loop, mode, slides, updateNode])

  const fireCarouselEvent = (type: string, index: number, extra: Record<string, unknown> = {}) => {
    if (mode !== 'preview') return
    if (type === 'clickData' || type === 'clickNavigation' || type === 'clickPagination') {
      onNodeEvent?.(node.id, 'click')
    }
    const code = (wc.carouselEventHandler ?? '').trim()
    if (!code) return
    const label = slides[index] ?? ''
    const data = {
      name: label,
      label,
      displayName: label,
      backImage: frameImages[index] ?? itemFallbackImage,
    }
    try {
      const runner = new Function('event', 'data', 'view', code)
      runner(
        { type, data, index, ...extra },
        data,
        { width: w, height: h, id: node.id, name: node.name, type: node.type, index, active: index === activeIdx },
      )
    } catch (error) {
      console.warn('[carousel] event handler failed:', error)
    }
  }

  const goToSlide = (index: number) => {
    if (slides.length === 0) return
    let next = index
    if (loop) next = ((index % slides.length) + slides.length) % slides.length
    else next = clamp(index, 0, slides.length - 1)
    if (next !== activeIdx) {
      setActiveIdx(next)
      updateNode?.({ selectedOption: slides[next] ?? '' })
    }
  }

  const hasPrev = loop || activeIdx > 0
  const hasNext = loop || activeIdx < slides.length - 1
  const navVisible = navigationVisible && (!navigationAutoHide || inside || hoveredItem !== null || hoverNav !== null)

  const setStageCursor = (e: Konva.KonvaEventObject<MouseEvent>, cursorValue: string) => {
    if (mode !== 'preview') return
    const container = e.target.getStage()?.container()
    if (container) container.style.cursor = cursorValue || 'default'
  }

  const startDrag = (e: Konva.KonvaEventObject<MouseEvent>) => {
    if (mode !== 'preview' || !draggable || slides.length <= 1 || e.evt.button !== 0) return
    dragMovedRef.current = false
    const startX = e.evt.clientX
    const startY = e.evt.clientY
    const startCursor = activeIdx
    const scale = Math.max(0.05, canvasScale || 1)
    let latestDelta = 0
    let moved = false
    const maxExtra = freeMode ? Math.max(0, Number(wc.unLoopOverRange ?? 0) || 0) : 0
    const minRaw = loop ? -Infinity : -(slides.length - 1 - activeIdx) * step - maxExtra
    const maxRaw = loop ? Infinity : activeIdx * step + maxExtra
    const onMove = (ev: MouseEvent) => {
      const raw = (vertical ? ev.clientY - startY : ev.clientX - startX) / scale
      if (Math.abs(raw) > 4) moved = true
      latestDelta = clamp(raw, minRaw, maxRaw)
      setDragDelta(latestDelta)
    }
    const onUp = () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      setDragDelta(0)
      dragMovedRef.current = moved
      if (!moved) return
      const shift = -latestDelta / step
      let target = startCursor + Math.round(shift)
      if (loop) target = ((target % slides.length) + slides.length) % slides.length
      else target = clamp(target, 0, slides.length - 1)
      goToSlide(target)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }

  const itemNodes: ReactNode[] = slides.map((slide, index) => {
    let rel = index - visualCursor
    if (loop && slides.length > 1) {
      while (rel > slides.length / 2) rel -= slides.length
      while (rel < -slides.length / 2) rel += slides.length
    }
    const mainCenter = vertical ? contentY + contentH / 2 : contentX + contentW / 2
    const crossCenter = vertical ? contentX + contentW / 2 : contentY + contentH / 2
    const mainPos = mainCenter + rel * step
    let cx = vertical ? crossCenter : mainPos
    let cy = vertical ? mainPos : crossCenter
    let scaleValue = 1
    let shiftX = 0
    let shiftY = 0
    let rotation = 0
    const absRel = Math.min(1, Math.abs(rel))
    if (effectType === 'scale') {
      const mainSize = Math.max(1, vertical ? contentH : contentW)
      const itemMainSize = vertical ? itemH : itemW
      let distance = Math.abs(rel * step)
      if (effectEqualScale) {
        distance = Math.min(distance, itemMainSize + gap)
      }
      const ratio = clamp(distance / (mainSize / 2), 0, 1)
      scaleValue = effectScaleMin + Math.max(0, 1 - ratio) * (1 - effectScaleMin)
    } else if (effectType === 'offsetA' || effectType === 'offsetD') {
      const offset = (effectType === 'offsetA' ? effectOffsetMax : -effectOffsetMax) * absRel
      if (vertical) shiftX = offset
      else shiftY = offset
    } else if (effectType === 'rotate') {
      rotation = (rel < 0 ? -1 : 1) * absRel * effectRotateMax
    }
    cx += shiftX
    cy += shiftY
    const isActive = index === activeIdx
    const customItemStyle = normalizeCarouselItemStyle(itemStyles[index])
    const customLabelStyle = normalizeCarouselLabelStyle(itemLabelStyles[index])
    const drawW = Math.max(1, Number(customItemStyle.width ?? itemW) || itemW)
    const drawH = Math.max(1, Number(customItemStyle.height ?? itemH) || itemH)
    const backgroundImage = customItemStyle.backImage || ''
    const image = frameImages[index] || itemFallbackImage
    const opacity = clamp(Number(customItemStyle.opacity ?? (isActive ? selectOpacity : itemOpacity)), 0, 1)
    const listen = mode === 'preview'
    const drawCode = (customItemStyle.draw ?? wc.carouselItemDraw ?? '').trim()
    const itemBgProps = paintToKonvaProps(
      customItemStyle.background ?? itemBg,
      -drawW / 2,
      -drawH / 2,
      drawW,
      drawH,
      DEFAULT_ITEM_BG,
    )
    const itemLabelVisible = customLabelStyle.visible ?? labelVisible
    const itemLabelColor = paintFirstColor(customLabelStyle.color ?? labelColorSource, DEFAULT_LABEL_COLOR)
    const itemLabelFont = customLabelStyle.font
      ? parseCarouselFont(customLabelStyle.font, labelFont.fontSize)
      : labelFont
    const itemLabelOffsetX = customLabelStyle.offsetX !== undefined ? Number(customLabelStyle.offsetX) || 0 : labelOffsetX
    const itemLabelOffsetY = customLabelStyle.offsetY !== undefined ? Number(customLabelStyle.offsetY) || 0 : labelOffsetY
    return (
      <Group
        key={`carousel-item-${index}`}
        x={cx}
        y={cy}
        rotation={rotation}
        scaleX={scaleValue}
        scaleY={scaleValue}
        opacity={opacity}
        listening={listen}
        onMouseEnter={(e) => {
          setHoveredItem(index)
          setInside(true)
          setStageCursor(e, hoverCursor)
        }}
        onMouseLeave={(e) => {
          setHoveredItem((prev) => (prev === index ? null : prev))
          setStageCursor(e, 'default')
        }}
        onMouseDown={startDrag}
        onClick={(e) => {
          if (dragMovedRef.current) return
          e.cancelBubble = true
          if (mode === 'preview') {
            if (!isActive) goToSlide(index)
            fireCarouselEvent('clickData', index)
          }
        }}
      >
        <Rect
          x={-drawW / 2}
          y={-drawH / 2}
          width={drawW}
          height={drawH}
          cornerRadius={2}
          {...itemBgProps}
          listening={false}
        />
        {backgroundImage ? (
          <Group x={-drawW / 2} y={-drawH / 2} listening={false}>
            <CarouselSlideMedia src={backgroundImage} w={drawW} h={drawH} />
          </Group>
        ) : null}
        {image ? (
          <Group x={-drawW / 2} y={-drawH / 2} listening={false}>
            <CarouselSlideMedia src={image} w={drawW} h={drawH} />
          </Group>
        ) : null}
        {itemLabelVisible && slide ? (
          <Text
            x={-drawW / 2 + itemLabelOffsetX}
            y={-drawH / 2 + itemLabelOffsetY}
            width={drawW}
            height={drawH}
            align="center"
            verticalAlign="middle"
            text={slide}
            fill={itemLabelColor}
            fontFamily={itemLabelFont.fontFamily}
            fontSize={itemLabelFont.fontSize}
            fontStyle={konvaFontStyle(itemLabelFont)}
            wrap="none"
            listening={false}
          />
        ) : null}
        {fadeOut && !isActive ? (
          <Rect
            x={-drawW / 2}
            y={-drawH / 2}
            width={drawW}
            height={drawH}
            cornerRadius={2}
            fill={fadeOutMaskColor}
            listening={false}
          />
        ) : null}
        {drawCode ? (
          <Shape
            x={-drawW / 2}
            y={-drawH / 2}
            listening={false}
            sceneFunc={(context) => {
              const rawCtx = (context as unknown as { _context?: CanvasRenderingContext2D })._context
              if (!rawCtx) return
              try {
                const runner = new Function('ctx', 'params', 'data', 'view', 'defaultDraw', drawCode)
                runner(
                  rawCtx,
                  {
                    rect: { x: 0, y: 0, width: drawW, height: drawH },
                    data: slide,
                    params: wc,
                    defaultDraw: () => undefined,
                  },
                  {
                    name: slide,
                    label: slide,
                    backImage: image,
                    backgroundImage,
                    itemStyle: customItemStyle,
                    labelStyle: customLabelStyle,
                  },
                  { width: w, height: h },
                  () => undefined,
                )
              } catch (error) {
                console.warn('[carousel] item draw failed:', error)
              }
            }}
          />
        ) : null}
      </Group>
    )
  })

  const paginationNodes: ReactNode[] = []
  if (paginationVisible) {
    if (paginationIsIcon) {
      const rowWidth = slides.reduce((sum, _, i) => sum + (i === activeIdx ? selectPagW : paginationIconW), 0) + Math.max(0, slides.length - 1) * paginationIconGap
      const columnHeight = slides.reduce((sum, _, i) => sum + (i === activeIdx ? selectPagH : paginationIconH), 0) + Math.max(0, slides.length - 1) * paginationIconGap
      let cursorPos = vertical
        ? contentY + (contentH - columnHeight) / 2
        : contentX + (contentW - rowWidth) / 2
      slides.forEach((_, index) => {
        const current = index === activeIdx
        const iw = current ? selectPagW : paginationIconW
        const ih = current ? selectPagH : paginationIconH
        const x = vertical ? contentX + contentW - paginationOffset - iw : cursorPos
        const y = vertical ? cursorPos : contentY + contentH - paginationOffset - ih
        cursorPos += (vertical ? ih : iw) + paginationIconGap
        paginationNodes.push(
          <Group
            key={`carousel-pagination-${index}`}
            x={x + iw / 2}
            y={y + ih / 2}
            listening={mode === 'preview'}
            onMouseDown={(e) => {
              e.cancelBubble = true
            }}
            onClick={(e) => {
              e.cancelBubble = true
              if (mode !== 'preview') return
              goToSlide(index)
              fireCarouselEvent('clickPagination', index)
            }}
            onMouseEnter={(e) => {
              setInside(true)
              setStageCursor(e, hoverCursor)
            }}
            onMouseLeave={(e) => setStageCursor(e, 'default')}
          >
            <CarouselPaginationIcon
              src={current ? selectPagIcon || paginationIcon : paginationIcon}
              width={iw}
              height={ih}
              color={current ? selectPagColor : paginationIconColor}
              radius={paginationIconCorner}
            />
          </Group>,
        )
      })
    } else {
      const currentText = String(activeIdx + 1)
      const totalText = String(slides.length)
      const textW = (text: string, font: FontParts) => Math.max(1, text.length * font.fontSize * 0.6)
      const currentW = textW(currentText, paginationCurrentFont)
      const splitW = textW('/', paginationSplitFont)
      const totalW = textW(totalText, paginationTotalFont)
      const rowWidth = currentW + splitW + totalW
      const rowHeight = Math.max(
        paginationCurrentFont.fontSize,
        paginationSplitFont.fontSize,
        paginationTotalFont.fontSize,
      )
      const startX = vertical
        ? contentX + contentW - paginationOffset - rowWidth
        : contentX + (contentW - rowWidth) / 2
      const startY = vertical
        ? contentY + (contentH - rowHeight) / 2
        : contentY + contentH - paginationOffset - rowHeight
      paginationNodes.push(
        <Group key="carousel-pagination-text" listening={false}>
          <Text
            x={startX}
            y={startY}
            width={currentW}
            height={rowHeight}
            align="center"
            verticalAlign="middle"
            text={currentText}
            fill={paintFirstColor(paginationCurrentColor, 'rgb(0,186,255)')}
            fontFamily={paginationCurrentFont.fontFamily}
            fontSize={paginationCurrentFont.fontSize}
            fontStyle={konvaFontStyle(paginationCurrentFont)}
          />
          <Text
            x={startX + currentW}
            y={startY}
            width={splitW}
            height={rowHeight}
            align="center"
            verticalAlign="middle"
            text="/"
            fill={paintFirstColor(paginationSplitColor, 'rgb(0,186,255)')}
            fontFamily={paginationSplitFont.fontFamily}
            fontSize={paginationSplitFont.fontSize}
            fontStyle={konvaFontStyle(paginationSplitFont)}
          />
          <Text
            x={startX + currentW + splitW}
            y={startY}
            width={totalW}
            height={rowHeight}
            align="center"
            verticalAlign="middle"
            text={totalText}
            fill={paintFirstColor(paginationTotalColor, 'rgb(0,186,255)')}
            fontFamily={paginationTotalFont.fontFamily}
            fontSize={paginationTotalFont.fontSize}
            fontStyle={konvaFontStyle(paginationTotalFont)}
          />
        </Group>,
      )
    }
  }

  const navNodes: ReactNode[] = []
  if (navVisible) {
    const prevX = vertical ? (w - navigationIconW) / 2 : navigationOffset
    const prevY = vertical ? navigationOffset : (h - navigationIconH) / 2
    const nextX = vertical ? prevX : w - navigationOffset - navigationIconW
    const nextY = vertical ? h - navigationOffset - navigationIconH : prevY
    ;(['prev', 'next'] as const).forEach((key) => {
      const disabled = key === 'prev' ? !hasPrev : !hasNext
      const isPressed = pressedNav === key && !disabled
      const isHovered = hoverNav === key && !disabled
      const backgroundColor = disabled ? disabledNavBg : isPressed ? activeNavBg : isHovered ? hoverNavBg : navigationIconBackground
      const iconColor = disabled
        ? disabledNavColor
        : isPressed
          ? activeNavColor
          : isHovered
            ? hoverNavColor
            : navigationDefaultIconColor
      const iconSrc = disabled
        ? key === 'prev'
          ? disabledPreIcon || navigationPreIcon
          : disabledNextIcon || navigationNextIcon
        : isPressed
          ? key === 'prev'
            ? activePreIcon || navigationPreIcon
            : activeNextIcon || navigationNextIcon
          : isHovered
            ? key === 'prev'
              ? hoverPreIcon || navigationPreIcon
              : hoverNextIcon || navigationNextIcon
            : key === 'prev'
              ? navigationPreIcon
              : navigationNextIcon
      const cursorValue = disabled ? disabledCursor : hoverCursor
      const x = key === 'prev' ? prevX : nextX
      const y = key === 'prev' ? prevY : nextY
      navNodes.push(
        <Group
          key={`carousel-nav-${key}`}
          x={x}
          y={y}
          listening={mode === 'preview'}
          onMouseEnter={(e) => {
            setHoverNav(key)
            setInside(true)
            setStageCursor(e, cursorValue)
          }}
          onMouseLeave={(e) => {
            setHoverNav((prev) => (prev === key ? null : prev))
            setPressedNav((prev) => (prev === key ? null : prev))
            setStageCursor(e, 'default')
          }}
          onMouseDown={(e) => {
            e.cancelBubble = true
            if (mode === 'preview' && !disabled) setPressedNav(key)
          }}
          onMouseUp={() => setPressedNav((prev) => (prev === key ? null : prev))}
          onClick={(e) => {
            e.cancelBubble = true
            if (mode !== 'preview' || disabled) return
            const nextIdx = key === 'prev' ? activeIdx - 1 : activeIdx + 1
            const target = loop
              ? ((nextIdx % slides.length) + slides.length) % slides.length
              : clamp(nextIdx, 0, slides.length - 1)
            goToSlide(target)
            fireCarouselEvent('clickNavigation', target, { direction: key })
          }}
        >
          {backgroundColor ? (
            <Rect
              width={navigationIconW}
              height={navigationIconH}
              cornerRadius={navigationCorner}
              {...paintToKonvaProps(backgroundColor, 0, 0, navigationIconW, navigationIconH, 'rgba(0,0,0,0)')}
              listening={false}
            />
          ) : null}
          <Group x={navigationIconW / 2} y={navigationIconH / 2} listening={false}>
            <CarouselArrowIcon
              src={iconSrc}
              width={navigationDefaultIconW}
              height={navigationDefaultIconH}
              color={paintFirstColor(iconColor, navigationDefaultIconColor)}
              vertical={vertical}
              direction={key}
            />
          </Group>
        </Group>,
      )
    })
  }

  let tooltipInfo: {
    x: number
    y: number
    width: number
    height: number
    text: string
    background: string
    color: string
    borderColor: string
    image: string
  } | null = null
  if (toolTipEnabled && hoveredItem !== null && mode === 'preview') {
    const index = hoveredItem
    const label = slides[index] ?? ''
    const data = {
      name: label,
      label,
      displayName: label,
      backImage: frameImages[index] ?? itemFallbackImage,
    }
    const info = { value: label, label, name: label, index, data }
    let text = resolveTooltipText(wc.toolTipFormatter, label, index)
    if ((wc.getToolTipFormatter ?? '').trim()) {
      try {
        const fn = new Function('info', 'data', 'view', wc.getToolTipFormatter ?? '')
        const result = fn(info, data, { width: w, height: h })
        if (result !== undefined && result !== null) text = formatTooltipTemplate(String(result), label)
      } catch {
        // ignore malformed formatter
      }
    }
    const tooltipParams = { toolTip: text, ...info, data }
    let size = { width: Math.max(60, Math.min(w - 16, text.length * 8 + 16)), height: 24 }
    if ((wc.getToolTipSize ?? '').trim()) {
      try {
        const fn = new Function('info', 'data', 'view', wc.getToolTipSize ?? '')
        const result = fn(tooltipParams, data, { width: w, height: h })
        if (result && typeof result === 'object') {
          const rec = result as { width?: unknown; height?: unknown }
          const width = Number(rec.width)
          const height = Number(rec.height)
          if (Number.isFinite(width) && width > 0) size.width = width
          if (Number.isFinite(height) && height > 0) size.height = height
        }
      } catch {
        // ignore malformed size function
      }
    }
    let background = 'rgba(15,23,42,0.92)'
    let color = '#cbd5e1'
    let borderColor = '#475569'
    if ((wc.getToolTipAttr ?? '').trim()) {
      try {
        const fn = new Function('info', 'data', 'view', wc.getToolTipAttr ?? '')
        const result = fn(tooltipParams, data, { width: w, height: h })
        if (result && typeof result === 'object') {
          const rec = result as {
            background?: unknown
            backgroundColor?: unknown
            color?: unknown
            textColor?: unknown
            borderColor?: unknown
          }
          const bg = rec.background ?? rec.backgroundColor
          const fg = rec.color ?? rec.textColor
          if (typeof bg === 'string' && bg) background = bg
          if (typeof fg === 'string' && fg) color = fg
          if (typeof rec.borderColor === 'string' && rec.borderColor) borderColor = rec.borderColor
        }
      } catch {
        // ignore malformed attr function
      }
    }
    tooltipInfo = {
      x: contentX + 8,
      y: contentY + 8,
      width: Math.max(24, size.width),
      height: Math.max(16, size.height),
      text,
      background,
      color,
      borderColor,
      image: wc.toolTipImage || '',
    }
  }

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        fill="transparent"
        onMouseEnter={() => setInside(true)}
        onMouseLeave={() => {
          setInside(false)
          setHoveredItem(null)
          setHoverNav(null)
          setPressedNav(null)
        }}
        onMouseDown={startDrag}
      />
      <Group
        clipFunc={(context) => {
          context.beginPath()
          context.rect(contentX, contentY, contentW, contentH)
        }}
      >
        {itemNodes}
        {blurColor ? (
          <Rect
            x={contentX}
            y={contentY}
            width={contentW}
            height={contentH}
            {...paintToKonvaProps(blurColor, contentX, contentY, contentW, contentH, 'rgba(0,0,0,0)')}
            listening={false}
          />
        ) : null}
      </Group>
      {paginationNodes}
      {navNodes}
      {tooltipInfo ? (
        <Group x={tooltipInfo.x} y={tooltipInfo.y} listening={false}>
          <Rect
            width={tooltipInfo.width}
            height={tooltipInfo.height}
            cornerRadius={4}
            fill={tooltipInfo.background}
            stroke={tooltipInfo.borderColor}
            strokeWidth={1}
          />
          {tooltipInfo.image ? (
            <Group x={12} y={tooltipInfo.height / 2} listening={false}>
              <CarouselPaginationIcon
                src={tooltipInfo.image}
                width={12}
                height={12}
                color={tooltipInfo.color}
                radius={2}
              />
            </Group>
          ) : null}
          <Text
            x={tooltipInfo.image ? 24 : 6}
            y={0}
            width={Math.max(16, tooltipInfo.width - (tooltipInfo.image ? 30 : 12))}
            height={tooltipInfo.height}
            verticalAlign="middle"
            text={tooltipInfo.text}
            fill={paintFirstColor(tooltipInfo.color, '#cbd5e1')}
            fontSize={Math.max(8, Math.min(14, tooltipInfo.height * 0.5))}
            wrap="none"
          />
        </Group>
      ) : null}
    </Group>
  )
}

export const carouselWidget: WidgetDefinition = {
  type: 'carousel',
  label: '轮播卡片',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 500, height: 350 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="5" y="5.5" width="18" height="12.5" rx="2" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3.2 10.2 1.8 11.75l1.4 1.55M24.8 10.2l1.4 1.55-1.4 1.55" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="10" cy="22" r="1.5" fill="currentColor" />
      <circle cx="14" cy="22" r="1.4" fill="currentColor" fillOpacity="0.35" />
      <circle cx="18" cy="22" r="1.4" fill="currentColor" fillOpacity="0.35" />
    </svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <CarouselCanvas {...ctx} />,
}
