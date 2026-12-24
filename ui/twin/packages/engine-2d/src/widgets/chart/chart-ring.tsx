import { RingCanvas2D } from '../../RingCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartRingWidget: WidgetDefinition = {
  type: 'chart-ring',
  label: '环图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 200, height: 200 },
  dataEditorKind: 'pie',
  renderCanvas: (ctx) => <RingCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <circle cx="14" cy="14" r="10" fill="none" stroke="currentColor" strokeOpacity="0.2" strokeWidth="2.1" />
      <path d="M14 4a10 10 0 1 1-9.5 13" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="14" cy="14" r="6.8" fill="none" stroke="#34d399" strokeOpacity="0.2" strokeWidth="2.1" />
      <path d="M14 7.2a6.8 6.8 0 1 1-5.8 10.3" fill="none" stroke="#34d399" strokeWidth="2.1" strokeLinecap="round" />
      <circle cx="14" cy="14" r="3.6" fill="none" stroke="#f59e0b" strokeOpacity="0.2" strokeWidth="2.1" />
      <path d="M14 10.4a3.6 3.6 0 1 1-3 5.5" fill="none" stroke="#f59e0b" strokeWidth="2.1" strokeLinecap="round" />
    </svg>
  ),
}
