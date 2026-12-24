import { AreaChartCanvas2D } from '../../AreaChartCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartStackedAreaWidget: WidgetDefinition = {
  type: 'chart-stacked-area',
  label: '堆叠面积图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 380, height: 240 },
  dataEditorKind: 'category-series',
  renderCanvas: (ctx) => <AreaChartCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><path d="M4 22l5-8 5 4 10-10v14z" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.6" /></svg>
  ),
}
