import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'

export interface GradientPaintStop {
  id: string
  color: string
  position: number
}

export type GradientPaint =
  | { type: 'color'; color: string }
  | { type: 'linear'; angle: number; stops: GradientPaintStop[] }
  | { type: 'radial'; cx: number; cy: number; stops: GradientPaintStop[] }

export interface RgbaColor {
  r: number
  g: number
  b: number
  a: number
}

let stopIdCounter = 0

function nextStopId() {
  stopIdCounter += 1
  return `gp-stop-${stopIdCounter}`
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

const NAMED_COLORS: Record<string, string> = {
  transparent: 'rgba(0,0,0,0)',
  white: '#ffffff',
  black: '#000000',
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  yellow: '#ffff00',
  cyan: '#00ffff',
  magenta: '#ff00ff',
  gray: '#808080',
  grey: '#808080',
  orange: '#ffa500',
  purple: '#800080',
}

function parseChannel(value: string, max: number): number {
  const raw = value.trim()
  if (raw.endsWith('%')) return clamp(Math.round((Number(raw.slice(0, -1)) / 100) * max), 0, max)
  return clamp(Math.round(Number(raw)), 0, max)
}

function parseAlpha(value: string): number {
  const raw = value.trim()
  const num = Number(raw.endsWith('%') ? raw.slice(0, -1) : raw)
  if (!Number.isFinite(num)) return 1
  return clamp(raw.endsWith('%') ? num / 100 : num, 0, 1)
}

function hueToRgb(p: number, q: number, t: number): number {
  let tt = t
  if (tt < 0) tt += 1
  if (tt > 1) tt -= 1
  if (tt < 1 / 6) return p + (q - p) * 6 * tt
  if (tt < 1 / 2) return q
  if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
  return p
}

function parseHsl(raw: string): RgbaColor | null {
  const m = /^hsla?\(\s*([\d.]+)(?:deg)?\s*[,\s]\s*([\d.]+)%\s*[,\s]\s*([\d.]+)%(?:\s*[,\/]\s*([\d.]+%?))?\s*\)$/i.exec(
    raw,
  )
  if (!m) return null
  const h = (((Number(m[1]) % 360) + 360) % 360) / 360
  const s = clamp(Number(m[2]) / 100, 0, 1)
  const l = clamp(Number(m[3]) / 100, 0, 1)
  const a = m[4] ? parseAlpha(m[4]) : 1
  if (s === 0) {
    const v = Math.round(l * 255)
    return { r: v, g: v, b: v, a }
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  return {
    r: Math.round(hueToRgb(p, q, h + 1 / 3) * 255),
    g: Math.round(hueToRgb(p, q, h) * 255),
    b: Math.round(hueToRgb(p, q, h - 1 / 3) * 255),
    a,
  }
}

export function parseColorToRgba(value: string | undefined, fallback: string = '#38bdf8'): RgbaColor {
  const raw = (value ?? '').trim()
  if (!raw) return parseColorToRgba(fallback, '#38bdf8')
  const lower = raw.toLowerCase()
  if (NAMED_COLORS[lower]) {
    if (lower === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }
    return parseColorToRgba(NAMED_COLORS[lower], fallback)
  }
  const hexRaw = raw.replace(/^#/, '')
  if (/^[0-9a-f]{3,8}$/i.test(hexRaw) && [3, 4, 6, 8].includes(hexRaw.length)) {
    if (hexRaw.length === 3 || hexRaw.length === 4) {
      const r = parseInt(hexRaw[0]! + hexRaw[0]!, 16)
      const g = parseInt(hexRaw[1]! + hexRaw[1]!, 16)
      const b = parseInt(hexRaw[2]! + hexRaw[2]!, 16)
      const a = hexRaw.length === 4 ? parseInt(hexRaw[3]! + hexRaw[3]!, 16) / 255 : 1
      return { r, g, b, a }
    }
    const r = parseInt(hexRaw.slice(0, 2), 16)
    const g = parseInt(hexRaw.slice(2, 4), 16)
    const b = parseInt(hexRaw.slice(4, 6), 16)
    const a = hexRaw.length === 8 ? parseInt(hexRaw.slice(6, 8), 16) / 255 : 1
    return { r, g, b, a }
  }
  const rgb = /^rgba?\(\s*([^)]+)\)$/i.exec(raw)
  if (rgb) {
    const parts = rgb[1]!.split(/[,\s/]+/).filter(Boolean)
    if (parts.length >= 3) {
      return {
        r: parseChannel(parts[0]!, 255),
        g: parseChannel(parts[1]!, 255),
        b: parseChannel(parts[2]!, 255),
        a: parts[3] ? parseAlpha(parts[3]) : 1,
      }
    }
  }
  if (/^hsla?\(/i.test(raw)) {
    const hsl = parseHsl(raw)
    if (hsl) return hsl
  }
  if (raw.toLowerCase() !== fallback.toLowerCase()) return parseColorToRgba(fallback, '#38bdf8')
  return { r: 56, g: 189, b: 248, a: 1 }
}

function componentHex(value: number): string {
  return clamp(Math.round(value), 0, 255).toString(16).padStart(2, '0')
}

export function rgbaToHex(color: RgbaColor): string {
  return `#${componentHex(color.r)}${componentHex(color.g)}${componentHex(color.b)}`
}

export function formatRgba(color: RgbaColor, preferRgba = false): string {
  const alpha = Math.round(clamp(color.a, 0, 1) * 1000) / 1000
  if (alpha >= 0.999 && !preferRgba) return rgbaToHex(color)
  return `rgba(${clamp(Math.round(color.r), 0, 255)}, ${clamp(Math.round(color.g), 0, 255)}, ${clamp(Math.round(color.b), 0, 255)}, ${alpha})`
}

export function colorToHex(value: string | undefined, fallback: string = '#38bdf8'): string {
  return rgbaToHex(parseColorToRgba(value, fallback))
}

export function colorAlpha(value: string | undefined, fallback: string = '#38bdf8'): number {
  return parseColorToRgba(value, fallback).a
}

export function withColorAlpha(value: string | undefined, alpha: number, fallback: string = '#38bdf8'): string {
  const rgba = parseColorToRgba(value, fallback)
  return formatRgba({ ...rgba, a: clamp(alpha, 0, 1) }, true)
}

function shadeHex(hex: string, amount: number): string {
  const base = colorToHex(hex)
  const value = parseInt(base.slice(1), 16)
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255]
  const next = channels.map((c) => {
    const mixed = amount >= 0 ? c + (255 - c) * amount : c * (1 + amount)
    return clamp(Math.round(mixed), 0, 255)
  })
  return `#${next.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

function splitTopLevel(input: string): string[] {
  const parts: string[] = []
  let depth = 0
  let start = 0
  for (let i = 0; i < input.length; i++) {
    const ch = input[i]
    if (ch === '(') depth += 1
    else if (ch === ')') depth -= 1
    else if (ch === ',' && depth === 0) {
      parts.push(input.slice(start, i))
      start = i + 1
    }
  }
  parts.push(input.slice(start))
  return parts
}

function directionAngle(text: string): number {
  const s = text.toLowerCase().replace(/\s+/g, ' ').trim()
  if (s.includes('right') && s.includes('bottom')) return 135
  if (s.includes('left') && s.includes('bottom')) return 225
  if (s.includes('right') && s.includes('top')) return 45
  if (s.includes('left') && s.includes('top')) return 315
  if (s.includes('right')) return 90
  if (s.includes('left')) return 270
  if (s.includes('top')) return 0
  return 180
}

function parseGradient(value: string): GradientPaint | null {
  const raw = value.trim()
  const linear = /^linear-gradient\(([\s\S]*)\)$/i.exec(raw)
  const radial = /^radial-gradient\(([\s\S]*)\)$/i.exec(raw)
  if (!linear && !radial) return null
  const body = (linear ? linear[1] : radial?.[1]) ?? ''
  const parts = splitTopLevel(body).map((p) => p.trim()).filter(Boolean)
  if (parts.length < 2) return null

  let startIndex = 0
  let angle = 180
  let cx = 50
  let cy = 50
  const first = parts[0] ?? ''
  if (linear) {
    const deg = /^(-?[\d.]+)deg$/i.exec(first)
    if (deg) {
      angle = clamp(Number(deg[1]), -360, 360)
      startIndex = 1
    } else if (/^to\s+/i.test(first)) {
      angle = directionAngle(first)
      startIndex = 1
    }
  } else {
    const at = /at\s+(-?[\d.]+)%\s+(-?[\d.]+)%/i.exec(first)
    if (at) {
      cx = clamp(Number(at[1]), 0, 100)
      cy = clamp(Number(at[2]), 0, 100)
      startIndex = 1
    } else if (/^(circle|ellipse|closest|farthest)/i.test(first)) {
      startIndex = 1
    }
  }

  const stopParts = parts.slice(startIndex)
  if (stopParts.length < 2) return null
  const stops: GradientPaintStop[] = stopParts.map((part, index) => {
    let color = part
    let position: number | undefined
    const posMatch = /\s(-?[\d.]+)%\s*$/.exec(part)
    if (posMatch) {
      position = Number(posMatch[1])
      color = part.slice(0, posMatch.index).trim()
    }
    const fallbackPosition = (index / Math.max(1, stopParts.length - 1)) * 100
    return {
      id: nextStopId(),
      color: color || '#38bdf8',
      position: clamp(position ?? fallbackPosition, 0, 100),
    }
  })
  return linear ? { type: 'linear', angle, stops } : { type: 'radial', cx, cy, stops }
}

export function parsePaint(value: string | undefined, fallback: string = '#38bdf8'): GradientPaint {
  const raw = (value ?? '').trim()
  if (!raw) return { type: 'color', color: fallback }
  return parseGradient(raw) ?? { type: 'color', color: raw }
}

export function serializePaint(paint: GradientPaint): string {
  if (paint.type === 'color') return paint.color.trim() || '#38bdf8'
  const stops = [...paint.stops].sort((a, b) => a.position - b.position)
  const stopText = stops
    .map((stop) => {
      const color = stop.color.trim() || '#38bdf8'
      const position = Math.round(clamp(stop.position, 0, 100) * 10) / 10
      return `${color} ${position}%`
    })
    .join(', ')
  if (paint.type === 'linear') {
    return `linear-gradient(${Math.round(clamp(paint.angle, -360, 360))}deg, ${stopText})`
  }
  const cx = Math.round(clamp(paint.cx, 0, 100))
  const cy = Math.round(clamp(paint.cy, 0, 100))
  return `radial-gradient(circle at ${cx}% ${cy}%, ${stopText})`
}

export function formatPaintDisplay(
  value: string | undefined,
  fallback: string = '#38bdf8',
  locale: string = 'zh-CN',
): string {
  const raw = (value ?? '').trim() || fallback
  if (isGradientPaint(raw)) return locale === 'en-US' ? 'Gradient' : '渐变'
  return formatRgba(parseColorToRgba(raw, fallback), true)
}

export function isGradientPaint(value: string | undefined): boolean {
  const raw = (value ?? '').trim()
  return /^(linear|radial)-gradient\(/i.test(raw)
}

export function paintToCss(value: string | undefined, fallback: string = '#38bdf8'): string {
  return serializePaint(parsePaint(value, fallback))
}

export function paintToBackgroundStyle(value: string | undefined, fallback: string = '#38bdf8'): CSSProperties {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return { backgroundColor: paint.color }
  return { backgroundImage: serializePaint(paint), backgroundColor: 'transparent' }
}

function ColorNumberInput({
  value,
  min,
  max,
  step = 1,
  precision,
  onChange,
  className,
}: {
  value: number
  min: number
  max: number
  step?: number
  precision?: number
  onChange: (next: number) => void
  className?: string
}) {
  const formatValue = (n: number) => {
    if (precision !== undefined) return String(Number(n.toFixed(precision)))
    return String(n)
  }
  const normalize = (n: number) => {
    const clamped = clamp(n, min, max)
    return step < 1 ? Number(clamped.toFixed(precision ?? 2)) : Math.round(clamped)
  }
  const [draft, setDraft] = useState(formatValue(value))
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setDraft(formatValue(value))
  }, [value, focused])

  const commit = (raw: string) => {
    const trimmed = raw.trim()
    if (trimmed === '') {
      setDraft(formatValue(value))
      return
    }
    const n = Number(trimmed)
    if (!Number.isFinite(n)) {
      setDraft(formatValue(value))
      return
    }
    const next = normalize(n)
    onChange(next)
    setDraft(formatValue(next))
  }

  return (
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={draft}
      onFocus={(event) => {
        setFocused(true)
        event.currentTarget.select()
      }}
      onChange={(event) => {
        const raw = event.target.value
        setDraft(raw)
        const n = Number(raw)
        if (raw !== '' && Number.isFinite(n)) onChange(normalize(n))
      }}
      onBlur={() => {
        setFocused(false)
        commit(draft)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      className={className}
    />
  )
}

function ColorTextInput({
  value,
  fallback,
  onCommit,
  className,
}: {
  value: string
  fallback: string
  onCommit: (color: string) => void
  className?: string
}) {
  const [draft, setDraft] = useState(value)
  const [focused, setFocused] = useState(false)

  useEffect(() => {
    if (!focused) setDraft(value)
  }, [value, focused])

  const commit = (raw: string) => {
    const trimmed = raw.trim()
    if (!trimmed) {
      onCommit(value)
      setDraft(value)
      return
    }
    const rgba = parseColorToRgba(trimmed, fallback)
    const next = formatRgba(rgba, rgba.a < 0.999)
    onCommit(next)
    setDraft(next)
  }

  return (
    <input
      value={draft}
      onFocus={(event) => {
        setFocused(true)
        event.currentTarget.select()
      }}
      onChange={(event) => {
        const raw = event.target.value
        setDraft(raw)
        const trimmed = raw.trim()
        const complete =
          /^#[0-9a-f]{3,8}$/i.test(trimmed) ||
          /^rgba?\([^)]*\)$/i.test(trimmed) ||
          /^hsla?\([^)]*\)$/i.test(trimmed) ||
          /^transparent$/i.test(trimmed)
        if (complete) {
          const rgba = parseColorToRgba(trimmed, fallback)
          onCommit(formatRgba(rgba, rgba.a < 0.999))
        }
      }}
      onBlur={() => {
        setFocused(false)
        commit(draft)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Enter') event.currentTarget.blur()
      }}
      className={className}
    />
  )
}

interface GradientColorPickerProps {
  value?: string
  fallback?: string
  onChange: (value: string) => void
  className?: string
  style?: CSSProperties
  title?: string
  disabled?: boolean
  allowGradient?: boolean
}

const PALETTE = [
  '#000000',
  '#ffffff',
  '#ef4444',
  '#f97316',
  '#f59e0b',
  '#eab308',
  '#22c55e',
  '#10b981',
  '#06b6d4',
  '#3b82f6',
  '#6366f1',
  '#8b5cf6',
  '#d946ef',
  '#ec4899',
  '#64748b',
  '#e2e8f0',
]

const CHECKER_STYLE: CSSProperties = {
  backgroundImage:
    'linear-gradient(45deg, var(--border-strong, #cbd5e1) 25%, transparent 25%), linear-gradient(-45deg, var(--border-strong, #cbd5e1) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--border-strong, #cbd5e1) 75%), linear-gradient(-45deg, transparent 75%, var(--border-strong, #cbd5e1) 75%)',
  backgroundSize: '10px 10px',
  backgroundPosition: '0 0, 0 5px, 5px -5px, -5px 0',
  backgroundColor: 'var(--surface-2, #f7f9fc)',
}

function paintPreviewStyle(paint: GradientPaint): CSSProperties {
  if (paint.type === 'color') {
    const color = serializePaint(paint)
    return {
      ...CHECKER_STYLE,
      backgroundImage: `linear-gradient(${color}, ${color}), ${CHECKER_STYLE.backgroundImage}`,
      backgroundSize: `auto, ${CHECKER_STYLE.backgroundSize}`,
      backgroundPosition: `0 0, ${CHECKER_STYLE.backgroundPosition}`,
    }
  }
  return {
    ...CHECKER_STYLE,
    backgroundImage: `${serializePaint(paint)}, ${CHECKER_STYLE.backgroundImage}`,
    backgroundSize: `auto, ${CHECKER_STYLE.backgroundSize}`,
    backgroundPosition: `0 0, ${CHECKER_STYLE.backgroundPosition}`,
  }
}

export function GradientColorPicker({
  value,
  fallback = '#38bdf8',
  onChange,
  className,
  style,
  title,
  disabled = false,
  allowGradient = true,
}: GradientColorPickerProps) {
  const [open, setOpen] = useState(false)
  const [paint, setPaint] = useState<GradientPaint>(() => parsePaint(value, fallback))
  const [textDraft, setTextDraft] = useState(() => serializePaint(parsePaint(value, fallback)))
  const [position, setPosition] = useState({ left: 0, top: 0 })
  const triggerRef = useRef<HTMLButtonElement | null>(null)
  const popupRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (open && typeof document !== 'undefined') {
      const active = document.activeElement
      if (active instanceof Node && popupRef.current?.contains(active)) return
    }
    const next = parsePaint(value, fallback)
    setPaint((prev) => {
      if (serializePaint(prev) === serializePaint(next)) return prev
      if (
        prev.type !== 'color' &&
        next.type !== 'color' &&
        prev.type === next.type &&
        prev.stops.length === next.stops.length
      ) {
        return {
          ...next,
          stops: next.stops.map((stop, index) => ({
            ...stop,
            id: prev.stops[index]?.id ?? stop.id,
          })),
        }
      }
      return next
    })
    setTextDraft((draft) => (draft === serializePaint(next) ? draft : serializePaint(next)))
  }, [value, fallback, open])

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target
      if (!(target instanceof Node)) return
      if (triggerRef.current?.contains(target) || popupRef.current?.contains(target)) return
      setOpen(false)
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointerDown, true)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const en = typeof document !== 'undefined' && document.documentElement.lang.toLowerCase().startsWith('en')
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const currentCss = serializePaint(parsePaint(value, fallback))
  const triggerClass =
    className ?? 'h-6 w-10 cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700'
  const fillWidth = /(?:^|\s)w-full(?:\s|$)/.test(triggerClass)

  const emitPaint = (next: GradientPaint) => {
    setPaint(next)
    const serialized = serializePaint(next)
    setTextDraft(serialized)
    onChange(serialized)
  }

  const openPopup = () => {
    if (disabled) return
    const rect = triggerRef.current?.getBoundingClientRect()
    const width = 340
    const height = 460
    if (rect) {
      const left = clamp(rect.right - width, 8, Math.max(8, window.innerWidth - width - 8))
      let top = rect.bottom + 6
      if (top + height > window.innerHeight - 8) top = Math.max(8, rect.top - height - 6)
      setPosition({ left, top })
    }
    const next = parsePaint(value, fallback)
    setPaint(next)
    setTextDraft(serializePaint(next))
    setOpen(true)
  }

  const setMode = (mode: GradientPaint['type']) => {
    if (paint.type === mode) return
    if (mode === 'color') {
      const color = paint.type === 'color' ? paint.color : (paint.stops[0]?.color ?? fallback)
      emitPaint({ type: 'color', color })
      return
    }
    const baseColor = paint.type === 'color' ? paint.color : (paint.stops[0]?.color ?? fallback)
    const baseRgba = parseColorToRgba(baseColor, fallback)
    const stops =
      paint.type === 'color'
        ? [
            { id: nextStopId(), color: formatRgba(baseRgba), position: 0 },
            {
              id: nextStopId(),
              color: formatRgba({ ...parseColorToRgba(shadeHex(baseColor, -0.35), fallback), a: baseRgba.a }),
              position: 100,
            },
          ]
        : paint.stops.map((stop) => ({ ...stop }))
    if (mode === 'linear') {
      emitPaint({ type: 'linear', angle: paint.type === 'linear' ? paint.angle : 90, stops })
    } else {
      emitPaint({
        type: 'radial',
        cx: paint.type === 'radial' ? paint.cx : 50,
        cy: paint.type === 'radial' ? paint.cy : 50,
        stops,
      })
    }
  }

  const updateStop = (id: string, patch: Partial<Omit<GradientPaintStop, 'id'>>) => {
    if (paint.type === 'color') return
    emitPaint({
      ...paint,
      stops: paint.stops.map((stop) => (stop.id === id ? { ...stop, ...patch } : stop)),
    })
  }

  const addStop = () => {
    if (paint.type === 'color') return
    const sorted = [...paint.stops].sort((a, b) => a.position - b.position)
    const last = sorted[sorted.length - 1]
    const prev = sorted[sorted.length - 2] ?? sorted[0]
    const positionValue = prev && last ? Math.round((prev.position + last.position) / 2) : 50
    emitPaint({
      ...paint,
      stops: [
        ...paint.stops,
        { id: nextStopId(), color: prev?.color ?? fallback, position: positionValue },
      ],
    })
  }

  const removeStop = (id: string) => {
    if (paint.type === 'color' || paint.stops.length <= 2) return
    emitPaint({ ...paint, stops: paint.stops.filter((stop) => stop.id !== id) })
  }

  const applyText = () => {
    const raw = textDraft.trim()
    if (!raw) return
    emitPaint(parsePaint(raw, fallback))
  }

  const modes: Array<{ value: GradientPaint['type']; label: string }> = [
    { value: 'color', label: L('纯色', 'Solid') },
    { value: 'linear', label: L('线性', 'Linear') },
    { value: 'radial', label: L('径向', 'Radial') },
  ]

  const solidRgba = parseColorToRgba(paint.type === 'color' ? paint.color : fallback, fallback)
  const updateSolid = (rgba: RgbaColor) => {
    emitPaint({ type: 'color', color: formatRgba(rgba) })
  }

  const renderRgbaFields = (rgba: RgbaColor, onChangeRgba: (next: RgbaColor) => void) => (
    <div className="grid min-w-0 flex-1 grid-cols-4 gap-1">
      {(
        [
          ['R', rgba.r, 0, 255, 1, 0, (value: number) => onChangeRgba({ ...rgba, r: value })],
          ['G', rgba.g, 0, 255, 1, 0, (value: number) => onChangeRgba({ ...rgba, g: value })],
          ['B', rgba.b, 0, 255, 1, 0, (value: number) => onChangeRgba({ ...rgba, b: value })],
          ['A', Number(rgba.a.toFixed(2)), 0, 1, 0.01, 2, (value: number) => onChangeRgba({ ...rgba, a: value })],
        ] as Array<[string, number, number, number, number, number, (value: number) => void]>
      ).map(([label, value, min, max, step, precision, setter]) => (
        <label key={label} className="flex min-w-0 items-center gap-0.5" title={label === 'A' ? 'Alpha 0-1' : undefined}>
          <span className="text-[9px] text-slate-500 dark:text-slate-400">{label}</span>
          <ColorNumberInput
            value={value}
            min={min}
            max={max}
            step={step}
            precision={precision}
            onChange={setter}
            className="min-w-0 w-full rounded border border-slate-300 bg-white px-1 py-0.5 text-right text-[10px] text-slate-700 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
        </label>
      ))}
    </div>
  )

  const renderRgbaInputs = (rgba: RgbaColor, onChangeRgba: (next: RgbaColor) => void) => (
    <div className="mb-2 flex items-center gap-1.5">
      <input
        type="color"
        value={rgbaToHex(rgba)}
        onChange={(event) => {
          const rgb = parseColorToRgba(event.target.value, rgbaToHex(rgba))
          onChangeRgba({ ...rgba, r: rgb.r, g: rgb.g, b: rgb.b })
        }}
        className="h-7 w-10 shrink-0 cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700"
      />
      {renderRgbaFields(rgba, onChangeRgba)}
    </div>
  )

  const renderOpacityRow = (rgba: RgbaColor, onChangeRgba: (next: RgbaColor) => void) => (
    <div className="mb-2 flex items-center gap-1.5">
      <span className="w-12 shrink-0 text-[10px] text-slate-500 dark:text-slate-400">{L('透明度', 'Opacity')}</span>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(rgba.a * 100)}
        onChange={(event) => onChangeRgba({ ...rgba, a: Number(event.target.value) / 100 })}
        className="min-w-0 flex-1 accent-sky-500"
      />
      <span className="w-9 shrink-0 text-right text-[10px] tabular-nums text-slate-500 dark:text-slate-400">
        {Math.round(rgba.a * 100)}%
      </span>
    </div>
  )

  const renderPalette = (onPick: (color: string) => void) => (
    <div className="mb-2 flex flex-wrap gap-1">
      {PALETTE.map((color) => (
        <button
          key={color}
          type="button"
          title={color}
          onClick={() => onPick(color)}
          className="h-4 w-4 rounded border border-slate-300 transition hover:scale-110 dark:border-slate-600"
          style={{ backgroundColor: color }}
        />
      ))}
    </div>
  )

  return (
    <span className={`relative inline-flex align-middle${fillWidth ? ' w-full' : ''}`}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        title={title ?? L('选择颜色或渐变', 'Choose color or gradient')}
        onClick={() => (open ? setOpen(false) : openPopup())}
        className={triggerClass}
        style={{ padding: 0, background: currentCss, borderColor: 'var(--border-strong, #cbd5e1)', ...style }}
      />
      {open && typeof document !== 'undefined' ? createPortal(
        <div
          ref={popupRef}
          className="fixed z-[100000] w-[340px] rounded-lg border border-slate-200 bg-white p-2.5 text-[11px] text-slate-700 shadow-xl dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:shadow-2xl"
          style={{ left: position.left, top: position.top, pointerEvents: 'auto', maxHeight: 'calc(100vh - 16px)', overflowY: 'auto' }}
        >
          <div className="mb-2 flex items-center justify-between gap-1">
            {allowGradient ? (
              <div className="flex rounded border border-slate-200 p-0.5 dark:border-slate-700">
                {modes.map((mode) => (
                  <button
                    key={mode.value}
                    type="button"
                    onClick={() => setMode(mode.value)}
                    className={`rounded px-1.5 py-0.5 text-[10px] ${
                      paint.type === mode.value
                        ? 'bg-sky-500/15 text-sky-600 dark:bg-sky-500/25 dark:text-sky-300'
                        : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="text-[10px] text-slate-500 dark:text-slate-400">{L('纯色', 'Solid Color')}</span>
            )}
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="px-1 text-[13px] text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            >
              ×
            </button>
          </div>
          <div
            className="mb-2 h-8 rounded border border-slate-200 dark:border-slate-700"
            style={paintPreviewStyle(paint)}
          />
          {paint.type === 'color' ? (
            <>
              {renderRgbaInputs(solidRgba, updateSolid)}
              {renderOpacityRow(solidRgba, updateSolid)}
              {renderPalette((color) => emitPaint({ type: 'color', color }))}
            </>
          ) : (
            <>
              {paint.type === 'linear' ? (
                <div className="mb-2 flex items-center gap-1.5">
                  <span className="shrink-0 text-slate-500 dark:text-slate-400">{L('角度', 'Angle')}</span>
                  <input
                    type="range"
                    min={0}
                    max={360}
                    step={1}
                    value={paint.angle}
                    onChange={(event) => emitPaint({ ...paint, angle: Number(event.target.value) })}
                    className="min-w-0 flex-1 accent-sky-500"
                  />
                  <ColorNumberInput
                    value={Math.round(paint.angle)}
                    min={0}
                    max={360}
                    onChange={(value) => emitPaint({ ...paint, angle: value })}
                    className="w-14 rounded border border-slate-300 bg-white px-1 py-0.5 text-right text-[10px] text-slate-700 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                  <span className="text-slate-500 dark:text-slate-400">°</span>
                </div>
              ) : (
                <div className="mb-2 grid grid-cols-2 gap-2">
                  <label className="flex items-center gap-1">
                    <span className="text-slate-500 dark:text-slate-400">X%</span>
                    <ColorNumberInput
                      value={Math.round(paint.cx)}
                      min={0}
                      max={100}
                      onChange={(value) => emitPaint({ ...paint, cx: value })}
                      className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-1 py-0.5 text-right text-[10px] text-slate-700 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </label>
                  <label className="flex items-center gap-1">
                    <span className="text-slate-500 dark:text-slate-400">Y%</span>
                    <ColorNumberInput
                      value={Math.round(paint.cy)}
                      min={0}
                      max={100}
                      onChange={(value) => emitPaint({ ...paint, cy: value })}
                      className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-1 py-0.5 text-right text-[10px] text-slate-700 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </label>
                </div>
              )}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400">
                  <span>{L('色标', 'Color Stops')}</span>
                  <button
                    type="button"
                    onClick={addStop}
                    className="rounded border border-slate-300 px-1.5 py-0.5 text-sky-600 hover:border-sky-500 dark:border-slate-700 dark:text-sky-300"
                  >
                    + {L('添加', 'Add')}
                  </button>
                </div>
                <div className="max-h-[280px] space-y-1.5 overflow-y-auto pr-0.5">
                  {paint.stops.map((stop) => {
                    const rgba = parseColorToRgba(stop.color, fallback)
                    return (
                      <div key={stop.id} className="space-y-1 rounded border border-slate-200 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-slate-900/60">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="color"
                            value={rgbaToHex(rgba)}
                            onChange={(event) =>
                              updateStop(stop.id, { color: formatRgba({ ...parseColorToRgba(event.target.value, stop.color), a: rgba.a }, rgba.a < 0.999) })
                            }
                            className="h-6 w-8 shrink-0 cursor-pointer rounded border border-slate-300 bg-transparent dark:border-slate-700"
                          />
                          <ColorTextInput
                            value={stop.color}
                            fallback={fallback}
                            onCommit={(color) => updateStop(stop.id, { color })}
                            className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-700 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                          />
                          <button
                            type="button"
                            disabled={paint.stops.length <= 2}
                            onClick={() => removeStop(stop.id)}
                            title={L('删除色标', 'Remove Stop')}
                            className="shrink-0 px-1 text-[13px] text-slate-400 hover:text-red-500 disabled:opacity-30 dark:text-slate-500 dark:hover:text-red-400"
                          >
                            ×
                          </button>
                        </div>
                        <div className="flex items-center gap-1.5">
                          {renderRgbaFields(rgba, (next) =>
                            updateStop(stop.id, { color: formatRgba(next, next.a < 0.999) }),
                          )}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="shrink-0 text-[9px] text-slate-500 dark:text-slate-400">{L('透明度', 'Opacity')}</span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={Math.round(rgba.a * 100)}
                            onChange={(event) =>
                              updateStop(stop.id, {
                                color: formatRgba({ ...rgba, a: Number(event.target.value) / 100 }, true),
                              })
                            }
                            className="min-w-0 flex-1 accent-sky-500"
                          />
                          <span className="w-8 shrink-0 text-right text-[9px] tabular-nums text-slate-500 dark:text-slate-400">
                            {Math.round(rgba.a * 100)}%
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={1}
                            value={clamp(stop.position, 0, 100)}
                            onChange={(event) => updateStop(stop.id, { position: Number(event.target.value) })}
                            className="w-14 shrink-0 accent-sky-500"
                          />
                          <ColorNumberInput
                            value={Math.round(stop.position)}
                            min={0}
                            max={100}
                            onChange={(value) => updateStop(stop.id, { position: value })}
                            className="w-12 shrink-0 rounded border border-slate-300 bg-white px-1 py-0.5 text-right text-[10px] text-slate-700 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </>
          )}
          <div className="mt-2 flex items-center gap-1">
            <input
              value={textDraft}
              onFocus={(event) => event.currentTarget.select()}
              onChange={(event) => setTextDraft(event.target.value)}
              onBlur={applyText}
              onKeyDown={(event) => {
                if (event.key === 'Enter') applyText()
              }}
              className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-1.5 py-1 font-mono text-[10px] text-slate-700 outline-none focus:border-sky-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={applyText}
              className="rounded border border-slate-300 px-1.5 py-1 text-[10px] text-slate-600 hover:border-sky-500 dark:border-slate-700 dark:text-slate-300"
            >
              {L('应用', 'Apply')}
            </button>
          </div>
        </div>,
        document.body,
      ) : null}
    </span>
  )
}
