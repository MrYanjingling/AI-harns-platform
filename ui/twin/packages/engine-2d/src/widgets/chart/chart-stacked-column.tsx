import { BarChartCanvas2D } from '../../BarChartCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartStackedColumnWidget: WidgetDefinition = {
  type: 'chart-stacked-column',
  label: '堆叠柱状图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 380, height: 240 },
  dataEditorKind: 'category-series',
  renderCanvas: (ctx) => <BarChartCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><rect x="4" y="14" width="4.5" height="9" rx="1" fill="currentColor" /><rect x="11.5" y="7" width="4.5" height="16" rx="1" fill="#34d399" /><rect x="19" y="11" width="4.5" height="12" rx="1" fill="#f59e0b" /></svg>
  ),
}
