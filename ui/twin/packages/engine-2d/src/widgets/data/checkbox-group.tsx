import type { WidgetDefinition } from '../types'

export const checkboxGroupWidget: WidgetDefinition = {
  type: 'checkbox-group',
  label: '复选按钮组',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 220, height: 44 },
  dataEditorKind: 'options-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="5" y="7" width="6" height="6" rx="1" fill="currentColor" /><line x1="14" y1="10" x2="23" y2="10" stroke="currentColor" strokeWidth="1.6" /><rect x="5" y="16" width="6" height="6" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" /><line x1="14" y1="19" x2="21" y2="19" stroke="currentColor" strokeWidth="1.6" /></svg>
  ),
}
