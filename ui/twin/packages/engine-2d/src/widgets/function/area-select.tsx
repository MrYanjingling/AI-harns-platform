import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection, buildInteractiveStateSections, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const areaSelectWidget: WidgetDefinition = {
  type: 'area-select',
  label: '分区下拉',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 210, height: 38 },
  dataEditorKind: 'options-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="3" y="4" width="22" height="7" rx="1.8" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.5" />
      <path d="M19.5 6.8l2 2 2-2" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="3" y="13" width="22" height="11" rx="1.8" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.3" />
      <line x1="6.5" y1="16.5" x2="17" y2="16.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      <line x1="6.5" y1="20.5" x2="14" y2="20.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeOpacity="0.65" />
    </svg>
  ),
  getInspectorSections: (node) => [
    {
      id: 'area-select-config',
      title: '分区下拉',
      badge: '功能组件',
      fields: [
        { kind: 'text', key: 'text', label: '当前选中分区', placeholder: '全部园区' },
        { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '请选择分区…' },
        { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
        { kind: 'tags', key: 'options', label: '分区列表（逗号分隔）', placeholder: '全部园区,A栋厂房,B栋机房,C栋配电室' },
        { kind: 'color', key: 'fill', label: '背景色', fallback: '#0f172a' },
        { kind: 'wColor', key: 'activeColor', label: '箭头高亮色', fallback: '#38bdf8' },
      ],
    },
    {
      id: 'area-select-control',
      title: '组件控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
        { kind: 'wBoolean', key: 'searchable', label: '可搜索', fallback: true },
        { kind: 'wBoolean', key: 'multiple', label: '多选模式', fallback: false },
      ],
    },
    buildLabelSection('area-select'),
    buildBorderSection('area-select'),
    ...buildInteractiveStateSections(node, 'area-select', true),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, effectiveTextColor, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const pad = wc.inputPadding ?? 10
    const cr = node.cornerRadius ?? 6
    const opts = node.options && node.options.length > 0 ? node.options : ['全部园区', 'A栋厂房', 'B栋机房']
    const displayValue = node.text?.trim() || opts[0] || ''
    const hasValue = displayValue.length > 0
    const showClear = wc.clearable !== false && hasValue && !isDisabled
    const bgCol = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : effectiveFill || '#0f172a'
    const borderCol = isDisabled ? (wc.disabledBorderColor ?? '#334155') : effectiveStroke || '#475569'
    const textCol = isDisabled
      ? (wc.disabledTextColor ?? '#64748b')
      : hasValue
        ? effectiveTextColor
        : (wc.placeholderColor ?? '#64748b')
    const arrowCol = isDisabled ? '#475569' : (wc.activeColor ?? '#38bdf8')
    const rightSpace = 24 + (showClear ? 18 : 0)

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgCol}
          stroke={borderCol}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={wc.borderType === 'dashed' ? [6, 4] : wc.borderType === 'dotted' ? [2, 3] : undefined}
          {...shapeShadowProps}
        />
        <Text
          x={pad}
          y={0}
          width={Math.max(20, w - pad - rightSpace - 4)}
          height={h}
          verticalAlign="middle"
          align={node.textAlign ?? 'left'}
          text={hasValue ? displayValue : (node.placeholder || '请选择分区…')}
          fill={textCol}
          fontSize={node.fontSize ?? 12}
          fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
          ellipsis
          wrap="none"
          listening={false}
        />
        {showClear ? (
          <Text
            x={w - 40}
            y={0}
            width={16}
            height={h}
            align="center"
            verticalAlign="middle"
            text="×"
            fill="#94a3b8"
            fontSize={12}
            fontStyle="bold"
            listening={false}
          />
        ) : null}
        <Text
          x={w - 24}
          y={0}
          width={18}
          height={h}
          align="center"
          verticalAlign="middle"
          text="▾"
          fill={arrowCol}
          fontSize={13}
          listening={false}
        />
      </Group>
    )
  },
}
