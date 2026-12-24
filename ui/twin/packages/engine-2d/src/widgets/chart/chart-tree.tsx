import { TidyTreeCanvas2D } from '../../TidyTreeCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartTreeWidget: WidgetDefinition = {
  type: 'chart-tree',
  label: '架构图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 300 },
  dataEditorKind: 'tree',
  renderCanvas: (ctx) => <TidyTreeCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <circle cx="6" cy="14" r="2.7" fill="currentColor" />
      <circle cx="22" cy="7.5" r="2.5" fill="#34d399" />
      <circle cx="22" cy="14" r="2.5" fill="currentColor" fillOpacity="0.7" />
      <circle cx="22" cy="20.5" r="2.5" fill="#f59e0b" />
      <path d="M8.7 14H15V7.5h4.5M15 14h4.5M15 14v6.5h4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  ),
}
