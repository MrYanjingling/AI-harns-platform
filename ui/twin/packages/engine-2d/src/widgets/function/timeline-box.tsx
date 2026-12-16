import type { WidgetDefinition } from '../types'

export const timelineBoxWidget: WidgetDefinition = {
  type: 'timeline-box',
  label: '时间轴',
  category: 'function',
  inIconDesigner: true,
  defaultSize: { width: 240, height: 220 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><line x1="8" y1="5" x2="8" y2="23" stroke="currentColor" strokeWidth="1.6" /><circle cx="8" cy="8" r="2.2" fill="currentColor" /><line x1="13" y1="8" x2="23" y2="8" stroke="currentColor" strokeWidth="1.6" /><circle cx="8" cy="15" r="2.2" fill="#34d399" /><line x1="13" y1="15" x2="21" y2="15" stroke="currentColor" strokeWidth="1.6" /><circle cx="8" cy="21" r="2.2" fill="#f59e0b" /><line x1="13" y1="21" x2="19" y2="21" stroke="currentColor" strokeWidth="1.6" /></svg>
  ),
}
