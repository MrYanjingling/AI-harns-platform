import { Group, Line } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintFallbackColor, paintToKonvaProps } from './paint'

export const irregularWidget: WidgetDefinition = {
  type: 'irregular',
  label: '不规则图形',
  category: 'basic',
  inIconDesigner: true,
  interactiveDraw: 'polygon',
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><path d="M5 19 L9 6 L21 8 L24 18 L15 23 Z" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /><circle cx="9" cy="6" r="1.8" fill="currentColor" /><circle cx="21" cy="8" r="1.8" fill="currentColor" /><circle cx="15" cy="23" r="1.8" fill="currentColor" /></svg>
  ),
  renderCanvas: ({
    node,
    w,
    h,
    commonProps,
    dashOffset,
    effectiveFill,
    effectiveStroke,
    effectiveStrokeWidth,
    strokeProps,
    dash3dProps,
  }) => {
    const rawPts =
      node.points && node.points.length >= 3
        ? node.points
        : [
            [w * 0.12, h * 0.82],
            [w * 0.34, h * 0.12],
            [w * 0.84, h * 0.24],
            [w * 0.94, h * 0.78],
            [w * 0.56, h * 0.94],
          ]
    const flat: number[] = rawPts.flatMap((pt) => [pt[0] ?? 0, pt[1] ?? 0])
    const closed = node.closePath ?? true

    const flowLength = Math.max(2, node.flowLength ?? 24)
    const flowGap = Math.max(0, node.flowGap ?? 12)
    const flowStep = node.flowStep ?? 5
    const flowSpeed = Math.max(0, node.flowSpeed ?? 1)
    const flowBegin = node.flowBeginPercent ?? 0
    const flowPrecision = Math.max(0.1, node.flowPrecision ?? 1)
    const flowCycle = flowLength + flowGap
    const flowDashOffset =
      (flowBegin * flowCycle - (dashOffset * flowStep * flowSpeed) / flowPrecision) % flowCycle
    const flowColor = node.flowGradientColor || effectiveStroke || node.stroke || '#38bdf8'
    const flowEdgeColor = node.flowGradientEdgeColor || flowColor
    const flowGradient = node.flowGradient ?? true

    return (
      <Group {...commonProps}>
        <Line points={flat} closed={closed} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} {...strokeProps} />
        {dash3dProps ? <Line points={flat} closed={closed} fill="transparent" {...dash3dProps} /> : null}
        {node.flowEnabled ? (
          <Line
            points={flat}
            closed={closed}
            {...(flowGradient
              ? {
                  stroke: paintFallbackColor(flowColor, '#38bdf8'),
                  strokeLinearGradientStartPoint: { x: 0, y: 0 },
                  strokeLinearGradientEndPoint: { x: w, y: h },
                  strokeLinearGradientColorStops: [0, paintFallbackColor(flowEdgeColor, '#38bdf8'), 0.5, paintFallbackColor(flowColor, '#38bdf8'), 1, paintFallbackColor(flowEdgeColor, '#38bdf8')],
                }
              : paintToKonvaProps(flowColor, '#38bdf8', w, h, 'stroke'))}
            strokeWidth={Math.max(1.5, effectiveStrokeWidth * 0.65)}
            dash={[flowLength, flowGap]}
            dashOffset={flowDashOffset}
            lineCap="butt"
            lineJoin={node.joinStyle ?? 'round'}
            opacity={0.95}
            listening={false}
            perfectDrawEnabled={false}
          />
        ) : null}
      </Group>
    )
  },
}
