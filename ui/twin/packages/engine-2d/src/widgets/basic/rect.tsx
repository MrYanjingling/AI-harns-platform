import { Group, Rect, Text } from 'react-konva'
import type { WidgetDefinition } from '../types'

export const rectWidget: WidgetDefinition = {
  type: 'rect',
  label: '矩形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><rect x="4" y="6" width="20" height="16" rx="0" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveTextColor, strokeProps, dash3dProps, renderInsetShadow }) => (
    <Group {...commonProps}>
      <Rect width={w} height={h} cornerRadius={0} fill={effectiveFill} {...strokeProps} />
      {dash3dProps ? <Rect width={w} height={h} cornerRadius={0} fill="transparent" {...dash3dProps} /> : null}
      {node.text ? (
        <Text width={w} height={h} align="center" verticalAlign="middle" text={node.text} fill={effectiveTextColor} fontSize={node.fontSize} />
      ) : null}
      {renderInsetShadow(0)}
    </Group>
  ),
}
