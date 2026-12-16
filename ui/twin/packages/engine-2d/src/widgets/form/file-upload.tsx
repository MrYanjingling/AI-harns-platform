import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const fileUploadWidget: WidgetDefinition = {
  type: 'file-upload',
  label: '文件上传',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 42 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="7" width="22" height="14" rx="2.2" fill="currentColor" fillOpacity="0.12" stroke="currentColor" strokeWidth="1.4" />
      <path d="M10 15.5v-4.2m-2.3 2 2.3-2.3 2.3 2.3" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="15" y1="14" x2="21.5" y2="14" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  ),
  /** 参照 CDP WI("file") 属性配置（无重复「基础」分组、无多余「背景图片」） */
  getInspectorSections: () => [
    {
      id: 'file-upload-cdp',
      title: '文件上传',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '按钮文案', placeholder: '选择文件' },
        { kind: 'text', key: 'placeholder', label: '提示 / 已选文件名', placeholder: '未选择文件' },
        { kind: 'wColor', key: 'activeColor', label: '上传按钮色', fallback: '#0284c7' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    {
      id: 'file-upload-control',
      title: '组件控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'multiple', label: '支持多文件', fallback: false },
        { kind: 'wBoolean', key: 'clearable', label: '显示清空图标', fallback: true },
        { kind: 'wBoolean', key: 'warning', label: '校验失败态', fallback: false },
      ],
    },
    buildLabelSection('file-upload', 20),
    buildBorderSection('file-upload'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const isInvalid = Boolean(wc.warning)
    const clearable = wc.clearable ?? true
    const btnText = (node.text ?? '').trim() || '选择文件'
    const fileName = (node.placeholder ?? '').trim() || '未选择文件'
    const btnCol = isDisabled ? '#334155' : wc.activeColor || '#0284c7'
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = isDisabled ? '#1e293b' : effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const borderCol = isInvalid ? '#ef4444' : isDisabled ? '#334155' : effectiveStroke || '#475569'
    const textCol = isDisabled ? '#64748b' : node.textColor || '#cbd5e1'
    const fontSize = Math.max(10, Math.min(20, node.fontSize || 12))
    const btnW = Math.min(Math.max(82, btnText.length * fontSize + 28), Math.max(82, w * 0.45))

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
        <Group x={4} y={4} listening={false}>
          <Rect width={btnW} height={Math.max(18, h - 8)} cornerRadius={Math.max(2, cr - 2)} fill={btnCol} />
          <Line
            points={[14, (h - 8) / 2 + 3, 14, (h - 8) / 2 - 4]}
            stroke="#ffffff"
            strokeWidth={1.5}
            lineCap="round"
          />
          <Line
            points={[10.8, (h - 8) / 2 - 1, 14, (h - 8) / 2 - 4.4, 17.2, (h - 8) / 2 - 1]}
            stroke="#ffffff"
            strokeWidth={1.5}
            lineCap="round"
            lineJoin="round"
          />
          <Text
            x={22}
            y={0}
            width={Math.max(24, btnW - 26)}
            height={Math.max(18, h - 8)}
            align="center"
            verticalAlign="middle"
            text={btnText}
            fill="#ffffff"
            fontSize={fontSize}
            fontStyle="bold"
            ellipsis
            wrap="none"
          />
        </Group>
        <Text
          x={btnW + 14}
          y={0}
          width={Math.max(16, w - btnW - (clearable ? 36 : 20))}
          height={h}
          verticalAlign="middle"
          text={fileName}
          fill={textCol}
          fontSize={fontSize}
          ellipsis
          wrap="none"
          listening={false}
        />
        {clearable && !isDisabled && (
          <Text x={w - 22} y={0} width={16} height={h} align="center" verticalAlign="middle" text="×" fill="#94a3b8" fontSize={13} listening={false} />
        )}
      </Group>
    )
  },
}
