import { Group, Line } from 'react-konva'

import { buildBorderSection, resolveBorderDash } from '../helpers'
import type { WidgetDefinition } from '../types'

export const hotspotWidget: WidgetDefinition = {
  type: 'hotspot',
  label: '交互热区',
  category: 'function',
  inIconDesigner: false,
  interactiveDraw: 'polygon',
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'none',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-rose-400`}><circle cx="14" cy="14" r="9" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" /><circle cx="14" cy="14" r="3.5" fill="currentColor" /></svg>
  ),
  /** 对照 CDP comp.feature.hotspot 默认样式（shape.background / shape.border / interactive）；保留热区与边框属性，去掉文本属性 */
  getInspectorSections: (_node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    return [
      {
        id: 'hotspot-cdp',
        title: L('热区', 'Hotspot'),
        fields: [
          { kind: 'color', key: 'fill', label: L('热区填充色', 'Hotspot Fill Color'), fallback: '#f56c6c' },
          { kind: 'wRange', key: 'fillOpacity', label: L('填充透明度', 'Fill Opacity'), min: 0, max: 1, step: 0.05, fallback: 0.15 },
          { kind: 'wBoolean', key: 'autoPlay', label: L('启用虚线脉冲', 'Enable Dashed Pulse'), fallback: false },
        ],
      },
      buildBorderSection('hotspot', locale),
    ]
  },
  renderCanvas: ({ node, dashOffset, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const fillCol = effectiveFill && effectiveFill !== 'transparent' ? effectiveFill : '#f56c6c'
    const strokeCol = effectiveStroke || 'rgba(245,108,108,0.5)'
    const fillOp = wc.fillOpacity ?? 0.15
    const pulse = wc.autoPlay === true
    const resolvedBorder = resolveBorderDash(node, [6, 4], [2, 3])
    const dash = resolvedBorder.dash ?? (pulse ? [6, 4] : undefined)
    const configuredDashOffset = resolvedBorder.dashOffset
    const hasPoly = Boolean(node.points && node.points.length >= 3)
    if (!hasPoly) return null
    const flatPoly = node.points!.flatMap(([px, py]) => [px, py])

    return (
      <Group {...commonProps}>
        <Line points={flatPoly} closed fill={fillCol} opacity={fillOp} listening={false} />
        <Line
          points={flatPoly}
          closed
          fill="transparent"
          stroke={strokeCol}
          strokeWidth={Math.max(0, effectiveStrokeWidth)}
          dash={dash}
          dashOffset={configuredDashOffset + (pulse ? -dashOffset : 0)}
          {...shapeShadowProps}
        />
      </Group>
    )
  },
}
