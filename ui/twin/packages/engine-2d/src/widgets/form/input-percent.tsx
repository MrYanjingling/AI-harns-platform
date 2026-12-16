import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const inputPercentWidget: WidgetDefinition = {
  type: 'input-percent',
  label: '百分比输入',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 220, height: 42 },
  dataEditorKind: 'scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="2.5" y="7.5" width="23" height="13" rx="2.2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.45" />
      <text x="11" y="16.5" textAnchor="middle" fill="currentColor" fontSize="9.5" fontWeight="bold">%</text>
      <path d="M19.5 11.8 21.3 10l1.8 1.8M19.5 16.2 21.3 18l1.8-1.8" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  /** 参照 CDP WI("inputNumber", "percent") 属性配置（min: 0, max: 100, formatter: "{a}%"，无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'input-percent-cdp',
      title: '百分比输入',
      badge: 'CDP',
      fields: [
        { kind: 'number', key: 'value', label: '当前数值', min: 0, max: 100, step: 1 },
        { kind: 'number', key: 'minValue', label: '最小值', step: 5 },
        { kind: 'number', key: 'maxValue', label: '最大值', step: 5 },
        { kind: 'wRange', key: 'minIntBit', label: '小数位数', min: 0, max: 4, step: 1, fallback: 0 },
        { kind: 'wBoolean', key: 'showLinkLine', label: '显示增减按钮', fallback: true },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    {
      id: 'input-percent-control',
      title: '组件控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
        { kind: 'wBoolean', key: 'warning', label: '校验失败态', fallback: false },
      ],
    },
    buildLabelSection('input-percent', 24),
    buildBorderSection('input-percent'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const isInvalid = Boolean(wc.warning)
    const minV = node.minValue ?? 0
    const maxV = node.maxValue ?? 100
    const clamped = Math.max(minV, Math.min(maxV, node.value ?? 0))
    const decimals = Math.max(0, Math.min(4, Math.round(wc.minIntBit ?? 0)))
    const showStep = wc.showLinkLine ?? true
    const pad = wc.inputPadding ?? 10
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = isDisabled ? '#1e293b' : effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const borderCol = isInvalid ? '#ef4444' : isDisabled ? '#334155' : effectiveStroke || '#475569'
    const textCol = isDisabled ? '#64748b' : node.textColor && node.textColor !== '#e2e8f0' ? node.textColor : '#63a4ff'
    const fontSize = Math.max(10, Math.min(24, node.fontSize || 14))
    const stepW = showStep ? 24 : 0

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
          width={Math.max(16, w - pad * 2 - stepW)}
          height={h}
          align={node.textAlign ?? 'left'}
          verticalAlign="middle"
          text={`${clamped.toFixed(decimals)}%`}
          fill={textCol}
          fontSize={fontSize}
          fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
          ellipsis
          wrap="none"
          listening={false}
        />
        {showStep && (
          <Group x={w - stepW} y={0} listening={false}>
            <Line points={[0, 1, 0, h - 1]} stroke="rgba(148,163,184,0.22)" strokeWidth={1} />
            <Line points={[0, h / 2, stepW - 1, h / 2]} stroke="rgba(148,163,184,0.22)" strokeWidth={1} />
            <Text width={stepW} height={h / 2} align="center" verticalAlign="middle" text="▴" fill="#94a3b8" fontSize={10} />
            <Text y={h / 2} width={stepW} height={h / 2} align="center" verticalAlign="middle" text="▾" fill="#94a3b8" fontSize={10} />
          </Group>
        )}
      </Group>
    )
  },
}
