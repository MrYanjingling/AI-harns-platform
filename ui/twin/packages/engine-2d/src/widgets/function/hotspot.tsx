import { Circle, Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const hotspotWidget: WidgetDefinition = {
  type: 'hotspot',
  label: '交互热区',
  category: 'function',
  inIconDesigner: false,
  interactiveDraw: 'polygon',
  defaultSize: { width: 150, height: 110 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-rose-400`}><circle cx="14" cy="14" r="9" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" /><circle cx="14" cy="14" r="3.5" fill="currentColor" /></svg>
  ),
  /** 参照 CDP comp.feature.hotspot 属性配置（无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'hotspot-cdp',
      title: '热区',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '热区名称', placeholder: '点击查看设备详情' },
        { kind: 'color', key: 'fill', label: '热区填充色', fallback: '#f56c6c' },
        { kind: 'wRange', key: 'fillOpacity', label: '填充透明度', min: 0, max: 1, step: 0.05, fallback: 0.16 },
        { kind: 'wBoolean', key: 'autoPlay', label: '启用虚线脉冲', fallback: true },
        {
          kind: 'select',
          key: 'cursor',
          label: '鼠标样式',
          options: [
            { value: 'pointer', label: '手型' },
            { value: 'default', label: '默认' },
            { value: 'crosshair', label: '十字型' },
          ],
        },
      ],
    },
    buildBorderSection('hotspot'),
    buildLabelSection('hotspot'),
  ],
  renderCanvas: ({ node, w, h, dashOffset, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, effectiveTextColor, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const cr = node.cornerRadius ?? 8
    const fillCol = effectiveFill && effectiveFill !== 'transparent' ? effectiveFill : '#f56c6c'
    const strokeCol = effectiveStroke || '#f56c6c'
    const fillOp = wc.fillOpacity ?? 0.16
    const borderType = wc.borderType ?? 'dashed'
    const dash = borderType === 'dashed' ? [6, 4] : borderType === 'dotted' ? [2, 3] : undefined
    const pulse = wc.autoPlay !== false
    const hasPoly = Boolean(node.points && node.points.length >= 3)
    const flatPoly = hasPoly ? node.points!.flatMap(([px, py]) => [px, py]) : []

    return (
      <Group {...commonProps}>
        {hasPoly ? (
          <>
            <Line points={flatPoly} closed fill={fillCol} opacity={fillOp} listening={false} />
            <Line
              points={flatPoly}
              closed
              fill="transparent"
              stroke={strokeCol}
              strokeWidth={Math.max(1, effectiveStrokeWidth)}
              dash={dash}
              dashOffset={pulse ? -dashOffset : 0}
              {...shapeShadowProps}
            />
          </>
        ) : (
          <>
            <Rect width={w} height={h} cornerRadius={cr} fill={fillCol} opacity={fillOp} listening={false} />
            <Rect
              width={w}
              height={h}
              cornerRadius={cr}
              fill="transparent"
              stroke={strokeCol}
              strokeWidth={Math.max(1, effectiveStrokeWidth)}
              dash={dash}
              dashOffset={pulse ? -dashOffset : 0}
              {...shapeShadowProps}
            />
          </>
        )}
        <Circle x={w / 2} y={h / 2} radius={5} fill={strokeCol} opacity={0.85} listening={false} />
        {node.text?.trim() ? (
          <Text
            x={6}
            y={h - 20}
            width={Math.max(20, w - 12)}
            align={node.textAlign ?? 'center'}
            text={node.text}
            fill={node.textColor ? effectiveTextColor : strokeCol}
            fontSize={node.fontSize ?? 11}
            fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
            ellipsis
            wrap="none"
            listening={false}
          />
        ) : null}
      </Group>
    )
  },
}
