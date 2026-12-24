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
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps, dash3dProps, renderInsetShadow }) => (
    <Group {...commonProps}>
      {node.shapeCircle === true ? (
        <>
          <Circle x={w / 2} y={h / 2} radius={Math.min(w, h) / 2} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} {...strokeProps} />
          {dash3dProps ? <Circle x={w / 2} y={h / 2} radius={Math.min(w, h) / 2} fill="transparent" {...dash3dProps} /> : null}
        </>
      ) : (
        <>
          <Ellipse x={w / 2} y={h / 2} radiusX={w / 2} radiusY={h / 2} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} {...strokeProps} />
          {dash3dProps ? <Ellipse x={w / 2} y={h / 2} radiusX={w / 2} radiusY={h / 2} fill="transparent" {...dash3dProps} /> : null}
        </>
      )}
      {renderInsetShadow(Math.min(w, h) / 2)}
    </Group>
  ),
}
