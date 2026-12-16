import { Circle, Group, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_SWITCHES = ['空调', '照明', '新风']

export const switchGroupWidget: WidgetDefinition = {
  type: 'switch-group',
  label: '开关按钮组',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 52 },
  dataEditorKind: 'options-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="6" width="13" height="6.5" rx="3.25" fill="currentColor" fillOpacity="0.85" />
      <circle cx="12.5" cy="9.25" r="2.2" fill="#0f172a" />
      <line x1="18.5" y1="9.25" x2="25" y2="9.25" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <rect x="3" y="15.5" width="13" height="6.5" rx="3.25" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="6.5" cy="18.75" r="2.1" fill="currentColor" />
      <line x1="18.5" y1="18.75" x2="24" y2="18.75" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" opacity="0.65" />
    </svg>
  ),
  /** 参照 CDP WI("switchButtonGroup") 属性配置（开关项在「数据」页签维护，无重复「基础」分组） */
  getInspectorSections: (node) => {
    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_SWITCHES
    return [
      {
        id: 'switch-group-cdp',
        title: '开关按钮组',
        badge: 'CDP',
        fields: [
          {
            kind: 'select',
            key: 'selectedOption',
            label: '默认开启项',
            options: [{ value: '', label: '全部关闭' }, ...opts.map((o) => ({ value: o, label: o }))],
          },
          { kind: 'wBoolean', key: 'vertical', label: '垂直排列', fallback: false },
          { kind: 'wRange', key: 'gap', label: '项间距', min: 4, max: 32, step: 2, fallback: 12, suffix: 'px' },
          { kind: 'wColor', key: 'activeColor', label: '开启轨道色', fallback: '#0284c7' },
          { kind: 'wColor', key: 'inactiveColor', label: '关闭轨道色', fallback: '#334155' },
          { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
        ],
      },
      {
        id: 'switch-group-control',
        title: '组件控制',
        fields: [{ kind: 'boolean', key: 'disabled', label: '禁用' }],
      },
      buildLabelSection('switch-group', 22),
      buildBorderSection('switch-group'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_SWITCHES
    const onSet = new Set(
      node.selectedOption === undefined
        ? [opts[0] ?? '']
        : node.selectedOption
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
    )
    const isDisabled = Boolean(node.disabled)
    const isVert = Boolean(wc.vertical)
    const pad = wc.inputPadding ?? 10
    const gap = wc.gap ?? 12
    const activeCol = isDisabled ? '#475569' : wc.activeColor || '#0284c7'
    const inactiveCol = wc.inactiveColor || '#334155'
    const textCol = isDisabled ? '#64748b' : node.textColor || '#e2e8f0'
    const fontSize = Math.max(10, Math.min(22, node.fontSize || 12))
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? 'transparent' : effectiveFill || 'transparent'
    const count = Math.max(1, opts.length)
    const innerW = Math.max(24, w - pad * 2)
    const innerH = Math.max(20, h - pad * 2)
    const itemW = isVert ? innerW : Math.max(48, (innerW - gap * (count - 1)) / count)
    const itemH = isVert ? Math.max(22, (innerH - gap * (count - 1)) / count) : h
    const trackW = 32
    const trackH = 18

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgFill}
          stroke={effectiveStroke && effectiveStroke !== '#38bdf8' ? effectiveStroke : 'transparent'}
          strokeWidth={Math.max(0, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {opts.map((opt, idx) => {
          const isOn = onSet.has(opt)
          const gx = isVert ? pad : pad + idx * (itemW + gap)
          const gy = isVert ? pad + idx * (itemH + gap) : 0
          const ty = (itemH - trackH) / 2
          return (
            <Group key={`${opt}-${idx}`} x={gx} y={gy} listening={false}>
              <Rect x={0} y={ty} width={trackW} height={trackH} cornerRadius={trackH / 2} fill={isOn ? activeCol : inactiveCol} />
              <Circle
                x={isOn ? trackW - trackH / 2 : trackH / 2}
                y={itemH / 2}
                radius={trackH / 2 - 2.2}
                fill="#ffffff"
              />
              <Text
                x={trackW + 6}
                y={0}
                width={Math.max(14, itemW - trackW - 6)}
                height={itemH}
                verticalAlign="middle"
                text={opt}
                fill={textCol}
                fontSize={fontSize}
                fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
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
