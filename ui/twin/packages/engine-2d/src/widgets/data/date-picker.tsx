import type { WidgetDefinition } from '../types'

export const datePickerWidget: WidgetDefinition = {
  type: 'date-picker',
  label: '日期选择',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 210, height: 40 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="4" y="6" width="20" height="17" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><line x1="4" y1="11" x2="24" y2="11" stroke="currentColor" strokeWidth="1.5" /><circle cx="14" cy="17" r="2" fill="currentColor" /></svg>
  ),
}
