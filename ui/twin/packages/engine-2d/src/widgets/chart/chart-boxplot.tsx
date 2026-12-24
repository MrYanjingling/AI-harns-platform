import { BoxplotChartCanvas2D } from '../../BoxplotChartCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartBoxplotWidget: WidgetDefinition = {
  type: 'chart-boxplot',
  label: '箱线图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 380, height: 240 },
  dataEditorKind: 'category-series',
  renderCanvas: (ctx) => <BoxplotChartCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><line x1="14" y1="4" x2="14" y2="24" stroke="#38bdf8" strokeWidth="1.6" /><rect x="8" y="9" width="12" height="10" fill="rgba(56,189,248,0.25)" stroke="#38bdf8" strokeWidth="1.5" /><line x1="8" y1="14" x2="20" y2="14" stroke="#38bdf8" strokeWidth="1.5" /></svg>
  ),
}
