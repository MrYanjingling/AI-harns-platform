import type { WidgetDefinition } from '../types'
import { buildDatePickerSections, renderDatePickerCanvas } from './date-picker-shared'

const PRESET = {
  idPrefix: 'datetime-picker',
  title: '日期时间选择',
  defaultFormat: 'YYYY-MM-DD HH:mm:ss',
  defaultValue: '2026-12-08 14:30:00',
  defaultPlaceholder: '选择日期时间',
  isRange: false,
}

export const datetimePickerWidget: WidgetDefinition = {
  type: 'datetime-picker',
  label: '日期时间选择',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="5.5" width="17" height="16" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.35" />
      <line x1="3" y1="10.2" x2="20" y2="10.2" stroke="currentColor" strokeWidth="1.25" />
      <line x1="7.5" y1="3.5" x2="7.5" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="15.5" y1="3.5" x2="15.5" y2="7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <circle cx="19.5" cy="19" r="5" fill="#0f172a" stroke="currentColor" strokeWidth="1.4" />
      <path d="M19.5 16.5V19l2 1.2" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  getInspectorSections: () => buildDatePickerSections(PRESET),
  renderCanvas: (ctx) => renderDatePickerCanvas(ctx, PRESET),
}
