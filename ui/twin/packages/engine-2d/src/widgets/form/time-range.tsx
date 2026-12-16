import type { WidgetDefinition } from '../types'
import { buildDatePickerSections, renderDatePickerCanvas } from './date-picker-shared'

const PRESET = {
  idPrefix: 'time-range',
  title: '时间范围',
  defaultFormat: 'HH:mm:ss',
  defaultValue: '08:00:00 至 18:00:00',
  defaultPlaceholder: '开始时间 - 结束时间',
  isRange: true,
  isClockOnly: true,
}

export const timeRangeWidget: WidgetDefinition = {
  type: 'time-range',
  label: '时间范围',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <circle cx="11.5" cy="12" r="7" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.4" />
      <path d="M11.5 8.5V12l2.6 1.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M9 22.5h13m-2.5-2.2 2.5 2.2-2.5 2.2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  getInspectorSections: () => buildDatePickerSections(PRESET),
  renderCanvas: (ctx) => renderDatePickerCanvas(ctx, PRESET),
}
