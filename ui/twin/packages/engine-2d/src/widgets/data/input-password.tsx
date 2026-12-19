import type { WidgetDefinition } from '../types'
import { InputCanvas } from './input'

export const inputPasswordWidget: WidgetDefinition = {
  type: 'input-password',
  label: '密码输入',
  category: 'data',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'generic',
  renderCanvas: (ctx) => <InputCanvas {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}><rect x="3" y="8" width="22" height="12" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.6" /><line x1="8" y1="11" x2="8" y2="17" stroke="currentColor" strokeWidth="1.6" /><line x1="11" y1="14" x2="19" y2="14" stroke="currentColor" strokeOpacity="0.5" strokeWidth="1.6" /></svg>
  ),
}
