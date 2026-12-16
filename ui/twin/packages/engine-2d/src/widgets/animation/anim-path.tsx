import type { WidgetDefinition } from '../types'

export const animPathWidget: WidgetDefinition = {
  type: 'anim-path',
  label: '路径动画',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 160 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}><path d="M4 20C9 6 19 22 24 8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 2" /><circle cx="14" cy="14" r="3" fill="currentColor" /></svg>
  ),
}
