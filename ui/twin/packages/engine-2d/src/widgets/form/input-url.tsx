import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const inputUrlWidget: WidgetDefinition = {
  type: 'input-url',
  label: 'URL 输入',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 280, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="2.5" y="7.5" width="23" height="13" rx="2.2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.45" />
      <rect x="3.2" y="8.2" width="8.2" height="11.6" rx="1.5" fill="currentColor" fillOpacity="0.28" />
      <text x="7.3" y="15.5" textAnchor="middle" fill="currentColor" fontSize="5.4" fontWeight="bold">URL</text>
      <line x1="13.5" y1="14" x2="22.5" y2="14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  ),
  /** 参照 CDP WI("input", "url") 属性配置（含 https:// 协议前缀条，无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'input-url-cdp',
      title: 'URL 输入',
      badge: 'CDP',
      fields: [
        { kind: 'wText', key: 'prefixText', label: '协议前缀', placeholder: 'https://' },
        { kind: 'text', key: 'text', label: '域名 / 路径', placeholder: 'example.com' },
        { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: 'example.com' },
        { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    {
      id: 'input-url-control',
      title: '校验与控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
        { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
        { kind: 'wBoolean', key: 'warning', label: '校验失败态', fallback: false },
      ],
    },
    buildLabelSection('input-url', 22),
    buildBorderSection('input-url'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const isInvalid = Boolean(wc.warning)
    const prefix = wc.prefixText?.trim() || 'https://'
    const val = (node.text ?? '').trim()
    const clearable = wc.clearable ?? true
    const pad = wc.inputPadding ?? 8
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = isDisabled ? '#1e293b' : effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const borderCol = isInvalid ? '#ef4444' : isDisabled ? '#334155' : effectiveStroke || '#475569'
    const textCol = isDisabled ? '#64748b' : val ? (node.textColor || '#e2e8f0') : (wc.placeholderColor || '#64748b')
    const fontSize = Math.max(10, Math.min(22, node.fontSize || 12))
    const prefixW = Math.max(54, Math.min(92, prefix.length * fontSize * 0.64 + 16))
    const rightW = clearable && val && !isDisabled ? 22 : 8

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
        <Rect width={prefixW} height={h} cornerRadius={[cr, 0, 0, cr]} fill="rgba(148,163,184,0.14)" listening={false} />
        <Line points={[prefixW, 1, prefixW, h - 1]} stroke="rgba(148,163,184,0.24)" strokeWidth={1} listening={false} />
        <Text
          x={0}
          y={0}
          width={prefixW}
          height={h}
          align="center"
          verticalAlign="middle"
          text={prefix}
          fill="#94a3b8"
          fontSize={Math.max(10, fontSize - 1)}
          ellipsis
          wrap="none"
          listening={false}
        />
        <Text
          x={prefixW + pad}
          y={0}
          width={Math.max(16, w - prefixW - pad - rightW)}
          height={h}
          align={node.textAlign ?? 'left'}
          verticalAlign="middle"
          text={val || node.placeholder || 'example.com'}
          fill={textCol}
          fontSize={fontSize}
          fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
          ellipsis
          wrap="none"
          listening={false}
        />
        {clearable && val && !isDisabled && (
          <Text x={w - 20} y={0} width={14} height={h} align="center" verticalAlign="middle" text="×" fill="#94a3b8" fontSize={13} listening={false} />
        )}
      </Group>
    )
  },
}
