import { ButterflyChartCanvas2D } from '../../ButterflyChartCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartButterflyWidget: WidgetDefinition = {
  type: 'chart-butterfly',
  label: '蝴蝶图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 380, height: 240 },
  dataEditorKind: 'category-series',
  renderCanvas: (ctx) => <ButterflyChartCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><rect x="4" y="5" width="19" height="4" rx="1.2" fill="currentColor" /><rect x="4" y="12" width="14" height="4" rx="1.2" fill="#34d399" /><rect x="4" y="19" width="10" height="4" rx="1.2" fill="#f59e0b" /></svg>
  ),
}
