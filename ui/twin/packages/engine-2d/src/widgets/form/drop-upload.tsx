import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const dropUploadWidget: WidgetDefinition = {
  type: 'drop-upload',
  label: '拖拽上传',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 150 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="4.5" width="22" height="19" rx="2.5" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" />
      <path d="M14 17.5v-7.5m-3.2 3.2L14 9.8l3.2 3.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <line x1="9" y1="20" x2="19" y2="20" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.7" />
    </svg>
  ),
  /** 参照 CDP WI("file", "dropFile") 属性配置（无重复「基础」分组、无多余「背景图片」） */
  getInspectorSections: () => [
    {
      id: 'drop-upload-cdp',
      title: '拖拽上传',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '主提示文案', placeholder: '将文件拖到此处，或点击上传' },
        { kind: 'text', key: 'placeholder', label: '格式说明', placeholder: '支持 PNG / JPG / PDF / DXF / GLB' },
        { kind: 'wColor', key: 'activeColor', label: '图标与强调色', fallback: '#63a4ff' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    {
      id: 'drop-upload-control',
      title: '组件控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'multiple', label: '支持多文件', fallback: true },
        { kind: 'wBoolean', key: 'showLinkLine', label: '显示已传列表占位', fallback: false },
      ],
    },
    buildLabelSection('drop-upload', 20),
    buildBorderSection('drop-upload'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const showList = Boolean(wc.showLinkLine)
    const mainText = (node.text ?? '').trim() || '将文件拖到此处，或点击上传'
    const subText = (node.placeholder ?? '').trim() || '支持 PNG / JPG / PDF / DXF / GLB'
    const accentCol = isDisabled ? '#475569' : wc.activeColor || '#63a4ff'
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'dashed'
    const dash = borderType === 'dashed' ? [6, 4] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = isDisabled ? '#1e293b' : effectiveFill === '#1e293b' ? 'rgba(99,164,255,0.06)' : effectiveFill || 'rgba(99,164,255,0.06)'
    const borderCol = isDisabled ? '#334155' : effectiveStroke && effectiveStroke !== '#38bdf8' ? effectiveStroke : accentCol
    const fontSize = Math.max(10, Math.min(20, node.fontSize || 13))
    const zoneH = showList ? Math.max(64, h - 32) : h
    const iconY = Math.max(18, zoneH * 0.34)

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgFill}
          stroke={borderCol}
          strokeWidth={Math.max(1.5, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        <Group x={w / 2} y={iconY} listening={false}>
          <Line points={[0, 8, 0, -8]} stroke={accentCol} strokeWidth={2} lineCap="round" />
          <Line points={[-6, -2, 0, -8.5, 6, -2]} stroke={accentCol} strokeWidth={2} lineCap="round" lineJoin="round" />
          <Line points={[-11, 10, 11, 10]} stroke={accentCol} strokeWidth={1.6} lineCap="round" opacity={0.7} />
        </Group>
        <Text
          x={12}
          y={iconY + 18}
          width={Math.max(24, w - 24)}
          height={20}
          align="center"
          verticalAlign="middle"
          text={mainText}
          fill={isDisabled ? '#64748b' : node.textColor && node.textColor !== '#e2e8f0' ? node.textColor : accentCol}
          fontSize={fontSize}
          fontStyle="bold"
          ellipsis
          wrap="none"
          listening={false}
        />
        <Text
          x={12}
          y={iconY + 38}
          width={Math.max(24, w - 24)}
          height={18}
          align="center"
          verticalAlign="middle"
          text={subText}
          fill="#64748b"
          fontSize={Math.max(10, fontSize - 2)}
          ellipsis
          wrap="none"
          listening={false}
        />
        {showList && (
          <Group x={8} y={h - 26} listening={false}>
            <Rect width={Math.max(24, w - 16)} height={20} cornerRadius={4} fill="rgba(15,23,42,0.7)" stroke="rgba(148,163,184,0.22)" strokeWidth={1} />
            <Text x={8} y={0} width={Math.max(16, w - 44)} height={20} verticalAlign="middle" text="示例文档.pdf (1.2 MB)" fill="#94a3b8" fontSize={10} ellipsis wrap="none" />
            <Text x={w - 34} y={0} width={16} height={20} align="center" verticalAlign="middle" text="×" fill="#64748b" fontSize={11} />
          </Group>
        )}
      </Group>
    )
  },
}
