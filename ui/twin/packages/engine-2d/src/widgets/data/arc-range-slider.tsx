import type { WidgetDefinition } from '../types'

export const arcRangeSliderWidget: WidgetDefinition = {
  type: 'arc-range-slider',
  label: '弧形范围条',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 200, height: 200 },
  dataEditorKind: 'range-scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><path d="M5 19a9.5 9.5 0 0 1 18 0" fill="none" stroke="currentColor" strokeOpacity="0.3" strokeWidth="2.5" strokeLinecap="round" /><path d="M5 19a9.5 9.5 0 0 1 13-8.5" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /><circle cx="18" cy="10.5" r="2.8" fill="#fff" stroke="currentColor" strokeWidth="1.6" /></svg>
  ),
}
