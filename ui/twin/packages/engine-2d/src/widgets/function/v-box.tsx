import { Group, Rect } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const vBoxWidget: WidgetDefinition = {
  type: 'v-box',
  label: '纵向布局',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 180, height: 280 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="5" y="3" width="18" height="6" rx="1.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" /><rect x="5" y="11" width="18" height="6" rx="1.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" /><rect x="5" y="19" width="18" height="6" rx="1.2" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.3" /></svg>
  ),
  /** 参照 CDP VBoxLayout 属性配置（无重复「基础」分组、无数据绑定） */
  getInspectorSections: () => [
    {
      id: 'v-box-cdp',
      title: '纵向布局',
      badge: 'CDP',
      fields: [
        {
          kind: 'wSelect',
          key: 'boxVAlign',
          label: '垂直对齐',
          options: [
            { value: 'stretch', label: '均分铺满' },
            { value: 'top', label: '顶部对齐' },
            { value: 'middle', label: '垂直居中' },
            { value: 'bottom', label: '底部对齐' },
          ],
        },
        {
          kind: 'wSelect',
          key: 'boxAlign',
          label: '水平对齐',
          options: [
            { value: 'space-between', label: '拉伸铺满' },
            { value: 'left', label: '左对齐' },
            { value: 'center', label: '水平居中' },
            { value: 'right', label: '右对齐' },
          ],
        },
        { kind: 'wRange', key: 'gridRows', label: '子项槽位数', min: 1, max: 12, step: 1, fallback: 3 },
        { kind: 'wRange', key: 'vGap', label: '子项间距', min: 0, max: 48, step: 2, fallback: 8, suffix: 'px' },
        { kind: 'wRange', key: 'gridPadding', label: '内边距', min: 0, max: 48, step: 2, fallback: 10, suffix: 'px' },
        { kind: 'wBoolean', key: 'scrollable', label: '超出时允许滚动', fallback: false },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    buildBorderSection('v-box'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const slots = Math.max(1, Math.min(12, Math.round(wc.gridRows ?? 3)))
    const gap = wc.vGap ?? 8
    const pad = wc.gridPadding ?? 10
    const align = wc.boxAlign ?? 'space-between'
    const vAlign = wc.boxVAlign ?? 'stretch'
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'dashed'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const innerW = Math.max(16, w - pad * 2)
    const innerH = Math.max(16, h - pad * 2)
    const fullCellH = Math.max(10, (innerH - gap * (slots - 1)) / slots)
    const itemH = vAlign === 'stretch' ? fullCellH : Math.min(fullCellH, Math.max(20, innerH * 0.22))
    const totalH = itemH * slots + gap * (slots - 1)
    const startY =
      vAlign === 'bottom'
        ? pad + Math.max(0, innerH - totalH)
        : vAlign === 'middle'
          ? pad + Math.max(0, (innerH - totalH) / 2)
          : pad
    const itemW = align === 'space-between' ? innerW : Math.max(24, innerW * 0.62)
    const itemX =
      align === 'right'
        ? pad + innerW - itemW
        : align === 'center'
          ? pad + (innerW - itemW) / 2
          : pad

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={effectiveFill === '#1e293b' ? 'rgba(15,23,42,0.45)' : effectiveFill || '#0f172a'}
          stroke={effectiveStroke || '#38bdf8'}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {Array.from({ length: slots }).map((_, idx) => (
          <Rect
            key={idx}
            x={itemX}
            y={startY + idx * (itemH + gap)}
            width={itemW}
            height={itemH}
            cornerRadius={4}
            fill="rgba(56,189,248,0.1)"
            stroke="rgba(56,189,248,0.38)"
            strokeWidth={1}
            listening={false}
          />
        ))}
      </Group>
    )
  },
}
