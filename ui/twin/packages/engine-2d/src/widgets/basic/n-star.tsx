import { Group, Star } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

export const nStarWidget: WidgetDefinition = {
  type: 'n-star',
  label: '多角形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><polygon points="14,2.5 16.5,8.2 22.5,6.5 19.8,12.2 25.5,14 19.8,15.8 22.5,21.5 16.5,19.8 14,25.5 11.5,19.8 5.5,21.5 8.2,15.8 2.5,14 8.2,12.2 5.5,6.5 11.5,8.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps, shapeDashProps, shapePatternProps, dash3dProps, shapeShadowProps }) => {
    const numPoints = Math.max(3, Math.min(24, Math.round(node.sides || 6)))
    const outerR = Math.min(w, h) / 2
    const ratio = Math.min(0.95, Math.max(0.05, node.starRatio ?? 0.48))
    return (
      <Group {...commonProps}>
        <Star x={w / 2} y={h / 2} numPoints={numPoints} innerRadius={outerR * ratio} outerRadius={outerR} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
        {shapePatternProps ? <Star x={w / 2} y={h / 2} numPoints={numPoints} innerRadius={outerR * ratio} outerRadius={outerR} {...shapePatternProps} /> : null}
        <Star x={w / 2} y={h / 2} numPoints={numPoints} innerRadius={outerR * ratio} outerRadius={outerR} fill="transparent" {...strokeProps} {...shapeShadowProps} />
        {shapeDashProps ? <Star x={w / 2} y={h / 2} numPoints={numPoints} innerRadius={outerR * ratio} outerRadius={outerR} fill="transparent" {...shapeDashProps} /> : null}
        {dash3dProps ? <Star x={w / 2} y={h / 2} numPoints={numPoints} innerRadius={outerR * ratio} outerRadius={outerR} fill="transparent" {...dash3dProps} /> : null}
      </Group>
    )
  },
}
