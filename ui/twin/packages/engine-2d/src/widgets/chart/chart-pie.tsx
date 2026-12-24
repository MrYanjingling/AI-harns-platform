import { PieCanvas2D } from '../../PieCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartPieWidget: WidgetDefinition = {
  type: 'chart-pie',
  label: '饼图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 200 },
  dataEditorKind: 'pie',
  renderCanvas: (ctx) => <PieCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><circle cx="14" cy="14" r="9" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" /><path d="M14 5v9h9A9 9 0 0 0 14 5z" fill="currentColor" /></svg>
  ),
}
