import { useEffect, useMemo, useRef, useState } from 'react'
import { Group, Rect, Shape } from 'react-konva'

import { callListFunction } from './listStyle'
import {
  applyLiquidEasing,
  buildLiquidWavePath,
  computeLiquidLabelLayout,
  formatLiquidLabelText,
  liquidPercent,
  normalizeCornerRadius,
  normalizeDashPattern,
  resolveLiquidStyle,
  type ResolvedLiquidStyle,
} from './liquidStyle'
import type { WidgetCanvasContext } from './widgets/types'

function rawCtx(ctx: unknown): CanvasRenderingContext2D {
  const c = ctx as { _context?: CanvasRenderingContext2D } | null
  return c?._context ?? (ctx as CanvasRenderingContext2D)
}

function canvasPaint(
  g: CanvasRenderingContext2D,
  value: string | undefined,
  x: number,
  y: number,
  width: number,
  height: number,
  fallback: string,
): string | CanvasGradient {
  const raw = (value ?? '').trim() || fallback
  const linear = /^linear-gradient\(([\s\S]*)\)$/i.exec(raw)
  const radial = /^radial-gradient\(([\s\S]*)\)$/i.exec(raw)
  if (!linear && !radial) return raw
  const body = (linear ? linear[1] : radial?.[1]) ?? ''
  const parts = body
    .split(/,(?![^(]*\))/)
    .map((part) => part.trim())
    .filter(Boolean)
  if (parts.length < 2) return raw
  let start = 0
  let angle = 180
  let cx = 50
  let cy = 50
  const first = parts[0] ?? ''
  if (linear) {
    const deg = /^(-?[\d.]+)deg$/i.exec(first)
    if (deg) {
      angle = Number(deg[1])
      start = 1
    } else if (/^to\s+/i.test(first)) {
      const s = first.toLowerCase()
      angle = s.includes('right') && s.includes('bottom')
        ? 135
        : s.includes('left') && s.includes('bottom')
          ? 225
          : s.includes('right') && s.includes('top')
            ? 45
            : s.includes('left') && s.includes('top')
              ? 315
              : s.includes('right')
                ? 90
                : s.includes('left')
                  ? 270
                  : s.includes('top')
                    ? 0
                    : 180
      start = 1
    }
  } else {
    const at = /at\s+(-?[\d.]+)%\s+(-?[\d.]+)%/i.exec(first)
    if (at) {
      cx = Number(at[1])
      cy = Number(at[2])
      start = 1
    } else if (/^(circle|ellipse|closest|farthest)/i.test(first)) {
      start = 1
    }
  }
  const stopParts = parts.slice(start)
  if (stopParts.length < 2) return raw
  const stops = stopParts.map((part, idx) => {
    let color = part
    let position: number | undefined
    const posMatch = /\s(-?[\d.]+)%\s*$/.exec(part)
    if (posMatch) {
      position = Number(posMatch[1])
      color = part.slice(0, posMatch.index).trim()
    }
    return {
      position: Math.max(0, Math.min(100, position ?? (idx / Math.max(1, stopParts.length - 1)) * 100)),
      color: color || fallback,
    }
  })
  let gradient: CanvasGradient
  if (linear) {
    const rad = (angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const centerX = x + width / 2
    const centerY = y + height / 2
    const half = Math.abs(dx) * (width / 2) + Math.abs(dy) * (height / 2)
    gradient = g.createLinearGradient(
      centerX - dx * half,
      centerY - dy * half,
      centerX + dx * half,
      centerY + dy * half,
    )
  } else {
    const centerX = x + (width * cx) / 100
    const centerY = y + (height * cy) / 100
    const radius = Math.hypot(
      Math.max(centerX - x, x + width - centerX),
      Math.max(centerY - y, y + height - centerY),
    )
    gradient = g.createRadialGradient(centerX, centerY, 0, centerX, centerY, Math.max(1, radius))
  }
  stops
    .sort((a, b) => a.position - b.position)
    .forEach((stop) => gradient.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color))
  return gradient
}

function traceRoundedRect(
  g: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number | number[],
): void {
  const normalized = normalizeCornerRadius(radius, 0)
  const maxR = Math.max(0, Math.min(Math.abs(width), Math.abs(height)) / 2)
  const radii = Array.isArray(normalized)
    ? normalized.length >= 4
      ? normalized.slice(0, 4).map((r) => Math.max(0, Math.min(maxR, Number(r) || 0)))
      : [
          Math.max(0, Math.min(maxR, Number(normalized[0] ?? 0))),
          Math.max(0, Math.min(maxR, Number(normalized[0] ?? 0))),
          Math.max(0, Math.min(maxR, Number(normalized[0] ?? 0))),
          Math.max(0, Math.min(maxR, Number(normalized[0] ?? 0))),
        ]
    : [
        Math.max(0, Math.min(maxR, Number(normalized) || 0)),
        Math.max(0, Math.min(maxR, Number(normalized) || 0)),
        Math.max(0, Math.min(maxR, Number(normalized) || 0)),
        Math.max(0, Math.min(maxR, Number(normalized) || 0)),
      ]
  const [tl, tr, br, bl] = radii as [number, number, number, number]
  g.beginPath()
  g.moveTo(x + tl, y)
  g.lineTo(x + width - tr, y)
  if (tr > 0) g.quadraticCurveTo(x + width, y, x + width, y + tr)
  g.lineTo(x + width, y + height - br)
  if (br > 0) g.quadraticCurveTo(x + width, y + height, x + width - br, y + height)
  g.lineTo(x + bl, y + height)
  if (bl > 0) g.quadraticCurveTo(x, y + height, x, y + height - bl)
  g.lineTo(x, y + tl)
  if (tl > 0) g.quadraticCurveTo(x, y, x + tl, y)
  g.closePath()
}

function canvasColorFallback(value: string, fallback: string): string {
  const raw = (value ?? '').trim() || fallback
  if (/^(linear|radial)-gradient\(/i.test(raw)) {
    const color = /rgba?\([^)]*\)|#[0-9a-fA-F]{3,8}/.exec(raw)?.[0]
    return color || fallback
  }
  return raw
}

function drawLiquidCanvas(
  g: CanvasRenderingContext2D,
  node: WidgetCanvasContext['node'],
  w: number,
  h: number,
  style: ResolvedLiquidStyle,
  displayValue: number,
  tick: number,
): void {
  const ratio = liquidPercent(displayValue, style.min, style.max)
  const isCircle = style.clipType === 'circle'
  const side = Math.min(w, h)
  const d = isCircle
    ? { x: (w - side) / 2, y: (h - side) / 2, width: side, height: side }
    : { x: 0, y: 0, width: w, height: h }
  const levelY = d.y + d.height - d.height * ratio
  const dir = style.reverse ? -1 : 1

  g.save()
  g.beginPath()
  if (isCircle) {
    g.arc(w / 2, h / 2, Math.max(0.5, side / 2), 0, Math.PI * 2)
  } else {
    g.rect(0, 0, w, h)
  }
  g.closePath()
  g.clip()

  g.save()
  if (style.background && style.background !== 'transparent' && style.background !== 'none') {
    g.fillStyle = canvasPaint(g, style.background, 0, 0, w, h, style.background)
    g.fillRect(0, 0, w, h)
  }
  g.restore()

  style.waves.forEach((wave) => {
    const len = Math.max(1, wave.length)
    const waveH = Math.max(0, wave.height)
    const offset = (((tick * wave.speed * dir) % (2 * len)) + 2 * len) % (2 * len)
    const path = buildLiquidWavePath(d, levelY, offset, len, waveH)
    g.save()
    g.beginPath()
    // 解析 CDP 二次贝塞尔水波路径 M/Q/L/Z
    const tokens = path.match(/[MLQZ]|-?\d*\.?\d+(?:e[-+]?\d+)?/gi) ?? []
    let ti = 0
    let cmd = ''
    while (ti < tokens.length) {
      const token = tokens[ti]!
      if (/^[MLQZ]$/i.test(token)) {
        cmd = token.toUpperCase()
        ti += 1
        if (cmd === 'Z') {
          g.closePath()
          continue
        }
      }
      if (cmd === 'M') {
        const px = Number(tokens[ti++])
        const py = Number(tokens[ti++])
        g.moveTo(px, py)
      } else if (cmd === 'L') {
        const px = Number(tokens[ti++])
        const py = Number(tokens[ti++])
        g.lineTo(px, py)
      } else if (cmd === 'Q') {
        const cx = Number(tokens[ti++])
        const cy = Number(tokens[ti++])
        const ex = Number(tokens[ti++])
        const ey = Number(tokens[ti++])
        g.quadraticCurveTo(cx, cy, ex, ey)
      } else {
        ti += 1
      }
    }
    g.fillStyle = canvasPaint(g, wave.color, d.x, d.y, d.width, d.height, wave.color)
    if (wave.opacity !== undefined) {
      const prevAlpha = g.globalAlpha
      g.globalAlpha = prevAlpha * wave.opacity
      g.fill()
      g.globalAlpha = prevAlpha
    } else {
      g.fill()
    }
    g.restore()
  })

  g.restore()

  if (style.labelStyle.visible) {
    const label = style.labelStyle
    const text = formatLiquidLabelText(label, displayValue, style.min, style.max, node)
    const richStyles = new Map<string, Record<string, unknown>>()
    if (Array.isArray(label.rich)) {
      for (const item of label.rich) {
        if (item && typeof item === 'object' && !Array.isArray(item)) {
          const rec = item as Record<string, unknown>
          if (typeof rec.styleName === 'string' && rec.styleName.trim()) richStyles.set(rec.styleName, rec)
        }
      }
    }
    const richTokenRe = /\{([a-zA-Z0-9_]+)\|([^}]*)\}/g
    const hasRichMarkup = richStyles.size > 0 && /\{([a-zA-Z0-9_]+)\|([^}]*)\}/.test(text)
    const layoutText = hasRichMarkup ? text.replace(richTokenRe, '$2') : text
    const layout = computeLiquidLabelLayout(layoutText, label, w, h)
    const [padTop, , , padLeft] = layout.padding as [number, number, number, number]
    const fontSpec = `${layout.fontStyle === 'italic' ? 'italic ' : ''}${layout.fontWeight === 'bold' ? 'bold ' : ''}${layout.fontSize}px ${layout.fontFamily}`
    const align = label.align === 'auto' ? 'center' : label.align
    const vAlign = label.vAlign === 'auto' ? 'middle' : label.vAlign
    const anchorX = align === 'left' ? layout.boxX : align === 'right' ? layout.boxX + layout.boxWidth : layout.boxX + layout.boxWidth / 2
    const anchorY = vAlign === 'top' ? layout.boxY : vAlign === 'bottom' ? layout.boxY + layout.boxHeight : layout.boxY + layout.boxHeight / 2
    const info = {
      text,
      value: displayValue,
      min: style.min,
      max: style.max,
      percent: ratio * 100,
      rect: { x: layout.boxX, y: layout.boxY, width: layout.boxWidth, height: layout.boxHeight },
      lines: layout.lines,
      style: label,
      params: style,
      defaultDraw: () => undefined,
    }
    const view = { width: node.width, height: node.height, id: node.id, name: node.name }

    g.save()
    g.translate(anchorX, anchorY)
    if (label.rotate) g.rotate((label.rotate * Math.PI) / 180)
    g.translate(-anchorX, -anchorY)
    if (label.shadowColor && (label.shadowBlur > 0 || label.shadowOffsetX !== 0 || label.shadowOffsetY !== 0)) {
      g.shadowColor = canvasColorFallback(label.shadowColor, '#000000')
      g.shadowBlur = Math.max(0, label.shadowBlur)
      g.shadowOffsetX = label.shadowOffsetX
      g.shadowOffsetY = label.shadowOffsetY
    }
    const customDraw = label.draw.trim()
    if (customDraw) {
      callListFunction(customDraw, ['ctx', 'info', 'data', 'view'], [g, info, node, view])
      g.restore()
    } else {
      if (label.background && label.background.trim()) {
      g.save()
      g.fillStyle = canvasPaint(g, label.background, layout.boxX, layout.boxY, layout.boxWidth, layout.boxHeight, label.background)
      traceRoundedRect(g, layout.boxX, layout.boxY, layout.boxWidth, layout.boxHeight, label.cornerRadius)
      g.fill()
      g.restore()
    }
    if (label.borderWidth > 0 && label.borderColor.trim()) {
      g.save()
      g.strokeStyle = canvasColorFallback(label.borderColor, '#ffffff')
      g.lineWidth = label.borderWidth
      g.setLineDash(normalizeDashPattern(label.borderPattern))
      g.lineDashOffset = label.borderDashOffset
      traceRoundedRect(g, layout.boxX, layout.boxY, layout.boxWidth, layout.boxHeight, label.cornerRadius)
      g.stroke()
      g.restore()
    }
    g.font = fontSpec
    g.textBaseline = 'middle'
    g.fillStyle = canvasPaint(g, label.color, layout.boxX, layout.boxY, layout.boxWidth, layout.boxHeight, label.color)
    const contentLeft = layout.boxX + padLeft
    const contentTop = layout.boxY + padTop
    const contentWidth = layout.contentWidth
    g.save()
    if (label.overflow === 'clip' && (label.width !== undefined || label.height !== undefined)) {
      g.beginPath()
      g.rect(contentLeft, contentTop, Math.max(0, contentWidth), Math.max(0, layout.contentHeight))
      g.clip()
    }
    const originalLines = text.split('\n')
    layout.lines.forEach((line, idx) => {
      const y = contentTop + layout.lineHeight * (idx + 0.5)
      if (hasRichMarkup) {
        const sourceLine = originalLines[idx] ?? line
        const segments: Array<{ text: string; font: string; color: string }> = []
        let last = 0
        richTokenRe.lastIndex = 0
        let match = richTokenRe.exec(sourceLine)
        while (match) {
          if (match.index > last) segments.push({ text: sourceLine.slice(last, match.index), font: fontSpec, color: label.color })
          const richStyle = richStyles.get(match[1]!) ?? {}
          segments.push({
            text: match[2] ?? '',
            font: typeof richStyle.font === 'string' && richStyle.font.trim() ? richStyle.font : fontSpec,
            color: typeof richStyle.color === 'string' && richStyle.color.trim() ? richStyle.color : label.color,
          })
          last = match.index + match[0].length
          match = richTokenRe.exec(sourceLine)
        }
        if (last < sourceLine.length) segments.push({ text: sourceLine.slice(last), font: fontSpec, color: label.color })
        let totalWidth = 0
        for (const seg of segments) {
          g.font = seg.font
          totalWidth += g.measureText(seg.text).width
        }
        let cursorX =
          align === 'left'
            ? contentLeft
            : align === 'right'
              ? contentLeft + contentWidth - totalWidth
              : contentLeft + (contentWidth - totalWidth) / 2
        g.textAlign = 'left'
        for (const seg of segments) {
          g.font = seg.font
          g.fillStyle = canvasPaint(g, seg.color, layout.boxX, layout.boxY, layout.boxWidth, layout.boxHeight, label.color)
          g.fillText(seg.text, cursorX, y)
          cursorX += g.measureText(seg.text).width
        }
        return
      }
      const x =
        align === 'left'
          ? contentLeft
          : align === 'right'
            ? contentLeft + contentWidth
            : contentLeft + contentWidth / 2
      g.textAlign = align === 'left' ? 'left' : align === 'right' ? 'right' : 'center'
      g.fillText(line, x, y)
    })
    g.restore()
    g.restore()
    }
  }

  const border = style.borderStyle
  if (border.width > 0 && border.color.trim()) {
    const bw = border.width
    g.save()
    g.strokeStyle = canvasColorFallback(border.color, '#ffffff')
    g.lineWidth = bw
    g.setLineDash(normalizeDashPattern(border.pattern))
    g.lineCap = border.cap
    g.beginPath()
    if (isCircle) {
      const radius = Math.max(0.5, (Math.min(w, h) - bw) / 2)
      g.arc(w / 2, h / 2, radius, 0, Math.PI * 2)
    } else {
      g.rect(bw / 2, bw / 2, Math.max(0, w - bw), Math.max(0, h - bw))
    }
    g.stroke()
    g.restore()
  }
}

export function LiquidCanvas2D(ctx: WidgetCanvasContext) {
  const { node, w, h, commonProps, mode, onNodeEvent } = ctx
  const style = useMemo(() => resolveLiquidStyle(node), [node])
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const timer = window.setInterval(() => setTick((v) => v + 1), 32)
    return () => window.clearInterval(timer)
  }, [])

  const [displayValue, setDisplayValue] = useState(style.value)
  const prevTargetRef = useRef(style.value)
  const displayRef = useRef(style.value)
  displayRef.current = displayValue
  useEffect(() => {
    const target = style.value
    const prevTarget = prevTargetRef.current
    prevTargetRef.current = target
    if (!Number.isFinite(target)) return
    if (target === prevTarget) {
      setDisplayValue(target)
      return
    }
    if (!style.transition.enabled) {
      setDisplayValue(target)
      return
    }
    const from = Number.isFinite(displayRef.current) ? displayRef.current : target
    const frames = style.transition.frames && style.transition.frames > 0 ? style.transition.frames : 0
    const duration = frames > 0 ? Math.max(16, frames * 16) : Math.max(0, style.transition.duration)
    if (duration <= 0) {
      setDisplayValue(target)
      return
    }
    const start = performance.now()
    let raf = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = applyLiquidEasing(style.transition.easing, t)
      const next = from + (target - from) * eased
      setDisplayValue(next)
      if (t < 1) raf = requestAnimationFrame(step)
      else setDisplayValue(target)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [
    style.value,
    style.transition.enabled,
    style.transition.duration,
    style.transition.frames,
    style.transition.easing,
  ])

  const buildPayload = (kind: string, extra: Record<string, unknown> = {}) => {
    const ratio = liquidPercent(style.value, style.min, style.max)
    const formatted = formatLiquidLabelText(style.labelStyle, style.value, style.min, style.max, node)
    const data = {
      value: style.value,
      rawValue: style.value,
      min: style.min,
      max: style.max,
      percent: ratio * 100,
      formatted,
    }
    return {
      kind,
      type: kind,
      value: style.value,
      rawValue: style.value,
      min: style.min,
      max: style.max,
      percent: ratio * 100,
      data,
      dataItem: data,
      seriesName: node.name || node.text || '水波图',
      seriesIndex: 0,
      dataIndex: 0,
      index: 0,
      ...extra,
    }
  }

  useEffect(() => {
    if (mode !== 'preview' || !onNodeEvent) return
    onNodeEvent(node.id, 'init', buildPayload('init'))
    // 仅在节点/预览模式切换时初始化一次
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [node.id, mode])

  return (
    <Group {...commonProps}>
      <Rect
        width={w}
        height={h}
        fill="transparent"
        listening
        onClick={(e) => {
          if (mode === 'preview' && node.interactive !== false && node.isClickDisabled !== true) {
            onNodeEvent?.(node.id, 'clickData', buildPayload('clickData', { clientX: e.evt.clientX, clientY: e.evt.clientY }))
          }
        }}
        onMouseEnter={(e) => {
          if (mode === 'preview' && node.interactive !== false) {
            onNodeEvent?.(node.id, 'enterData', buildPayload('enterData', { clientX: e.evt.clientX, clientY: e.evt.clientY }))
          }
        }}
        onMouseLeave={(e) => {
          if (mode === 'preview' && node.interactive !== false) {
            onNodeEvent?.(node.id, 'leaveData', buildPayload('leaveData', { clientX: e.evt.clientX, clientY: e.evt.clientY }))
          }
        }}
      />
      <Shape
        width={w}
        height={h}
        listening={false}
        sceneFunc={(shapeCtx) => {
          const g = rawCtx(shapeCtx)
          drawLiquidCanvas(g, node, w, h, style, displayValue, tick)
        }}
      />
    </Group>
  )
}
