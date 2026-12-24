import { RadarCanvas2D } from '../../RadarCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartRadarWidget: WidgetDefinition = {
  type: 'chart-radar',
  label: '雷达图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 300 },
  dataEditorKind: 'radar',
  renderCanvas: (ctx) => <RadarCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><polygon points="14,3 24,10 20,23 8,23 4,10" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.4" /><polygon points="14,7 20,12 18,19 10,19 8,12" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.6" /></svg>
  ),
}
