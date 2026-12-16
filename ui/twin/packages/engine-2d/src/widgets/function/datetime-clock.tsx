import type { WidgetDefinition } from '../types'

export const datetimeClockWidget: WidgetDefinition = {
  type: 'datetime-clock',
  label: '日期时间',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 180, height: 84 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><circle cx="14" cy="14" r="9" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" /><path d="M14 9v5l3.5 2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
  ),
}
