import { Group, Rect } from 'react-konva'

import type { WidgetDefinition } from '../types'

export const zoneAreaWidget: WidgetDefinition = {
  type: 'zone-area',
  label: '业务分区框',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 180 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="6" width="20" height="16" rx="2.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" /><rect x="6" y="4" width="9" height="4" rx="1" fill="currentColor" /></svg>
  ),
  /** CDP comp.feature.area 没有任何专属属性，仅使用节点通用属性（基础/变换/阴影/标注/文本/选中） */
  getInspectorSections: () => [],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, shapeShadowProps }) => {
    const cr = node.cornerRadius ?? 0
    const fill = effectiveFill && effectiveFill !== 'transparent' ? effectiveFill : '#e6f5ff'
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={fill}
          opacity={0.3}
          {...shapeShadowProps}
        />
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill="transparent"
          stroke="#8ebdfa"
          strokeWidth={1}
          dash={[3, 3]}
          listening={false}
        />
      </Group>
    )
  },
}
