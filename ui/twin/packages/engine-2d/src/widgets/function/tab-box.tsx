import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_TABS = ['Tab1', 'Tab2', 'Tab3']

export const tabBoxWidget: WidgetDefinition = {
  type: 'tab-box',
  label: 'Tab 容器',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 420, height: 200 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect
        x="3"
        y="9.5"
        width="22"
        height="13.5"
        rx="2"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <path
        d="M4 9.5V6.8C4 6 4.6 5.5 5.3 5.5h5.4c.7 0 1.3.5 1.3 1.3v2.7Z"
        fill="currentColor"
        fillOpacity="0.85"
      />
      <path
        d="M13 9.5V7c0-.7.5-1.2 1.2-1.2h4.6c.7 0 1.2.5 1.2 1.2v2.5Z"
        fill="currentColor"
        fillOpacity="0.28"
        stroke="currentColor"
        strokeWidth="1"
      />
      <path
        d="M21 9.5V7.2c0-.6.4-1 1-1h2c.6 0 1 .4 1 1v2.3Z"
        fill="currentColor"
        fillOpacity="0.16"
      />
    </svg>
  ),
  /** 参照 CDP ht.drawing.tabBox (WI("tabBox")) 属性配置（支持数据绑定、无重复「基础」分组、无背景图片） */
  getInspectorSections: (node) => {
    const rawItems = node.widgetConfig?.items?.filter((s) => s.trim().length > 0)
    const tabs = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_TABS
    return [
      {
        id: 'tab-box-cdp',
        title: 'Tab 容器',
        badge: 'CDP',
        fields: [
          { kind: 'wTags', key: 'items', label: '标签页（逗号分隔）', placeholder: 'Tab1,Tab2,Tab3' },
          {
            kind: 'select',
            key: 'selectedOption',
            label: '默认选中页',
            options: tabs.map((t) => ({ value: t, label: t })),
          },
          { kind: 'wRange', key: 'itemHeight', label: '标签栏高度', min: 24, max: 72, step: 2, fallback: 40, suffix: 'px' },
          { kind: 'wRange', key: 'gap', label: '标签间距', min: 0, max: 32, step: 2, fallback: 6, suffix: 'px' },
          { kind: 'wRange', key: 'inputPadding', label: '标签左右内边距', min: 4, max: 40, step: 2, fallback: 16, suffix: 'px' },
          { kind: 'wRange', key: 'tabCornerRadius', label: '标签圆角', min: 0, max: 20, step: 1, fallback: 4, suffix: 'px' },
          { kind: 'color', key: 'fill', label: '内容区背景', fallback: '#0f172a' },
        ],
      },
      {
        id: 'tab-box-item',
        title: '标签样式',
        fields: [
          { kind: 'wColor', key: 'inactiveColor', label: '默认背景', fallback: '#1e293b' },
          { kind: 'wColor', key: 'inactiveTextColor', label: '默认文字色', fallback: '#cbd5e1' },
          { kind: 'wColor', key: 'focusBgColor', label: '选中背景', fallback: '#0284c7' },
          { kind: 'wColor', key: 'focusTextColor', label: '选中文字色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'hoverBgColor', label: '悬浮背景', fallback: '#334155' },
          { kind: 'wColor', key: 'hoverTextColor', label: '悬浮文字色', fallback: '#f8fafc' },
          { kind: 'range', key: 'fontSize', label: '文字字号', min: 10, max: 24, step: 1, suffix: 'px' },
        ],
      },
      {
        id: 'tab-box-bottom-line',
        title: '底部分割线',
        fields: [
          { kind: 'wRange', key: 'bottomLineWidth', label: '分割线宽度', min: 0, max: 6, step: 0.5, fallback: 1, suffix: 'px' },
          { kind: 'wColor', key: 'splitLineColor', label: '分割线颜色', fallback: '#334155' },
        ],
      },
      buildBorderSection('tab-box'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rawItems = wc.items?.filter((s) => s.trim().length > 0)
    const tabs = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_TABS
    const activeIdx = Math.max(0, tabs.indexOf(node.selectedOption ?? tabs[0] ?? ''))
    const headerH = Math.min(Math.max(24, wc.itemHeight ?? 40), Math.max(24, h - 20))
    const gap = wc.gap ?? 6
    const hPad = wc.inputPadding ?? 16
    const tabRadius = wc.tabCornerRadius ?? 4
    const fontSize = Math.max(10, Math.min(24, node.fontSize || 12))
    const cr = node.cornerRadius ?? 4
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const inactiveBg = wc.inactiveColor || '#1e293b'
    const inactiveText = wc.inactiveTextColor || '#cbd5e1'
    const selectBg = wc.focusBgColor || '#0284c7'
    const selectText = wc.focusTextColor || '#ffffff'
    const bottomLineW = wc.bottomLineWidth ?? 1
    const bottomLineColor = wc.splitLineColor || '#334155'

    const tabPadY = Math.max(4, Math.min(8, Math.round(headerH * 0.16)))
    const tabH = Math.max(18, headerH - tabPadY * 2)
    let cursorX = 8

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgFill}
          stroke={effectiveStroke || '#334155'}
          strokeWidth={Math.max(0, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {tabs.map((label, idx) => {
          const estTextW = Math.max(24, label.length * fontSize * 0.85)
          const tabW = Math.min(Math.max(44, estTextW + hPad * 2), Math.max(44, w - 16))
          const x = cursorX
          cursorX += tabW + gap
          if (x >= w - 8) return null
          const clippedW = Math.min(tabW, w - 8 - x)
          const isActive = idx === activeIdx
          return (
            <Group key={`${label}-${idx}`} x={x} y={tabPadY} listening={false}>
              <Rect
                width={clippedW}
                height={tabH}
                cornerRadius={tabRadius}
                fill={isActive ? selectBg : inactiveBg}
              />
              <Text
                width={clippedW}
                height={tabH}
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
        {bottomLineW > 0 && (
          <Line
            points={[0, headerH, w, headerH]}
            stroke={bottomLineColor}
            strokeWidth={bottomLineW}
            listening={false}
          />
        )}
      </Group>
    )
  },
}
