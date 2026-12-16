import type { WidgetDefinition } from '../types'

export const switchWidget: WidgetDefinition = {
  type: 'switch',
  label: '开关按钮',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 120, height: 40 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="3" y="8" width="22" height="12" rx="6" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.6" /><circle cx="19" cy="14" r="4" fill="#fff" /></svg>
  ),
}
