import type { WidgetDefinition } from '../types'

export const rangeSliderWidget: WidgetDefinition = {
  type: 'range-slider',
  label: '范围拉条',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 40 },
  dataEditorKind: 'range-scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><line x1="4" y1="14" x2="24" y2="14" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2.5" strokeLinecap="round" /><line x1="4" y1="14" x2="16" y2="14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /><circle cx="16" cy="14" r="3.5" fill="#fff" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
}
