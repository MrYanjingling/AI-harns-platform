import type { WidgetDefinition } from '../types'

export const frostedGlassWidget: WidgetDefinition = {
  type: 'frosted-glass',
  label: '毛玻璃卡片',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 260, height: 140 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="5" width="20" height="18" rx="3.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" /><path d="M8 10l4 4m4-5l4 4m-10 4l3 3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" /></svg>
  ),
}
