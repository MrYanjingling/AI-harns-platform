import { Circle, Group, Rect } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const splitBoxWidget: WidgetDefinition = {
  type: 'split-box',
  label: 'Split 容器',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 180 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect
        x="3"
        y="4.5"
        width="22"
        height="19"
        rx="2"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <rect x="5" y="6.5" width="7.2" height="15" rx="1" fill="currentColor" fillOpacity="0.22" />
      <rect x="15.8" y="6.5" width="7.2" height="15" rx="1" fill="currentColor" fillOpacity="0.22" />
      <line x1="14" y1="5" x2="14" y2="23" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="14" cy="11.5" r="0.9" fill="currentColor" />
      <circle cx="14" cy="14" r="0.9" fill="currentColor" />
      <circle cx="14" cy="16.5" r="0.9" fill="currentColor" />
    </svg>
  ),
  /** 参照 CDP ht.drawing.split 属性配置（无重复「基础」分组、无背景图片、无数据绑定） */
  getInspectorSections: () => [
    {
      id: 'split-box-cdp',
      title: 'Split 容器',
      badge: 'CDP',
      fields: [
        {
          kind: 'wSelect',
          key: 'splitOrientation',
          label: '分割方向',
          options: [
            { value: 'horizontal', label: '水平分割（左右）' },
            { value: 'vertical', label: '垂直分割（上下）' },
          ],
        },
        { kind: 'wRange', key: 'splitPosition', label: '分割位置', min: 10, max: 90, step: 1, fallback: 50, suffix: '%' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        { kind: 'wColor', key: 'regionEmptyBg', label: '占位背景', fallback: '#131d31' },
      ],
    },
    {
      id: 'split-box-splitter',
      title: '分隔条',
      fields: [
        { kind: 'wBoolean', key: 'splitterVisible', label: '可见', fallback: true },
        { kind: 'wBoolean', key: 'splitterResizable', label: '可拖拽', fallback: true },
        { kind: 'wRange', key: 'splitterSize', label: '宽度', min: 1, max: 20, step: 1, fallback: 6, suffix: 'px' },
        { kind: 'wColor', key: 'splitLineColor', label: '颜色', fallback: '#334155' },
        { kind: 'wBoolean', key: 'splitterIconVisible', label: '显示分隔图标', fallback: true },
      ],
    },
    buildBorderSection('split-box'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const isVertical = wc.splitOrientation === 'vertical'
    const ratio = Math.max(0.1, Math.min(0.9, (wc.splitPosition ?? 50) / 100))
    const splitterVisible = wc.splitterVisible ?? true
    const splitterSize = splitterVisible ? Math.max(1, Math.min(20, wc.splitterSize ?? 6)) : 0
    const splitterColor = wc.splitLineColor || '#334155'
    const iconVisible = splitterVisible && (wc.splitterIconVisible ?? true)
    const emptyBg = wc.regionEmptyBg || 'rgba(56,189,248,0.07)'
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const splitX = Math.round((w - splitterSize) * ratio)
    const splitY = Math.round((h - splitterSize) * ratio)
    const pad = 4

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'}
          stroke={effectiveStroke || '#334155'}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {!isVertical ? (
          <>
            <Rect
              x={pad}
              y={pad}
              width={Math.max(4, splitX - pad * 2)}
              height={Math.max(4, h - pad * 2)}
              cornerRadius={4}
              fill={emptyBg}
              stroke="rgba(56,189,248,0.28)"
              strokeWidth={1}
              listening={false}
            />
            <Rect
              x={splitX + splitterSize + pad}
              y={pad}
              width={Math.max(4, w - splitX - splitterSize - pad * 2)}
              height={Math.max(4, h - pad * 2)}
              cornerRadius={4}
              fill={emptyBg}
              stroke="rgba(56,189,248,0.28)"
              strokeWidth={1}
              listening={false}
            />
            {splitterVisible && (
              <>
                <Rect x={splitX} y={1} width={splitterSize} height={Math.max(2, h - 2)} fill={splitterColor} listening={false} />
                {iconVisible &&
                  [-6, 0, 6].map((dy) => (
                    <Circle
                      key={dy}
                      x={splitX + splitterSize / 2}
                      y={h / 2 + dy}
                      radius={1.2}
                      fill="#94a3b8"
                      listening={false}
                    />
                  ))}
              </>
            )}
          </>
        ) : (
          <>
            <Rect
              x={pad}
              y={pad}
              width={Math.max(4, w - pad * 2)}
              height={Math.max(4, splitY - pad * 2)}
              cornerRadius={4}
              fill={emptyBg}
              stroke="rgba(56,189,248,0.28)"
              strokeWidth={1}
              listening={false}
            />
            <Rect
              x={pad}
              y={splitY + splitterSize + pad}
              width={Math.max(4, w - pad * 2)}
              height={Math.max(4, h - splitY - splitterSize - pad * 2)}
              cornerRadius={4}
              fill={emptyBg}
              stroke="rgba(56,189,248,0.28)"
              strokeWidth={1}
              listening={false}
            />
            {splitterVisible && (
              <>
                <Rect x={1} y={splitY} width={Math.max(2, w - 2)} height={splitterSize} fill={splitterColor} listening={false} />
                {iconVisible &&
                  [-6, 0, 6].map((dx) => (
                    <Circle
                      key={dx}
                      x={w / 2 + dx}
                      y={splitY + splitterSize / 2}
                      radius={1.2}
                      fill="#94a3b8"
                      listening={false}
                    />
                  ))}
              </>
            )}
          </>
        )}
      </Group>
    )
  },
}
