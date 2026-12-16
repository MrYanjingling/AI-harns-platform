import { Circle, Ellipse, Group, Text } from 'react-konva'
import type { WidgetDefinition } from '../types'

export const circleWidget: WidgetDefinition = {
  type: 'circle',
  label: '圆形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><circle cx="14" cy="14" r="9" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveTextColor, strokeProps, dash3dProps, renderInsetShadow }) => {
    if (node.shapeCircle === false) {
      const rx = w / 2
      const ry = h / 2
      return (
        <Group {...commonProps}>
          <Ellipse x={rx} y={ry} radiusX={rx} radiusY={ry} fill={effectiveFill} {...strokeProps} />
          {dash3dProps ? <Ellipse x={rx} y={ry} radiusX={rx} radiusY={ry} fill="transparent" {...dash3dProps} /> : null}
          {node.text ? (
            <Text text={node.text} width={w} height={h} align="center" verticalAlign="middle" fill={effectiveTextColor} fontSize={node.fontSize} />
          ) : null}
          {renderInsetShadow(Math.min(rx, ry))}
        </Group>
      )
    }
    const r = Math.min(w, h) / 2
    return (
      <Group {...commonProps}>
        <Circle x={r} y={r} radius={r} fill={effectiveFill} {...strokeProps} />
        {dash3dProps ? <Circle x={r} y={r} radius={r} fill="transparent" {...dash3dProps} /> : null}
        {node.text ? (
          <Text text={node.text} width={r * 2} height={r * 2} align="center" verticalAlign="middle" fill={effectiveTextColor} fontSize={node.fontSize} />
        ) : null}
        {renderInsetShadow(r)}
      </Group>
    )
  },
}
