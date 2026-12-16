import type { WidgetDefinition } from '../types'

export const dynamicPanelWidget: WidgetDefinition = {
  type: 'dynamic-panel',
  label: '动态面板',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="7" width="17" height="15" rx="2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.5" /><rect x="8" y="4" width="17" height="15" rx="2" fill="#0f172a" fillOpacity="0.65" stroke="currentColor" strokeWidth="1.5" /><path d="M12 10h9M12 14h6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
  ),
}
