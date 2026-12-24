import { TreeTableCanvas2D } from '../../TreeTableCanvas2D'
import type { WidgetDefinition } from '../types'

export const treeTableWidget: WidgetDefinition = {
  type: 'tree-table',
  label: '树型表格',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 320 },
  dataEditorKind: 'table-columns',
  renderCanvas: (ctx) => <TreeTableCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="3" y="5" width="22" height="18" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.5" /><line x1="3" y1="10" x2="25" y2="10" stroke="currentColor" strokeWidth="1.5" /><line x1="3" y1="16" x2="25" y2="16" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" /><line x1="11" y1="10" x2="11" y2="23" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.2" /></svg>
  ),
}
