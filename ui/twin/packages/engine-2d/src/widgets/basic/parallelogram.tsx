import { Group, Line } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

export const parallelogramWidget: WidgetDefinition = {
  type: 'parallelogram',
  label: '平行四边形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><polygon points="8,7 24,7 20,21 4,21" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
  renderCanvas: ({ w, h, commonProps, effectiveFill, strokeProps, shapeDashProps, shapePatternProps, dash3dProps, renderInsetShadow }) => {
    const pts = [w * 0.2, 0, w, 0, w * 0.8, h, 0, h]
    return (
      <Group {...commonProps}>
        <Line points={pts} closed {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
        {shapePatternProps ? <Line points={pts} closed {...shapePatternProps} /> : null}
        <Line points={pts} closed fill="transparent" {...strokeProps} />
        {shapeDashProps ? <Line points={pts} closed fill="transparent" {...shapeDashProps} /> : null}
        {dash3dProps ? <Line points={pts} closed fill="transparent" {...dash3dProps} /> : null}
        {renderInsetShadow()}
      </Group>
    )
  },
}
