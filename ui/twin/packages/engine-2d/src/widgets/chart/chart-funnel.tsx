import { FunnelCanvas2D } from '../../FunnelCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartFunnelWidget: WidgetDefinition = {
  type: 'chart-funnel',
  label: '漏斗图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 200, height: 200 },
  dataEditorKind: 'funnel',
  renderCanvas: (ctx) => <FunnelCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <polygon points="3.5,5 24.5,5 20.5,10.5 7.5,10.5" fill="currentColor" />
      <polygon points="8,12.5 20,12.5 17,18 11,18" fill="#34d399" />
      <polygon points="11.5,20 16.5,20 14,24" fill="#f59e0b" />
    </svg>
  ),
}
