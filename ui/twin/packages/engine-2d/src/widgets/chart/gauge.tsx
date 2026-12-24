import { GaugeCanvas2D } from '../../GaugeCanvas2D'
import type { WidgetDefinition } from '../types'

export const gaugeWidget: WidgetDefinition = {
  type: 'gauge',
  label: '仪表图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 200, height: 200 },
  dataEditorKind: 'scalar',
  renderCanvas: (ctx) => <GaugeCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><path d="M5 20a9.5 9.5 0 1 1 18 0" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /><path d="M14 17l5-6" stroke="#f59e0b" strokeWidth="2" strokeLinecap="round" /><circle cx="14" cy="17" r="2" fill="currentColor" /></svg>
  ),
}
