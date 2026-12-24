import { FormBoxCanvas2D } from '../../FormBoxCanvas2D'
import type { WidgetDefinition } from '../types'

export const formBoxWidget: WidgetDefinition = {
  type: 'form-box',
  label: '表单容器',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 100, height: 108 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="4" width="22" height="20" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" />
      <rect x="5.5" y="7.5" width="4.5" height="2.4" rx="0.8" fill="currentColor" fillOpacity="0.7" />
      <rect x="11.5" y="7" width="11" height="3.4" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1" />
      <rect x="5.5" y="13.5" width="4.5" height="2.4" rx="0.8" fill="currentColor" fillOpacity="0.7" />
      <rect x="11.5" y="13" width="11" height="3.4" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1" />
      <rect x="16.5" y="18.8" width="6" height="2.8" rx="1" fill="currentColor" fillOpacity="0.85" />
    </svg>
  ),
  renderCanvas: (ctx) => <FormBoxCanvas2D {...ctx} />,
}
