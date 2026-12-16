import { Circle, Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_OPTIONS = ['在线运行', '预警监控', '检修停机']

const TEMPLATE_PALETTES = {
  darkBlue: { bg: '#0c1b33', border: '#1e4b85', text: '#e0f2fe', accent: '#38bdf8' },
  darkGreen: { bg: '#0a221d', border: '#146c56', text: '#d1fae5', accent: '#34d399' },
  lightBlue: { bg: '#f0f7ff', border: '#60a5fa', text: '#1e3a8a', accent: '#2563eb' },
  lightGreen: { bg: '#f0fdf4', border: '#4ade80', text: '#14532d', accent: '#16a34a' },
} as const

export const tplSelectWidget: WidgetDefinition = {
  type: 'tpl-select',
  label: '模板单选',
  category: 'data',
  inIconDesigner: false,
  defaultSize: { width: 210, height: 40 },
  dataEditorKind: 'options-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}>
      <rect x="2.5" y="7.5" width="23" height="13" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.45" />
      <rect x="5" y="11" width="4.5" height="6" rx="1.2" fill="currentColor" fillOpacity="0.45" />
      <line x1="11.5" y1="14" x2="16.5" y2="14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <path d="M19 12.5l2.2 2.8 2.2-2.8" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  /** 参照 CDP Op.drawingTemplateSelect (vN dropdownTemplate) 属性配置（选项在「数据」页签配置，无重复「基础」分组） */
  getInspectorSections: (node) => {
    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_OPTIONS
    return [
      {
        id: 'tpl-select-cdp',
        title: '模板单选',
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
            label: '当前选中值',
            options: [{ value: '', label: '未选中（显示占位）' }, ...opts.map((o) => ({ value: o, label: o }))],
          },
          { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '请选择…' },
          { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0c1b33' },
        ],
      },
      {
        id: 'tpl-select-control',
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
          { kind: 'wBoolean', key: 'searchable', label: '支持检索', fallback: false },
          { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
          { kind: 'wBoolean', key: 'invalidValueVisible', label: '显示无效值', fallback: false },
        ],
      },
      buildLabelSection('tpl-select', 24),
      buildBorderSection('tpl-select'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const tplKey = wc.dropdownTemplate ?? 'darkBlue'
    const pal = TEMPLATE_PALETTES[tplKey]
    const isDisabled = Boolean(node.disabled)
    const clearable = wc.clearable ?? true
    const pad = wc.inputPadding ?? 10
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_OPTIONS
    const selected = node.selectedOption === undefined ? opts[0] ?? '' : node.selectedOption
    const isPlaceholder = !selected.trim()
    const displayText = isPlaceholder ? (node.placeholder || '请选择…') : selected

    const useDefaultFill = !effectiveFill || effectiveFill === '#1e293b' || effectiveFill === '#0f172a'
    const bgFill = isDisabled ? '#1e293b' : useDefaultFill ? pal.bg : effectiveFill
    const useDefaultStroke = !effectiveStroke || effectiveStroke === '#38bdf8' || effectiveStroke === '#475569'
    const borderCol = isDisabled ? '#334155' : useDefaultStroke ? pal.border : effectiveStroke
    const textCol = isDisabled
      ? '#64748b'
      : isPlaceholder
        ? (wc.placeholderColor || '#64748b')
        : node.textColor && node.textColor !== '#e2e8f0'
          ? node.textColor
          : pal.text
    const fontSize = Math.max(10, Math.min(24, node.fontSize || 12))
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
        {!isPlaceholder && (
          <Circle x={pad + 4} y={h / 2} radius={3.5} fill={isDisabled ? '#475569' : pal.accent} listening={false} />
        )}
        <Text
          x={pad + (isPlaceholder ? 0 : 13)}
          y={0}
          width={Math.max(16, w - pad - (isPlaceholder ? 0 : 13) - rightIconsW)}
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
          <Text
            x={w - 34}
            y={0}
            width={14}
            height={h}
            align="center"
            verticalAlign="middle"
            text="×"
            fill="#94a3b8"
            fontSize={13}
            listening={false}
          />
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
