import { Circle, Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { ComponentStyleSection, WidgetCanvasContext } from '../types'

const DATE_TPL_PALETTES = {
  darkBlue: { bg: '#0c1b33', border: '#1e4b85', text: '#e0f2fe', accent: '#38bdf8' },
  darkGreen: { bg: '#0a221d', border: '#146c56', text: '#d1fae5', accent: '#34d399' },
  lightBlue: { bg: '#f0f7ff', border: '#60a5fa', text: '#1e3a8a', accent: '#2563eb' },
  lightGreen: { bg: '#f0fdf4', border: '#4ade80', text: '#14532d', accent: '#16a34a' },
} as const

export interface DatePickerPreset {
  idPrefix: string
  title: string
  defaultFormat: string
  defaultValue: string
  defaultPlaceholder: string
  isRange: boolean
  isClockOnly?: boolean
}

export function buildDatePickerSections(preset: DatePickerPreset): ComponentStyleSection[] {
  return [
    {
      id: `${preset.idPrefix}-cdp`,
      title: preset.title,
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
        { kind: 'text', key: 'text', label: preset.isRange ? '默认范围值' : '默认值', placeholder: preset.defaultValue },
        { kind: 'wText', key: 'dateFormat', label: '格式模板', placeholder: preset.defaultFormat },
        { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: preset.defaultPlaceholder },
        { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0c1b33' },
      ],
    },
    {
      id: `${preset.idPrefix}-control`,
      title: '组件控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
        { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
        { kind: 'wBoolean', key: 'instantChange', label: '即时触发', fallback: true },
        { kind: 'wBoolean', key: 'warning', label: '校验失败态', fallback: false },
      ],
    },
    buildLabelSection(preset.idPrefix, 22),
    buildBorderSection(preset.idPrefix),
  ]
}

export function renderDatePickerCanvas(ctx: WidgetCanvasContext, preset: DatePickerPreset) {
  const { node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps } = ctx
  const wc = node.widgetConfig ?? {}
  const tplKey = wc.dropdownTemplate ?? 'darkBlue'
  const pal = DATE_TPL_PALETTES[tplKey]
  const isDisabled = Boolean(node.disabled)
  const isInvalid = Boolean(wc.warning)
  const clearable = wc.clearable ?? true
  const pad = wc.inputPadding ?? 10
  const cr = node.cornerRadius ?? 6
  const borderType = wc.borderType ?? 'solid'
  const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

  const rawVal = (node.text ?? '').trim()
  const displayVal = rawVal || preset.defaultValue
  const isPlaceholder = !rawVal && Boolean(node.placeholder?.trim())
  const shownText = isPlaceholder ? node.placeholder!.trim() : displayVal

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
  const fontSize = Math.max(10, Math.min(20, node.fontSize || 12))
  const iconCol = isDisabled ? '#475569' : isInvalid ? '#f87171' : pal.accent
  const rightW = clearable && !isDisabled ? 38 : 26

  const parts = preset.isRange ? shownText.split(/\s*(?:~|至| - )\s*/) : [shownText]
  const startPart = parts[0] || shownText
  const endPart = parts[1] || ''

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
      {preset.isRange && endPart ? (
        (() => {
          const usableW = Math.max(40, w - pad - rightW)
          const sepW = 18
          const halfW = (usableW - sepW) / 2
          return (
            <Group listening={false}>
              <Text
                x={pad}
                y={0}
                width={halfW}
                height={h}
                align="center"
                verticalAlign="middle"
                text={startPart}
                fill={textCol}
                fontSize={fontSize}
                fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
                ellipsis
                wrap="none"
              />
              <Text
                x={pad + halfW}
                y={0}
                width={sepW}
                height={h}
                align="center"
                verticalAlign="middle"
                text="至"
                fill="#64748b"
                fontSize={Math.max(10, fontSize - 1)}
              />
              <Text
                x={pad + halfW + sepW}
                y={0}
                width={halfW}
                height={h}
                align="center"
                verticalAlign="middle"
                text={endPart}
                fill={textCol}
                fontSize={fontSize}
                fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
                ellipsis
                wrap="none"
              />
            </Group>
          )
        })()
      ) : (
        <Text
          x={pad}
          y={0}
          width={Math.max(16, w - pad - rightW)}
          height={h}
          align={node.textAlign ?? 'left'}
          verticalAlign="middle"
          text={shownText}
          fill={textCol}
          fontSize={fontSize}
          fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
          ellipsis
          wrap="none"
          listening={false}
        />
      )}
      {clearable && !isDisabled && (
        <Text x={w - 36} y={0} width={14} height={h} align="center" verticalAlign="middle" text="×" fill="#94a3b8" fontSize={13} listening={false} />
      )}
      {preset.isClockOnly ? (
        <Group x={w - 14} y={h / 2} listening={false}>
          <Circle radius={6} stroke={iconCol} strokeWidth={1.35} />
          <Line points={[0, -3.5, 0, 0, 2.8, 1.4]} stroke={iconCol} strokeWidth={1.3} lineCap="round" lineJoin="round" />
        </Group>
      ) : (
        <Group x={w - 20} y={h / 2 - 6} listening={false}>
          <Rect width={12} height={11} y={1} cornerRadius={2} stroke={iconCol} strokeWidth={1.3} />
          <Line points={[0, 4.5, 12, 4.5]} stroke={iconCol} strokeWidth={1.2} />
          <Line points={[3.5, -0.5, 3.5, 2.2]} stroke={iconCol} strokeWidth={1.3} lineCap="round" />
          <Line points={[8.5, -0.5, 8.5, 2.2]} stroke={iconCol} strokeWidth={1.3} lineCap="round" />
        </Group>
      )}
    </Group>
  )
}
