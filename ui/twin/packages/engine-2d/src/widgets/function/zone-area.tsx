import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const zoneAreaWidget: WidgetDefinition = {
  type: 'zone-area',
  label: '业务分区框',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 180 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="6" width="20" height="16" rx="2.5" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" strokeDasharray="3 2" /><rect x="6" y="4" width="9" height="4" rx="1" fill="currentColor" /></svg>
  ),
  /** 参照 CDP comp.feature.area 属性配置（无重复「基础」分组） */
  getInspectorSections: (node) => {
    const wc = node.widgetConfig ?? {}
    const showTitle = wc.dialogTitleVisible !== false
    return [
      {
        id: 'zone-area-cdp',
        title: '分区',
        badge: 'CDP',
        fields: [
          { kind: 'wBoolean', key: 'dialogTitleVisible', label: '显示分区标题', fallback: true },
          ...(showTitle
            ? [
                { kind: 'text' as const, key: 'text' as const, label: '分区名称', placeholder: 'A 区配电室' },
                { kind: 'wColor' as const, key: 'activeColor' as const, label: '标题背景色', fallback: '#38bdf8' },
              ]
            : []),
          { kind: 'color', key: 'fill', label: '区域填充色', fallback: '#0ea5e9' },
          { kind: 'wRange', key: 'fillOpacity', label: '填充透明度', min: 0, max: 1, step: 0.05, fallback: 0.14 },
        ],
      },
      buildBorderSection('zone-area'),
      ...(showTitle ? [buildLabelSection('zone-area')] : []),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, effectiveTextColor, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const cr = node.cornerRadius ?? 8
    const fillOp = wc.fillOpacity ?? 0.14
    const borderType = wc.borderType ?? 'dashed'
    const dash = borderType === 'dashed' ? [8, 5] : borderType === 'dotted' ? [2, 3] : undefined
    const showTitle = wc.dialogTitleVisible !== false
    const title = node.text?.trim() || 'A 区配电室'
    const fontSize = node.fontSize ?? 11
    const tagBg = wc.activeColor ?? (effectiveStroke || '#38bdf8')
    const tagW = Math.min(Math.max(76, title.length * (fontSize + 2) + 20), Math.max(76, w - 16))
    const tagH = Math.max(20, fontSize + 10)

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={effectiveFill || '#0ea5e9'}
          opacity={fillOp}
          listening={false}
        />
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill="transparent"
          stroke={effectiveStroke || '#38bdf8'}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {showTitle ? (
          <Group x={10} y={-tagH / 2} listening={false}>
            <Rect width={tagW} height={tagH} cornerRadius={4} fill={tagBg} />
            <Text
              x={6}
              y={0}
              width={tagW - 12}
              height={tagH}
              align={node.textAlign ?? 'center'}
              verticalAlign="middle"
              text={title}
              fill={node.textColor ? effectiveTextColor : '#020617'}
              fontSize={fontSize}
              fontStyle={node.fontWeight === 'normal' ? 'normal' : 'bold'}
              ellipsis
              wrap="none"
            />
          </Group>
        ) : null}
      </Group>
    )
  },
}
