import type { WidgetDefinition } from '../types'

export const countCardWidget: WidgetDefinition = {
  type: 'count-card',
  label: '数字牌',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 180, height: 84 },
  dataEditorKind: 'scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><rect x="3" y="7" width="6.5" height="14" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /><rect x="10.8" y="7" width="6.5" height="14" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /><rect x="18.5" y="7" width="6.5" height="14" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /></svg>
  ),
}
