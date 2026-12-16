import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const embedViewWidget: WidgetDefinition = {
  type: 'embed-view',
  label: '嵌入视图',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 200 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="5" width="22" height="18" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><path d="M10 12l-3 3 3 3m8-6 3 3-3 3m-5 1 2-8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
  ),
  getInspectorSections: () => [
    {
      id: 'embed-view-config',
      title: '嵌入视图',
      badge: 'CDP',
      fields: [
        { kind: 'wSceneSelect', key: 'embedSceneId', label: '视图' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0b1220' },
        { kind: 'wBoolean', key: 'beforeCanvas', label: '置于画布底层', fallback: false },
        { kind: 'wBoolean', key: 'antiOcclusion', label: '画布防遮挡', fallback: false },
        { kind: 'wBoolean', key: 'viewLoading', label: '视图过渡', fallback: true },
        {
          kind: 'wCode',
          key: 'viewLoadedCode',
          label: '加载后回调',
          placeholder: 'function(view, data) { ... }',
        },
      ],
    },
    buildBorderSection('embed-view'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps }) => {
    const wc = node.widgetConfig ?? {}
    const cr = node.cornerRadius ?? 8
    const sceneLabel = wc.embedSceneName || (wc.embedSceneId ? wc.embedSceneId : '')
    const modeTag = wc.embedSceneMode === '3d' ? '3D' : wc.embedSceneMode === '2d' ? '2D' : ''
    const flags = [
      wc.beforeCanvas ? '底层' : '',
      wc.antiOcclusion ? '防遮挡' : '',
      wc.viewLoading !== false ? '过渡' : '',
    ].filter(Boolean)

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#0b1220'} {...strokeProps} />
        <Rect x={0} y={0} width={w} height={24} cornerRadius={[cr, cr, 0, 0]} fill="#1e293b" listening={false} />
        <Text
          x={8}
          y={6}
          width={Math.max(40, w - 90)}
          text={sceneLabel ? `嵌入视图 · ${sceneLabel}` : '嵌入视图'}
          fill="#38bdf8"
          fontSize={11}
          fontStyle="bold"
          ellipsis
          wrap="none"
          listening={false}
        />
        {modeTag ? (
          <Group x={w - 36} y={4} listening={false}>
            <Rect width={28} height={16} cornerRadius={4} fill={modeTag === '3D' ? '#7c3aed' : '#0284c7'} />
            <Text x={0} y={3} width={28} align="center" text={modeTag} fill="#ffffff" fontSize={9} fontStyle="bold" />
          </Group>
        ) : null}
        <Rect
          x={10}
          y={34}
          width={Math.max(20, w - 20)}
          height={Math.max(20, h - 44)}
          cornerRadius={6}
          fill="rgba(30,41,59,0.45)"
          stroke="#334155"
          strokeWidth={1}
          dash={[5, 4]}
          listening={false}
        />
        <Text
          x={14}
          y={Math.max(42, h / 2 - 12)}
          width={Math.max(20, w - 28)}
          align="center"
          text={sceneLabel ? `已关联视图：${sceneLabel}` : '请在右侧「视图」下拉选择要嵌入的场景'}
          fill={sceneLabel ? '#e2e8f0' : '#94a3b8'}
          fontSize={11}
          ellipsis
          wrap="none"
          listening={false}
        />
        {flags.length > 0 ? (
          <Text
            x={14}
            y={Math.max(58, h / 2 + 6)}
            width={Math.max(20, w - 28)}
            align="center"
            text={flags.join(' · ')}
            fill="#64748b"
            fontSize={9}
            listening={false}
          />
        ) : null}
      </Group>
    )
  },
}
