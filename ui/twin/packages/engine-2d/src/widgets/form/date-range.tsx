import type { WidgetDefinition } from '../types'
import { buildDatePickerSections, renderDatePickerCanvas } from './date-picker-shared'

const PRESET = {
  idPrefix: 'date-range',
  title: '日期范围',
  defaultFormat: 'YYYY-MM-DD',
  defaultValue: '2026-12-01 至 2026-12-31',
  defaultPlaceholder: '开始日期 - 结束日期',
  isRange: true,
}

export const dateRangeWidget: WidgetDefinition = {
  type: 'date-range',
  label: '日期范围',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="6" width="22" height="17" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.4" />
      <line x1="3" y1="11" x2="25" y2="11" stroke="currentColor" strokeWidth="1.3" />
      <line x1="8.5" y1="3.8" x2="8.5" y2="7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="19.5" y1="3.8" x2="19.5" y2="7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M7 17h14m-2.5-2.3L21 17l-2.5 2.3" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  getInspectorSections: () => buildDatePickerSections(PRESET),
  renderCanvas: (ctx) => renderDatePickerCanvas(ctx, PRESET),
}
