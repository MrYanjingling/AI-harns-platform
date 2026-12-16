import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_LIST = ['1# 离心冷机', '2# 冷冻水泵', '3# 冷却塔', '4# 换热机组']

export const listSelectWidget: WidgetDefinition = {
  type: 'list-select',
  label: '列选择',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 220, height: 156 },
  dataEditorKind: 'options-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="4" y="4" width="20" height="20" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="6.5" y="6.8" width="15" height="4.2" rx="1" fill="currentColor" fillOpacity="0.82" />
      <rect x="6.5" y="12.5" width="15" height="3.6" rx="1" fill="currentColor" fillOpacity="0.22" />
      <rect x="6.5" y="17.8" width="15" height="3.6" rx="1" fill="currentColor" fillOpacity="0.22" />
    </svg>
  ),
  /** 参照 CDP WI("list", "listSelect") 属性配置（选项在「数据」页签维护，无重复「基础」分组） */
  getInspectorSections: (node) => {
    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_LIST
    return [
      {
        id: 'list-select-cdp',
        title: '列选择',
        badge: 'CDP',
        fields: [
          {
            kind: 'select',
            key: 'selectedOption',
            label: '默认选中项',
            options: [{ value: '', label: '不选中' }, ...opts.map((o) => ({ value: o, label: o }))],
          },
          { kind: 'wRange', key: 'rowHeight', label: '行高', min: 22, max: 48, step: 2, fallback: 32, suffix: 'px' },
          { kind: 'wBoolean', key: 'multiple', label: '支持多选', fallback: false },
          { kind: 'wBoolean', key: 'searchable', label: '显示搜索栏', fallback: false },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        ],
      },
      {
        id: 'list-select-style',
        title: '选中样式',
        fields: [
          { kind: 'wColor', key: 'focusBgColor', label: '选中背景色', fallback: '#0284c7' },
          { kind: 'wColor', key: 'focusTextColor', label: '选中文字色', fallback: '#ffffff' },
          { kind: 'boolean', key: 'disabled', label: '禁用' },
        ],
      },
      buildLabelSection('list-select', 20),
      buildBorderSection('list-select'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_LIST
    const selected = node.selectedOption === undefined ? opts[0] ?? '' : node.selectedOption
    const isDisabled = Boolean(node.disabled)
    const rowH = Math.max(22, Math.min(48, wc.rowHeight ?? 32))
    const searchable = Boolean(wc.searchable)
    const pad = 6
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const selBg = isDisabled ? '#334155' : wc.focusBgColor || '#0284c7'
    const selText = isDisabled ? '#94a3b8' : wc.focusTextColor || '#ffffff'
    const textCol = isDisabled ? '#64748b' : node.textColor || '#cbd5e1'
    const fontSize = Math.max(10, Math.min(20, node.fontSize || 12))
    const listTop = pad + (searchable ? 28 : 0)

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
        {searchable && (
          <Group x={pad} y={pad} listening={false}>
            <Rect width={Math.max(20, w - pad * 2)} height={22} cornerRadius={4} fill="#020617" stroke="#334155" strokeWidth={1} />
            <Text x={8} y={0} width={Math.max(16, w - pad * 2 - 16)} height={22} verticalAlign="middle" text="搜索选项..." fill="#64748b" fontSize={10} />
          </Group>
        )}
        {opts.map((opt, idx) => {
          const y = listTop + idx * (rowH + 2)
          if (y + rowH > h - 4) return null
          const isSel = opt === selected
          return (
            <Group key={`${opt}-${idx}`} x={pad} y={y} listening={false}>
              <Rect width={Math.max(20, w - pad * 2)} height={rowH} cornerRadius={4} fill={isSel ? selBg : 'transparent'} />
              <Text
                x={8}
                y={0}
                width={Math.max(16, w - pad * 2 - 28)}
                height={rowH}
                verticalAlign="middle"
                text={opt}
                fill={isSel ? selText : textCol}
                fontSize={fontSize}
                fontStyle={isSel ? 'bold' : 'normal'}
                ellipsis
                wrap="none"
              />
              {isSel && (
                <Text
                  x={w - pad * 2 - 20}
                  y={0}
                  width={16}
                  height={rowH}
                  align="center"
                  verticalAlign="middle"
                  text="✓"
                  fill={selText}
                  fontSize={fontSize}
                  fontStyle="bold"
                />
              )}
            </Group>
          )
        })}
      </Group>
    )
  },
}
