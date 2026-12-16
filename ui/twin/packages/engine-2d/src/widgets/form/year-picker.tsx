import type { WidgetDefinition } from '../types'
import { buildDatePickerSections, renderDatePickerCanvas } from './date-picker-shared'

const PRESET = {
  idPrefix: 'year-picker',
  title: '年份选择',
  defaultFormat: 'YYYY',
  defaultValue: '2026',
  defaultPlaceholder: '选择年份',
  isRange: false,
}

export const yearPickerWidget: WidgetDefinition = {
  type: 'year-picker',
  label: '年份选择',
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
      <text x="14" y="19.5" textAnchor="middle" fill="currentColor" fontSize="6.5" fontWeight="bold">2026</text>
    </svg>
  ),
  getInspectorSections: () => buildDatePickerSections(PRESET),
  renderCanvas: (ctx) => renderDatePickerCanvas(ctx, PRESET),
}
