import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_OPTIONS = ['在线运行', '预警监控', '检修停机']

const TEMPLATE_PALETTES = {
  darkBlue: { bg: '#0c1b33', border: '#1e4b85', tagBg: '#0369a1', tagText: '#f0f9ff', accent: '#38bdf8' },
  darkGreen: { bg: '#0a221d', border: '#146c56', tagBg: '#047857', tagText: '#ecfdf5', accent: '#34d399' },
  lightBlue: { bg: '#f0f7ff', border: '#60a5fa', tagBg: '#2563eb', tagText: '#ffffff', accent: '#2563eb' },
  lightGreen: { bg: '#f0fdf4', border: '#4ade80', tagBg: '#16a34a', tagText: '#ffffff', accent: '#16a34a' },
} as const

export const tplMultiSelectWidget: WidgetDefinition = {
  type: 'tpl-multi-select',
  label: '模板多选',
  category: 'data',
  inIconDesigner: false,
  defaultSize: { width: 230, height: 40 },
  dataEditorKind: 'options-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}>
      <rect x="2.5" y="7.5" width="23" height="13" rx="2.5" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.45" />
      <rect x="4.5" y="10.8" width="6.2" height="6.4" rx="1.4" fill="currentColor" fillOpacity="0.45" />
      <rect x="11.8" y="10.8" width="6.2" height="6.4" rx="1.4" fill="currentColor" fillOpacity="0.32" />
      <path d="M19.5 12.5l2 2.6 2-2.6" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  /** 参照 CDP Op.drawingTemplateMultipleSelect (vN dropdownTemplate) 属性配置（选项在「数据」页签配置，无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'tpl-multi-select-cdp',
      title: '模板多选',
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
        { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '请选择…' },
        { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
        { kind: 'wColor', key: 'tagBgColor', label: '已选标签底色', fallback: '#0369a1' },
        { kind: 'wColor', key: 'tagTextColor', label: '已选标签字色', fallback: '#f0f9ff' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0c1b33' },
      ],
    },
    {
      id: 'tpl-multi-select-control',
      title: '组件控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
        { kind: 'wBoolean', key: 'searchable', label: '支持检索', fallback: false },
        { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
        { kind: 'wBoolean', key: 'invalidValueVisible', label: '显示无效值', fallback: false },
      ],
    },
    buildLabelSection('tpl-multi-select', 22),
    buildBorderSection('tpl-multi-select'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const tplKey = wc.dropdownTemplate ?? 'darkBlue'
    const pal = TEMPLATE_PALETTES[tplKey]
    const isDisabled = Boolean(node.disabled)
    const clearable = wc.clearable ?? true
    const pad = wc.inputPadding ?? 8
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const rawOpts = node.options?.filter((s) => s.trim().length > 0)
    const opts = rawOpts && rawOpts.length > 0 ? rawOpts : DEFAULT_OPTIONS
    const selectedTags =
      node.selectedOption && node.selectedOption.trim()
        ? node.selectedOption
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : opts.slice(0, 2)

    const useDefaultFill = !effectiveFill || effectiveFill === '#1e293b' || effectiveFill === '#0f172a'
    const bgFill = isDisabled ? '#1e293b' : useDefaultFill ? pal.bg : effectiveFill
    const useDefaultStroke = !effectiveStroke || effectiveStroke === '#38bdf8' || effectiveStroke === '#475569'
    const borderCol = isDisabled ? '#334155' : useDefaultStroke ? pal.border : effectiveStroke
    const tagBg = isDisabled ? '#334155' : wc.tagBgColor || pal.tagBg
    const tagText = isDisabled ? '#94a3b8' : wc.tagTextColor || pal.tagText
    const fontSize = Math.max(10, Math.min(20, node.fontSize || 11))
    const rightIconsW = clearable && selectedTags.length > 0 && !isDisabled ? 34 : 22

    const tagH = Math.max(18, Math.min(26, h - 10))
    const tagY = (h - tagH) / 2
    let cursorX = pad
    const maxTagRight = w - rightIconsW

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
        {selectedTags.length === 0 ? (
          <Text
            x={pad}
            y={0}
            width={Math.max(16, w - pad - rightIconsW)}
            height={h}
            verticalAlign="middle"
            text={node.placeholder || '请选择…'}
            fill={wc.placeholderColor || '#64748b'}
            fontSize={fontSize}
            ellipsis
            wrap="none"
            listening={false}
          />
        ) : (
          selectedTags.map((tag, idx) => {
            const label = `${tag} ×`
            const estW = Math.max(36, label.length * fontSize * 0.85 + 12)
            const x = cursorX
            cursorX += estW + 5
            if (x >= maxTagRight - 14) return null
            const clippedW = Math.min(estW, maxTagRight - x)
            return (
              <Group key={`${tag}-${idx}`} x={x} y={tagY} listening={false}>
                <Rect width={clippedW} height={tagH} cornerRadius={4} fill={tagBg} />
                <Text
                  width={clippedW}
                  height={tagH}
                  align="center"
                  verticalAlign="middle"
                  text={label}
                  fill={tagText}
                  fontSize={fontSize}
                  fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
                  ellipsis
                  wrap="none"
                />
              </Group>
            )
          })
        )}
        {clearable && selectedTags.length > 0 && !isDisabled && (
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
