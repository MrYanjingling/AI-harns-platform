import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_SOURCE = ['1# 冷机', '2# 水泵', '4# 冷却塔']
const DEFAULT_TARGET = ['3# 变电']

export const transferBoxWidget: WidgetDefinition = {
  type: 'transfer-box',
  label: '穿梭框',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 220 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="2.5" y="5" width="8.5" height="18" rx="1.6" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.35" />
      <rect x="17" y="5" width="8.5" height="18" rx="1.6" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.35" />
      <line x1="4.5" y1="9.5" x2="9" y2="9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="4.5" y1="13.5" x2="9" y2="13.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="4.5" y1="17.5" x2="8" y2="17.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="19" y1="9.5" x2="23.5" y2="9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="19" y1="13.5" x2="22.5" y2="13.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      <path d="M12.2 11.5h3.6m-1.3-1.5 1.5 1.5-1.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M15.8 16.5h-3.6m1.3-1.5L12 16.5l1.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  /** 参照 CDP Op.drawingTransfer 属性配置（数据在「数据」页签配置源数据/目标数据，属性页签仅配置视觉与交互） */
  getInspectorSections: () => [
    {
      id: 'transfer-box-cdp',
      title: '穿梭框',
      badge: 'CDP',
      fields: [
        { kind: 'wRange', key: 'rowHeight', label: '行高', min: 20, max: 48, step: 2, fallback: 28, suffix: 'px' },
        { kind: 'wBoolean', key: 'checkMode', label: '头部复选框', fallback: true },
        { kind: 'wBoolean', key: 'searchable', label: '显示搜索框', fallback: false },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    {
      id: 'transfer-box-style',
      title: '列表样式',
      fields: [
        { kind: 'wColor', key: 'inactiveColor', label: '列表面板背景', fallback: '#1e293b' },
        { kind: 'wColor', key: 'focusBgColor', label: '按钮高亮色', fallback: '#0284c7' },
        { kind: 'color', key: 'textColor', label: '源数据文字色', fallback: '#cbd5e1' },
        { kind: 'wColor', key: 'focusTextColor', label: '目标数据文字色', fallback: '#34d399' },
        { kind: 'range', key: 'fontSize', label: '文字字号', min: 10, max: 20, step: 1, suffix: 'px' },
      ],
    },
    buildBorderSection('transfer-box'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rawSrc = wc.items?.filter((s) => s.trim().length > 0)
    const rawDst = wc.states?.filter((s) => s.trim().length > 0)
    const srcItems = rawSrc && rawSrc.length > 0 ? rawSrc : DEFAULT_SOURCE
    const dstItems = rawDst && rawDst.length > 0 ? rawDst : DEFAULT_TARGET
    const rowH = Math.max(20, Math.min(48, wc.rowHeight ?? 28))
    const headCheck = wc.checkMode ?? true
    const searchable = Boolean(wc.searchable)
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const panelBg = wc.inactiveColor || '#1e293b'
    const btnBg = wc.focusBgColor || '#0284c7'
    const srcText = node.textColor || '#cbd5e1'
    const dstText = wc.focusTextColor || '#34d399'
    const fontSize = Math.max(10, Math.min(20, node.fontSize || 11))

    const pad = 8
    const midW = 32
    const boxW = Math.max(48, (w - pad * 2 - midW) / 2)
    const boxH = Math.max(48, h - pad * 2)
    const headH = 26
    const searchH = searchable ? 24 : 0
    const listTop = headH + searchH + 4
    const maxRows = Math.max(1, Math.floor((boxH - listTop - 4) / rowH))

    const renderPanel = (x: number, title: string, list: string[], color: string, checkedMark: string) => (
      <Group x={x} y={pad} listening={false}>
        <Rect width={boxW} height={boxH} cornerRadius={4} fill={panelBg} stroke="rgba(148,163,184,0.22)" strokeWidth={1} />
        <Text
          x={8}
          y={0}
          width={boxW - 16}
          height={headH}
          verticalAlign="middle"
          text={`${headCheck ? '☐ ' : ''}${title} (${list.length})`}
          fill="#94a3b8"
          fontSize={Math.max(10, fontSize - 1)}
          fontStyle="bold"
          ellipsis
          wrap="none"
        />
        <Line points={[0, headH, boxW, headH]} stroke="rgba(148,163,184,0.2)" strokeWidth={1} />
        {searchable && (
          <Group x={6} y={headH + 4}>
            <Rect width={boxW - 12} height={18} cornerRadius={3} fill="rgba(15,23,42,0.55)" stroke="rgba(148,163,184,0.25)" strokeWidth={0.8} />
            <Text x={6} y={0} width={boxW - 24} height={18} verticalAlign="middle" text="搜索..." fill="#64748b" fontSize={10} />
          </Group>
        )}
        {list.slice(0, maxRows).map((item, idx) => (
          <Text
            key={`${item}-${idx}`}
            x={8}
            y={listTop + idx * rowH}
            width={boxW - 16}
            height={rowH}
            verticalAlign="middle"
            text={`${checkedMark} ${item}`}
            fill={color}
            fontSize={fontSize}
            ellipsis
            wrap="none"
          />
        ))}
      </Group>
    )

    const midX = pad + boxW + 4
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
        {renderPanel(pad, '源数据', srcItems, srcText, '☐')}
        <Group x={midX} y={h / 2 - 22} listening={false}>
          <Rect width={24} height={18} cornerRadius={4} fill={btnBg} />
          <Text width={24} height={18} align="center" verticalAlign="middle" text="›" fill="#ffffff" fontSize={13} fontStyle="bold" />
          <Rect y={24} width={24} height={18} cornerRadius={4} fill={btnBg} opacity={0.75} />
          <Text y={24} width={24} height={18} align="center" verticalAlign="middle" text="‹" fill="#ffffff" fontSize={13} fontStyle="bold" />
        </Group>
        {renderPanel(pad + boxW + midW, '目标数据', dstItems, dstText, '☑')}
      </Group>
    )
  },
}
