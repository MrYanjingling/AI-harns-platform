import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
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
  getInspectorSections: () => [
    {
      id: 'iframe2d-config',
      title: 'IFRAME',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'mediaUrl', label: '链接', placeholder: 'https://example.com' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0b1220' },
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
    buildBorderSection('iframe2d'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps }) => {
    const wc = node.widgetConfig ?? {}
    const cr = node.cornerRadius ?? 8
    const attrCount = (wc.iframeAttrs ?? []).filter((a) => a.key.trim()).length
    const flags = [
      wc.beforeCanvas ? '底层' : '',
      wc.antiOcclusion ? '防遮挡' : '',
      attrCount > 0 ? `${attrCount} 项属性` : '',
    ].filter(Boolean)

    return (
      <Group {...commonProps}>
        <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#0b1220'} {...strokeProps} />
        <Rect x={0} y={0} width={w} height={26} cornerRadius={[cr, cr, 0, 0]} fill="#1e293b" listening={false} />
        <Text x={10} y={7} width={w - 20} text={`🌐 ${node.text || 'IFRAME'}`} fill="#e2e8f0" fontSize={11} fontStyle="bold" ellipsis wrap="none" listening={false} />
        <Text
          x={12}
          y={Math.max(36, h / 2 - 10)}
          width={w - 24}
          align="center"
          text={node.mediaUrl || '请在右侧配置网页链接 (URL)'}
          fill={node.mediaUrl ? '#e2e8f0' : '#64748b'}
          fontSize={11}
          ellipsis
          wrap="none"
          listening={false}
        />
        {flags.length > 0 ? (
          <Text
            x={12}
            y={Math.max(54, h / 2 + 8)}
            width={w - 24}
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
