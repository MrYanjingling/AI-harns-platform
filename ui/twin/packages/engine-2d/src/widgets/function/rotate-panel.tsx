import { Ellipse, Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_PANELS = ['制冷系统', '配电系统', '暖通系统', '安防系统']

export const rotatePanelWidget: WidgetDefinition = {
  type: 'rotate-panel',
  label: '旋转面板',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 180 },
  dataEditorKind: 'items-list',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect x="2.5" y="8" width="6.5" height="10" rx="1.2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.15" />
      <rect x="19" y="8" width="6.5" height="10" rx="1.2" fill="currentColor" fillOpacity="0.16" stroke="currentColor" strokeWidth="1.15" />
      <rect x="8.5" y="5.5" width="11" height="14" rx="1.6" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.45" />
      <path d="M5 21.5c3 2 15 2 18 0" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeDasharray="2.5 2" />
    </svg>
  ),
  /** 参照 CDP Op.drawingRotatePanel (drawingIconGroupDataInspector) 属性配置（支持数据绑定、无重复「基础」分组） */
  getInspectorSections: (node) => {
    const rawItems = node.widgetConfig?.items?.filter((s) => s.trim().length > 0)
    const panels = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_PANELS
    return [
      {
        id: 'rotate-panel-cdp',
        title: '旋转面板',
        badge: 'CDP',
        fields: [
          { kind: 'wTags', key: 'items', label: '面板项（逗号分隔）', placeholder: '制冷系统,配电系统,暖通系统,安防系统' },
          {
            kind: 'select',
            key: 'selectedOption',
            label: '当前激活项',
            options: panels.map((p) => ({ value: p, label: p })),
          },
          { kind: 'wBoolean', key: 'autoSlide', label: '自动旋转', fallback: true },
          { kind: 'wRange', key: 'autoSlideGap', label: '旋转间隔', min: 1000, max: 15000, step: 500, fallback: 3000, suffix: 'ms' },
          { kind: 'wRange', key: 'gap', label: '卡片间距', min: 4, max: 48, step: 2, fallback: 14, suffix: 'px' },
          { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        ],
      },
      {
        id: 'rotate-panel-card',
        title: '卡片样式',
        fields: [
          { kind: 'wColor', key: 'focusBgColor', label: '激活卡片背景', fallback: '#0284c7' },
          { kind: 'wColor', key: 'focusTextColor', label: '激活文字色', fallback: '#ffffff' },
          { kind: 'wColor', key: 'inactiveColor', label: '侧边卡片背景', fallback: '#1e293b' },
          { kind: 'wColor', key: 'inactiveTextColor', label: '侧边文字色', fallback: '#94a3b8' },
          { kind: 'range', key: 'fontSize', label: '文字字号', min: 10, max: 24, step: 1, suffix: 'px' },
        ],
      },
      buildBorderSection('rotate-panel'),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rawItems = wc.items?.filter((s) => s.trim().length > 0)
    const panels = rawItems && rawItems.length > 0 ? rawItems : DEFAULT_PANELS
    const activeIdx = Math.max(0, panels.indexOf(node.selectedOption ?? panels[0] ?? ''))
    const prevIdx = (activeIdx - 1 + panels.length) % panels.length
    const nextIdx = (activeIdx + 1) % panels.length
    const gap = wc.gap ?? 14
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const activeBg = wc.focusBgColor || '#0284c7'
    const activeText = wc.focusTextColor || '#ffffff'
    const sideBg = wc.inactiveColor || '#1e293b'
    const sideText = wc.inactiveTextColor || '#94a3b8'
    const fontSize = Math.max(10, Math.min(24, node.fontSize || 12))

    const centerW = Math.max(56, Math.min(w * 0.44, w - 32))
    const centerH = Math.max(40, h * 0.62)
    const centerX = (w - centerW) / 2
    const centerY = (h - centerH) / 2 - 4

    const sideW = Math.max(36, centerW * 0.72)
    const sideH = Math.max(32, centerH * 0.78)
    const sideY = centerY + (centerH - sideH) / 2
    const leftX = Math.max(8, centerX - sideW - gap * 0.4)
    const rightX = Math.min(w - sideW - 8, centerX + centerW + gap * 0.4)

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
        <Ellipse
          x={w / 2}
          y={h - 16}
          radiusX={Math.max(24, w * 0.36)}
          radiusY={7}
          stroke="rgba(56,189,248,0.28)"
          strokeWidth={1}
          dash={[4, 3]}
          listening={false}
        />
        {panels.length > 1 && (
          <Group x={leftX} y={sideY} opacity={0.78} listening={false}>
            <Rect width={sideW} height={sideH} cornerRadius={6} fill={sideBg} stroke="rgba(148,163,184,0.28)" strokeWidth={1} />
            <Text
              width={sideW}
              height={sideH}
              align="center"
              verticalAlign="middle"
              padding={4}
              text={panels[prevIdx] ?? ''}
              fill={sideText}
              fontSize={Math.max(10, fontSize - 1)}
              ellipsis
              wrap="none"
            />
          </Group>
        )}
        {panels.length > 2 && (
          <Group x={rightX} y={sideY} opacity={0.78} listening={false}>
            <Rect width={sideW} height={sideH} cornerRadius={6} fill={sideBg} stroke="rgba(148,163,184,0.28)" strokeWidth={1} />
            <Text
              width={sideW}
              height={sideH}
              align="center"
              verticalAlign="middle"
              padding={4}
              text={panels[nextIdx] ?? ''}
              fill={sideText}
              fontSize={Math.max(10, fontSize - 1)}
              ellipsis
              wrap="none"
            />
          </Group>
        )}
        <Group x={centerX} y={centerY} listening={false}>
          <Rect width={centerW} height={centerH} cornerRadius={7} fill={activeBg} stroke="rgba(255,255,255,0.35)" strokeWidth={1.2} />
          <Text
            width={centerW}
            height={centerH}
            align="center"
            verticalAlign="middle"
            padding={6}
            text={panels[activeIdx] ?? ''}
            fill={activeText}
            fontSize={fontSize}
            fontStyle="bold"
            ellipsis
            wrap="none"
          />
        </Group>
      </Group>
    )
  },
}
