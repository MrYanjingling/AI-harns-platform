import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const htmlBoxWidget: WidgetDefinition = {
  type: 'html-box',
  label: 'HTML 容器',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 240, height: 140 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="5" width="22" height="18" rx="2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><path d="M10 12l-3 3 3 3m8-6 3 3-3 3m-5 1 2-8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>
  ),
  getInspectorSections: () => [
    {
      id: 'html-box-config',
      title: 'HTML',
      badge: 'CDP',
      fields: [
        {
          kind: 'wCode',
          key: 'mediaUrl',
          label: '内容',
          placeholder: '<div style="color:#38bdf8">自定义 HTML 内容</div>',
        },
        {
          kind: 'wKeyValue',
          key: 'iframeAttrs',
          label: 'iframe 属性',
          tooltip: '以 key-value 形式添加自定义属性，例如：sandbox、allow、referrerpolicy',
        },
        {
          kind: 'wCode',
          key: 'iframeLoadedCode',
          label: '文档加载回调',
          placeholder: 'function(iframe, data) { ... }',
        },
        { kind: 'wBoolean', key: 'beforeCanvas', label: '置于画布底层', fallback: false },
        { kind: 'wBoolean', key: 'antiOcclusion', label: '画布防遮挡', fallback: false },
      ],
    },
    buildBorderSection('html-box'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps }) => {
    const cr = node.cornerRadius ?? 8
    const pad = node.widgetConfig?.vGap ?? 8
    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#0b1220'} {...strokeProps} />
        <Rect x={0} y={0} width={w} height={24} cornerRadius={[cr, cr, 0, 0]} fill="#1e293b" listening={false} />
        <Text x={8} y={6} width={w - 16} text={`</> ${node.text || 'HTML'}`} fill="#a78bfa" fontSize={11} fontStyle="bold" ellipsis wrap="none" listening={false} />
        <Text
          x={pad}
          y={28 + pad * 0.4}
          width={Math.max(20, w - pad * 2)}
          height={Math.max(16, h - 32 - pad)}
          text={node.mediaUrl || '<div>预览态将渲染自定义 HTML</div>'}
          fill="#94a3b8"
          fontSize={10}
          fontFamily="monospace"
          ellipsis
          listening={false}
        />
      </Group>
    )
  },
}
