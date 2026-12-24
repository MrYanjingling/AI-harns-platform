import { Group, Rect } from 'react-konva'

import { buildBorderSection, resolveBorderDash } from '../helpers'
import type { WidgetDefinition } from '../types'

export const iframe2dWidget: WidgetDefinition = {
  type: 'iframe2d',
  label: 'IFRAME 网页',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 360, height: 220 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="5" width="22" height="18" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><path d="M10 12l-3 3 3 3m8-6 3 3-3 3m-5 1 2-8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
  ),
  getInspectorSections: (_node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    return [
      {
        id: 'iframe2d-config',
        title: 'IFRAME',
        fields: [
          { kind: 'text', key: 'mediaUrl', label: L('链接', 'URL'), placeholder: 'https://example.com' },
          { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#ffffff' },
          {
            kind: 'wKeyValue',
            key: 'iframeAttrs',
            label: L('iframe 属性', 'IFrame Attributes'),
            tooltip: L('以 key-value 形式添加自定义属性，例如：sandbox、allow、referrerpolicy', 'Add custom attributes as key-value pairs, e.g. sandbox, allow, referrerpolicy'),
          },
          {
            kind: 'wCode',
            key: 'iframeLoadedCode',
            label: L('文档加载回调', 'Loaded Callback'),
            placeholder: 'function(iframe, data) { ... }',
          },
          { kind: 'wBoolean', key: 'beforeCanvas', label: L('置于画布底层', 'Behind Canvas'), fallback: false },
          { kind: 'wBoolean', key: 'antiOcclusion', label: L('画布防遮挡', 'Anti Occlusion'), fallback: false },
        ],
      },
      buildBorderSection('iframe2d', locale),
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
          fill={effectiveFill === 'transparent' || effectiveFill === 'none' ? 'transparent' : (effectiveFill || '#ffffff')}
          stroke={node.stroke || '#ffffff'}
          strokeWidth={Math.max(0, node.strokeWidth ?? 0)}
          dash={dash}
          dashOffset={dashOffset}
        />
      </Group>
    )
  },
}
