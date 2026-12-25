import type { Node2D } from '@twin-studio/schema'

function traceRegularPolygon(ctx: any, cx: number, cy: number, sides: number, radius: number) {
  const count = Math.max(3, Math.round(sides))
  for (let i = 0; i < count; i += 1) {
    const angle = (i * 2 * Math.PI) / count
    const x = cx + radius * Math.sin(angle)
    const y = cy - radius * Math.cos(angle)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function traceStar(ctx: any, cx: number, cy: number, numPoints: number, innerRadius: number, outerRadius: number) {
  const count = Math.max(1, Math.round(numPoints))
  for (let i = 0; i < count * 2; i += 1) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius
    const angle = (i * Math.PI) / count
    const x = cx + radius * Math.sin(angle)
    const y = cy - radius * Math.cos(angle)
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.closePath()
}

function tracePolyline(ctx: any, points: number[], closed: boolean) {
  for (let i = 0; i < points.length; i += 2) {
    const x = points[i]!
    const y = points[i + 1]!
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  if (closed) ctx.closePath()
}

/** 在画布坐标系中构建节点几何路径，供图标画布「转成裁切」的 clipFunc 使用 */
export function drawNodeClipPath(ctx: any, node: Node2D) {
  const w = Math.max(20, node.width)
  const h = Math.max(20, node.height)
  const cx = w / 2
  const cy = h / 2
  const minR = Math.min(w, h) / 2
  const offsetX = node.anchorX !== undefined ? w * node.anchorX : 0
  const offsetY = node.anchorY !== undefined ? h * node.anchorY : 0
  const sx = node.scaleX ?? 1
  const sy = node.scaleY ?? 1

  ctx.save()
  ctx.translate(node.x, node.y)
  if (node.rotation) ctx.rotate((node.rotation * Math.PI) / 180)
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy)
  if (offsetX || offsetY) ctx.translate(-offsetX, -offsetY)
  ctx.beginPath()

  const t = node.type
  if (t === 'circle') {
    if (node.shapeCircle === false) {
      if (ctx.ellipse) ctx.ellipse(cx, cy, cx, cy, 0, 0, Math.PI * 2)
      else ctx.arc(cx, cy, minR, 0, Math.PI * 2)
      ctx.closePath()
    } else if (ctx.arc) {
      ctx.arc(cx, cy, minR, 0, Math.PI * 2)
      ctx.closePath()
    } else {
      ctx.rect(0, 0, w, h)
    }
  } else if (t === 'ellipse') {
    if (node.shapeCircle === true) {
      if (ctx.arc) ctx.arc(cx, cy, minR, 0, Math.PI * 2)
      else ctx.ellipse?.(cx, cy, minR, minR, 0, 0, Math.PI * 2)
    } else if (ctx.ellipse) {
      ctx.ellipse(cx, cy, cx, cy, 0, 0, Math.PI * 2)
    } else {
      ctx.rect(0, 0, w, h)
    }
    ctx.closePath()
  } else if (t === 'round-rect' || t === 'rect') {
    const radius = Math.max(0, t === 'round-rect' ? (node.cornerRadius ?? 16) : (node.cornerRadius ?? 0))
    if (radius > 0 && ctx.roundRect) ctx.roundRect(0, 0, w, h, radius)
    else ctx.rect(0, 0, w, h)
    ctx.closePath()
  } else if (t === 'triangle') {
    tracePolyline(ctx, [cx, 0, w, h, 0, h], true)
  } else if (t === 'right-triangle') {
    tracePolyline(ctx, [0, 0, w, h, 0, h], true)
  } else if (t === 'diamond') {
    tracePolyline(ctx, [cx, 0, w, cy, cx, h, 0, cy], true)
  } else if (t === 'parallelogram') {
    tracePolyline(ctx, [w * 0.2, 0, w, 0, w * 0.8, h, 0, h], true)
  } else if (t === 'trapezoid') {
    tracePolyline(ctx, [w * 0.2, 0, w * 0.8, 0, w, h, 0, h], true)
  } else if (t === 'pentagon') {
    traceRegularPolygon(ctx, cx, cy, 5, minR)
  } else if (t === 'hexagon') {
    traceRegularPolygon(ctx, cx, cy, 6, minR)
  } else if (t === 'polygon') {
    traceRegularPolygon(ctx, cx, cy, Math.max(3, Math.round(node.sides || 6)), minR)
  } else if (t === 'star') {
    const ratio = Math.min(0.95, Math.max(0.05, node.starRatio ?? 0.45))
    traceStar(ctx, cx, cy, 5, minR * ratio, minR)
  } else if (t === 'pentagram') {
    const ratio = Math.min(0.95, Math.max(0.05, node.starRatio ?? 0.28))
    traceStar(ctx, cx, cy, 4, minR * ratio, minR)
  } else if (t === 'n-star') {
    const ratio = Math.min(0.95, Math.max(0.05, node.starRatio ?? 0.48))
    traceStar(ctx, cx, cy, Math.max(3, Math.min(24, Math.round(node.sides || 6))), minR * ratio, minR)
  } else if (t === 'irregular' || ((t === 'line' || t === 'dash-line' || t === 'pipe2d' || t === 'bus-line') && node.points && node.points.length >= 3)) {
    if (node.points && node.points.length >= 2) {
      const flat = node.points.flatMap(([px, py]) => [px, py])
      tracePolyline(ctx, flat, node.closePath ?? t === 'irregular')
    } else {
      ctx.rect(0, 0, w, h)
    }
  } else if (t === 'arc') {
    const startAngle = node.startAngle ?? 180
    const endAngle = node.endAngle ?? 360
    const closed = node.closePath ?? node.arcClose ?? true
    const circular = node.arcCircle !== false
    const rx = circular ? minR : w / 2
    const ry = circular ? minR : h / 2
    const start = (startAngle * Math.PI) / 180
    const end = (endAngle * Math.PI) / 180
    const steps = 48
    if (closed) ctx.moveTo(cx, cy)
    for (let i = 0; i <= steps; i += 1) {
      const a = start + (end - start) * (i / steps)
      const x = cx + Math.cos(a) * rx
      const y = cy + Math.sin(a) * ry
      if (i === 0 && !closed) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    if (closed) ctx.closePath()
  } else {
    ctx.rect(0, 0, w, h)
  }

  ctx.restore()
}
