import type { WidgetDefinition } from '../types'
import { buildDatePickerSections, renderDatePickerCanvas } from './date-picker-shared'

const PRESET = {
  idPrefix: 'datetime-range',
  title: '日期时间范围',
  defaultFormat: 'YYYY-MM-DD HH:mm:ss',
  defaultValue: '12-08 08:00 至 12-08 18:00',
  defaultPlaceholder: '开始日期时间 - 结束日期时间',
  isRange: true,
}

export const datetimeRangeWidget: WidgetDefinition = {
  type: 'datetime-range',
  label: '日期时间范围',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="2.5" y="5.5" width="18" height="16" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.35" />
      <line x1="2.5" y1="10" x2="20.5" y2="10" stroke="currentColor" strokeWidth="1.2" />
      <path d="M5.5 15.5h7.5m-1.8-1.8 1.8 1.8-1.8 1.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="20" cy="19" r="4.8" fill="#0f172a" stroke="currentColor" strokeWidth="1.4" />
      <path d="M20 16.8V19l1.8 1" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  getInspectorSections: () => buildDatePickerSections(PRESET),
  renderCanvas: (ctx) => renderDatePickerCanvas(ctx, PRESET),
}
