import { Circle, Group, Line, Text } from 'react-konva'

import type { WidgetDefinition } from '../types'

export const compassWidget: WidgetDefinition = {
  type: 'compass',
  label: '指南针',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 120, height: 120 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><circle cx="14" cy="14" r="9.5" fill="none" stroke="currentColor" strokeWidth="1.6" /><polygon points="14,7 17,14 11,14" fill="#ef4444" /><polygon points="14,21 17,14 11,14" fill="#cbd5e1" /></svg>
  ),
  /** 1:1 对照 CDP editor.js comp.feature.compass getCompProperties() */
  getInspectorSections: () => [
    {
      id: 'compass-cdp',
      title: '指南针',
      badge: 'CDP',
      fields: [
        { kind: 'wNumber', key: 'devicePixelRatio', label: '像素比', min: 0.5, max: 4, step: 0.5, fallback: 2 },
        { kind: 'wRange', key: 'deflection', label: '偏角', min: -180, max: 180, step: 1, fallback: 0, suffix: '°' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps }) => {
    const wc = node.widgetConfig ?? {}
    const deflection = wc.deflection ?? 0
    const cx = w / 2
    const cy = h / 2
    const r = Math.min(w, h) / 2 - 4

    return (
      <Group {...commonProps}>
        <Circle x={cx} y={cy} radius={r} fill={effectiveFill || '#0f172a'} {...strokeProps} />
        <Circle x={cx} y={cy} radius={Math.max(4, r - 6)} stroke="#334155" strokeWidth={1} dash={[3, 3]} listening={false} />
        <Group x={cx} y={cy} rotation={deflection} listening={false}>
          <Text x={-8} y={-r + 4} width={16} align="center" text="N" fill="#ef4444" fontSize={10} fontStyle="bold" />
          <Text x={-8} y={r - 15} width={16} align="center" text="S" fill="#94a3b8" fontSize={9} />
          <Text x={r - 15} y={-5} width={14} align="center" text="E" fill="#94a3b8" fontSize={9} />
          <Text x={-r + 2} y={-5} width={14} align="center" text="W" fill="#94a3b8" fontSize={9} />
          <Line points={[0, -r * 0.56, 5, 0, -5, 0]} closed fill="#ef4444" />
          <Line points={[0, r * 0.56, 5, 0, -5, 0]} closed fill="#e2e8f0" />
          <Circle x={0} y={0} radius={3.5} fill="#f8fafc" stroke="#0f172a" strokeWidth={1} />
        </Group>
      </Group>
    )
  },
}
