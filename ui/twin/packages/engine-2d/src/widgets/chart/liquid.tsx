import type { WidgetDefinition } from '../types'

export const liquidWidget: WidgetDefinition = {
  type: 'liquid',
  label: '水波图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 180, height: 180 },
  dataEditorKind: 'scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><circle cx="14" cy="14" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M6 15c2.5-2.5 5.5 2.5 8 0s5.5-2.5 8 0a9 9 0 0 1-16 0z" fill="currentColor" fillOpacity="0.55" /></svg>
  ),
}
