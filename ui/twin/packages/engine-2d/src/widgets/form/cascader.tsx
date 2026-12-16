import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_PATHS = ['华东 / 园区A / 1F', '华东 / 园区A / 2F', '华南 / 园区B / 冷站']

const CASCADER_PALETTES = {
  darkBlue: { bg: '#0c1b33', border: '#1e4b85', text: '#e0f2fe', accent: '#38bdf8' },
  darkGreen: { bg: '#0a221d', border: '#146c56', text: '#d1fae5', accent: '#34d399' },
  lightBlue: { bg: '#f0f7ff', border: '#60a5fa', text: '#1e3a8a', accent: '#2563eb' },
  lightGreen: { bg: '#f0fdf4', border: '#4ade80', text: '#14532d', accent: '#16a34a' },
} as const

export const cascaderWidget: WidgetDefinition = {
  type: 'cascader',
  label: '级联选择',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 260, height: 42 },
  dataEditorKind: 'options-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="5" width="7" height="18" rx="1.4" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.25" />
      <rect x="11.5" y="7" width="6.5" height="14" rx="1.3" fill="currentColor" fillOpacity="0.18" stroke="currentColor" strokeWidth="1.2" />
      <rect x="19.5" y="9" width="5.5" height="10" rx="1.2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.15" />
    </svg>
  ),
  /** 参照 CDP WI("cascader") (vN Op.drawingCascader) 属性配置（选项在「数据」页签维护，无重复「基础」分组） */
  getInspectorSections: (node) => {
    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_PATHS
    return [
      {
        id: 'cascader-cdp',
        title: '级联选择',
        badge: 'CDP',
        fields: [
          {
            kind: 'wSelect',
            key: 'dropdownTemplate',
            label: '下拉模板',
            options: [
              { value: 'darkBlue', label: '深蓝' },
              { value: 'darkGreen', label: '深绿' },
              { value: 'lightBlue', label: '浅蓝' },
              { value: 'lightGreen', label: '浅绿' },
            ],
          },
          {
            kind: 'select',
            key: 'selectedOption',
            label: '当前选中路径',
            options: [{ value: '', label: '未选中（显示占位）' }, ...opts.map((o) => ({ value: o, label: o }))],
          },
          { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '请选择级联项…' },
          { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0c1b33' },
        ],
      },
      {
        id: 'cascader-control',
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
          { kind: 'wBoolean', key: 'searchable', label: '支持检索', fallback: true },
          { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
          { kind: 'wBoolean', key: 'warning', label: '校验失败态', fallback: false },
        ],
      },
      buildLabelSection('cascader', 22),
      buildBorderSection('cascader'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const tplKey = wc.dropdownTemplate ?? 'darkBlue'
    const pal = CASCADER_PALETTES[tplKey]
    const isDisabled = Boolean(node.disabled)
    const isInvalid = Boolean(wc.warning)
    const clearable = wc.clearable ?? true
    const pad = wc.inputPadding ?? 10
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_PATHS
    const selected = node.selectedOption === undefined ? opts[0] ?? '' : node.selectedOption
    const isPlaceholder = !selected.trim()
    const displayText = isPlaceholder ? (node.placeholder || '请选择级联项…') : selected

    const useDefaultFill = !effectiveFill || effectiveFill === '#1e293b' || effectiveFill === '#0f172a'
    const bgFill = isDisabled ? '#1e293b' : useDefaultFill ? pal.bg : effectiveFill
    const useDefaultStroke = !effectiveStroke || effectiveStroke === '#38bdf8' || effectiveStroke === '#475569'
    const borderCol = isInvalid ? '#ef4444' : isDisabled ? '#334155' : useDefaultStroke ? pal.border : effectiveStroke
    const textCol = isDisabled
      ? '#64748b'
      : isPlaceholder
        ? (wc.placeholderColor || '#64748b')
        : node.textColor && node.textColor !== '#e2e8f0'
          ? node.textColor
          : pal.text
    const fontSize = Math.max(10, Math.min(22, node.fontSize || 12))
    const rightIconsW = clearable && !isPlaceholder && !isDisabled ? 36 : 22

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgFill}
          stroke={borderCol}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        <Text
          x={pad}
          y={0}
          width={Math.max(16, w - pad - rightIconsW)}
          height={h}
          align={node.textAlign ?? 'left'}
          verticalAlign="middle"
          text={displayText}
          fill={textCol}
          fontSize={fontSize}
          fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
          ellipsis
          wrap="none"
          listening={false}
        />
        {clearable && !isPlaceholder && !isDisabled && (
          <Text x={w - 34} y={0} width={14} height={h} align="center" verticalAlign="middle" text="×" fill="#94a3b8" fontSize={13} listening={false} />
        )}
        <Line
          points={[w - 17, h / 2 - 2.5, w - 13, h / 2 + 2.5, w - 9, h / 2 - 2.5]}
          stroke={isDisabled ? '#475569' : pal.accent}
          strokeWidth={1.6}
          lineCap="round"
          lineJoin="round"
          listening={false}
        />
      </Group>
    )
  },
}
