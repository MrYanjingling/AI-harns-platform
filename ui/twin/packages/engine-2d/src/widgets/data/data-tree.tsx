import type { WidgetDefinition } from '../types'

export const dataTreeWidget: WidgetDefinition = {
  type: 'data-tree',
  label: '树形列表',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 240, height: 220 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><line x1="6" y1="8" x2="22" y2="8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><line x1="10" y1="14" x2="22" y2="14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><line x1="10" y1="20" x2="20" y2="20" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
  ),
}
