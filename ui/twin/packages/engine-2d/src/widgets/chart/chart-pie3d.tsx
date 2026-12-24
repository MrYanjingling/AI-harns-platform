import { Pie3DCanvas2D } from '../../Pie3DCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartPie3dWidget: WidgetDefinition = {
  type: 'chart-pie3d',
  label: '三维饼图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 200 },
  dataEditorKind: 'pie',
  renderCanvas: (ctx) => <Pie3DCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <path d="M4 13v4.2c0 3.2 4.5 5.8 10 5.8s10-2.6 10-5.8V13" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.3" />
      <ellipse cx="14" cy="13" rx="10" ry="5.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" />
      <path d="M14 7.5v5.5h10a10 5.5 0 0 0-10-5.5z" fill="currentColor" />
      <path d="M14 13h10v4.2c0 1.4-.9 2.7-2.4 3.7L14 17.2z" fill="#34d399" fillOpacity="0.55" />
    </svg>
  ),
}
