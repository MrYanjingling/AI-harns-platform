import { Circle, Ellipse, Group, Text } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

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
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveTextColor, strokeProps, shapeDashProps, shapePatternProps, dash3dProps, renderInsetShadow }) => {
    if (node.shapeCircle === false) {
      const rx = w / 2
      const ry = h / 2
      return (
        <Group {...commonProps}>
          <Ellipse x={rx} y={ry} radiusX={rx} radiusY={ry} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
          {shapePatternProps ? <Ellipse x={rx} y={ry} radiusX={rx} radiusY={ry} {...shapePatternProps} /> : null}
          <Ellipse x={rx} y={ry} radiusX={rx} radiusY={ry} fill="transparent" {...strokeProps} />
          {shapeDashProps ? <Ellipse x={rx} y={ry} radiusX={rx} radiusY={ry} fill="transparent" {...shapeDashProps} /> : null}
          {dash3dProps ? <Ellipse x={rx} y={ry} radiusX={rx} radiusY={ry} fill="transparent" {...dash3dProps} /> : null}
          {node.text ? (
            <Text text={node.text} width={w} height={h} align="center" verticalAlign="middle" {...paintToKonvaProps(effectiveTextColor, '#e2e8f0', w, h, 'fill')} fontSize={node.fontSize} />
          ) : null}
          {renderInsetShadow(Math.min(rx, ry))}
        </Group>
      )
    }
    const r = Math.min(w, h) / 2
    const cx = w / 2
    const cy = h / 2
    return (
      <Group {...commonProps}>
        <Circle x={cx} y={cy} radius={r} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
        {shapePatternProps ? <Circle x={cx} y={cy} radius={r} {...shapePatternProps} /> : null}
        <Circle x={cx} y={cy} radius={r} fill="transparent" {...strokeProps} />
        {shapeDashProps ? <Circle x={cx} y={cy} radius={r} fill="transparent" {...shapeDashProps} /> : null}
        {dash3dProps ? <Circle x={cx} y={cy} radius={r} fill="transparent" {...dash3dProps} /> : null}
        {node.text ? (
          <Text x={cx - r} y={cy - r} text={node.text} width={r * 2} height={r * 2} align="center" verticalAlign="middle" {...paintToKonvaProps(effectiveTextColor, '#e2e8f0', r * 2, r * 2, 'fill')} fontSize={node.fontSize} />
        ) : null}
        {renderInsetShadow(r)}
      </Group>
    )
  },
}
