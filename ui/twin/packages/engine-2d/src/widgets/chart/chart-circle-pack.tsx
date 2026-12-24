import { CirclePackCanvas2D } from '../../CirclePackCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartCirclePackWidget: WidgetDefinition = {
  type: 'chart-circle-pack',
  label: '圆堆图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 300 },
  dataEditorKind: 'circle-pack',
  renderCanvas: (ctx) => <CirclePackCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><circle cx="8" cy="18" r="2.8" fill="currentColor" /><circle cx="15" cy="10" r="3.6" fill="#34d399" /><circle cx="20" cy="18" r="2.2" fill="#f59e0b" /><circle cx="10" cy="9" r="1.8" fill="currentColor" /></svg>
  ),
}
