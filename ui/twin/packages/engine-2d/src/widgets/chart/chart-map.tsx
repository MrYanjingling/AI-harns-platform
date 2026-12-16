import type { WidgetDefinition } from '../types'

export const chartMapWidget: WidgetDefinition = {
  type: 'chart-map',
  label: '区域地图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'map',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><path d="M5 12l5-5 6 2 7-3-2 10-6 5-7-2z" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.5" /><circle cx="15" cy="13" r="2" fill="#f59e0b" /></svg>
  ),
}
