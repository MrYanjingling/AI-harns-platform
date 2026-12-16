import { Group, Star } from 'react-konva'
import type { WidgetDefinition } from '../types'

export const pentagramWidget: WidgetDefinition = {
  type: 'pentagram',
  label: '星形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><polygon points="14,2.5 16.5,11.5 25.5,14 16.5,16.5 14,25.5 11.5,16.5 2.5,14 11.5,11.5" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps, dash3dProps }) => {
    const r = Math.min(w, h) / 2
    const ratio = Math.min(0.95, Math.max(0.05, node.starRatio ?? 0.28))
    return (
      <Group {...commonProps}>
        <Star x={r} y={r} numPoints={4} innerRadius={r * ratio} outerRadius={r} fill={effectiveFill} {...strokeProps} />
        {dash3dProps ? <Star x={r} y={r} numPoints={4} innerRadius={r * ratio} outerRadius={r} fill="transparent" {...dash3dProps} /> : null}
      </Group>
    )
  },
}
