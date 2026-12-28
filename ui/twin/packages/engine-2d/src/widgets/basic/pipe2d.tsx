import { Group, Line } from 'react-konva'
import type { ReactNode } from 'react'
import type { WidgetDefinition } from '../types'
import { paintFallbackColor, paintToKonvaProps } from './paint'

export function parseRgb(color: string): [number, number, number] | null {
  const value = color.trim()
  if (/^#[0-9a-fA-F]{3}$/.test(value)) {
    return [parseInt(value[1]! + value[1]!, 16), parseInt(value[2]! + value[2]!, 16), parseInt(value[3]! + value[3]!, 16)]
  }
  if (/^#[0-9a-fA-F]{6}$/.test(value)) {
    return [parseInt(value.slice(1, 3), 16), parseInt(value.slice(3, 5), 16), parseInt(value.slice(5, 7), 16)]
  }
  const rgb = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/i.exec(value)
  if (rgb) return [Math.round(Number(rgb[1])), Math.round(Number(rgb[2])), Math.round(Number(rgb[3]))]
  return null
}

export function grayColor(color: string | undefined, enabled: boolean): string | undefined {
  if (!color || !enabled) return color
  const trimmed = color.trim()
  if (trimmed === 'transparent' || trimmed === 'none') return trimmed
  const toGray = (r: number, g: number, b: number, a?: string) => {
    const lum = Math.round(0.299 * r + 0.587 * g + 0.114 * b)
    return a !== undefined ? `rgba(${lum}, ${lum}, ${lum}, ${a})` : `rgb(${lum}, ${lum}, ${lum})`
  }
  if (trimmed.startsWith('#')) {
    const hex = trimmed.slice(1)
    if (hex.length === 3) {
      return toGray(parseInt(hex[0]! + hex[0]!, 16), parseInt(hex[1]! + hex[1]!, 16), parseInt(hex[2]! + hex[2]!, 16))
    }
    if (hex.length >= 6) {
      return toGray(parseInt(hex.slice(0, 2), 16), parseInt(hex.slice(2, 4), 16), parseInt(hex.slice(4, 6), 16))
    }
    return color
  }
  const rgba = /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(trimmed)
  if (rgba) return toGray(Number(rgba[1]), Number(rgba[2]), Number(rgba[3]), rgba[4])
  return color
}

export function mixRgbColor(base: string, target: string, t: number): string {
  const a = parseRgb(base) ?? [0, 0, 0]
  const b = parseRgb(target) ?? [255, 255, 255]
  const k = Math.min(1, Math.max(0, t))
  return `rgb(${Math.round(a[0] + (b[0] - a[0]) * k)},${Math.round(a[1] + (b[1] - a[1]) * k)},${Math.round(a[2] + (b[2] - a[2]) * k)})`
}

export function build3DLayerNodes(
  points: number[],
  baseColor: string,
  targetColor: string,
  width: number,
  dash: number[] | undefined,
  dashOffset: number | undefined,
  cap: 'butt' | 'round' | 'square',
  join: 'miter' | 'round' | 'bevel',
  opacity = 1,
): ReactNode[] {
  const layers: ReactNode[] = []
  const steps = Math.max(3, Math.min(10, Math.ceil(width * 1.5)))
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1)
    const layerWidth = Math.max(0.4, width * (1 - t * 0.86))
    layers.push(
      <Line
        key={`l3d-${i}`}
        points={points}
        stroke={mixRgbColor(baseColor, targetColor, t)}
        strokeWidth={layerWidth}
        dash={dash}
        dashOffset={dashOffset}
        lineCap={cap}
        lineJoin={join}
        opacity={opacity}
        listening={false}
        perfectDrawEnabled={false}
      />,
    )
  }
  return layers
}

function samplePolyline(points: number[], distance: number): { x: number; y: number; angle: number } | null {
  if (points.length < 4) return null
  let remaining = distance
  for (let i = 0; i < points.length - 2; i += 2) {
    const x1 = points[i]!
    const y1 = points[i + 1]!
    const x2 = points[i + 2]!
    const y2 = points[i + 3]!
    const dx = x2 - x1
    const dy = y2 - y1
    const len = Math.hypot(dx, dy)
    if (len <= 0.0001) continue
    if (remaining <= len) {
      const t = remaining / len
      return { x: x1 + dx * t, y: y1 + dy * t, angle: Math.atan2(dy, dx) }
    }
    remaining -= len
  }
  return null
}

function polylineLength(points: number[]): number {
  let total = 0
  for (let i = 0; i < points.length - 2; i += 2) {
    total += Math.hypot(points[i + 2]! - points[i]!, points[i + 3]! - points[i + 1]!)
  }
  return total
}

function buildFlowArrowNodes(
  points: number[],
  spacing: number,
  offset: number,
  size: number,
  color: string,
): ReactNode[] {
  const total = polylineLength(points)
  const nodes: ReactNode[] = []
  if (total <= 0) return nodes
  let idx = 0
  for (let d = ((offset % spacing) + spacing) % spacing; d < total; d += spacing) {
    const sample = samplePolyline(points, d)
    if (!sample) continue
    const half = size / 2
    const cos = Math.cos(sample.angle)
    const sin = Math.sin(sample.angle)
    const nx = -sin
    const ny = cos
    const tip = { x: sample.x + cos * half, y: sample.y + sin * half }
    const base = { x: sample.x - cos * half, y: sample.y - sin * half }
    const wing = half * 0.78
    const p1 = { x: base.x + nx * wing, y: base.y + ny * wing }
    const p2 = { x: base.x - nx * wing, y: base.y - ny * wing }
    nodes.push(
      <Line
        key={`flow-arrow-${idx}`}
        points={[tip.x, tip.y, p1.x, p1.y, p2.x, p2.y]}
        closed
        fill={color}
        listening={false}
        perfectDrawEnabled={false}
      />,
    )
    idx += 1
  }
  return nodes
}

export const pipe2dWidget: WidgetDefinition = {
  type: 'pipe2d',
  label: '管线',
  category: 'basic',
  inIconDesigner: true,
  interactiveDraw: 'polyline',
  defaultSize: { width: 200, height: 28 },
  dataEditorKind: 'pipeline',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <path
        d="M3 19h10V9h12"
        fill="none"
        stroke="currentColor"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M3 19h10V9h12" fill="none" stroke="#0f172a" strokeWidth="1.2" strokeDasharray="3 3" />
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
    effectiveStrokeWidth,
    perfectDraw,
    shapeShadowProps,
    canvasScale = 1,
    isGray,
  }) => {
    const flat = (node.points ?? [
      [0, h / 2],
      [w, h / 2],
    ]).flat()
    const points = flat.length >= 4 ? flat : [0, h / 2, w, h / 2]
    const requestedWidth = Math.max(0.5, node.strokeWidth ?? effectiveStrokeWidth ?? 1)
    const baseWidth = node.borderWidthAbsolute ? requestedWidth / Math.max(0.1, canvasScale) : requestedWidth
    const baseColor = grayColor(node.stroke || '#979797', Boolean(isGray)) ?? '#979797'
    const border3dColor = grayColor(node.border3dColor || '#ffffff', Boolean(isGray)) ?? '#ffffff'
    const dashColor = grayColor(node.dashColor || '#ffffff', Boolean(isGray)) ?? '#ffffff'
    const dash3dColor = grayColor(node.dash3dColor || '#070A1C', Boolean(isGray)) ?? '#070A1C'
    const borderDash =
      node.borderDashPattern && node.borderDashPattern.length > 0
        ? node.borderDashPattern
        : node.borderPattern === 'dotted'
          ? [Math.max(1, baseWidth), Math.max(3, baseWidth * 2)]
          : node.borderPattern === 'dashed'
            ? [Math.max(6, baseWidth * 2), Math.max(4, baseWidth * 1.5)]
            : undefined
    const cap = node.capStyle ?? 'butt'
    const join = node.joinStyle ?? 'round'

    const dashWidth = Math.max(0.5, node.dashWidth ?? 1)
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

    const edgeWidth = Math.max(0, node.edgeWidth ?? 0)
    const edgeColor = grayColor(node.edgeColor || '#0b1220', Boolean(isGray)) ?? '#0b1220'

    const flowEnabled = node.flowEnabled ?? false
    const flowLength = Math.max(2, node.flowLength ?? 24)
    const flowGap = Math.max(0, node.flowGap ?? 12)
    const flowStep = node.flowStep ?? 5
    const flowBegin = node.flowBeginPercent ?? 0
    const flowPrecision = Math.max(0.1, node.flowPrecision ?? 1)
    const flowCycle = flowLength + flowGap
    const flowSpeed = Math.max(0, node.flowSpeed ?? 1)
    const flowDashOffset =
      (flowBegin * flowCycle - (dashOffset * flowStep * flowSpeed) / flowPrecision) % flowCycle
    const flowColor = grayColor(node.flowGradientColor || baseColor, Boolean(isGray)) ?? baseColor
    const flowEdgeColor = grayColor(node.flowGradientEdgeColor || flowColor, Boolean(isGray)) ?? flowColor
    const flowGradient = node.flowGradient ?? true
    const dashFlow = node.dashFlow ? (node.dashOffset ?? 0) - dashFlowOffset : (node.dashOffset ?? 0)
    const xs: number[] = []
    const ys: number[] = []
    for (let i = 0; i < points.length; i += 2) {
      xs.push(points[i]!)
      ys.push(points[i + 1]!)
    }
    const minX = Math.min(0, ...xs)
    const maxX = Math.max(1, ...xs)
    const minY = Math.min(0, ...ys)
    const maxY = Math.max(1, ...ys)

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
        {node.border3d
          ? build3DLayerNodes(
              points,
              paintFallbackColor(baseColor, '#979797'),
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
          {...paintToKonvaProps(baseColor, '#979797', w, h, 'stroke')}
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
        {flowEnabled && node.pipelinePreset !== 22 ? (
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
            strokeWidth={Math.max(1.5, baseWidth * (node.pipelinePreset && node.pipelinePreset >= 23 ? 1 : 0.65))}
            dash={[flowLength, flowGap]}
            dashOffset={flowDashOffset}
            lineCap="butt"
            lineJoin={join}
            opacity={0.95}
            listening={false}
            perfectDrawEnabled={false}
          />
        ) : null}
        {flowEnabled && node.pipelinePreset === 22
          ? buildFlowArrowNodes(
              points,
              Math.max(10, flowLength + flowGap),
              flowDashOffset,
              Math.max(4, flowLength),
              paintFallbackColor(flowColor, '#38bdf8'),
            )
          : null}
      </Group>
    )
  },
}
