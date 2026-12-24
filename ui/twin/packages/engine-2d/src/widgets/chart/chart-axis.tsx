import { AxisChartCanvas2D } from '../../AxisChartCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartAxisWidget: WidgetDefinition = {
  type: 'chart-axis',
  label: '坐标轴',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 500, height: 500 },
  dataEditorKind: 'none',
  renderCanvas: (ctx) => <AxisChartCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <line x1="3.5" y1="18" x2="24.5" y2="18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M22.2 15.6 24.8 18l-2.6 2.4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="6" y1="14" x2="6" y2="18" stroke="currentColor" strokeWidth="1.4" />
      <line x1="11" y1="15.2" x2="11" y2="18" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
      <line x1="16" y1="14" x2="16" y2="18" stroke="currentColor" strokeWidth="1.4" />
      <line x1="21" y1="15.2" x2="21" y2="18" stroke="currentColor" strokeWidth="1.2" opacity="0.7" />
      <line x1="6" y1="10" x2="6" y2="18" stroke="currentColor" strokeWidth="1.2" strokeDasharray="2 2" opacity="0.45" />
    </svg>
  ),
}
