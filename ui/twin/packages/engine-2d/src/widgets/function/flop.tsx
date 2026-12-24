import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Image as KonvaImage, Rect, Text } from 'react-konva'

import { parsePaint } from '../../GradientColorPicker'
import {
  FLOP_BACK_GRADIENT,
  flopTimeRefreshUnit,
  formatFlopTime,
  isFlopImageUrl,
  parseFlopFont,
  resolveFlopConfig,
} from '../../flopStyle'
import { paintToKonvaProps } from '../../weatherStyle'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

type FlopCanvasProps = Pick<WidgetCanvasContext, 'node' | 'w' | 'h' | 'commonProps'> &
  Partial<Pick<WidgetCanvasContext, 'mode' | 'effectiveFill' | 'effectiveStroke' | 'effectiveStrokeWidth' | 'shapeShadowProps'>>

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v))
}
function resolveSolidColor(value: unknown, fallback: string): string {
  const raw = typeof value === 'string' ? value : ''
  if (!raw.trim()) return fallback
  const paint = parsePaint(raw, fallback)
  if (paint.type === 'color') return paint.color.trim() || fallback
  return paint.stops[0]?.color.trim() || fallback
}
function normalizeGapList(value: unknown): number[] {
  const arr = Array.isArray(value) ? value : value === undefined || value === null ? [0] : [value]
  return arr.map((v) => Math.max(0, Number(v) || 0))
}
function normalizeRadiusList(value: unknown): [number, number, number, number] | number {
  if (Array.isArray(value)) {
    const nums = value.map((v) => Math.max(0, Number(v) || 0))
    if (nums.length === 1) return nums[0]!
    if (nums.length === 2) return [nums[0]!, nums[0]!, nums[1]!, nums[1]!]
    if (nums.length === 3) return [nums[0]!, nums[1]!, nums[2]!, nums[1]!]
    if (nums.length >= 4) return [nums[0]!, nums[1]!, nums[2]!, nums[3]!]
  }
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, value)
  return 6
}
function drawRoundedPath(ctx: any, width: number, height: number, radius: ReturnType<typeof normalizeRadiusList>) {
  const r = typeof radius === 'number' ? [radius, radius, radius, radius] as [number, number, number, number] : radius
  const [tl, tr, br, bl] = r.map((v) => Math.min(v, width / 2, height / 2)) as [number, number, number, number]
  ctx.beginPath()
  ctx.moveTo(tl, 0)
  ctx.lineTo(width - tr, 0)
  ctx.quadraticCurveTo(width, 0, width, tr)
  ctx.lineTo(width, height - br)
  ctx.quadraticCurveTo(width, height, width - br, height)
  ctx.lineTo(bl, height)
  ctx.quadraticCurveTo(0, height, 0, height - bl)
  ctx.lineTo(0, tl)
  ctx.quadraticCurveTo(0, 0, tl, 0)
  ctx.closePath()
}

function useFlopImage(src: string | undefined): HTMLImageElement | null {
  const [img, setImg] = useState<HTMLImageElement | null>(null)
  useEffect(() => {
    const raw = (src ?? '').trim()
    if (!raw || !isFlopImageUrl(raw)) {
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

type FlipAnimation = { from: string[]; to: string[]; startedAt: number }

function applyEasing(easing: string, t: number): number {
  const x = clamp(t, 0, 1)
  const name = (easing || '').toLowerCase()
  if (!name) return x
  if (name === 'easein') return x * x
  if (name === 'easeout') return 1 - (1 - x) * (1 - x)
  if (name === 'easeboth') return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2
  if (name === 'easeinstrong') return x * x * x * x
  if (name === 'easeoutstrong') return 1 - Math.pow(1 - x, 4)
  if (name === 'easebothstrong') return x < 0.5 ? 8 * x * x * x * x : 1 - Math.pow(-2 * x + 2, 4) / 2
  if (name === 'backin') return 2.70158 * x * x * x - 1.70158 * x * x
  if (name === 'backout') return 1 + 2.70158 * Math.pow(x - 1, 3) + 1.70158 * Math.pow(x - 1, 2)
  if (name === 'backboth') return x < 0.5
    ? (Math.pow(2 * x, 3) * 2.5949095 - Math.pow(2 * x, 2) * 1.5949095) / 2
    : (Math.pow(2 * x - 2, 3) * 2.5949095 + Math.pow(2 * x - 2, 2) * 1.5949095 + 2) / 2
  if (name === 'bounceout') {
    const n1 = 7.5625
    const d1 = 2.75
    if (x < 1 / d1) return n1 * x * x
    if (x < 2 / d1) {
      const v = x - 1.5 / d1
      return n1 * v * v + 0.75
    }
    if (x < 2.5 / d1) {
      const v = x - 2.25 / d1
      return n1 * v * v + 0.9375
    }
    const v = x - 2.625 / d1
    return n1 * v * v + 0.984375
  }
  if (name === 'bouncein') return 1 - applyEasing('bounceOut', 1 - x)
  if (name === 'bounceboth') return x < 0.5 ? (1 - applyEasing('bounceOut', 1 - 2 * x)) / 2 : (1 + applyEasing('bounceOut', 2 * x - 1)) / 2
  if (name.startsWith('elastic')) {
    const c4 = (2 * Math.PI) / 3
    if (name === 'elasticin') return x === 0 ? 0 : x === 1 ? 1 : -Math.pow(2, 10 * x - 10) * Math.sin((x * 10 - 10.75) * c4)
    if (name === 'elasticout') return x === 0 ? 0 : x === 1 ? 1 : Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * c4) + 1
    if (name === 'elasticboth') {
      if (x === 0 || x === 1) return x
      const c5 = (2 * Math.PI) / 4.5
      return x < 0.5
        ? -(Math.pow(2, 20 * x - 10) * Math.sin((20 * x - 11.125) * c5)) / 2
        : (Math.pow(2, -20 * x + 10) * Math.sin((20 * x - 11.125) * c5)) / 2 + 1
    }
  }
  return x
}

export function FlopCanvas({
  node,
  w,
  h,
  commonProps,
}: FlopCanvasProps) {
  const config = useMemo(() => resolveFlopConfig(node), [node.widgetConfig, node.value])
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    if (!config.timeMode) return
    const unit = flopTimeRefreshUnit(config.timeFormat)
    const period = unit === 'second' ? 200 : unit === 'minute' ? 1000 : unit === 'hour' ? 10000 : 60000
    setNow(new Date())
    const timer = window.setInterval(() => setNow(new Date()), period)
    return () => window.clearInterval(timer)
  }, [config.timeMode, config.timeFormat])

  let rawValue = config.timeMode ? formatFlopTime(now, config.timeFormat || 'HH:mm:ss') : config.content
  if (config.placeholderNum !== null && rawValue.length < config.placeholderNum) {
    rawValue = rawValue.padStart(config.placeholderNum, '0')
  }
  const chars = useMemo(() => rawValue.split('').reverse(), [rawValue])
  const charsKey = chars.join('\u0000')

  const prevCharsRef = useRef<string[]>(chars)
  const [flipAnim, setFlipAnim] = useState<FlipAnimation | null>(null)
  const [flipProgress, setFlipProgress] = useState(1)

  useEffect(() => {
    const prev = prevCharsRef.current
    const prevKey = prev.join('\u0000')
    if (prevKey === charsKey || config.transition.enabled === false || (config.transition.duration ?? 600) <= 0) {
      prevCharsRef.current = chars
      setFlipAnim(null)
      setFlipProgress(1)
      return
    }
    prevCharsRef.current = chars
    const duration = Math.max(1, config.transition.duration ?? 600)
    const frames = Math.max(0, config.transition.frames ?? 0)
    const startedAt = performance.now()
    setFlipAnim({ from: prev.slice(), to: chars.slice(), startedAt })
    setFlipProgress(0)
    let raf = 0
    const tick = () => {
      const raw = clamp((performance.now() - startedAt) / duration, 0, 1)
      const quantized = frames > 0 ? Math.min(1, Math.floor(raw * frames) / frames) : raw
      setFlipProgress(quantized)
      if (raw < 1) raf = window.requestAnimationFrame(tick)
      else {
        setFlipProgress(1)
        setFlipAnim(null)
      }
    }
    raf = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(raf)
  }, [charsKey, config.transition.enabled, config.transition.duration, config.transition.frames, config.transition.easing])

  const backImage = useFlopImage(config.backStyle.image)
  const tileW = Math.max(1, config.width)
  const tileH = Math.max(1, config.height)
  const gap = Math.max(0, config.gap)
  const g = chars.length
  const separator = config.separatorStyle
  const sepVisible = separator.visible && separator.separator !== undefined
  const sepGaps = normalizeGapList(separator.gap)
  const sepPositions = new Set<number>()
  if (sepVisible && sepGaps.length > 0 && sepGaps.every((v) => v > 0) && g > 1) {
    const reversed = chars
    const dotRev = separator.digitalMode ? reversed.indexOf('.') : -1
    const start = dotRev >= 0 ? dotRev + 1 : 0
    let cumulative = 0
    let idx = 0
    let guard = 0
    while (guard < 1000) {
      guard += 1
      cumulative += sepGaps[Math.min(idx, sepGaps.length - 1)] ?? 0
      const b = start + cumulative - 1
      if (b >= g - 1) break
      sepPositions.add(b)
      idx += 1
    }
  }
  const sepWidth = sepVisible && sepPositions.size > 0 ? Math.max(0, separator.width ?? 0) : 0
  const sepCount = sepPositions.size
  const totalWidth = g > 0 ? tileW * g + sepWidth * sepCount + (g + sepCount - 1) * gap : 0
  const startRightX = config.align === 'left'
    ? totalWidth - tileW
    : config.align === 'center'
      ? (w + totalWidth) / 2 - tileW
      : w - tileW
  const tileY = (h - tileH) / 2

  const labelFont = parseFlopFont(config.labelStyle.font)
  const labelColor = resolveSolidColor(config.labelStyle.color, '#ffffff')
  const hasLabelShadow = Boolean(str(config.labelStyle.shadowColor)) && (config.labelStyle.shadowBlur ?? 0) > 0
  const labelShadowColor = resolveSolidColor(config.labelStyle.shadowColor, 'rgba(0,0,0,0)')
  const backRadius = normalizeRadiusList(config.backStyle.cornerRadius)
  const backFillProps = paintToKonvaProps(config.backStyle.color || FLOP_BACK_GRADIENT, 0, 0, tileW, tileH, FLOP_BACK_GRADIENT)
  const backShadowColor = resolveSolidColor(config.backStyle.shadowColor, 'rgba(0,0,0,0)')
  const hasBackShadow = (config.backStyle.shadowBlur ?? 0) > 0 && Boolean(str(config.backStyle.shadowColor))
  const splitColor = resolveSolidColor(config.splitLineStyle.color, '#4C94CB')
  const splitW = Math.max(0, config.splitLineStyle.width ?? 1)
  const sepFont = parseFlopFont(separator.font)
  const sepColor = separator.color ? resolveSolidColor(separator.color, '#ffffff') : ''

  const easingProgress = applyEasing(config.transition.easing ?? '', flipProgress)

  let cursorX = startRightX
  const tiles: Array<{ key: string; x: number; char: string; fromChar?: string; animated: boolean }> = []
  const separators: Array<{ key: string; x: number; char: string }> = []
  for (let i = 0; i < g; i += 1) {
    const tileX = cursorX
    const toChar = chars[i] ?? ''
    const fromChar = flipAnim?.from[i]
    const animated = Boolean(flipAnim && fromChar !== undefined && fromChar !== toChar)
    tiles.push({
      key: `tile-${i}`,
      x: tileX,
      char: animated && easingProgress < 0.5 ? fromChar! : toChar,
      fromChar,
      animated,
    })
    cursorX -= gap
    if (i !== g - 1 && sepPositions.has(i)) {
      const sepX = cursorX - sepWidth
      if (sepPositions.has(i)) {
        separators.push({ key: `sep-${i}`, x: sepX, char: separator.separator ?? ',' })
      }
      cursorX -= sepWidth + gap
    }
    cursorX -= tileW
  }

  return (
    <Group {...commonProps}>
      <Rect width={w} height={h} fill="transparent" listening />
      <Group clipX={0} clipY={0} clipWidth={w} clipHeight={h}>
        {tiles.map((tile) => {
          const scaleY = tile.animated ? Math.max(0.02, Math.abs(1 - easingProgress * 2)) : 1
          const textGroupY = tile.animated ? tileY + tileH / 2 - (tileH / 2) * scaleY : tileY
          return (
            <Group key={tile.key} x={tile.x} y={tileY} width={tileW} height={tileH}>
              {backImage ? (
                <>
                  {hasBackShadow ? (
                    <Rect
                      width={tileW}
                      height={tileH}
                      cornerRadius={backRadius}
                      fill="rgba(0,0,0,0.001)"
                      shadowColor={backShadowColor}
                      shadowBlur={config.backStyle.shadowBlur ?? 0}
                      shadowOffsetX={config.backStyle.shadowOffsetX ?? 0}
                      shadowOffsetY={config.backStyle.shadowOffsetY ?? 0}
                      listening={false}
                    />
                  ) : null}
                  <Group clipFunc={(ctx: any) => drawRoundedPath(ctx, tileW, tileH, backRadius)} listening={false}>
                    <KonvaImage image={backImage} x={0} y={0} width={tileW} height={tileH} listening={false} />
                  </Group>
                </>
              ) : (
                <Rect
                  width={tileW}
                  height={tileH}
                  cornerRadius={backRadius}
                  {...backFillProps}
                  stroke={(config.backStyle.borderWidth ?? 0) > 0 ? resolveSolidColor(config.backStyle.borderColor, '#ffffff') : undefined}
                  strokeWidth={config.backStyle.borderWidth ?? 0}
                  shadowColor={hasBackShadow ? backShadowColor : undefined}
                  shadowBlur={hasBackShadow ? (config.backStyle.shadowBlur ?? 0) : 0}
                  shadowOffsetX={config.backStyle.shadowOffsetX ?? 0}
                  shadowOffsetY={config.backStyle.shadowOffsetY ?? 0}
                  listening={false}
                />
              )}
              {backImage && (config.backStyle.borderWidth ?? 0) > 0 ? (
                <Rect
                  width={tileW}
                  height={tileH}
                  cornerRadius={backRadius}
                  stroke={resolveSolidColor(config.backStyle.borderColor, '#ffffff')}
                  strokeWidth={config.backStyle.borderWidth ?? 0}
                  listening={false}
                />
              ) : null}
              {splitW > 0 && config.splitLineStyle.color ? (
                <Rect
                  x={0.5}
                  y={(tileH - splitW) / 2}
                  width={Math.max(0, tileW - 1)}
                  height={splitW}
                  fill={splitColor}
                  listening={false}
                />
              ) : null}
              <Group y={textGroupY - tileY} scaleY={tile.animated ? scaleY : 1}>
                <Text
                  x={0}
                  y={0}
                  width={tileW}
                  height={tileH}
                  align="center"
                  verticalAlign="middle"
                  text={tile.char}
                  fill={labelColor}
                  fontFamily={labelFont.fontFamily}
                  fontSize={labelFont.fontSize}
                  fontStyle={labelFont.konvaFontStyle}
                  shadowColor={hasLabelShadow ? labelShadowColor : undefined}
                  shadowBlur={hasLabelShadow ? (config.labelStyle.shadowBlur ?? 0) : 0}
                  shadowOffsetX={config.labelStyle.shadowOffsetX ?? 3}
                  shadowOffsetY={config.labelStyle.shadowOffsetY ?? 3}
                  listening={false}
                />
              </Group>
            </Group>
          )
        })}
        {separators.map((sep) => (
          <Text
            key={sep.key}
            x={sep.x}
            y={tileY}
            width={sepWidth}
            height={tileH}
            align="center"
            verticalAlign="middle"
            text={sep.char}
            fill={sepColor || 'rgba(0,0,0,0)'}
            fontFamily={sepFont.fontFamily}
            fontSize={sepFont.fontSize}
            fontStyle={sepFont.konvaFontStyle}
            listening={false}
          />
        ))}
      </Group>
    </Group>
  )
}

function str(value: unknown): string {
  return typeof value === 'string' ? value : ''
}

export const flopWidget: WidgetDefinition = {
  type: 'flop',
  label: '数字翻牌器',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 84, height: 114 },
  dataEditorKind: 'scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><rect x="3" y="7" width="6.5" height="14" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /><rect x="10.8" y="7" width="6.5" height="14" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /><rect x="18.5" y="7" width="6.5" height="14" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /></svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: (ctx) => <FlopCanvas {...ctx} />,
}
