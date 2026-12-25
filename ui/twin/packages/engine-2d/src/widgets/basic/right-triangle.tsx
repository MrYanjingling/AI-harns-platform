import { Group, Line } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

export const rightTriangleWidget: WidgetDefinition = {
  type: 'right-triangle',
  label: '直角三角形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><polygon points="5,5 23,22 5,22" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
  renderCanvas: ({ w, h, commonProps, effectiveFill, strokeProps, shapeDashProps, shapePatternProps, dash3dProps, renderInsetShadow }) => {
    const pts = [0, 0, w, h, 0, h]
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
