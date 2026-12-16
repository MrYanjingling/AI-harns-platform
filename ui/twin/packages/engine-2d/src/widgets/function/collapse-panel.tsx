import type { WidgetDefinition } from '../types'

export const collapsePanelWidget: WidgetDefinition = {
  type: 'collapse-panel',
  label: '折叠面板',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="5" width="20" height="6" rx="1.5" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.4" /><path d="M19 7.5 21 9 23 7.5" fill="none" stroke="currentColor" strokeWidth="1.3" /><rect x="4" y="13" width="20" height="10" rx="1.5" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" /></svg>
  ),
}
