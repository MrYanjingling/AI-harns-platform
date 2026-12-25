import { Group, Line, Text } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

export const diamondWidget: WidgetDefinition = {
  type: 'diamond',
  label: '菱形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><polygon points="14,3 25,14 14,25 3,14" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveTextColor, strokeProps, shapeDashProps, shapePatternProps, dash3dProps, renderInsetShadow }) => {
    const pts = [w / 2, 0, w, h / 2, w / 2, h, 0, h / 2]
    return (
      <Group {...commonProps}>
        <Line points={pts} closed {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
        {shapePatternProps ? <Line points={pts} closed {...shapePatternProps} /> : null}
        <Line points={pts} closed fill="transparent" {...strokeProps} />
        {shapeDashProps ? <Line points={pts} closed fill="transparent" {...shapeDashProps} /> : null}
        {dash3dProps ? <Line points={pts} closed fill="transparent" {...dash3dProps} /> : null}
        {node.text ? <Text width={w} height={h} align="center" verticalAlign="middle" text={node.text} {...paintToKonvaProps(effectiveTextColor, '#e2e8f0', w, h, 'fill')} fontSize={node.fontSize} /> : null}
        {renderInsetShadow()}
      </Group>
    )
  },
}
