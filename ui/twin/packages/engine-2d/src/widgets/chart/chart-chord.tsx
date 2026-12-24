import { ChordCanvas2D } from '../../ChordCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartChordWidget: WidgetDefinition = {
  type: 'chart-chord',
  label: '和弦图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 300 },
  dataEditorKind: 'chord',
  renderCanvas: (ctx) => <ChordCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <circle cx="14" cy="14" r="9.5" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2.4" />
      <path d="M14 4.5a9.5 9.5 0 0 1 8.5 5.3" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M22.5 18.2a9.5 9.5 0 0 1-8.5 5.3" fill="none" stroke="#34d399" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M6.2 19.5a9.5 9.5 0 0 1 0-11" fill="none" stroke="#f59e0b" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M14 5.5Q14 14 21.5 18.2M6.8 9.5Q14 14 14 22.5M6.8 18.5Q14 14 21.5 9.8" fill="none" stroke="currentColor" strokeOpacity="0.6" strokeWidth="1.25" />
    </svg>
  ),
}
