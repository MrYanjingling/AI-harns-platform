import { IconGroupCanvas2D } from '../../IconGroupCanvas2D'
import type { WidgetDefinition } from '../types'

export const iconGroupWidget: WidgetDefinition = {
  type: 'icon-group',
  label: '图标组',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 300 },
  dataEditorKind: 'items-list',
  renderCanvas: (ctx) => <IconGroupCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="3" y="9" width="7" height="10" rx="1.5" fill="currentColor" fillOpacity="0.35" stroke="currentColor" strokeWidth="1.3" /><rect x="10.5" y="9" width="7" height="10" rx="1.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.3" /><rect x="18" y="9" width="7" height="10" rx="1.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.3" /></svg>
  ),
}
