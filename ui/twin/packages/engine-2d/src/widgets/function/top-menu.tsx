import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_MENUS = ['总览', '能耗', '设备', '告警']

export const topMenuWidget: WidgetDefinition = {
  type: 'top-menu',
  label: '顶部导航',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 420, height: 48 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="2.5" y="6" width="23" height="16" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="4.5" y="8.5" width="5.5" height="4.5" rx="1" fill="currentColor" fillOpacity="0.85" />
      <rect x="11.2" y="8.5" width="5.5" height="4.5" rx="1" fill="currentColor" fillOpacity="0.28" />
      <rect x="18" y="8.5" width="5.5" height="4.5" rx="1" fill="currentColor" fillOpacity="0.28" />
      <line x1="4.5" y1="15.5" x2="10" y2="15.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  /** 参照 CDP Op.drawingMenu (iR drawingMenuInspector) 属性配置（支持数据绑定、无重复「基础」分组） */
  getInspectorSections: (node) => {
    const rawItems = node.widgetConfig?.items?.filter((s) => s.trim().length > 0)
    const items = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_MENUS
    return [
      {
        id: 'top-menu-cdp',
        title: '顶部导航',
        badge: 'CDP',
        fields: [
          { kind: 'wTags', key: 'items', label: '导航项（逗号分隔）', placeholder: '总览,能耗,设备,告警' },
          {
            kind: 'select',
            key: 'selectedOption',
            label: '默认选中项',
            options: items.map((m) => ({ value: m, label: m })),
          },
          { kind: 'wSceneSelect', key: 'embedSceneId', label: '关联视图' },
          { kind: 'wRange', key: 'triggerInterval', label: '触发间隔', min: 0, max: 3000, step: 50, fallback: 0, suffix: 'ms' },
          { kind: 'wRange', key: 'gap', label: '项间距', min: 0, max: 32, step: 2, fallback: 6, suffix: 'px' },
          { kind: 'wRange', key: 'inputPadding', label: '内边距', min: 0, max: 24, step: 2, fallback: 6, suffix: 'px' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        ],
      },
      {
        id: 'top-menu-style',
        title: '导航项样式',
        fields: [
          { kind: 'wColor', key: 'inactiveTextColor', label: '默认文字色', fallback: '#94a3b8' },
          { kind: 'wColor', key: 'focusBgColor', label: '选中背景', fallback: '#0284c7' },
          { kind: 'wColor', key: 'focusTextColor', label: '选中文字色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'hoverBgColor', label: '悬浮背景', fallback: '#1e293b' },
          { kind: 'range', key: 'fontSize', label: '文字字号', min: 10, max: 22, step: 1, suffix: 'px' },
        ],
      },
      buildBorderSection('top-menu'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rawItems = wc.items?.filter((s) => s.trim().length > 0)
    const items = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_MENUS
    const activeIdx = Math.max(0, items.indexOf(node.selectedOption ?? items[0] ?? ''))
    const gap = wc.gap ?? 6
    const pad = wc.inputPadding ?? 6
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const inactiveText = wc.inactiveTextColor || '#94a3b8'
    const selectBg = wc.focusBgColor || '#0284c7'
    const selectText = wc.focusTextColor || '#ffffff'
    const fontSize = Math.max(10, Math.min(22, node.fontSize || 12))

    const innerW = Math.max(24, w - pad * 2)
    const itemW = Math.max(24, (innerW - gap * Math.max(0, items.length - 1)) / Math.max(1, items.length))
    const itemH = Math.max(18, h - pad * 2)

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
        {items.map((label, idx) => {
          const isActive = idx === activeIdx
          const x = pad + idx * (itemW + gap)
          return (
            <Group key={`${label}-${idx}`} x={x} y={pad} listening={false}>
              <Rect width={itemW} height={itemH} cornerRadius={4} fill={isActive ? selectBg : 'transparent'} />
              {isActive && (
                <Rect x={itemW * 0.2} y={itemH - 2.5} width={itemW * 0.6} height={2.5} cornerRadius={1.2} fill="#e0f2fe" />
              )}
              <Text
                width={itemW}
                height={itemH}
                align="center"
                verticalAlign="middle"
                text={label}
                fill={isActive ? selectText : inactiveText}
                fontSize={fontSize}
                fontStyle={isActive ? 'bold' : 'normal'}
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
