import { Heatmap2DCanvas } from '../../Heatmap2DCanvas'
import type { WidgetDefinition } from '../types'

export const heatmap2dWidget: WidgetDefinition = {
  type: 'heatmap2d',
  label: '区域热力图',
  category: 'function',
  inIconDesigner: false,
  interactiveDraw: 'polygon',
  defaultSize: { width: 260, height: 180 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-orange-400`}><rect x="3" y="4" width="22" height="20" rx="2.5" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" /><circle cx="11" cy="13" r="5" fill="#ef4444" fillOpacity="0.55" /><circle cx="17" cy="16" r="4" fill="#f59e0b" fillOpacity="0.6" /></svg>
  ),
  getInspectorSections: () => [],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps }) => (
    <Heatmap2DCanvas
      node={node}
      w={w}
      h={h}
      commonProps={commonProps}
      effectiveFill={effectiveFill}
      strokeProps={strokeProps}
    />
  ),
}
