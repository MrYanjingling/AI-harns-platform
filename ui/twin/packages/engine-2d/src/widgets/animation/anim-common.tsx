import type { WidgetDefinition } from '../types'

export const animCommonWidget: WidgetDefinition = {
  type: 'anim-common',
  label: '通用动画',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 160 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}><circle cx="14" cy="14" r="8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeDasharray="4 3" /><polygon points="12,10 19,14 12,18" fill="currentColor" /></svg>
  ),
}
