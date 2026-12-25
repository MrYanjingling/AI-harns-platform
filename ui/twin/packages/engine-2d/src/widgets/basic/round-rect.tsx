import { Group, Rect } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

export const roundRectWidget: WidgetDefinition = {
  type: 'round-rect',
  label: '圆角矩形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><rect x="4" y="6" width="20" height="16" rx="5.5" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps, shapeDashProps, shapePatternProps, dash3dProps, renderInsetShadow }) => {
    const cr = Math.max(0, node.cornerRadius ?? 16)
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={cr} {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
        {shapePatternProps ? <Rect width={w} height={h} cornerRadius={cr} {...shapePatternProps} /> : null}
        <Rect width={w} height={h} cornerRadius={cr} fill="transparent" {...strokeProps} />
        {shapeDashProps ? <Rect width={w} height={h} cornerRadius={cr} fill="transparent" {...shapeDashProps} /> : null}
        {dash3dProps ? <Rect width={w} height={h} cornerRadius={cr} fill="transparent" {...dash3dProps} /> : null}
        {renderInsetShadow(cr)}
      </Group>
    )
  },
}
