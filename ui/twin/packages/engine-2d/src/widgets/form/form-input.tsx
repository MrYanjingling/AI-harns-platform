import { FormInputCanvas2D } from '../../FormInputCanvas2D'
import type { WidgetDefinition } from '../types'

export const formInputWidget: WidgetDefinition = {
  type: 'form-input',
  label: '文本输入',
  category: 'form',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'generic',
  renderCanvas: (ctx) => <FormInputCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="9" width="22" height="10" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.3" />
      <path d="M7 14h8M7 14v-2.2M11 14v-2.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  ),
}
