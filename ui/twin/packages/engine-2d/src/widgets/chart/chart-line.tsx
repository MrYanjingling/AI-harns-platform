import type { WidgetDefinition } from '../types'

export const chartLineWidget: WidgetDefinition = {
  type: 'chart-line',
  label: '折线图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'category-series',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><path d="M4 22V5m0 17h20" fill="none" stroke="currentColor" strokeOpacity="0.4" strokeWidth="1.5" /><path d="M6 18l5-6 5 3.5 7-8.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ),
}
