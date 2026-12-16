import { Group, Rect } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const boxLayoutWidget: WidgetDefinition = {
  type: 'box-layout',
  label: '盒布局',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 180 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect
        x="3.5"
        y="4.5"
        width="21"
        height="19"
        rx="2"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray="3 2"
      />
      <rect
        x="7.5"
        y="8.5"
        width="13"
        height="11"
        rx="1.5"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path
        d="M14 4.5v4M14 19.5v4M3.5 14h4M20.5 14h4"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  ),
  /** 参照 CDP ht.drawing.box 属性配置（无重复「基础」分组、无背景图片、无数据绑定） */
  getInspectorSections: () => [
    {
      id: 'box-layout-cdp',
      title: '盒布局',
      badge: 'CDP',
      fields: [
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
        {
          kind: 'wSelect',
          key: 'boxVAlign',
          label: '垂直对齐',
          options: [
            { value: 'stretch', label: '拉伸铺满' },
            { value: 'top', label: '顶部对齐' },
            { value: 'middle', label: '垂直居中' },
            { value: 'bottom', label: '底部对齐' },
          ],
        },
        { kind: 'wRange', key: 'gridPadding', label: '内边距', min: 0, max: 48, step: 2, fallback: 12, suffix: 'px' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    buildBorderSection('box-layout'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const pad = wc.gridPadding ?? 12
    const align = wc.boxAlign ?? 'space-between'
    const vAlign = wc.boxVAlign ?? 'stretch'
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'dashed'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const innerW = Math.max(16, w - pad * 2)
    const innerH = Math.max(16, h - pad * 2)
    const contentW = align === 'space-between' ? innerW : Math.max(24, innerW * 0.56)
    const contentH = vAlign === 'stretch' ? innerH : Math.max(20, innerH * 0.56)
    const contentX =
      align === 'right'
        ? pad + innerW - contentW
        : align === 'center'
          ? pad + (innerW - contentW) / 2
          : pad
    const contentY =
      vAlign === 'bottom'
        ? pad + innerH - contentH
        : vAlign === 'middle'
          ? pad + (innerH - contentH) / 2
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
        <Rect
          x={contentX}
          y={contentY}
          width={contentW}
          height={contentH}
          cornerRadius={Math.max(2, Math.min(6, cr - 2))}
          fill="rgba(56,189,248,0.09)"
          stroke="rgba(56,189,248,0.38)"
          strokeWidth={1}
          listening={false}
        />
      </Group>
    )
  },
}
