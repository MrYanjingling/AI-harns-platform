import type { WidgetDefinition } from '../types'
import { buildUnifiedVideoInspectorSections, renderUnifiedVideoCanvas } from './video2d'

/** 兼容旧场景中已保存的 video-wall2d 节点（素材面板已统一合并至「视频 video2d」） */
export const videoWall2dWidget: WidgetDefinition = {
  type: 'video-wall2d',
  label: '视频墙',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 360, height: 220 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="6" width="22" height="16" rx="2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.6" /><polygon points="12,10 19,14 12,18" fill="currentColor" /></svg>
  ),
  getInspectorSections: (node) => buildUnifiedVideoInspectorSections(node, 2),
  renderCanvas: (ctx) => renderUnifiedVideoCanvas(ctx, 2),
}
