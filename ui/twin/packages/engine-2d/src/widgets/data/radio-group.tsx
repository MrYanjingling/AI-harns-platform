import { Circle, Group, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_OPTIONS = ['选项1', '选项2', '选项3']

export const radioGroupWidget: WidgetDefinition = {
  type: 'radio-group',
  label: '单选按钮组',
  category: 'data',
  inIconDesigner: false,
  defaultSize: { width: 220, height: 44 },
  dataEditorKind: 'options-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}>
      <circle cx="8" cy="10" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="8" cy="10" r="1.5" fill="currentColor" />
      <line x1="14" y1="10" x2="23" y2="10" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="8" cy="19" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <line x1="14" y1="19" x2="21" y2="19" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" opacity="0.65" />
    </svg>
  ),
  /** 参照 CDP comp.radioGroup 属性配置（选项在「数据」页签配置，无重复「基础」分组） */
  getInspectorSections: (node) => {
    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_OPTIONS
    return [
      {
        id: 'radio-group-cdp',
        title: '单选按钮组',
        badge: 'CDP',
        fields: [
          {
            kind: 'select',
            key: 'selectedOption',
            label: '默认选中项',
            options: [{ value: '', label: '不选中' }, ...opts.map((o) => ({ value: o, label: o }))],
          },
          { kind: 'wBoolean', key: 'vertical', label: '垂直排列', fallback: false },
          { kind: 'wRange', key: 'gap', label: '选项间距', min: 2, max: 36, step: 2, fallback: 12, suffix: 'px' },
          { kind: 'wRange', key: 'iconLabelGap', label: '图标与文字间距', min: 2, max: 20, step: 1, fallback: 6, suffix: 'px' },
          { kind: 'wColor', key: 'activeColor', label: '选中高亮色', fallback: '#0284c7' },
          { kind: 'wColor', key: 'inactiveColor', label: '未选边框色', fallback: '#64748b' },
          { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
        ],
      },
      {
        id: 'radio-group-control',
        title: '组件控制',
        fields: [
          { kind: 'boolean', key: 'disabled', label: '禁用' },
          { kind: 'wBoolean', key: 'cancelableWhenSingle', label: '允许取消选中', fallback: false },
        ],
      },
      buildLabelSection('radio-group', 24),
      buildBorderSection('radio-group'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_OPTIONS
    const selected = node.selectedOption === undefined ? opts[0] ?? '' : node.selectedOption
    const isDisabled = Boolean(node.disabled)
    const isVertical = Boolean(wc.vertical)
    const pad = wc.inputPadding ?? 10
    const gap = wc.gap ?? 12
    const iconGap = wc.iconLabelGap ?? 6
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = isDisabled
      ? '#1e293b'
      : effectiveFill === '#1e293b'
        ? 'transparent'
        : effectiveFill || 'transparent'
    const borderCol = isDisabled ? '#334155' : effectiveStroke || '#334155'
    const activeCol = isDisabled ? '#475569' : wc.activeColor || '#0284c7'
    const inactiveCol = isDisabled ? '#475569' : wc.inactiveColor || '#64748b'
    const textCol = isDisabled ? '#64748b' : node.textColor || '#e2e8f0'
    const fontSize = Math.max(10, Math.min(24, node.fontSize || 12))
    const fontStyle = node.fontWeight === 'bold' ? 'bold' : 'normal'
    const radioR = Math.max(5.5, Math.min(9, Math.round(fontSize * 0.52)))
    const radioD = radioR * 2

    const count = Math.max(1, opts.length)
    const innerW = Math.max(24, w - pad * 2)
    const innerH = Math.max(20, h - pad * 2)
    const itemW = isVertical ? innerW : Math.max(28, (innerW - gap * (count - 1)) / count)
    const itemH = isVertical ? Math.max(20, (innerH - gap * (count - 1)) / count) : h

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgFill}
          stroke={borderCol}
          strokeWidth={Math.max(0, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {opts.map((opt, idx) => {
          const isChecked = opt === selected
          const gx = isVertical ? pad : pad + idx * (itemW + gap)
          const gy = isVertical ? pad + idx * (itemH + gap) : 0
          return (
            <Group key={`${opt}-${idx}`} x={gx} y={gy} listening={false}>
              <Circle
                x={radioR}
                y={itemH / 2}
                radius={radioR}
                stroke={isChecked ? activeCol : inactiveCol}
                strokeWidth={1.6}
              />
              {isChecked && <Circle x={radioR} y={itemH / 2} radius={Math.max(2.6, radioR * 0.48)} fill={activeCol} />}
              <Text
                x={radioD + iconGap}
                y={0}
                width={Math.max(12, itemW - radioD - iconGap)}
                height={itemH}
                align="left"
                verticalAlign="middle"
                text={opt}
                fill={isChecked && !isDisabled ? activeCol : textCol}
                fontSize={fontSize}
                fontStyle={fontStyle}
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
