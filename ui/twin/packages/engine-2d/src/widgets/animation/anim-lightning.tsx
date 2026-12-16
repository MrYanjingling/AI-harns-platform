import type { WidgetDefinition } from '../types'

export const animLightningWidget: WidgetDefinition = {
  type: 'anim-lightning',
  label: '闪电特效',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 160 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}><polygon points="16,3 7,15 13,15 11,25 21,12 15,12" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.5" /></svg>
  ),
}
