import { Group, Line } from 'react-konva'
import type { Node2D } from '@twin-studio/schema'
import type { WidgetDefinition } from '../types'
import { ArrowHead, type ArrowHeadStyle } from './arrow-head'
import { build3DLayerNodes, grayColor } from './pipe2d'
import { paintFallbackColor, paintToKonvaProps } from './paint'

type EdgeRenderType =
  | 'default'
  | 'points'
  | 'boundary'
  | 'cross'
  | 'flex2'
  | 'ortho2'
  | 'h.v2'
  | 'v.h2'
  | 'extend.north2'
  | 'extend.south2'
  | 'extend.west2'
  | 'extend.east2'

function resolveEdgeRenderType(node: Node2D): EdgeRenderType {
  const raw = node.edgeStyle ?? (node.type === 'cross-line' ? 'cross' : 'points')
  if (raw === 'straight') return 'default'
  if (raw === 'ortho') return 'ortho2'
  return raw as EdgeRenderType
}

function buildCurvedPath(ax: number, ay: number, bx: number, by: number): number[] {
  const dx = bx - ax
  const dy = by - ay
  if (Math.hypot(dx, dy) < 1) return [ax, ay, bx, by]
  const vertical = Math.abs(dy) > Math.abs(dx)
  const c1x = vertical ? ax : ax + dx * 0.5
  const c1y = vertical ? ay + dy * 0.5 : ay
  const c2x = vertical ? bx : bx - dx * 0.5
  const c2y = vertical ? by - dy * 0.5 : by
  const out: number[] = []
  const steps = 24
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps
    const mt = 1 - t
    const x = mt * mt * mt * ax + 3 * mt * mt * t * c1x + 3 * mt * t * t * c2x + t * t * t * bx
    const y = mt * mt * mt * ay + 3 * mt * mt * t * c1y + 3 * mt * t * t * c2y + t * t * t * by
    out.push(x, y)
  }
  return out
}

function buildCrossBridgePath(ax: number, ay: number, bx: number, by: number): number[] {
  const dx = bx - ax
  const dy = by - ay
  const len = Math.hypot(dx, dy)
  if (len < 32) return [ax, ay, bx, by]
  const ux = dx / len
  const uy = dy / len
  const nx = -uy
  const ny = ux
  const r = Math.min(14, Math.max(5, len * 0.1))
  const cx = ax + ux * (len / 2)
  const cy = ay + uy * (len / 2)
  const out: number[] = [ax, ay]
  const steps = 12
  for (let i = 0; i <= steps; i += 1) {
    const theta = Math.PI * (1 - i / steps)
    out.push(
      cx + ux * r * Math.cos(theta) + nx * r * Math.sin(theta),
      cy + uy * r * Math.cos(theta) + ny * r * Math.sin(theta),
    )
  }
  out.push(bx, by)
  return out
}

function roundPolyline(points: number[], radius: number): number[] {
  if (radius <= 0 || points.length < 6) return points
  const pts: Array<[number, number]> = []
  for (let i = 0; i < points.length; i += 2) pts.push([points[i]!, points[i + 1]!])
  const out: number[] = [pts[0]![0], pts[0]![1]]
  for (let i = 1; i < pts.length - 1; i += 1) {
    const prev = pts[i - 1]!
    const cur = pts[i]!
    const next = pts[i + 1]!
    const v1x = prev[0] - cur[0]
    const v1y = prev[1] - cur[1]
    const v2x = next[0] - cur[0]
    const v2y = next[1] - cur[1]
    const len1 = Math.hypot(v1x, v1y)
    const len2 = Math.hypot(v2x, v2y)
    if (len1 < 0.001 || len2 < 0.001) {
      out.push(cur[0], cur[1])
      continue
    }
    const r = Math.min(radius, len1 / 2, len2 / 2)
    const p1x = cur[0] + (v1x / len1) * r
    const p1y = cur[1] + (v1y / len1) * r
    const p2x = cur[0] + (v2x / len2) * r
    const p2y = cur[1] + (v2y / len2) * r
    out.push(p1x, p1y)
    const steps = 6
    for (let s = 1; s < steps; s += 1) {
      const t = s / steps
      const mt = 1 - t
      const qx = mt * mt * p1x + 2 * mt * t * cur[0] + t * t * p2x
      const qy = mt * mt * p1y + 2 * mt * t * cur[1] + t * t * p2y
      out.push(qx, qy)
    }
    out.push(p2x, p2y)
  }
  const last = pts[pts.length - 1]!
  out.push(last[0], last[1])
  return out
}

export const edgeWidget: WidgetDefinition = {
  type: 'edge',
  label: '连线',
  category: 'basic',
  inIconDesigner: true,
  interactiveDraw: 'edge',
  defaultSize: { width: 220, height: 40 },
  dataEditorKind: 'pipeline',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <path d="M4 18c6-8 14 6 20-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="4" cy="18" r="2.2" fill="currentColor" />
      <circle cx="24" cy="14" r="2.2" fill="currentColor" />
    </svg>
  ),
  renderCanvas: ({
    node,
    w,
    h,
    commonProps,
    selected,
    dashOffset,
    dashFlowOffset = 0,
    perfectDraw,
    shapeShadowProps,
    isGray,
  }) => {
    const baseWidth = Math.max(0.5, node.strokeWidth ?? 2)
    const baseColor = grayColor(node.stroke || '#38bdf8', Boolean(isGray)) ?? '#38bdf8'
    const border3dColor = grayColor(node.border3dColor || '#ffffff', Boolean(isGray)) ?? '#ffffff'
    const dashColor = grayColor(node.dashColor || '#ffffff', Boolean(isGray)) ?? '#ffffff'
    const dash3dColor = grayColor(node.dash3dColor || '#070A1C', Boolean(isGray)) ?? '#070A1C'
    const cap = node.capStyle ?? 'butt'
    const join = node.joinStyle ?? 'round'

    const ax = (node.edgeSourceAnchorX ?? 0) * w + (node.edgeSourceOffsetX ?? 0)
    const ay = (node.edgeSourceAnchorY ?? 0.5) * h + (node.edgeSourceOffsetY ?? 0)
    const bx = (node.edgeTargetAnchorX ?? 1) * w + (node.edgeTargetOffsetX ?? 0)
    const by = (node.edgeTargetAnchorY ?? 0.5) * h + (node.edgeTargetOffsetY ?? 0)

    const renderType = resolveEdgeRenderType(node)
    const ratio = Math.min(1, Math.max(0, node.edgeOrtho ?? 0.5))
    const sourceVertical = node.edgeSourceAnchorY === 0 || node.edgeSourceAnchorY === 1
    const targetVertical = node.edgeTargetAnchorY === 0 || node.edgeTargetAnchorY === 1
    const margin = 24
    let rawPoints: number[]
    let roundCorners = true
    let bridge = false
    if (renderType === 'cross') {
      rawPoints = [ax, ay, bx, by]
      roundCorners = false
      bridge = true
    } else if (renderType === 'flex2') {
      rawPoints = buildCurvedPath(ax, ay, bx, by)
      roundCorners = false
    } else if (renderType === 'ortho2') {
      if (sourceVertical && targetVertical) {
        const midY = ay + (by - ay) * ratio
        rawPoints = [ax, ay, ax, midY, bx, midY, bx, by]
      } else {
        const midX = ax + (bx - ax) * ratio
        rawPoints = [ax, ay, midX, ay, midX, by, bx, by]
      }
    } else if (renderType === 'h.v2') {
      rawPoints = [ax, ay, bx, ay, bx, by]
    } else if (renderType === 'v.h2') {
      rawPoints = [ax, ay, ax, by, bx, by]
    } else if (renderType === 'extend.north2') {
      const outY = Math.min(ay, by) - margin
      rawPoints = [ax, ay, ax, outY, bx, outY, bx, by]
    } else if (renderType === 'extend.south2') {
      const outY = Math.max(ay, by) + margin
      rawPoints = [ax, ay, ax, outY, bx, outY, bx, by]
    } else if (renderType === 'extend.west2') {
      const outX = Math.min(ax, bx) - margin
      rawPoints = [ax, ay, outX, ay, outX, by, bx, by]
    } else if (renderType === 'extend.east2') {
      const outX = Math.max(ax, bx) + margin
      rawPoints = [ax, ay, outX, ay, outX, by, bx, by]
    } else {
      rawPoints = [ax, ay, bx, by]
      roundCorners = false
    }
    const points = bridge
      ? buildCrossBridgePath(ax, ay, bx, by)
      : roundCorners
        ? roundPolyline(rawPoints, Math.max(0, node.cornerRadius ?? 0))
        : rawPoints

    const borderDash =
      node.borderDashPattern && node.borderDashPattern.length > 0
        ? node.borderDashPattern
        : node.borderPattern === 'dotted'
          ? [Math.max(1, baseWidth), Math.max(3, baseWidth * 2)]
          : node.borderPattern === 'dashed'
            ? [Math.max(6, baseWidth * 2), Math.max(4, baseWidth * 1.5)]
            : undefined

    const dashWidth = Math.max(0.5, node.dashWidth ?? baseWidth)
    const dashPattern =
      node.dashCustomPattern && node.dashCustomPattern.length > 0
        ? node.dashCustomPattern
        : node.dashPattern === 'dotted'
          ? [dashWidth, Math.max(3, dashWidth * 2)]
          : node.dashPattern === 'solid'
            ? undefined
            : node.dashEnabled || node.dashPattern === 'dashed'
              ? [Math.max(6, dashWidth * 3), Math.max(4, dashWidth * 2)]
              : undefined

    const flowEnabled = node.flowEnabled ?? false
    const flowLength = Math.max(2, node.flowLength ?? 24)
    const flowGap = Math.max(0, node.flowGap ?? 12)
    const flowStep = node.flowStep ?? 5
    const flowSpeed = Math.max(0, node.flowSpeed ?? 1)
    const flowBegin = node.flowBeginPercent ?? 0
    const flowPrecision = Math.max(0.1, node.flowPrecision ?? 1)
    const flowCycle = flowLength + flowGap
    const flowDashOffset =
      (flowBegin * flowCycle - (dashOffset * flowStep * flowSpeed) / flowPrecision) % flowCycle
    const flowColor = grayColor(node.flowGradientColor || baseColor, Boolean(isGray)) ?? baseColor
    const flowEdgeColor = grayColor(node.flowGradientEdgeColor || flowColor, Boolean(isGray)) ?? flowColor
    const flowGradient = node.flowGradient ?? true
    const dashFlow = node.dashFlow ? (node.dashOffset ?? 0) - dashFlowOffset : (node.dashOffset ?? 0)

    const edgeWidth = Math.max(0, node.edgeWidth ?? 0)
    const edgeColor = grayColor(node.edgeColor || '#0b1220', Boolean(isGray)) ?? '#0b1220'

    const sourceScale = Math.max(0.1, node.edgeSourceArrowScale ?? 1)
    const targetScale = Math.max(0.1, node.edgeTargetArrowScale ?? 1)
    const sourceStyle = (node.edgeSourceArrowStyle ?? 'concave') as ArrowHeadStyle
    const targetStyle = (node.edgeTargetArrowStyle ?? 'concave') as ArrowHeadStyle
    const pointCount = Math.floor(points.length / 2)
    const sourceAngle = pointCount >= 2
      ? (Math.atan2(points[1]! - points[3]!, points[0]! - points[2]!) * 180) / Math.PI
      : (Math.atan2(ay - by, ax - bx) * 180) / Math.PI
    const targetAngle = pointCount >= 2
      ? (Math.atan2(points[points.length - 1]! - points[points.length - 3]!, points[points.length - 2]! - points[points.length - 4]!) * 180) / Math.PI
      : (Math.atan2(by - ay, bx - ax) * 180) / Math.PI
    const arrowBaseSize = Math.max(9, baseWidth * 4)

    const xs = [ax, bx]
    const ys = [ay, by]
    const minX = Math.min(...xs)
    const maxX = Math.max(...xs)
    const minY = Math.min(...ys)
    const maxY = Math.max(...ys)

    return (
      <Group {...commonProps}>
        {selected ? (
          <Line
            points={points}
            stroke="#38bdf8"
            strokeWidth={baseWidth + 7}
            opacity={0.25}
            lineCap="round"
            lineJoin="round"
            dash={[6, 4]}
            listening={false}
            perfectDrawEnabled={false}
          />
        ) : null}
        {edgeWidth > 0 ? (
          <Line
            points={points}
            {...paintToKonvaProps(edgeColor, '#0b1220', w, h, 'stroke')}
            strokeWidth={baseWidth + edgeWidth * 2}
            hitStrokeWidth={0}
            lineCap={cap}
            lineJoin={join}
            listening={false}
            perfectDrawEnabled={perfectDraw}
          />
        ) : null}
        {node.edgeGap && node.edgeGap > 0 ? (
          <Line
            points={points}
            stroke="transparent"
            strokeWidth={baseWidth + node.edgeGap * 2}
            listening={false}
          />
        ) : null}
        {node.border3d
          ? build3DLayerNodes(
              points,
              paintFallbackColor(baseColor, '#38bdf8'),
              paintFallbackColor(border3dColor, '#ffffff'),
              baseWidth,
              borderDash,
              undefined,
              cap,
              join,
            )
          : null}
        <Line
          points={points}
          {...paintToKonvaProps(baseColor, '#38bdf8', w, h, 'stroke')}
          strokeWidth={baseWidth}
          hitStrokeWidth={Math.max(16, baseWidth * 4)}
          dash={borderDash}
          lineCap={cap}
          lineJoin={join}
          perfectDrawEnabled={perfectDraw}
          {...shapeShadowProps}
        />
        {node.dashEnabled && dashPattern ? (
          <>
            <Line
              points={points}
              {...paintToKonvaProps(dashColor, '#ffffff', w, h, 'stroke')}
              strokeWidth={dashWidth}
              dash={dashPattern}
              dashOffset={dashFlow}
              lineCap={cap}
              lineJoin={join}
              listening={false}
              perfectDrawEnabled={perfectDraw}
            />
            {node.dash3d
              ? build3DLayerNodes(
                  points,
                  paintFallbackColor(dashColor, '#ffffff'),
                  paintFallbackColor(dash3dColor, '#070A1C'),
                  dashWidth,
                  dashPattern,
                  dashFlow,
                  cap,
                  join,
                )
              : null}
          </>
        ) : null}
        {flowEnabled ? (
          <Line
            points={points}
            {...(flowGradient
              ? {
                  stroke: paintFallbackColor(flowColor, '#38bdf8'),
                  strokeLinearGradientStartPoint: { x: minX, y: minY },
                  strokeLinearGradientEndPoint: { x: maxX, y: maxY },
                  strokeLinearGradientColorStops: [0, paintFallbackColor(flowEdgeColor, '#38bdf8'), 0.5, paintFallbackColor(flowColor, '#38bdf8'), 1, paintFallbackColor(flowEdgeColor, '#38bdf8')],
                }
              : paintToKonvaProps(flowColor, '#38bdf8', w, h, 'stroke'))}
            strokeWidth={Math.max(1.5, baseWidth * 0.65)}
            dash={[flowLength, flowGap]}
            dashOffset={flowDashOffset}
            lineCap="butt"
            lineJoin={join}
            opacity={0.95}
            listening={false}
            perfectDrawEnabled={false}
          />
        ) : null}
        {node.edgeSourceArrowShow ? (
          <ArrowHead
            x={ax}
            y={ay}
            rotation={sourceAngle}
            style={sourceStyle}
            size={arrowBaseSize * sourceScale}
            color={paintFallbackColor(baseColor, '#38bdf8')}
            strokeWidth={baseWidth}
          />
        ) : null}
        {node.edgeTargetArrowShow ? (
          <ArrowHead
            x={bx}
            y={by}
            rotation={targetAngle}
            style={targetStyle}
            size={arrowBaseSize * targetScale}
            color={paintFallbackColor(baseColor, '#38bdf8')}
            strokeWidth={baseWidth}
          />
        ) : null}
      </Group>
    )
  },
}
