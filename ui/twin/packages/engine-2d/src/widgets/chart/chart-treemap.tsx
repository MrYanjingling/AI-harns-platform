import { TreeMapCanvas2D } from '../../TreeMapCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartTreemapWidget: WidgetDefinition = {
  type: 'chart-treemap',
  label: '矩形树图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 200, height: 200 },
  dataEditorKind: 'tree-map',
  renderCanvas: (ctx) => <TreeMapCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <rect x="3.5" y="4" width="11.5" height="12" rx="1.4" fill="currentColor" fillOpacity="0.85" />
      <rect x="16.5" y="4" width="8" height="7" rx="1.2" fill="#f59e0b" fillOpacity="0.85" />
      <rect x="16.5" y="12.5" width="8" height="11.5" rx="1.2" fill="#34d399" fillOpacity="0.85" />
      <rect x="3.5" y="17.5" width="11.5" height="6.5" rx="1.2" fill="currentColor" fillOpacity="0.4" />
    </svg>
  ),
}
