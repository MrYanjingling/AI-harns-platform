import { Group, Line } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { paintToKonvaProps } from './paint'

export const arcWidget: WidgetDefinition = {
  type: 'arc',
  label: '弧形',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><path d="M5 20 A9.5 9.5 0 1 1 23 20" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" /></svg>
  ),
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps, shapeDashProps, shapePatternProps, dash3dProps }) => {
    const startAngle = node.startAngle ?? 180
    const endAngle = node.endAngle ?? 360
    const closed = node.closePath ?? node.arcClose ?? true
    const circular = node.arcCircle !== false
    const rx = circular ? Math.min(w, h) / 2 : w / 2
    const ry = circular ? Math.min(w, h) / 2 : h / 2
    const cx = w / 2
    const cy = h / 2
    const start = (startAngle * Math.PI) / 180
    const end = (endAngle * Math.PI) / 180
    const arcPoints: number[] = []
    const steps = 48
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps
      const a = start + (end - start) * t
      arcPoints.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry)
    }
    const pts = closed ? [cx, cy, ...arcPoints] : arcPoints
    return (
      <Group {...commonProps}>
        {closed ? (
          <Line points={pts} closed {...paintToKonvaProps(effectiveFill, '#1e293b', w, h, 'fill')} />
        ) : null}
        {closed && shapePatternProps ? <Line points={pts} closed {...shapePatternProps} /> : null}
        <Line points={pts} closed={closed} fill="transparent" {...strokeProps} />
        {shapeDashProps ? <Line points={pts} closed={closed} fill="transparent" {...shapeDashProps} /> : null}
        {dash3dProps ? <Line points={pts} closed={closed} fill="transparent" {...dash3dProps} /> : null}
      </Group>
    )
  },
}
