import { Group, Rect } from 'react-konva'

import { buildBorderSection, resolveBorderDash } from '../helpers'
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
  getInspectorSections: (_node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    return [
      {
        id: 'embed-view-config',
        title: L('嵌入视图', 'Embed View'),
        fields: [
          { kind: 'wSceneSelect', key: 'embedSceneId', label: L('视图', 'View') },
          { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
          { kind: 'wBoolean', key: 'beforeCanvas', label: L('置于画布底层', 'Behind Canvas'), fallback: false },
          { kind: 'wBoolean', key: 'antiOcclusion', label: L('画布防遮挡', 'Anti Occlusion'), fallback: false },
          { kind: 'wBoolean', key: 'viewLoading', label: L('视图过渡', 'View Transition'), fallback: true },
          {
            kind: 'wCode',
            key: 'viewLoadedCode',
            label: L('加载后回调', 'Loaded Callback'),
            placeholder: 'function(view, data) { ... }',
          },
        ],
      },
      buildBorderSection('embed-view', locale),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill }) => {
    const { dash, dashOffset } = resolveBorderDash(node)
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={Math.max(0, node.cornerRadius ?? 0)}
          fill={effectiveFill === 'transparent' || effectiveFill === 'none' ? 'transparent' : (effectiveFill || '#0b1220')}
          stroke={node.stroke || '#ffffff'}
          strokeWidth={Math.max(0, node.strokeWidth ?? 0)}
          dash={dash}
          dashOffset={dashOffset}
        />
      </Group>
    )
  },
}
