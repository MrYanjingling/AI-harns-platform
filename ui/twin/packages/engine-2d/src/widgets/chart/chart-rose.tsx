import { RoseCanvas2D } from '../../RoseCanvas2D'
import type { WidgetDefinition } from '../types'

export const chartRoseWidget: WidgetDefinition = {
  type: 'chart-rose',
  label: '玫瑰图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 300, height: 200 },
  dataEditorKind: 'pie',
  renderCanvas: (ctx) => <RoseCanvas2D {...ctx} />,
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><path d="M14 14V4a10 10 0 0 1 7.5 3.5z" fill="currentColor" /><path d="M14 14h7.5a7.5 7.5 0 0 1-7.5 7.5z" fill="#34d399" /><path d="M14 14v6a6 6 0 0 1-6-6z" fill="#f59e0b" /></svg>
  ),
}
