import type { Node2D } from '@twin-studio/schema'
import { Circle, Group, Line, Rect } from 'react-konva'

import { heatmapColorAt, parseHeatmapGradientStops } from './heatmapStyle'

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value))
}

export function Heatmap2DCanvas({
  node,
  w,
  h,
  commonProps,
  effectiveFill,
  strokeProps,
}: {
  node: Node2D
  w: number
  h: number
  commonProps: Record<string, unknown>
  effectiveFill?: string
  strokeProps?: Record<string, unknown>
}) {
  const wc = node.widgetConfig ?? {}
  const cornerRadius = node.cornerRadius ?? 8
  const hasPoly = Boolean(node.points && node.points.length >= 3)
  const polyPts = hasPoly ? node.points! : []
  const flatPoly = polyPts.flatMap(([px, py]) => [px, py])
  const areaW = Math.max(10, wc.areaWidth ?? w)
  const areaH = Math.max(10, wc.areaHeight ?? h)
  const scaleX = w / areaW
  const scaleY = h / areaH
  const offsetX = wc.offsetX ?? 0
  const offsetY = wc.offsetY ?? 0
  const radius = Math.max(4, (wc.heatRadius ?? 50) * Math.min(scaleX, scaleY))
  const blur = clamp(wc.heatBlur ?? 0.85, 0, 1)
  const minValue = Number(node.minValue ?? 0)
  const maxValue = Number(node.maxValue ?? 30)
  const range = maxValue > minValue ? maxValue - minValue : 1
  const stops = parseHeatmapGradientStops(wc.heatGradientStops)
  const colorAt = (t: number) => heatmapColorAt(stops, t)

  const dataSpots = [
    { x: 0.36, y: 0.44, radiusFactor: 1, value: 22 },
    { x: 0.62, y: 0.56, radiusFactor: 0.85, value: 8 },
    { x: 0.5, y: 0.34, radiusFactor: 0.65, value: 15 },
  ]
  const softStop = clamp(0.22 + blur * 0.55, 0.22, 0.86)
  const outerOpacity = clamp(0.35 + blur * 0.65, 0.35, 1)

  return (
    <Group {...commonProps}>
      {hasPoly ? (
        <Line
          points={flatPoly}
          closed
          fill={effectiveFill || 'rgba(11,18,32,0.55)'}
          {...(strokeProps ?? {})}
        />
      ) : (
        <Rect
          width={w}
          height={h}
          cornerRadius={cornerRadius}
          fill={effectiveFill || '#0b1220'}
          {...(strokeProps ?? {})}
        />
      )}
      <Group
        clipFunc={
          hasPoly
            ? (ctx) => {
                ctx.beginPath()
                polyPts.forEach(([px, py], i) => {
                  if (i === 0) ctx.moveTo(px, py)
                  else ctx.lineTo(px, py)
                })
                ctx.closePath()
              }
            : undefined
        }
        clipX={hasPoly ? undefined : 2}
        clipY={hasPoly ? undefined : 2}
        clipWidth={hasPoly ? undefined : Math.max(4, w - 4)}
        clipHeight={hasPoly ? undefined : Math.max(4, h - 4)}
        listening={false}
      >
        {dataSpots.map((spot, index) => {
          const normalized = clamp((spot.value - minValue) / range, 0, 1)
          const spotRadius = radius * spot.radiusFactor
          const x = (spot.x * areaW + offsetX) * scaleX
          const y = (spot.y * areaH + offsetY) * scaleY
          return (
            <Circle
              key={index}
              x={x}
              y={y}
              radius={spotRadius}
              opacity={outerOpacity}
              fillRadialGradientStartPoint={{ x: 0, y: 0 }}
              fillRadialGradientStartRadius={0}
              fillRadialGradientEndPoint={{ x: 0, y: 0 }}
              fillRadialGradientEndRadius={spotRadius}
              fillRadialGradientColorStops={[
                0,
                colorAt(normalized),
                softStop,
                colorAt(normalized * 0.55),
                1,
                colorAt(0),
              ]}
            />
          )
        })}
      </Group>
    </Group>
  )
}
