import type { WidgetDefinition } from '../types'

export const ringProgressWidget: WidgetDefinition = {
  type: 'ring-progress',
  label: '环形进度条',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 180, height: 180 },
  dataEditorKind: 'scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><circle cx="14" cy="14" r="9" fill="none" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" /><path d="M14 5a9 9 0 1 1-7.8 13.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
  ),
}
