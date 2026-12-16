import type { WidgetDefinition } from '../types'

export const multiSelectWidget: WidgetDefinition = {
  type: 'multi-select',
  label: '多项选择',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 210, height: 40 },
  dataEditorKind: 'options-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="3" y="8" width="22" height="12" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" /><path d="M18 12.5l2.5 3 2.5-3" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
  ),
}
