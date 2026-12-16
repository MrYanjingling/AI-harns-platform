import type { WidgetDefinition } from '../types'

export const animMarqueeWidget: WidgetDefinition = {
  type: 'anim-marquee',
  label: '跑马灯',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 260, height: 140 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}><rect x="3" y="8" width="22" height="12" rx="2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.5" /><path d="M7 14h10m-3-3 3 3-3 3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
  ),
}
