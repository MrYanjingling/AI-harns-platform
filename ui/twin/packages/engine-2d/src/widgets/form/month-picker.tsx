import type { WidgetDefinition } from '../types'
import { buildDatePickerSections, renderDatePickerCanvas } from './date-picker-shared'

const PRESET = {
  idPrefix: 'month-picker',
  title: '月份选择',
  defaultFormat: 'YYYY-MM',
  defaultValue: '2026-12',
  defaultPlaceholder: '选择月份',
  isRange: false,
}

export const monthPickerWidget: WidgetDefinition = {
  type: 'month-picker',
  label: '月份选择',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 220, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="6" width="22" height="17" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.4" />
      <line x1="3" y1="10.8" x2="25" y2="10.8" stroke="currentColor" strokeWidth="1.25" />
      <line x1="8.5" y1="3.8" x2="8.5" y2="7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="19.5" y1="3.8" x2="19.5" y2="7.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <text x="14" y="19.5" textAnchor="middle" fill="currentColor" fontSize="6.8" fontWeight="bold">12月</text>
    </svg>
  ),
  getInspectorSections: () => buildDatePickerSections(PRESET),
  renderCanvas: (ctx) => renderDatePickerCanvas(ctx, PRESET),
}
