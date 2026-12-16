import type { WidgetDefinition } from '../types'

export const toggleButtonWidget: WidgetDefinition = {
  type: 'toggle-button',
  label: '切换按钮',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 120, height: 40 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><rect x="3" y="8" width="22" height="12" rx="6" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.6" /><line x1="9" y1="14" x2="19" y2="14" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>
  ),
}
