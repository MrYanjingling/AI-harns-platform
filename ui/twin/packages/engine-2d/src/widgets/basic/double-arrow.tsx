import { Group, Line } from 'react-konva'
import type { WidgetDefinition } from '../types'
import { ArrowHead, buildArrowInspectorSections, type ArrowHeadStyle } from './arrow-head'
import { paintFallbackColor, paintToKonvaProps } from './paint'

export const doubleArrowWidget: WidgetDefinition = {
  type: 'double-arrow',
  label: '双向箭头',
  category: 'basic',
  inIconDesigner: true,
  defaultSize: { width: 160, height: 32 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}><line x1="7" y1="14" x2="21" y2="14" stroke="currentColor" strokeWidth="2.2" /><polygon points="24,14 18,10 18,18" fill="currentColor" /><polygon points="4,14 10,10 10,18" fill="currentColor" /></svg>
  ),
  getInspectorSections: (node) => buildArrowInspectorSections(node, true),
  renderCanvas: ({
    node,
    w,
    h,
    commonProps,
    dashArray,
    effectiveStroke,
    effectiveStrokeWidth,
    perfectDraw,
    shapeShadowProps,
    dash3dProps,
  }) => {
    const wc = node.widgetConfig ?? {}
    const style = (node.arrowStyle ?? wc.toArrowStyle ?? 'solid') as ArrowHeadStyle
    const sw = Math.max(1.5, effectiveStrokeWidth || 2)
    const y = h / 2
    const pad = Math.max(2, Math.min(8, Math.min(w, h) * 0.06))
    const x1 = pad
    const x2 = Math.max(x1 + 6, w - pad)
    const size = Math.max(8, Math.min(h * 0.74, Math.max(10, w * 0.3)))
    const shorten = style === 'line' || style === 'doubleLine' ? 2 : size * 0.55
    const lineStart = true ? Math.min(x2 - 2, x1 + shorten) : x1
    const lineEnd = Math.max(lineStart + 2, x2 - shorten)
    const arrowPts = [lineStart, y, lineEnd, y]

    return (
      <Group {...commonProps}>
        <Line
          points={arrowPts}
          {...paintToKonvaProps(effectiveStroke, '#5bb5f9', w, h, 'stroke')}
          strokeWidth={sw}
          hitStrokeWidth={Math.max(14, sw * 4)}
          dash={dashArray}
          dashOffset={node.dashOffset}
          lineCap={node.capStyle ?? 'butt'}
          lineJoin={node.joinStyle ?? 'miter'}
          perfectDrawEnabled={perfectDraw}
          {...shapeShadowProps}
        />
        {dash3dProps ? <Line points={arrowPts} {...dash3dProps} dash={dashArray} /> : null}
        {true ? (
          <ArrowHead
            x={x1}
            y={y}
            rotation={180}
            style={style}
            size={size}
            color={paintFallbackColor(effectiveStroke, '#5bb5f9')}
            strokeWidth={sw}
          />
        ) : null}
        <ArrowHead
          x={x2}
          y={y}
          rotation={0}
          style={style}
          size={size}
          color={effectiveStroke}
          strokeWidth={sw}
        />
      </Group>
    )
  },
}
