import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_CATEGORIES = ['全部', '空调冷机', '配电系统', '给排水', '安防']

export const categoryNavWidget: WidgetDefinition = {
  type: 'category-nav',
  label: '分类导航',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 400, height: 48 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="2.5" y="10" width="7" height="8" rx="4" fill="currentColor" fillOpacity="0.85" />
      <rect x="11" y="10" width="7" height="8" rx="4" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.2" />
      <rect x="19.5" y="10" width="6" height="8" rx="4" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.2" />
    </svg>
  ),
  /** 参照 CDP Op.drawingCategory 属性配置（支持数据绑定、无重复「基础」分组） */
  getInspectorSections: (node) => {
    const rawItems = node.widgetConfig?.items?.filter((s) => s.trim().length > 0)
    const items = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_CATEGORIES
    return [
      {
        id: 'category-nav-cdp',
        title: '分类导航',
        badge: 'CDP',
        fields: [
          { kind: 'wTags', key: 'items', label: '分类项（逗号分隔）', placeholder: '全部,空调冷机,配电系统,给排水,安防' },
          {
            kind: 'select',
            key: 'selectedOption',
            label: '默认选中项',
            options: items.map((c) => ({ value: c, label: c })),
          },
          { kind: 'wBoolean', key: 'multiple', label: '支持多选', fallback: false },
          { kind: 'wRange', key: 'gap', label: '标签间距', min: 0, max: 32, step: 2, fallback: 8, suffix: 'px' },
          { kind: 'wRange', key: 'inputPadding', label: '内边距', min: 2, max: 24, step: 2, fallback: 8, suffix: 'px' },
          { kind: 'wRange', key: 'tabCornerRadius', label: '标签圆角', min: 0, max: 20, step: 1, fallback: 14, suffix: 'px' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        ],
      },
      {
        id: 'category-nav-style',
        title: '分类标签样式',
        fields: [
          { kind: 'wColor', key: 'inactiveColor', label: '默认背景', fallback: '#1e293b' },
          { kind: 'wColor', key: 'inactiveTextColor', label: '默认文字色', fallback: '#cbd5e1' },
          { kind: 'wColor', key: 'focusBgColor', label: '选中背景', fallback: '#0284c7' },
          { kind: 'wColor', key: 'focusTextColor', label: '选中文字色', fallback: '#ffffff' },
          { kind: 'range', key: 'fontSize', label: '文字字号', min: 10, max: 22, step: 1, suffix: 'px' },
        ],
      },
      buildBorderSection('category-nav'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rawItems = wc.items?.filter((s) => s.trim().length > 0)
    const items = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_CATEGORIES
    const activeIdx = Math.max(0, items.indexOf(node.selectedOption ?? items[0] ?? ''))
    const gap = wc.gap ?? 8
    const pad = wc.inputPadding ?? 8
    const pillRadius = wc.tabCornerRadius ?? 14
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const inactiveBg = wc.inactiveColor || '#1e293b'
    const inactiveText = wc.inactiveTextColor || '#cbd5e1'
    const selectBg = wc.focusBgColor || '#0284c7'
    const selectText = wc.focusTextColor || '#ffffff'
    const fontSize = Math.max(10, Math.min(22, node.fontSize || 12))

    const pillH = Math.max(20, Math.min(32, h - pad * 2))
    const pillY = (h - pillH) / 2
    let cursorX = pad

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgFill}
          stroke={effectiveStroke || '#334155'}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {items.map((label, idx) => {
          const estW = Math.max(40, label.length * fontSize * 0.92 + 22)
          const x = cursorX
          cursorX += estW + gap
          if (x >= w - pad) return null
          const clippedW = Math.min(estW, w - pad - x)
          const isActive = idx === activeIdx
          return (
            <Group key={`${label}-${idx}`} x={x} y={pillY} listening={false}>
              <Rect
                width={clippedW}
                height={pillH}
                cornerRadius={pillRadius}
                fill={isActive ? selectBg : inactiveBg}
                stroke={isActive ? 'rgba(255,255,255,0.28)' : 'rgba(148,163,184,0.22)'}
                strokeWidth={1}
              />
              <Text
                width={clippedW}
                height={pillH}
                align="center"
                verticalAlign="middle"
                text={label}
                fill={isActive ? selectText : inactiveText}
                fontSize={fontSize}
                fontStyle={isActive ? 'bold' : 'normal'}
                ellipsis
                wrap="none"
              />
            </Group>
          )
        })}
      </Group>
    )
  },
}
