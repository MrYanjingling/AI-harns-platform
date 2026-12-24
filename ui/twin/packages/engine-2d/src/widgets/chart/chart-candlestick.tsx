import { CandlestickChartCanvas2D } from '../../CandlestickChartCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartCandlestickWidget: WidgetDefinition = {
  type: 'chart-candlestick',
  label: 'K 线图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 380, height: 240 },
  dataEditorKind: 'category-series',
  renderCanvas: (ctx) => <CandlestickChartCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><line x1="9" y1="5" x2="9" y2="23" stroke="#22c55e" strokeWidth="1.6" /><rect x="6.5" y="10" width="5" height="7" fill="#22c55e" /><line x1="19" y1="4" x2="19" y2="22" stroke="#ef4444" strokeWidth="1.6" /><rect x="16.5" y="8" width="5" height="7" fill="#ef4444" /></svg>
  ),
}
