import { Circle, Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildInteractiveStateSections, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const searchBoxWidget: WidgetDefinition = {
  type: 'search-box',
  label: '搜索框',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 240, height: 38 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="3" y="8" width="22" height="12" rx="6" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.5" /><circle cx="10" cy="14" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.5" /><line x1="12" y1="16" x2="14" y2="18" stroke="currentColor" strokeWidth="1.5" /></svg>
  ),
  getInspectorSections: (node) => [
    {
      id: 'search-box-config',
      title: '搜索框',
      badge: '功能组件',
      fields: [
        { kind: 'text', key: 'text', label: '当前值', placeholder: '输入默认关键字…' },
        { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '搜索设备或区域…' },
        { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
        { kind: 'color', key: 'fill', label: '背景色', fallback: '#0f172a' },
        { kind: 'wColor', key: 'activeColor', label: '搜索图标色', fallback: '#38bdf8' },
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
        { kind: 'wBoolean', key: 'showControls', label: '显示搜索图标', fallback: true },
      ],
    },
    buildLabelSection('search-box'),
    buildBorderSection('search-box'),
    ...buildInteractiveStateSections(node, 'search-box', true),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, effectiveTextColor, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const showSearch = wc.showControls !== false
    const hasText = Boolean(node.text && node.text.trim().length > 0)
    const showClear = wc.clearable !== false && hasText && !isDisabled
    const pad = wc.inputPadding ?? 12
    const cr = node.cornerRadius > 0 ? node.cornerRadius : Math.round(h / 2)
    const bgCol = isDisabled ? (wc.disabledBgColor ?? '#1e293b') : effectiveFill || '#0f172a'
    const borderCol = isDisabled ? (wc.disabledBorderColor ?? '#334155') : effectiveStroke || '#334155'
    const textCol = isDisabled
      ? (wc.disabledTextColor ?? '#64748b')
      : hasText
        ? effectiveTextColor
        : (wc.placeholderColor ?? '#64748b')
    const iconCol = isDisabled ? '#475569' : (wc.activeColor ?? '#38bdf8')
    const rightSpace = (showSearch ? 28 : 0) + (showClear ? 20 : 0)
    const iconCx = w - 16
    const iconCy = h / 2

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
          width={Math.max(20, w - pad - rightSpace - 6)}
          height={h}
          verticalAlign="middle"
          align={node.textAlign ?? 'left'}
          text={hasText ? node.text! : (node.placeholder || '搜索设备或区域…')}
          fill={textCol}
          fontSize={node.fontSize ?? 12}
          fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
          ellipsis
          wrap="none"
          listening={false}
        />
        {showClear ? (
          <Text
            x={w - (showSearch ? 44 : 24)}
            y={0}
            width={18}
            height={h}
            align="center"
            verticalAlign="middle"
            text="×"
            fill="#94a3b8"
            fontSize={13}
            fontStyle="bold"
            listening={false}
          />
        ) : null}
        {showSearch ? (
          <Group listening={false}>
            <Circle x={iconCx - 2} y={iconCy - 2} radius={4.5} stroke={iconCol} strokeWidth={1.6} />
            <Line
              points={[iconCx + 1.5, iconCy + 1.5, iconCx + 5.5, iconCy + 5.5]}
              stroke={iconCol}
              strokeWidth={1.8}
              lineCap="round"
            />
          </Group>
        ) : null}
      </Group>
    )
  },
}
