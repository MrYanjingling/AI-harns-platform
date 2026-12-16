import type { WidgetDefinition } from '../types'

export const animBubbleWidget: WidgetDefinition = {
  type: 'anim-bubble',
  label: '气泡特效',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 160 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><circle cx="11" cy="17" r="5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.5" /><circle cx="19" cy="10" r="3.5" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.4" /><circle cx="20" cy="19" r="2" fill="currentColor" /></svg>
  ),
}
