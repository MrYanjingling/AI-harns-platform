import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_SIDE_MENUS = ['总览', '设备监控', '告警中心', '系统设置']

export const sideMenuWidget: WidgetDefinition = {
  type: 'side-menu',
  label: '侧边导航',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 180, height: 240 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="4" y="3.5" width="20" height="21" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" />
      <rect x="6.5" y="6" width="15" height="4" rx="1" fill="currentColor" fillOpacity="0.82" />
      <rect x="6.5" y="12" width="15" height="3.6" rx="1" fill="currentColor" fillOpacity="0.25" />
      <rect x="6.5" y="17.5" width="15" height="3.6" rx="1" fill="currentColor" fillOpacity="0.25" />
    </svg>
  ),
  /** 参照 CDP Op.drawingSidebarMenu (iR drawingMenuInspector) 属性配置（支持数据绑定、无重复「基础」分组） */
  getInspectorSections: (node) => {
    const rawItems = node.widgetConfig?.items?.filter((s) => s.trim().length > 0)
    const items = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_SIDE_MENUS
    return [
      {
        id: 'side-menu-cdp',
        title: '侧边导航',
        badge: 'CDP',
        fields: [
          { kind: 'wTags', key: 'items', label: '导航项（逗号分隔）', placeholder: '总览,设备监控,告警中心,系统设置' },
          {
            kind: 'select',
            key: 'selectedOption',
            label: '默认选中项',
            options: items.map((m) => ({ value: m, label: m })),
          },
          { kind: 'wSceneSelect', key: 'embedSceneId', label: '关联视图' },
          { kind: 'wRange', key: 'triggerInterval', label: '触发间隔', min: 0, max: 3000, step: 50, fallback: 0, suffix: 'ms' },
          { kind: 'wRange', key: 'rowHeight', label: '项高度', min: 24, max: 56, step: 2, fallback: 34, suffix: 'px' },
          { kind: 'wRange', key: 'vGap', label: '项间距', min: 0, max: 24, step: 2, fallback: 4, suffix: 'px' },
          { kind: 'wBoolean', key: 'accordion', label: '手风琴模式', fallback: false },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        ],
      },
      {
        id: 'side-menu-style',
        title: '导航项样式',
        fields: [
          { kind: 'wColor', key: 'inactiveTextColor', label: '默认文字色', fallback: '#94a3b8' },
          { kind: 'wColor', key: 'focusBgColor', label: '选中背景', fallback: '#0284c7' },
          { kind: 'wColor', key: 'focusTextColor', label: '选中文字色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'hoverBgColor', label: '悬浮背景', fallback: '#1e293b' },
          { kind: 'range', key: 'fontSize', label: '文字字号', min: 10, max: 22, step: 1, suffix: 'px' },
        ],
      },
      buildBorderSection('side-menu'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rawItems = wc.items?.filter((s) => s.trim().length > 0)
    const items = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_SIDE_MENUS
    const activeIdx = Math.max(0, items.indexOf(node.selectedOption ?? items[0] ?? ''))
    const rowH = Math.max(24, Math.min(56, wc.rowHeight ?? 34))
    const vGap = wc.vGap ?? 4
    const pad = 8
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const inactiveText = wc.inactiveTextColor || '#94a3b8'
    const selectBg = wc.focusBgColor || '#0284c7'
    const selectText = wc.focusTextColor || '#ffffff'
    const fontSize = Math.max(10, Math.min(22, node.fontSize || 12))

    const innerW = Math.max(24, w - pad * 2)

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
          const y = pad + idx * (rowH + vGap)
          if (y + rowH > h - 4) return null
          const isActive = idx === activeIdx
          return (
            <Group key={`${label}-${idx}`} x={pad} y={y} listening={false}>
              <Rect width={innerW} height={rowH} cornerRadius={4} fill={isActive ? selectBg : 'transparent'} />
              {isActive && <Rect x={0} y={5} width={3} height={Math.max(8, rowH - 10)} cornerRadius={1.5} fill="#e0f2fe" />}
              <Text
                x={10}
                y={0}
                width={Math.max(12, innerW - 18)}
                height={rowH}
                align="left"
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
