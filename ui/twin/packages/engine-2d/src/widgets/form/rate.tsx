import { Group, Rect, Star, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const rateWidget: WidgetDefinition = {
  type: 'rate',
  label: '星级评分',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 220, height: 42 },
  dataEditorKind: 'scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <polygon points="14,4 16.9,10.2 23.6,11 18.6,15.6 19.9,22.2 14,18.9 8.1,22.2 9.4,15.6 4.4,11 11.1,10.2" fill="currentColor" fillOpacity="0.28" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" />
    </svg>
  ),
  /** 参照 CDP WI("rate") 属性配置（无重复「基础」分组、无多余「背景图片」） */
  getInspectorSections: () => [
    {
      id: 'rate-cdp',
      title: '星级评分',
      badge: 'CDP',
      fields: [
        { kind: 'number', key: 'value', label: '当前评分', min: 0, max: 10, step: 0.5 },
        { kind: 'number', key: 'maxValue', label: '总星数', min: 3, max: 10, step: 1 },
        { kind: 'wRange', key: 'gap', label: '星标间距', min: 2, max: 24, step: 2, fallback: 8, suffix: 'px' },
        { kind: 'wColor', key: 'activeColor', label: '激活星色', fallback: '#f59e0b' },
        { kind: 'wColor', key: 'inactiveColor', label: '未激活星色', fallback: '#334155' },
        { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
      ],
    },
    {
      id: 'rate-control',
      title: '组件控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'readonly', label: '只读', fallback: false },
        { kind: 'wBoolean', key: 'showLinkLine', label: '显示分值文字', fallback: true },
      ],
    },
    buildBorderSection('rate'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const isDisabled = Boolean(node.disabled)
    const count = Math.max(3, Math.min(10, Math.round(node.maxValue && node.maxValue <= 10 ? node.maxValue : 5)))
    const rawVal = node.value > count ? (node.value / 100) * count : node.value
    const score = Math.max(0, Math.min(count, rawVal))
    const gap = wc.gap ?? 8
    const activeCol = isDisabled ? '#64748b' : wc.activeColor || '#f59e0b'
    const inactiveCol = wc.inactiveColor || '#334155'
    const showScore = wc.showLinkLine ?? true
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? 'transparent' : effectiveFill || 'transparent'
    const outerR = Math.max(7, Math.min(12, (h - 14) / 2))
    const step = outerR * 2 + gap
    const startX = 12 + outerR

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgFill}
          stroke={effectiveStroke && effectiveStroke !== '#38bdf8' ? effectiveStroke : 'transparent'}
          strokeWidth={Math.max(0, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {Array.from({ length: count }).map((_, idx) => {
          const sx = startX + idx * step
          if (sx + outerR > w - 4) return null
          const fillRatio = Math.max(0, Math.min(1, score - idx))
          return (
            <Group key={idx} x={sx} y={h / 2} listening={false}>
              <Star numPoints={5} innerRadius={outerR * 0.46} outerRadius={outerR} fill={inactiveCol} />
              {fillRatio > 0 && (
                <Group clipX={-outerR} clipY={-outerR} clipWidth={outerR * 2 * fillRatio} clipHeight={outerR * 2}>
                  <Star numPoints={5} innerRadius={outerR * 0.46} outerRadius={outerR} fill={activeCol} />
                </Group>
              )}
            </Group>
          )
        })}
        {showScore && startX + count * step + 20 <= w && (
          <Text
            x={startX + count * step - outerR + 4}
            y={0}
            width={44}
            height={h}
            verticalAlign="middle"
            text={`${score.toFixed(1)} 分`}
            fill={isDisabled ? '#64748b' : '#cbd5e1'}
            fontSize={12}
            listening={false}
          />
        )}
      </Group>
    )
  },
}
