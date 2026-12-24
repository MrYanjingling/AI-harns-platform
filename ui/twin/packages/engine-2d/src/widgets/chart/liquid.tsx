import { LiquidCanvas2D } from '../../LiquidCanvas2D'
import type { WidgetDefinition } from '../types'

export const liquidWidget: WidgetDefinition = {
  type: 'liquid',
  label: '水波图',
  category: 'chart',
  inIconDesigner: true,
  defaultSize: { width: 100, height: 100 },
  dataEditorKind: 'scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <circle cx="14" cy="14" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <clipPath id="liquid-widget-clip">
        <circle cx="14" cy="14" r="8.4" />
      </clipPath>
      <g clipPath="url(#liquid-widget-clip)">
        <path d="M4 15c2.5-2.5 5.5 2.5 8 0s5.5-2.5 8 0 4.5 1.5 6 0V24H4z" fill="currentColor" fillOpacity="0.2" />
        <path d="M4 17c2.5-2.5 5.5 2.5 8 0s5.5-2.5 8 0 4.5 1.5 6 0V24H4z" fill="currentColor" fillOpacity="0.55" />
      </g>
    </svg>
  ),
  renderCanvas: (ctx) => <LiquidCanvas2D {...ctx} />,
}
