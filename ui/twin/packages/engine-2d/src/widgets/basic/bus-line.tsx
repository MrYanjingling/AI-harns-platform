import { Group, Line } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

export const busLineWidget: WidgetDefinition = {
  type: 'bus-line',
  label: '母线',
  category: 'basic',
  inIconDesigner: true,
  interactiveDraw: 'bus',
  defaultSize: { width: 200, height: 28 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><line x1="3" y1="14" x2="25" y2="14" stroke="currentColor" strokeWidth="3.8" strokeLinecap="round" /><circle cx="6" cy="14" r="2.2" fill="#fff" /><circle cx="22" cy="14" r="2.2" fill="#fff" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const pts: Array<[number, number]> =
      node.points && node.points.length >= 2
        ? node.points
        : [
            [0, h / 2],
            [w, h / 2],
          ]
    const flat = pts.flatMap(([px, py]) => [px, py])
    return (
      <Group {...commonProps}>
        <Line
          points={flat}
          {...paintToKonvaProps(effectiveStroke || node.stroke || '#000000', '#000000', w, h, 'stroke')}
          strokeWidth={Math.max(1, effectiveStrokeWidth ?? node.strokeWidth ?? 4)}
          hitStrokeWidth={Math.max(16, (node.strokeWidth ?? 4) * 3)}
          lineCap={node.capStyle ?? 'round'}
          lineJoin={node.joinStyle ?? 'round'}
          perfectDrawEnabled={node.pixelPerfect !== false}
          {...shapeShadowProps}
        />
      </Group>
    )
  },
}
