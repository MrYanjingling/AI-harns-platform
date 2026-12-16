import type { WidgetDefinition } from '../types'

export const animSmokeWidget: WidgetDefinition = {
  type: 'anim-smoke',
  label: '烟雾特效',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 160 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-slate-300`}><path d="M8 20a4 4 0 0 1 0-8 5 5 0 0 1 9.5-1.5A4 4 0 1 1 20 20H8z" fill="currentColor" fillOpacity="0.25" stroke="currentColor" strokeWidth="1.5" /></svg>
  ),
}
