import type { WidgetDefinition } from '../types'

export const borderFlowWidget: WidgetDefinition = {
  type: 'border-flow',
  label: '流光边框',
  category: 'animation',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 180 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><rect x="4" y="6" width="20" height="16" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.8" strokeDasharray="6 3" /></svg>
  ),
}
