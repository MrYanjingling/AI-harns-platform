import type { WidgetDefinition } from '../types'
import { edgeWidget } from './edge'

export const crossLineWidget: WidgetDefinition = {
  type: 'cross-line',
  label: '跨越线',
  category: 'basic',
  inIconDesigner: true,
  interactiveDraw: 'edge',
  defaultSize: { width: 200, height: 28 },
  dataEditorKind: 'pipeline',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><path d="M3 16h7a4 4 0 0 1 8 0h7" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" /></svg>
  ),
  renderCanvas: (ctx) => edgeWidget.renderCanvas!(ctx),
}
