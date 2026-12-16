import type { WidgetDefinition } from '../types'

export const colorPickerWidget: WidgetDefinition = {
  type: 'color-picker',
  label: '颜色选择',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 210, height: 40 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><circle cx="11" cy="12" r="5" fill="#38bdf8" fillOpacity="0.7" /><circle cx="17" cy="12" r="5" fill="#f59e0b" fillOpacity="0.7" /><circle cx="14" cy="17" r="5" fill="#ec4899" fillOpacity="0.7" /></svg>
  ),
}
