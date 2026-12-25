import { Group, RegularPolygon } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

export const polygonWidget: WidgetDefinition = {
  type: 'polygon',
  label: '多边形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><polygon points="14,3 22,6 25,14 21,23 11,24 4,18 5,9" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps, shapeDashProps, shapePatternProps, dash3dProps, renderInsetShadow }) => {
    const r = Math.min(w, h) / 2
    return (
      <Group {...commonProps}>
        <RegularPolygon x={w / 2} y={h / 2} sides={node.sides} radius={r} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
        {shapePatternProps ? <RegularPolygon x={w / 2} y={h / 2} sides={node.sides} radius={r} {...shapePatternProps} /> : null}
        <RegularPolygon x={w / 2} y={h / 2} sides={node.sides} radius={r} fill="transparent" {...strokeProps} />
        {shapeDashProps ? <RegularPolygon x={w / 2} y={h / 2} sides={node.sides} radius={r} fill="transparent" {...shapeDashProps} /> : null}
        {dash3dProps ? <RegularPolygon x={w / 2} y={h / 2} sides={node.sides} radius={r} fill="transparent" {...dash3dProps} /> : null}
        {renderInsetShadow()}
      </Group>
    )
  },
}
