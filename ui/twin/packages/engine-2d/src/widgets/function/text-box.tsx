import type { WidgetDefinition } from '../types'

export const textBoxWidget: WidgetDefinition = {
  type: 'text-box',
  label: '文本盒',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="5" width="22" height="18" rx="2.5" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.5" /><path d="M8 10h12M14 10v8M11 18h6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
  ),
}
