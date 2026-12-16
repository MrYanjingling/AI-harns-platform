import type { WidgetDefinition } from '../types'

export const legendWidget: WidgetDefinition = {
  type: 'legend',
  label: '自定义图例',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 260, height: 140 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><circle cx="7" cy="9" r="2.2" fill="#22c55e" /><line x1="12" y1="9" x2="23" y2="9" stroke="currentColor" strokeWidth="1.8" /><circle cx="7" cy="15" r="2.2" fill="#f59e0b" /><line x1="12" y1="15" x2="21" y2="15" stroke="currentColor" strokeWidth="1.8" /><circle cx="7" cy="21" r="2.2" fill="#ef4444" /><line x1="12" y1="21" x2="19" y2="21" stroke="currentColor" strokeWidth="1.8" /></svg>
  ),
}
