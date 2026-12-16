import type { Node2D } from '@twin-studio/schema'

const PALETTE = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee', '#fb7185']

function parseRgb(color: string): [number, number, number] {
  const clean = color.replace('#', '').trim()
  if (clean.length === 3) {
    return [
      parseInt(clean[0]! + clean[0]!, 16),
      parseInt(clean[1]! + clean[1]!, 16),
      parseInt(clean[2]! + clean[2]!, 16),
    ]
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return [r, g, b]
    }
  }
  return [56, 189, 248]
}

function shadeColor(color: string, factor: number, alpha = 1): string {
  const [r, g, b] = parseRgb(color)
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)))
  return `rgba(${clamp(r * factor)},${clamp(g * factor)},${clamp(b * factor)},${alpha})`
}

function clipAngleRanges(a0: number, a1: number, winStart: number, winEnd: number): Array<[number, number]> {
  const out: Array<[number, number]> = []
  const TWO_PI = Math.PI * 2
  for (let k = -2; k <= 2; k++) {
    const ws = winStart + k * TWO_PI
    const we = winEnd + k * TWO_PI
    const s = Math.max(a0, ws)
    const e = Math.min(a1, we)
    if (e - s > 0.001) out.push([s, e])
  }
  return out
}

function formatSliceLabel(tpl: string, name: string, value: number, pct: number): string {
  return tpl
    .replace(/\{b\}/g, name)
    .replace(/\{a\}/g, name)
    .replace(/\{c\}/g, String(value))
    .replace(/\{d\}/g, pct.toFixed(1))
}

interface Slice3D {
  name: string
  value: number
  percent: number
  color: string
  a0: number
  a1: number
  aMid: number
  cx: number
  cy: number
}

export function drawPie3DCanvas(
  ctx: CanvasRenderingContext2D,
  node: Node2D,
  width: number,
  height: number,
): void {
  const cfg = node.chartConfig ?? {}
  const cd = node.chartData
  const primaryColor = node.stroke && node.stroke !== 'transparent' ? node.stroke : PALETTE[0]!
  const palette = cfg.colors && cfg.colors.length > 0 ? cfg.colors : [primaryColor, ...PALETTE.slice(1)]
  const titleText = (node.text ?? '').trim()
  const hasTitle = titleText.length > 0
  const showLegend = Boolean(node.chartShowLegend)
  const legendPos = cfg.legendPosition ?? 'top'

  const rawItems =
    cd?.pieItems && cd.pieItems.length > 0
      ? cd.pieItems
      : [
          { value: 42, name: '空调系统', color: primaryColor },
          { value: 31, name: '算力机柜', color: PALETTE[1]! },
          { value: 19, name: '配电储能', color: PALETTE[2]! },
          { value: 14, name: '照明其他', color: PALETTE[3]! },
        ]
  const items = cfg.pieShowZero === false ? rawItems.filter((it) => it.value > 0) : rawItems
  const total = items.reduce((acc, it) => acc + Math.max(0, it.value), 0)
  if (items.length === 0 || total <= 0) return

  const cxBase = width * ((cfg.centerX ?? 50) / 100)
  const cyBase = height * ((cfg.centerY ?? (hasTitle ? 55 : 50)) / 100)
  const minDim = Math.min(width, height)
  const outerPct = (cfg.outerRadius ?? 72) / 100
  const innerPct = Math.min(outerPct - 0.04, Math.max(0, (cfg.innerRadius ?? 22) / 100))
  const rx = (minDim / 2) * outerPct
  const rInX = (minDim / 2) * innerPct
  const scaleY = Math.max(0.35, Math.min(0.95, cfg.pie3dScale ?? 0.58))
  const ry = rx * scaleY
  const rInY = rInX * scaleY
  const depth = Math.max(2, cfg.pieDepth ?? 20)
  const clockwise = cfg.pieClockwise !== false
  const startRad = (-(cfg.startAngle ?? 90) * Math.PI) / 180
  const totalRad = ((cfg.pieTotalAngle ?? 360) * Math.PI) / 180
  const gapRad = ((cfg.padAngle ?? 0) * Math.PI) / 180
  const explodeOffset = cfg.pie3dOffset ?? 0
  const bottomVisible = cfg.pie3dBottomVisible !== false
  const borderColor = cfg.pieBorderColor && cfg.pieBorderColor !== 'transparent' ? cfg.pieBorderColor : 'rgba(15,23,42,0.55)'
  const borderWidth = cfg.pieBorderWidth ?? 1

  const slices: Slice3D[] = []
  let cursor = startRad
  for (let i = 0; i < items.length; i++) {
    const it = items[i]!
    const frac = Math.max(0, it.value) / total
    const rawSpan = totalRad * frac
    const halfGap = Math.min(gapRad / 2, rawSpan * 0.3)
    const dir = clockwise ? 1 : -1
    const s0 = cursor + dir * halfGap
    const s1 = cursor + dir * (rawSpan - halfGap)
    cursor += dir * rawSpan
    const a0 = Math.min(s0, s1)
    const a1 = Math.max(s0, s1)
    if (a1 - a0 < 0.002) continue
    const aMid = (a0 + a1) / 2
    const cx = cxBase + Math.cos(aMid) * explodeOffset
    const cy = cyBase + Math.sin(aMid) * explodeOffset * scaleY - depth * 0.35
    slices.push({
      name: it.name,
      value: it.value,
      percent: frac * 100,
      color: palette[i % palette.length]!,
      a0,
      a1,
      aMid,
      cx,
      cy,
    })
  }

  const drawTopOrBottomAnnulus = (s: Slice3D, yOffset: number, fillStyle: string | CanvasGradient, stroke?: string) => {
    ctx.beginPath()
    ctx.ellipse(s.cx, s.cy + yOffset, rx, ry, 0, s.a0, s.a1, false)
    if (rInX > 0.5) {
      ctx.ellipse(s.cx, s.cy + yOffset, rInX, rInY, 0, s.a1, s.a0, true)
    } else {
      ctx.lineTo(s.cx, s.cy + yOffset)
    }
    ctx.closePath()
    ctx.fillStyle = fillStyle
    ctx.fill()
    if (stroke && borderWidth > 0) {
      ctx.strokeStyle = stroke
      ctx.lineWidth = borderWidth
      ctx.stroke()
    }
  }

  const drawCurvedWall = (
    s: Slice3D,
    a0: number,
    a1: number,
    radX: number,
    radY: number,
    isInner: boolean,
  ) => {
    ctx.beginPath()
    ctx.ellipse(s.cx, s.cy, radX, radY, 0, a0, a1, false)
    ctx.lineTo(s.cx + Math.cos(a1) * radX, s.cy + depth + Math.sin(a1) * radY)
    ctx.ellipse(s.cx, s.cy + depth, radX, radY, 0, a1, a0, true)
    ctx.closePath()

    const grad = ctx.createLinearGradient(s.cx - radX, s.cy, s.cx + radX, s.cy)
    if (isInner) {
      grad.addColorStop(0, shadeColor(s.color, 0.42))
      grad.addColorStop(0.5, shadeColor(s.color, 0.62))
      grad.addColorStop(1, shadeColor(s.color, 0.38))
    } else {
      grad.addColorStop(0, shadeColor(s.color, 0.48))
      grad.addColorStop(0.35, shadeColor(s.color, 0.78))
      grad.addColorStop(0.7, shadeColor(s.color, 0.68))
      grad.addColorStop(1, shadeColor(s.color, 0.42))
    }
    ctx.fillStyle = grad
    ctx.fill()
  }

  const drawRadialSideFace = (s: Slice3D, angle: number, shade: number) => {
    const xOut = s.cx + Math.cos(angle) * rx
    const yOut = s.cy + Math.sin(angle) * ry
    const xIn = s.cx + Math.cos(angle) * rInX
    const yIn = s.cy + Math.sin(angle) * rInY
    ctx.beginPath()
    ctx.moveTo(xIn, yIn)
    ctx.lineTo(xOut, yOut)
    ctx.lineTo(xOut, yOut + depth)
    ctx.lineTo(xIn, yIn + depth)
    ctx.closePath()
    ctx.fillStyle = shadeColor(s.color, shade)
    ctx.fill()
  }

  // 1. Bottom shadow & bottom face
  if (bottomVisible) {
    ctx.save()
    ctx.shadowColor = 'rgba(0,0,0,0.45)'
    ctx.shadowBlur = 14
    ctx.shadowOffsetY = 6
    for (const s of slices) {
      drawTopOrBottomAnnulus(s, depth, shadeColor(s.color, 0.36))
    }
    ctx.restore()
  }

  // 2. Inner cylindrical hole walls (back half: sin(a) <= 0 => [PI, 2*PI])
  if (rInX > 0.5) {
    const innerWalls: Array<{ s: Slice3D; a0: number; a1: number; depthKey: number }> = []
    for (const s of slices) {
      for (const [c0, c1] of clipAngleRanges(s.a0, s.a1, Math.PI, Math.PI * 2)) {
        innerWalls.push({ s, a0: c0, a1: c1, depthKey: Math.sin((c0 + c1) / 2) })
      }
    }
    innerWalls.sort((a, b) => a.depthKey - b.depthKey)
    for (const w of innerWalls) {
      drawCurvedWall(w.s, w.a0, w.a1, rInX, rInY, true)
    }
  }

  // 3. Radial cut side faces (visible when gap, explode, or partial arc)
  if (gapRad > 0.001 || explodeOffset > 0.5 || (cfg.pieTotalAngle ?? 360) < 359) {
    const sideFaces: Array<{ s: Slice3D; angle: number; shade: number; ySort: number }> = []
    for (const s of slices) {
      sideFaces.push({ s, angle: s.a0, shade: 0.56, ySort: s.cy + Math.sin(s.a0) * ry * 0.5 })
      sideFaces.push({ s, angle: s.a1, shade: 0.64, ySort: s.cy + Math.sin(s.a1) * ry * 0.5 })
    }
    sideFaces.sort((a, b) => a.ySort - b.ySort)
    for (const f of sideFaces) {
      drawRadialSideFace(f.s, f.angle, f.shade)
    }
  }

  // 4. Outer cylindrical walls (front half: sin(a) >= 0 => [0, PI])
  const outerWalls: Array<{ s: Slice3D; a0: number; a1: number; depthKey: number }> = []
  for (const s of slices) {
    for (const [c0, c1] of clipAngleRanges(s.a0, s.a1, 0, Math.PI)) {
      outerWalls.push({ s, a0: c0, a1: c1, depthKey: Math.sin((c0 + c1) / 2) })
    }
  }
  outerWalls.sort((a, b) => a.depthKey - b.depthKey)
  for (const w of outerWalls) {
    drawCurvedWall(w.s, w.a0, w.a1, rx, ry, false)
  }

  // 5. Top faces (sorted back-to-front)
  const topSorted = [...slices].sort((a, b) => Math.sin(a.aMid) - Math.sin(b.aMid))
  for (const s of topSorted) {
    const topGrad = ctx.createLinearGradient(s.cx, s.cy - ry, s.cx, s.cy + ry)
    topGrad.addColorStop(0, shadeColor(s.color, 1.15))
    topGrad.addColorStop(0.55, shadeColor(s.color, 0.98))
    topGrad.addColorStop(1, shadeColor(s.color, 0.82))
    drawTopOrBottomAnnulus(s, 0, topGrad, borderColor)
  }

  // 6. Inner labels
  const labelFontSize = cfg.labelFontSize ?? 10
  if (cfg.pieInnerLabelVisible) {
    const innerTpl = cfg.pieInnerLabelFormatter?.trim() || '{d}%'
    ctx.save()
    ctx.font = `600 ${labelFontSize}px Inter, system-ui, sans-serif`
    ctx.fillStyle = cfg.pieInnerLabelColor ?? '#f8fafc'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const s of slices) {
      const midR = (rx + rInX) / 2
      const lx = s.cx + Math.cos(s.aMid) * midR
      const ly = s.cy + Math.sin(s.aMid) * midR * scaleY
      ctx.fillText(formatSliceLabel(innerTpl, s.name, s.value, s.percent), lx, ly)
    }
    ctx.restore()
  }

  // 7. Outer labels & elbow leader lines
  if (cfg.showLabel !== false) {
    const outerTpl = cfg.pieOuterLabelFormatter?.trim() || '{b} {d}%'
    const lineLen = cfg.labelLineLength ?? 12
    const lineColor = cfg.pieLabelLineColor ?? 'rgba(148,163,184,0.65)'
    const labelColor = cfg.labelColor ?? '#cbd5e1'
    ctx.save()
    ctx.font = `500 ${labelFontSize}px Inter, system-ui, sans-serif`
    ctx.textBaseline = 'middle'
    const usedYLeft: number[] = []
    const usedYRight: number[] = []
    const avoidOverlap = cfg.pieAvoidLabelOverlap !== false

    for (const s of slices) {
      const cos = Math.cos(s.aMid)
      const sin = Math.sin(s.aMid)
      const isRight = cos >= 0
      const p0x = s.cx + cos * rx * 0.92
      const p0y = s.cy + sin * ry * 0.92
      const p1x = s.cx + cos * (rx + lineLen)
      let p1y = s.cy + sin * (ry + lineLen * 0.8)
      if (avoidOverlap) {
        const bucket = isRight ? usedYRight : usedYLeft
        for (let iter = 0; iter < 6; iter++) {
          if (bucket.every((y) => Math.abs(y - p1y) >= labelFontSize + 3)) break
          p1y += sin >= 0 ? labelFontSize + 3 : -(labelFontSize + 3)
        }
        bucket.push(p1y)
      }
      const p2x = p1x + (isRight ? lineLen : -lineLen)

      ctx.beginPath()
      ctx.moveTo(p0x, p0y)
      ctx.lineTo(p1x, p1y)
      ctx.lineTo(p2x, p1y)
      ctx.strokeStyle = lineColor
      ctx.lineWidth = 1
      ctx.stroke()

      ctx.beginPath()
      ctx.arc(p0x, p0y, 2, 0, Math.PI * 2)
      ctx.fillStyle = s.color
      ctx.fill()

      ctx.fillStyle = labelColor
      ctx.textAlign = isRight ? 'left' : 'right'
      ctx.fillText(formatSliceLabel(outerTpl, s.name, s.value, s.percent), p2x + (isRight ? 4 : -4), p1y)
    }
    ctx.restore()
  }

  // 8. Title
  if (hasTitle) {
    ctx.save()
    const align = cfg.titleAlign ?? 'left'
    ctx.font = `600 ${cfg.titleFontSize ?? 12}px Inter, system-ui, sans-serif`
    ctx.fillStyle = node.textColor ?? '#e2e8f0'
    ctx.textBaseline = 'top'
    ctx.textAlign = align === 'center' ? 'center' : align === 'right' ? 'right' : 'left'
    const tx = align === 'center' ? width / 2 : align === 'right' ? width - 8 : 8
    ctx.fillText(titleText, tx, 6)
    ctx.restore()
  }

  // 9. Legend
  if (showLegend) {
    ctx.save()
    ctx.font = `500 10px Inter, system-ui, sans-serif`
    ctx.textBaseline = 'middle'
    const legColor = cfg.legendColor ?? '#94a3b8'
    if (legendPos === 'left' || legendPos === 'right') {
      const lx = legendPos === 'left' ? 8 : width - 64
      const startY = Math.max(24, height / 2 - (slices.length * 15) / 2)
      slices.forEach((s, idx) => {
        const y = startY + idx * 15
        ctx.fillStyle = s.color
        ctx.fillRect(lx, y - 3, 8, 6)
        ctx.fillStyle = legColor
        ctx.textAlign = 'left'
        ctx.fillText(s.name, lx + 12, y)
      })
    } else {
      const ly = legendPos === 'bottom' ? height - 10 : 12
      let curX = 12
      slices.forEach((s) => {
        ctx.fillStyle = s.color
        ctx.fillRect(curX, ly - 3, 8, 6)
        ctx.fillStyle = legColor
        ctx.textAlign = 'left'
        ctx.fillText(s.name, curX + 12, ly)
        curX += 18 + ctx.measureText(s.name).width + 8
      })
    }
    ctx.restore()
  }
}
