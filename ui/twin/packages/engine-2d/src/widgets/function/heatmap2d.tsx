import { Circle, Group, Line, Rect } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const HEAT_GRADIENTS: Record<string, [string, string, string]> = {
  classic: ['rgba(239,68,68,0.85)', 'rgba(250,204,21,0.55)', 'rgba(56,189,248,0.08)'],
  warm: ['rgba(220,38,38,0.9)', 'rgba(249,115,22,0.55)', 'rgba(253,224,71,0.08)'],
  cool: ['rgba(14,165,233,0.85)', 'rgba(34,211,238,0.5)', 'rgba(99,102,241,0.08)'],
  purple: ['rgba(192,38,211,0.85)', 'rgba(139,92,246,0.55)', 'rgba(59,130,246,0.08)'],
}

export const heatmap2dWidget: WidgetDefinition = {
  type: 'heatmap2d',
  label: '区域热力图',
  category: 'function',
  inIconDesigner: false,
  interactiveDraw: 'polygon',
  defaultSize: { width: 260, height: 180 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-orange-400`}><rect x="3" y="4" width="22" height="20" rx="2.5" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" /><circle cx="11" cy="13" r="5" fill="#ef4444" fillOpacity="0.55" /><circle cx="17" cy="16" r="4" fill="#f59e0b" fillOpacity="0.6" /></svg>
  ),
  /** 1:1 对照 CDP editor.js XF (comp.feature.heatmap) getCompProperties() */
  getInspectorSections: (node) => [
    {
      id: 'heatmap2d-cdp',
      title: '热力图',
      badge: 'CDP',
      fields: [
        { kind: 'wNumber', key: 'areaWidth', label: '范围宽度', min: 10, max: 4000, step: 10, fallback: Math.round(node.width) },
        { kind: 'wNumber', key: 'areaHeight', label: '范围高度', min: 10, max: 4000, step: 10, fallback: Math.round(node.height) },
        { kind: 'wNumber', key: 'offsetX', label: '横偏移', min: -1000, max: 1000, step: 2, fallback: 0 },
        { kind: 'wNumber', key: 'offsetY', label: '纵偏移', min: -1000, max: 1000, step: 2, fallback: 0 },
        { kind: 'number', key: 'minValue', label: '最小值', min: -1000, max: 10000, step: 1 },
        { kind: 'number', key: 'maxValue', label: '最大值', min: -1000, max: 10000, step: 1 },
        { kind: 'wRange', key: 'heatRadius', label: '半径', min: 10, max: 160, step: 2, fallback: 50, suffix: 'px' },
        { kind: 'wRange', key: 'heatBlur', label: '虚化', min: 0, max: 1, step: 0.05, fallback: 0.85 },
        {
          kind: 'wSelect',
          key: 'heatGradient',
          label: '颜色渐进',
          options: [
            { value: 'classic', label: '经典热力 (红-黄-蓝)' },
            { value: 'warm', label: '暖红渐变' },
            { value: 'cool', label: '冰蓝渐变' },
            { value: 'purple', label: '紫蓝渐变' },
          ],
        },
      ],
    },
    buildBorderSection('heatmap2d'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, strokeProps }) => {
    const wc = node.widgetConfig ?? {}
    const cr = node.cornerRadius ?? 8
    const hasPoly = Boolean(node.points && node.points.length >= 3)
    const polyPts = hasPoly ? node.points! : []
    const flatPoly = polyPts.flatMap(([px, py]) => [px, py])
    const radius = Math.max(12, Math.min(Math.min(w, h) * 0.48, wc.heatRadius ?? 50))
    const blur = wc.heatBlur ?? 0.85
    const ox = wc.offsetX ?? 0
    const oy = wc.offsetY ?? 0
    const palette = HEAT_GRADIENTS[wc.heatGradient ?? 'classic'] ?? HEAT_GRADIENTS.classic!
    const spots = [
      { x: w * 0.36 + ox * 0.2, y: h * 0.44 + oy * 0.2, r: radius },
      { x: w * 0.62 + ox * 0.2, y: h * 0.56 + oy * 0.2, r: radius * 0.85 },
      { x: w * 0.5 + ox * 0.2, y: h * 0.34 + oy * 0.2, r: radius * 0.65 },
    ]

    return (
      <Group {...commonProps}>
        {hasPoly ? (
          <Line points={flatPoly} closed fill={effectiveFill || 'rgba(11,18,32,0.55)'} {...strokeProps} />
        ) : (
          <Rect width={w} height={h} cornerRadius={cr} fill={effectiveFill || '#0b1220'} {...strokeProps} />
        )}
        <Group
          clipFunc={
            hasPoly
              ? (ctx) => {
                  ctx.beginPath()
                  polyPts.forEach(([px, py], i) => {
                    if (i === 0) ctx.moveTo(px, py)
                    else ctx.lineTo(px, py)
                  })
                  ctx.closePath()
                }
              : undefined
          }
          clipX={hasPoly ? undefined : 2}
          clipY={hasPoly ? undefined : 2}
          clipWidth={hasPoly ? undefined : Math.max(4, w - 4)}
          clipHeight={hasPoly ? undefined : Math.max(4, h - 4)}
          listening={false}
        >
          {spots.map((sp, idx) => (
            <Circle
              key={idx}
              x={sp.x}
              y={sp.y}
              radius={sp.r}
              opacity={0.45 + blur * 0.55}
              fillRadialGradientStartPoint={{ x: 0, y: 0 }}
              fillRadialGradientStartRadius={0}
              fillRadialGradientEndPoint={{ x: 0, y: 0 }}
              fillRadialGradientEndRadius={sp.r}
              fillRadialGradientColorStops={[0, palette[0], Math.max(0.2, 1 - blur * 0.5), palette[1], 1, palette[2]]}
            />
          ))}
        </Group>
      </Group>
    )
  },
}
