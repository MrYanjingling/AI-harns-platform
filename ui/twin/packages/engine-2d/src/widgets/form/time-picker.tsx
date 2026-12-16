import type { WidgetDefinition } from '../types'
import { buildDatePickerSections, renderDatePickerCanvas } from './date-picker-shared'

const PRESET = {
  idPrefix: 'time-picker',
  title: '时间选择',
  defaultFormat: 'HH:mm:ss',
  defaultValue: '14:30:00',
  defaultPlaceholder: '选择时间',
  isRange: false,
  isClockOnly: true,
}

export const timePickerWidget: WidgetDefinition = {
  type: 'time-picker',
  label: '时间选择',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 220, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <circle cx="14" cy="14" r="9.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" />
      <path d="M14 8.5V14l4 2.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  getInspectorSections: () => buildDatePickerSections(PRESET),
  renderCanvas: (ctx) => renderDatePickerCanvas(ctx, PRESET),
}
