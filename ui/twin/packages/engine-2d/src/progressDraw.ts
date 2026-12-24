import { parsePaint } from './GradientColorPicker'
import { progressFontSpec, progressParseFont, resolveProgressConfig, resolveProgressValues, type ProgressConfig, type ProgressValues } from './progressStyle'
import type { Node2D } from '@twin-studio/schema'

export type ProgressImageMap = Record<string, HTMLImageElement | null>

export function collectProgressImageUrls(config: ProgressConfig): string[] {
  const urls = new Set<string>()
  const add = (v: unknown) => { if (typeof v === 'string' && /^(https?:|data:|blob:|\/|\.\/)/i.test(v.trim())) urls.add(v.trim()) }
  add(config.lineTypeStyle.image); add(config.lineTypeStyle.clipImage); add(config.lineTypeStyle.pointerImage)
  add(config.ringTypeStyle.pointerImage); add(config.ringTypeStyle.stripeIcon); add(config.ringTypeStyle.stripeBackLineIcon); add(config.ringTypeStyle.pathImage)
  add(config.dashboardTypeStyle.pointerImage); add(config.dashboardTypeStyle.stripeIcon); add(config.dashboardTypeStyle.stripeBackLineIcon)
  add(config.backLineStyle.image)
  return Array.from(urls)
}

function colorValue(value: unknown, fallback: string): string {
  const raw = typeof value === 'string' ? value.trim() : ''
  if (!raw) return fallback
  if (/^(linear-gradient|radial-gradient)\(/i.test(raw)) return raw
  return raw
}

function canvasPaint(ctx: CanvasRenderingContext2D, value: unknown, x: number, y: number, w: number, h: number, fallback: string): string | CanvasGradient {
  const raw = colorValue(value, fallback)
  if (!/^(linear-gradient|radial-gradient)\(/i.test(raw)) return raw
  const paint = parsePaint(raw, fallback)
  if (paint.type === 'color') return paint.color
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const len = (Math.abs(dx) * w + Math.abs(dy) * h) / 2
    const cx = x + w / 2
    const cy = y + h / 2
    const grad = ctx.createLinearGradient(cx - dx * len, cy - dy * len, cx + dx * len, cy + dy * len)
    for (const stop of paint.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
    return grad
  }
  const grad = ctx.createRadialGradient(x + (w * paint.cx) / 100, y + (h * paint.cy) / 100, 0, x + w / 2, y + h / 2, Math.max(w, h) * 0.75)
  for (const stop of paint.stops) grad.addColorStop(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  return grad
}

function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  const rr = Math.max(0, Math.min(r, Math.min(w, h) / 2))
  ctx.beginPath()
  ctx.moveTo(x + rr, y)
  ctx.lineTo(x + w - rr, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr)
  ctx.lineTo(x + w, y + h - rr)
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h)
  ctx.lineTo(x + rr, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr)
  ctx.lineTo(x, y + rr)
  ctx.quadraticCurveTo(x, y, x + rr, y)
  ctx.closePath()
}

function drawImageClipped(ctx: CanvasRenderingContext2D, image: HTMLImageElement | null | undefined, x: number, y: number, w: number, h: number, r: number) {
  if (!image || !image.complete || image.naturalWidth <= 0 || w <= 0 || h <= 0) return
  ctx.save()
  roundRectPath(ctx, x, y, w, h, r)
  ctx.clip()
  ctx.drawImage(image, x, y, w, h)
  ctx.restore()
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number, ellipsis: string): string {
  if (maxWidth <= 0 || ctx.measureText(text).width <= maxWidth) return text
  let out = text
  while (out.length > 0 && ctx.measureText(out + ellipsis).width > maxWidth) out = out.slice(0, -1)
  return out + ellipsis
}

function drawDiagonalStripes(
  ctx: CanvasRenderingContext2D,
  rect: { x: number; y: number; w: number; h: number },
  stripeWidth: number,
  stripeGap: number,
  angleDeg: number,
  color = 'rgba(0,0,0,0.18)',
) {
  const sw = Math.max(1, stripeWidth)
  const sg = Math.max(0, stripeGap)
  const angle = ((Number.isFinite(angleDeg) ? angleDeg : 0) * Math.PI) / 180
  ctx.save()
  ctx.strokeStyle = color
  ctx.lineWidth = sw
  ctx.translate(rect.x, rect.y)
  ctx.rotate(angle)
  const span = rect.w + rect.h
  for (let p = -span; p < span; p += sw + sg) {
    ctx.beginPath()
    ctx.moveTo(p, -span)
    ctx.lineTo(p, span)
    ctx.stroke()
  }
  ctx.restore()
}

function drawLabel(ctx: CanvasRenderingContext2D, config: ProgressConfig, values: ProgressValues, rect: { x: number; y: number; w: number; h: number }) {
  const style = config.labelStyle
  if (!style.visible) return
  const font = progressParseFont(String(style.font || '14px arial, sans-serif'))
  ctx.save()
  ctx.font = progressFontSpec(font)
  ctx.fillStyle = canvasPaint(ctx, style.color, rect.x, rect.y, rect.w, rect.h, 'rgb(99,164,255)')
  ctx.textBaseline = 'middle'
  const pos = String(style.position || 'right')
  const offsetX = Number(style.offsetX) || 0
  const offsetY = Number(style.offsetY) || 0
  const rotate = ((Number(style.rotate) || 0) * Math.PI) / 180
  const rawWidth = Number(style.width) || 0
  const maxWidth = rawWidth > 0 ? rawWidth : rect.w
  const text = style.overflow === 'ellipsis' ? truncateText(ctx, values.labelText, maxWidth, String(style.ellipsis || '...')) : values.labelText
  const tw = ctx.measureText(text).width
  let x = rect.x
  let y = rect.y + rect.h / 2
  if (pos === 'right') { x = rect.x; ctx.textAlign = 'left' }
  else if (pos === 'left') { x = rect.x + rect.w; ctx.textAlign = 'right' }
  else if (pos === 'top') { x = rect.x + rect.w / 2; y = rect.y + rect.h / 2; ctx.textAlign = 'center' }
  else if (pos === 'bottom') { x = rect.x + rect.w / 2; y = rect.y + rect.h / 2; ctx.textAlign = 'center' }
  else { x = rect.x + rect.w / 2; y = rect.y + rect.h / 2; ctx.textAlign = 'center' }
  ctx.translate(x + offsetX, y + offsetY)
  if (rotate) ctx.rotate(rotate)
  if (style.shadowColor) {
    ctx.shadowColor = String(style.shadowColor)
    ctx.shadowBlur = Number(style.shadowBlur) || 0
    ctx.shadowOffsetX = Number(style.shadowOffsetX) || 0
    ctx.shadowOffsetY = Number(style.shadowOffsetY) || 0
  }
  ctx.fillText(text, 0, 0)
  ctx.restore()
  void tw
}

function drawLine(ctx: CanvasRenderingContext2D, w: number, h: number, config: ProgressConfig, values: ProgressValues, images: ProgressImageMap) {
  const ls = config.lineTypeStyle
  const bs = config.backLineStyle
  const ps = config.progressLineStyle
  const label = config.labelStyle
  const vertical = Boolean(ls.vertical)
  const font = progressParseFont(String(label.font || '14px arial, sans-serif'))
  const labelVisible = Boolean(label.visible)
  const pos = String(label.position || 'right')
  ctx.save()
  ctx.font = progressFontSpec(font)
  const labelWidth = labelVisible ? Math.max(Number(label.width) || 0, ctx.measureText(values.labelText).width + Number(label.leftGap || 0) + Number(label.rightGap || 0)) : 0
  const labelHeight = labelVisible ? font.fontSize + 6 : 0
  let track = { x: 0, y: 0, w, h }
  let labelRect = { x: 0, y: 0, w: 0, h: 0 }
  if (labelVisible) {
    if (pos === 'right') {
      track = { x: 0, y: 0, w: Math.max(0, w - labelWidth), h }
      labelRect = { x: w - labelWidth + Number(label.leftGap || 0), y: 0, w: labelWidth - Number(label.leftGap || 0), h }
    } else if (pos === 'left') {
      track = { x: labelWidth, y: 0, w: Math.max(0, w - labelWidth), h }
      labelRect = { x: 0, y: 0, w: labelWidth - Number(label.rightGap || 0), h }
    } else if (pos === 'top') {
      track = { x: 0, y: labelHeight, w, h: Math.max(0, h - labelHeight) }
      labelRect = { x: 0, y: 0, w, h: labelHeight }
    } else if (pos === 'bottom') {
      track = { x: 0, y: 0, w, h: Math.max(0, h - labelHeight) }
      labelRect = { x: 0, y: h - labelHeight, w, h: labelHeight }
    } else {
      labelRect = { x: 0, y: 0, w, h }
    }
  }
  const backW = Math.max(0, Number(bs.width) || 0)
  const progW = Math.max(0, Number(ps.width) || 0)
  const gap = Math.max(0, Number(ls.gapToBackLine) || 0)
  const round = config.roundLinecap
  const backRadius = Number(bs.cornerRadius) || (round ? backW / 2 : 0)
  const progRadius = Number(ls.cornerRadius) || (round ? progW / 2 : 0)
  const trackX = vertical ? track.x + (track.w - backW) / 2 : track.x
  const trackY = vertical ? track.y : track.y + (track.h - backW) / 2
  const trackLen = vertical ? track.h : track.w
  const trackRect = vertical ? { x: trackX, y: trackY, w: backW, h: trackLen } : { x: trackX, y: trackY, w: trackLen, h: backW }
  ctx.save()
  if (bs.image && images[String(bs.image)]) {
    drawImageClipped(ctx, images[String(bs.image)], trackRect.x, trackRect.y, trackRect.w, trackRect.h, backRadius)
  } else {
    ctx.fillStyle = canvasPaint(ctx, bs.color, trackRect.x, trackRect.y, trackRect.w, trackRect.h, 'rgba(176,209,255,0.12)')
    roundRectPath(ctx, trackRect.x, trackRect.y, trackRect.w, trackRect.h, backRadius)
    ctx.fill()
  }
  if (ls.stripeBackLine) {
    const stripeWidthNum = Number(ls.stripeWidth)
    const stripeGapNum = Number(ls.stripeGap)
    const stripeAngleNum = Number(ls.stripeAngle)
    ctx.save()
    roundRectPath(ctx, trackRect.x, trackRect.y, trackRect.w, trackRect.h, backRadius)
    ctx.clip()
    drawDiagonalStripes(
      ctx,
      trackRect,
      Number.isFinite(stripeWidthNum) && stripeWidthNum > 0 ? stripeWidthNum : 1,
      Number.isFinite(stripeGapNum) ? stripeGapNum : 2,
      Number.isFinite(stripeAngleNum) ? stripeAngleNum : 30,
    )
    ctx.restore()
  }
  ctx.restore()
  const innerX = vertical ? track.x + (track.w - progW) / 2 + gap : track.x + gap
  const innerY = vertical ? track.y + gap : track.y + (track.h - progW) / 2 + gap
  const innerLen = Math.max(0, trackLen - gap * 2)
  const fillLen = innerLen * values.ratio
  const successLen = innerLen * values.successRatio
  const progRect = vertical ? { x: innerX, y: innerY + innerLen - fillLen, w: progW, h: fillLen } : { x: innerX, y: innerY, w: fillLen, h: progW }
  const successRect = vertical ? { x: innerX, y: innerY + innerLen - successLen, w: progW, h: successLen } : { x: innerX, y: innerY, w: successLen, h: progW }
  ctx.save()
  ctx.shadowColor = String(ps.shadowColor || '') || 'transparent'
  ctx.shadowBlur = Number(ps.shadowBlur) || 0
  ctx.shadowOffsetX = Number(ps.shadowOffsetX) || 0
  ctx.shadowOffsetY = Number(ps.shadowOffsetY) || 0
  if (fillLen > 0) {
    ctx.save()
    roundRectPath(ctx, progRect.x, progRect.y, progRect.w, progRect.h, progRadius)
    ctx.clip()
    const image = ls.image && images[String(ls.image)]
    if (image) {
      drawImageClipped(ctx, image, progRect.x, progRect.y, progRect.w, progRect.h, progRadius)
    } else if (ls.clipImage && images[String(ls.clipImage)]) {
      drawImageClipped(ctx, images[String(ls.clipImage)], innerX, innerY, vertical ? progW : innerLen, vertical ? innerLen : progW, progRadius)
    } else {
      const gradientRect = ps.gradientAlongShape === false
        ? progRect
        : vertical
          ? { x: innerX, y: innerY, w: progW, h: innerLen }
          : { x: innerX, y: innerY, w: innerLen, h: progW }
      ctx.fillStyle = canvasPaint(ctx, ps.color, gradientRect.x, gradientRect.y, gradientRect.w, gradientRect.h, 'rgb(61,94,255)')
      ctx.fillRect(progRect.x, progRect.y, progRect.w, progRect.h)
      if (ls.endShape === 'shear' || ls.endShape === 'diamond') {
        const e = Math.min(Number(ls.endShapeWidth) || 0, Math.min(progRect.w, progRect.h))
        if (e > 0) {
          ctx.beginPath()
          if (vertical) {
            ctx.moveTo(progRect.x, progRect.y + progRect.h)
            ctx.lineTo(progRect.x + progRect.w, progRect.y + progRect.h)
            if (ls.endShape === 'shear') ctx.lineTo(progRect.x + progRect.w, progRect.y + e)
            else { ctx.lineTo(progRect.x + progRect.w / 2, progRect.y); ctx.lineTo(progRect.x, progRect.y + e) }
          } else {
            ctx.moveTo(progRect.x, progRect.y)
            ctx.lineTo(progRect.x + progRect.w, progRect.y)
            if (ls.endShape === 'shear') ctx.lineTo(progRect.x + progRect.w - e, progRect.y + progRect.h)
            else { ctx.lineTo(progRect.x + progRect.w, progRect.y + progRect.h / 2); ctx.lineTo(progRect.x + progRect.w - e, progRect.y + progRect.h) }
          }
          ctx.closePath()
          ctx.fill()
        }
      }
      if (ls.stripe && Number(ls.stripeWidth) > 0 && Number(ls.stripeGap) >= 0) {
        const sw = Math.max(1, Number(ls.stripeWidth) || 1)
        const sg = Math.max(0, Number(ls.stripeGap) || 0)
        const angle = Number(ls.stripeAngle)
        drawDiagonalStripes(ctx, progRect, sw, sg, Number.isFinite(angle) ? angle : 0)
      }
    }
    ctx.restore()
  }
  if (successLen > 0) {
    ctx.save()
    ctx.fillStyle = canvasPaint(ctx, ps.successColor, successRect.x, successRect.y, successRect.w, successRect.h, 'rgb(82,196,26)')
    roundRectPath(ctx, successRect.x, successRect.y, successRect.w, successRect.h, progRadius)
    ctx.fill()
    ctx.restore()
  }
  const pointer = ls.pointerImage && images[String(ls.pointerImage)]
  if (pointer) {
    const pwNum = Number(ls.pointerImageWidth)
    const phNum = Number(ls.pointerImageHeight)
    const pw = Number.isFinite(pwNum) ? Math.max(0, pwNum) : 4
    const ph = Number.isFinite(phNum) ? Math.max(0, phNum) : 4
    const ox = Number(ls.pointerImageOffsetX) || 0
    const oy = Number(ls.pointerImageOffsetY) || 0
    const px = vertical ? progRect.x + progRect.w / 2 - pw / 2 + ox : progRect.x + progRect.w - pw / 2 + ox
    const py = vertical ? progRect.y + progRect.h - ph / 2 + oy : progRect.y + progRect.h / 2 - ph / 2 + oy
    ctx.drawImage(pointer, px, py, pw, ph)
  }
  ctx.restore()
  drawLabel(ctx, config, values, labelRect)
  ctx.restore()
}

function drawCircle(ctx: CanvasRenderingContext2D, w: number, h: number, config: ProgressConfig, values: ProgressValues, images: ProgressImageMap) {
  const type = config.progressType
  const style = type === 'dashboard' ? config.dashboardTypeStyle : config.ringTypeStyle
  const bs = config.backLineStyle
  const ps = config.progressLineStyle
  const maxRadius = Math.min(w, h) / 2
  const radiusNum = Number(style.radius)
  const radiusRaw = Number.isFinite(radiusNum) ? radiusNum : 50
  const radius = Math.min(maxRadius, radiusRaw <= 1 ? radiusRaw * maxRadius : radiusRaw)
  const cx = w / 2
  const cy = h / 2
  const openAngleNum = Number(style.openAngle)
  const openAngle = Math.max(0, Math.min(359, Number.isFinite(openAngleNum) ? openAngleNum : 75))
  const openDir = String(style.openDirection || 'bottom')
  let startDeg: number
  let sweepDeg: number
  let clockwise = true
  if (type === 'dashboard') {
    startDeg = openDir === 'top' ? openAngle / 2 - 90 : openDir === 'bottom' ? 90 + openAngle / 2 : openDir === 'left' ? 180 + openAngle / 2 : openAngle / 2
    sweepDeg = 360 - openAngle
  } else {
    const startAngleNum = Number(style.startAngle)
    startDeg = Number.isFinite(startAngleNum) ? startAngleNum : -90
    sweepDeg = 360
    clockwise = style.clockwise !== false
  }
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const backW = Math.max(0, Number(bs.width) || 0)
  const progW = Math.max(0, Number(ps.width) || 0)
  const round = config.roundLinecap
  const arc = (radius2: number, start: number, end: number, color: string | CanvasGradient, width: number) => {
    if (width <= 0 || Math.abs(end - start) < 0.0001) return
    ctx.beginPath()
    ctx.arc(cx, cy, Math.max(0.1, radius2), toRad(start), toRad(end), !clockwise)
    ctx.lineWidth = width
    ctx.lineCap = round ? 'round' : 'butt'
    ctx.strokeStyle = color
    ctx.stroke()
  }
  ctx.save()
  const baseStart = clockwise ? startDeg : startDeg + sweepDeg
  const baseEnd = clockwise ? startDeg + sweepDeg : startDeg
  const backIcon = style.stripeBackLineIcon && images[String(style.stripeBackLineIcon)]
  const backColor = canvasPaint(ctx, bs.color, cx - radius, cy - radius, radius * 2, radius * 2, 'rgba(176,209,255,0.12)')
  if (!style.stripeBackLine) {
    arc(radius - backW / 2, baseStart, baseEnd, backColor, backW)
  } else if (backIcon) {
    const gapDeg = Math.max(0.5, Number(style.stripeGapAngle) || 6)
    const step = gapDeg * 2
    const size = Math.max(2, backW)
    for (let d = 0; d < sweepDeg; d += step) {
      const angle = clockwise ? startDeg + d + gapDeg / 2 : startDeg + sweepDeg - d - gapDeg / 2
      const ang = toRad(angle)
      const dist = radius - backW / 2
      ctx.drawImage(backIcon, cx + Math.cos(ang) * dist - size / 2, cy + Math.sin(ang) * dist - size / 2, size, size)
    }
  } else {
    const gapDeg = Math.max(0.5, Number(style.stripeGapAngle) || 6)
    const step = gapDeg * 2
    for (let d = 0; d < sweepDeg; d += step) {
      const a0 = clockwise ? startDeg + d : startDeg + sweepDeg - d
      const a1 = clockwise ? Math.min(startDeg + sweepDeg, startDeg + d + gapDeg) : Math.max(startDeg, startDeg + sweepDeg - d - gapDeg)
      arc(radius - backW / 2, a0, a1, backColor, backW)
    }
  }
  const progressSweep = sweepDeg * values.ratio
  const successSweep = sweepDeg * values.successRatio
  const pStart = clockwise ? startDeg : startDeg + sweepDeg - progressSweep
  const pEnd = clockwise ? startDeg + progressSweep : startDeg + sweepDeg
  const fullBounds = { x: cx - radius, y: cy - radius, w: radius * 2, h: radius * 2 }
  let gradientBounds = fullBounds
  if (ps.gradientAlongShape === false && progressSweep > 0) {
    const points: Array<[number, number]> = [[cx, cy]]
    const steps = 16
    for (let i = 0; i <= steps; i += 1) {
      const angle = ((pStart + ((pEnd - pStart) * i) / steps) * Math.PI) / 180
      points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius])
    }
    let minX = Infinity
    let minY = Infinity
    let maxX = -Infinity
    let maxY = -Infinity
    for (const [px, py] of points) {
      minX = Math.min(minX, px)
      minY = Math.min(minY, py)
      maxX = Math.max(maxX, px)
      maxY = Math.max(maxY, py)
    }
    gradientBounds = { x: minX, y: minY, w: Math.max(1, maxX - minX), h: Math.max(1, maxY - minY) }
  }
  const progColor = canvasPaint(ctx, ps.color, gradientBounds.x, gradientBounds.y, gradientBounds.w, gradientBounds.h, 'rgb(61,94,255)')
  ctx.save()
  ctx.shadowColor = String(ps.shadowColor || '') || 'transparent'
  ctx.shadowBlur = Number(ps.shadowBlur) || 0
  ctx.shadowOffsetX = Number(ps.shadowOffsetX) || 0
  ctx.shadowOffsetY = Number(ps.shadowOffsetY) || 0
  if (progressSweep > 0) {
    const stripeWidthNum = Number(style.stripeWidth)
    const useStripe = style.stripe && Number.isFinite(stripeWidthNum) && stripeWidthNum > 0
    if (useStripe) {
      const gapDeg = Math.max(0.5, Number(style.stripeGapAngle) || 6)
      const segDeg = Math.max(0.5, Math.min(gapDeg, stripeWidthNum * 2))
      const step = segDeg + gapDeg
      const stripeIcon = style.stripeIcon && images[String(style.stripeIcon)]
      const iconSize = Math.max(2, progW)
      for (let d = 0; d < progressSweep; d += step) {
        if (stripeIcon) {
          const angle = clockwise ? startDeg + d + segDeg / 2 : startDeg + sweepDeg - d - segDeg / 2
          const ang = toRad(angle)
          ctx.drawImage(
            stripeIcon,
            cx + Math.cos(ang) * (radius - progW / 2) - iconSize / 2,
            cy + Math.sin(ang) * (radius - progW / 2) - iconSize / 2,
            iconSize,
            iconSize,
          )
        } else {
          const a0 = clockwise ? startDeg + d : startDeg + sweepDeg - d
          const a1 = clockwise ? Math.min(startDeg + progressSweep, startDeg + d + segDeg) : Math.max(startDeg + sweepDeg - progressSweep, startDeg + sweepDeg - d - segDeg)
          arc(radius - progW / 2, a0, a1, progColor, progW)
        }
      }
    } else if (style.pathMode && style.pathImage && images[String(style.pathImage)]) {
      const img = images[String(style.pathImage)]!
      const step = Math.max(1, Number(style.pathImageGapAngle) || 1)
      const decrement = Math.max(0, Number(style.pathImageSizeDecrementValue) || 0)
      let idx = 0
      for (let d = 0; d <= progressSweep; d += step, idx += 1) {
        const ang = toRad(clockwise ? startDeg + d : startDeg + sweepDeg - d)
        const size = Math.max(2, progW - idx * decrement)
        const px = cx + Math.cos(ang) * (radius - progW / 2)
        const py = cy + Math.sin(ang) * (radius - progW / 2)
        ctx.drawImage(img, px - size / 2, py - size / 2, size, size)
      }
    } else {
      arc(radius - progW / 2, pStart, pEnd, progColor, progW)
    }
  }
  if (successSweep > 0) {
    const sStart = clockwise ? startDeg : startDeg + sweepDeg - successSweep
    const sEnd = clockwise ? startDeg + successSweep : startDeg + sweepDeg
    arc(radius - progW / 2, sStart, sEnd, canvasPaint(ctx, ps.successColor, cx - radius, cy - radius, radius * 2, radius * 2, 'rgb(82,196,26)'), progW)
  }
  const pointer = style.pointerImage && images[String(style.pointerImage)]
  if (pointer) {
    const pwNum = Number(style.pointerImageWidth)
    const phNum = Number(style.pointerImageHeight)
    const pw = Number.isFinite(pwNum) ? Math.max(0, pwNum) : 4
    const ph = Number.isFinite(phNum) ? Math.max(0, phNum) : 4
    const offset = Number(style.pointerImageOffset) || 0
    const endDeg = clockwise ? startDeg + progressSweep : startDeg + sweepDeg - progressSweep
    const rad = toRad(endDeg)
    const pr = radius - progW / 2 + offset
    ctx.drawImage(pointer, cx + Math.cos(rad) * pr - pw / 2, cy + Math.sin(rad) * pr - ph / 2, pw, ph)
  }
  ctx.restore()
  const labelStyle = config.labelStyle
  if (labelStyle.visible) {
    const pos = String(labelStyle.position || 'right')
    const font = progressParseFont(String(labelStyle.font || '14px arial, sans-serif'))
    ctx.font = progressFontSpec(font)
    const tw = ctx.measureText(values.labelText).width
    const th = font.fontSize + 6
    let rect = { x: 0, y: 0, w, h }
    if (pos === 'right') rect = { x: cx + radius + Number(labelStyle.leftGap || 0), y: cy - th / 2, w: Math.max(1, w - (cx + radius)), h: th }
    else if (pos === 'left') rect = { x: 0, y: cy - th / 2, w: Math.max(1, cx - radius - Number(labelStyle.rightGap || 0)), h: th }
    else if (pos === 'top') rect = { x: 0, y: cy - radius - th - 4, w, h: th }
    else if (pos === 'bottom') rect = { x: 0, y: cy + radius + 4, w, h: th }
    else rect = { x: cx - tw / 2, y: cy - th / 2, w: tw, h: th }
    drawLabel(ctx, config, values, rect)
  }
  ctx.restore()
}

export function drawProgress(ctx: CanvasRenderingContext2D, width: number, height: number, config: ProgressConfig, values: ProgressValues, images: ProgressImageMap = {}) {
  ctx.save()
  ctx.clearRect(0, 0, width, height)
  if (config.progressType === 'line') drawLine(ctx, width, height, config, values, images)
  else drawCircle(ctx, width, height, config, values, images)
  ctx.restore()
}

export function drawProgressForNode(ctx: CanvasRenderingContext2D, node: Node2D, images: ProgressImageMap = {}) {
  const config = resolveProgressConfig(node.widgetConfig ?? {}, node)
  const values = resolveProgressValues(node)
  drawProgress(ctx, node.width, node.height, config, values, images)
}
