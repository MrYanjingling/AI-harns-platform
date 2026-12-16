import type { WidgetDefinition } from '../types'

export const animFramesWidget: WidgetDefinition = {
  type: 'anim-frames',
  label: '序列帧动画',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 160 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}><rect x="4" y="6" width="20" height="16" rx="2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.5" /><polygon points="12,10 18,14 12,18" fill="currentColor" /></svg>
  ),
}
