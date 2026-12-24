import { ProgressCanvas2D } from '../../ProgressCanvas2D'
import type { WidgetDefinition } from '../types'

export const progressWidget: WidgetDefinition = {
  type: 'progress',
  label: '进度条',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 200, height: 100 },
  dataEditorKind: 'scalar',
  renderCanvas: (ctx) => <ProgressCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><rect x="3" y="10" width="22" height="8" rx="4" fill="none" stroke="currentColor" strokeWidth="1.6" /><rect x="4.5" y="11.5" width="13" height="5" rx="2.5" fill="currentColor" /></svg>
  ),
}
