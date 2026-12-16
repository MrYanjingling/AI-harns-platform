import type { WidgetDefinition } from '../types'

export const animStarsWidget: WidgetDefinition = {
  type: 'anim-stars',
  label: '星光特效',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 160 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}><path d="M14 4l1.8 5.2L21 11l-5.2 1.8L14 18l-1.8-5.2L7 11l5.2-1.8z" fill="currentColor" /><circle cx="7" cy="21" r="1.5" fill="#38bdf8" /><circle cx="21" cy="20" r="1.8" fill="#34d399" /></svg>
  ),
}
