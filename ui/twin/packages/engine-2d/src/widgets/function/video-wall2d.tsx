import type { WidgetDefinition } from '../types'
import { buildUnifiedVideoInspectorSections, renderUnifiedVideoCanvas } from './video2d'

export const videoWall2dWidget: WidgetDefinition = {
  type: 'video-wall2d',
  label: '视频墙',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 360, height: 220 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="3" y="6" width="22" height="16" rx="2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.6" />
      <line x1="14" y1="6" x2="14" y2="22" stroke="currentColor" strokeWidth="1.2" />
      <line x1="3" y1="14" x2="25" y2="14" stroke="currentColor" strokeWidth="1.2" />
      <polygon points="7,10 11,12 7,14" fill="currentColor" />
      <polygon points="17,10 21,12 17,14" fill="currentColor" />
      <polygon points="7,18 11,20 7,22" fill="currentColor" fillOpacity="0.7" />
      <polygon points="17,18 21,20 17,22" fill="currentColor" fillOpacity="0.7" />
    </svg>
  ),
  getInspectorSections: (node, locale) => buildUnifiedVideoInspectorSections(node, 2, locale),
  renderCanvas: (ctx) => renderUnifiedVideoCanvas(ctx, 2),
}
