import { Group, Star } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

export const starWidget: WidgetDefinition = {
  type: 'star',
  label: '五角星',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><polygon points="14,3 17.3,10.2 25,11 19.2,16.2 20.8,24 14,20 7.2,24 8.8,16.2 3,11 10.7,10.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.6" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps, shapeDashProps, shapePatternProps, dash3dProps }) => {
    const r = Math.min(w, h) / 2
    const ratio = Math.min(0.95, Math.max(0.05, node.starRatio ?? 0.45))
    return (
      <Group {...commonProps}>
        <Star x={w / 2} y={h / 2} numPoints={5} innerRadius={r * ratio} outerRadius={r} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
        {shapePatternProps ? <Star x={w / 2} y={h / 2} numPoints={5} innerRadius={r * ratio} outerRadius={r} {...shapePatternProps} /> : null}
        <Star x={w / 2} y={h / 2} numPoints={5} innerRadius={r * ratio} outerRadius={r} fill="transparent" {...strokeProps} />
        {shapeDashProps ? <Star x={w / 2} y={h / 2} numPoints={5} innerRadius={r * ratio} outerRadius={r} fill="transparent" {...shapeDashProps} /> : null}
        {dash3dProps ? <Star x={w / 2} y={h / 2} numPoints={5} innerRadius={r * ratio} outerRadius={r} fill="transparent" {...dash3dProps} /> : null}
      </Group>
    )
  },
}
