import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const inputEmailWidget: WidgetDefinition = {
  type: 'input-email',
  label: '邮箱输入',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 260, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="7" width="22" height="14" rx="2.2" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.45" />
      <path d="M4.2 8.5 14 15.2l9.8-6.7" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  /** 参照 CDP WI("input", "email") 属性配置（无重复「基础」分组、无多余「背景图片」） */
  getInspectorSections: () => [
    {
      id: 'input-email-cdp',
      title: '邮箱输入',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '邮箱值', placeholder: 'you@example.com' },
        { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: 'you@example.com' },
        { kind: 'wColor', key: 'placeholderColor', label: '占位文字色', fallback: '#64748b' },
        { kind: 'wText', key: 'prefixText', label: '前缀图标 / 标签', placeholder: '@' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    {
      id: 'input-email-control',
      title: '校验与控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
        { kind: 'wBoolean', key: 'clearable', label: '可清空', fallback: true },
        { kind: 'wBoolean', key: 'warning', label: '校验失败态', fallback: false },
      ],
    },
    buildLabelSection('input-email', 22),
    buildBorderSection('input-email'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const val = (node.text ?? '').trim()
    const isInvalid = Boolean(wc.warning) || (val.length > 0 && !EMAIL_RE.test(val))
    const prefix = wc.prefixText?.trim() || '@'
    const clearable = wc.clearable ?? true
    const pad = wc.inputPadding ?? 8
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = isDisabled ? '#1e293b' : effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const borderCol = isInvalid ? '#ef4444' : isDisabled ? '#334155' : effectiveStroke || '#475569'
    const textCol = isDisabled ? '#64748b' : val ? (node.textColor || '#e2e8f0') : (wc.placeholderColor || '#64748b')
    const fontSize = Math.max(10, Math.min(22, node.fontSize || 12))
    const prefixW = Math.max(28, Math.min(64, prefix.length * fontSize * 0.9 + 14))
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
        <Rect width={prefixW} height={h} cornerRadius={[cr, 0, 0, cr]} fill="rgba(148,163,184,0.12)" listening={false} />
        <Line points={[prefixW, 1, prefixW, h - 1]} stroke="rgba(148,163,184,0.22)" strokeWidth={1} listening={false} />
        <Text
          x={0}
          y={0}
          width={prefixW}
          height={h}
          align="center"
          verticalAlign="middle"
          text={prefix}
          fill={isInvalid ? '#f87171' : '#fbbf24'}
          fontSize={fontSize}
          fontStyle="bold"
          listening={false}
        />
        <Text
          x={prefixW + pad}
          y={0}
          width={Math.max(16, w - prefixW - pad - rightW)}
          height={h}
          align={node.textAlign ?? 'left'}
          verticalAlign="middle"
          text={val || node.placeholder || 'you@example.com'}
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
