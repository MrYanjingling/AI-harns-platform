import { Circle, Ellipse, Group } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

export const ellipseWidget: WidgetDefinition = {
  type: 'ellipse',
  label: '椭圆形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><ellipse cx="14" cy="14" rx="10.5" ry="6.5" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps, shapeDashProps, shapePatternProps, dash3dProps, renderInsetShadow }) => {
    const circle = node.shapeCircle === true
    const cx = w / 2
    const cy = h / 2
    const rx = circle ? Math.min(w, h) / 2 : w / 2
    const ry = circle ? Math.min(w, h) / 2 : h / 2
    return (
      <Group {...commonProps}>
        {circle ? (
          <>
            <Circle x={cx} y={cy} radius={rx} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
            {shapePatternProps ? <Circle x={cx} y={cy} radius={rx} {...shapePatternProps} /> : null}
            <Circle x={cx} y={cy} radius={rx} fill="transparent" {...strokeProps} />
            {shapeDashProps ? <Circle x={cx} y={cy} radius={rx} fill="transparent" {...shapeDashProps} /> : null}
            {dash3dProps ? <Circle x={cx} y={cy} radius={rx} fill="transparent" {...dash3dProps} /> : null}
          </>
        ) : (
          <>
            <Ellipse x={cx} y={cy} radiusX={rx} radiusY={ry} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
            {shapePatternProps ? <Ellipse x={cx} y={cy} radiusX={rx} radiusY={ry} {...shapePatternProps} /> : null}
            <Ellipse x={cx} y={cy} radiusX={rx} radiusY={ry} fill="transparent" {...strokeProps} />
            {shapeDashProps ? <Ellipse x={cx} y={cy} radiusX={rx} radiusY={ry} fill="transparent" {...shapeDashProps} /> : null}
            {dash3dProps ? <Ellipse x={cx} y={cy} radiusX={rx} radiusY={ry} fill="transparent" {...dash3dProps} /> : null}
          </>
        )}
        {renderInsetShadow(Math.min(rx, ry))}
      </Group>
    )
  },
}
