import { SankeyChartCanvas2D } from '../../SankeyChartCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartSankeyWidget: WidgetDefinition = {
  type: 'chart-sankey',
  label: '桑基图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 200 },
  dataEditorKind: 'sankey',
  renderCanvas: (ctx) => <SankeyChartCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <rect x="3.5" y="5" width="3.5" height="9" rx="0.8" fill="currentColor" />
      <rect x="3.5" y="16" width="3.5" height="7" rx="0.8" fill="#34d399" />
      <rect x="21" y="4.5" width="3.5" height="6" rx="0.8" fill="currentColor" />
      <rect x="21" y="12" width="3.5" height="5.5" rx="0.8" fill="#f59e0b" />
      <rect x="21" y="19" width="3.5" height="4.5" rx="0.8" fill="#34d399" />
      <path d="M7 8C13 8 15 7.5 21 7.5M7 12C13 12 15 14.5 21 14.5M7 19.5C13 19.5 15 21 21 21" fill="none" stroke="currentColor" strokeOpacity="0.55" strokeWidth="2.4" />
    </svg>
  ),

}
