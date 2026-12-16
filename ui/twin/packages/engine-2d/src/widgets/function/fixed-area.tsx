import { Group, Line, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const fixedAreaWidget: WidgetDefinition = {
  type: 'fixed-area',
  label: '固定区域',
  category: 'function',
  inIconDesigner: false,
  interactiveDraw: 'polygon',
  defaultSize: { width: 240, height: 150 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="5" width="20" height="18" rx="2" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" /><path d="M4 9V5h4M20 5h4v4M4 19v4h4M20 23h4v-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
  ),
  /** 参照 CDP comp.feature.fixedArea 属性配置（无重复「基础」分组） */
  getInspectorSections: (node) => {
    const wc = node.widgetConfig ?? {}
    const showTitle = wc.dialogTitleVisible !== false
    return [
      {
        id: 'fixed-area-cdp',
        title: '固定区域',
        badge: 'CDP',
        fields: [
          { kind: 'wBoolean', key: 'dialogTitleVisible', label: '显示区域名称', fallback: true },
          ...(showTitle
            ? [{ kind: 'text' as const, key: 'text' as const, label: '区域名称', placeholder: '主视图固定区域' }]
            : []),
          { kind: 'color', key: 'fill', label: '背景填充色', fallback: '#e6f5ff' },
          { kind: 'wRange', key: 'fillOpacity', label: '填充透明度', min: 0, max: 1, step: 0.05, fallback: 0.06 },
        ],
      },
      buildBorderSection('fixed-area'),
      ...(showTitle ? [buildLabelSection('fixed-area')] : []),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, effectiveTextColor, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const cr = node.cornerRadius ?? 6
    const fillCol = effectiveFill && effectiveFill !== 'transparent' ? effectiveFill : '#e6f5ff'
    const strokeCol = effectiveStroke || '#94a3b8'
    const fillOp = wc.fillOpacity ?? 0.06
    const borderType = wc.borderType ?? 'dashed'
    const dash = borderType === 'dashed' ? [5, 4] : borderType === 'dotted' ? [2, 3] : undefined
    const showTitle = wc.dialogTitleVisible !== false
    const hasPoly = Boolean(node.points && node.points.length >= 3)
    const flatPoly = hasPoly ? node.points!.flatMap(([px, py]) => [px, py]) : []
    const tick = Math.min(12, Math.min(w, h) * 0.2)

    return (
      <Group {...commonProps}>
        {hasPoly ? (
          <>
            <Line points={flatPoly} closed fill={fillCol} opacity={fillOp} listening={false} />
            <Line
              points={flatPoly}
              closed
              fill="transparent"
              stroke={strokeCol}
              strokeWidth={Math.max(1, effectiveStrokeWidth)}
              dash={dash}
              {...shapeShadowProps}
            />
          </>
        ) : (
          <>
            <Rect width={w} height={h} cornerRadius={cr} fill={fillCol} opacity={fillOp} listening={false} />
            <Rect
              width={w}
              height={h}
              cornerRadius={cr}
              fill="transparent"
              stroke={strokeCol}
              strokeWidth={Math.max(1, effectiveStrokeWidth)}
              dash={dash}
              {...shapeShadowProps}
            />
            {/* 四角固定区域角标 */}
            <Line points={[0, tick, 0, 0, tick, 0]} stroke={strokeCol} strokeWidth={2} listening={false} />
            <Line points={[w - tick, 0, w, 0, w, tick]} stroke={strokeCol} strokeWidth={2} listening={false} />
            <Line points={[0, h - tick, 0, h, tick, h]} stroke={strokeCol} strokeWidth={2} listening={false} />
            <Line points={[w - tick, h, w, h, w, h - tick]} stroke={strokeCol} strokeWidth={2} listening={false} />
          </>
        )}
        {showTitle ? (
          <Text
            x={8}
            y={8}
            width={Math.max(24, w - 16)}
            align={node.textAlign ?? 'left'}
            text={node.text?.trim() || '固定区域'}
            fill={node.textColor ? effectiveTextColor : '#cbd5e1'}
            fontSize={node.fontSize ?? 11}
            fontStyle={node.fontWeight === 'bold' ? 'bold' : 'normal'}
            ellipsis
            wrap="none"
            listening={false}
          />
        ) : null}
      </Group>
    )
  },
}
