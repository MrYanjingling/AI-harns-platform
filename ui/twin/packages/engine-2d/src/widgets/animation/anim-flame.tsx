import type { WidgetDefinition } from '../types'

export const animFlameWidget: WidgetDefinition = {
  type: 'anim-flame',
  label: '烟雾火焰',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 160 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-orange-400`}><path d="M14 4c2.5 4 6 6.5 6 11.5a6 6 0 1 1-12 0c0-3 1.8-5.5 3.2-7.5.2 2 1.2 3 2.8 3-.5-2.5-.5-5 0-7z" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.6" /></svg>
  ),
}
