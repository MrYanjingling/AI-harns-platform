import { SunburstCanvas2D } from '../../SunburstCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartSunburstWidget: WidgetDefinition = {
  type: 'chart-sunburst',
  label: '旭日图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'sunburst',
  renderCanvas: (ctx) => <SunburstCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <circle cx="14" cy="14" r="5" fill="none" stroke="currentColor" strokeWidth="3.2" strokeDasharray="16 16" />
      <circle cx="14" cy="14" r="5" fill="none" stroke="#34d399" strokeWidth="3.2" strokeDasharray="12 20" strokeDashoffset="-17" />
      <circle cx="14" cy="14" r="9.5" fill="none" stroke="currentColor" strokeOpacity="0.65" strokeWidth="3" strokeDasharray="14 6 12 28" />
      <circle cx="14" cy="14" r="9.5" fill="none" stroke="#f59e0b" strokeWidth="3" strokeDasharray="10 50" strokeDashoffset="-34" />
      <circle cx="14" cy="14" r="9.5" fill="none" stroke="#34d399" strokeWidth="3" strokeDasharray="12 48" strokeDashoffset="-46" />
    </svg>
  ),
}
