import { useState } from 'react'
import { Group, Rect } from 'react-konva'

import { parsePaint, type GradientPaint } from '../../GradientColorPicker'
import type { WidgetCanvasContext, WidgetDefinition } from '../types'

function gradientStops(paint: GradientPaint): Array<number | string> {
  if (paint.type === 'color') return [0, paint.color, 1, paint.color]
  const stops = [...paint.stops].sort((a, b) => a.position - b.position)
  const out: Array<number | string> = []
  for (const stop of stops) out.push(Math.max(0, Math.min(1, stop.position / 100)), stop.color)
  return out.length >= 2 ? out : [0, '#38bdf8', 1, '#38bdf8']
}

function resolveKonvaFill(value: string | undefined, fallback: string, w: number, h: number) {
  const paint = parsePaint(value, fallback)
  if (paint.type === 'color') return { fill: paint.color.trim() || fallback }
  const colorStops = gradientStops(paint)
  if (paint.type === 'linear') {
    const rad = (paint.angle * Math.PI) / 180
    const dx = Math.sin(rad)
    const dy = -Math.cos(rad)
    const half = Math.abs((w / 2) * dx) + Math.abs((h / 2) * dy)
    return {
      fill: undefined,
      fillLinearGradientStartPoint: { x: w / 2 - dx * half, y: h / 2 - dy * half },
      fillLinearGradientEndPoint: { x: w / 2 + dx * half, y: h / 2 + dy * half },
      fillLinearGradientColorStops: colorStops,
    }
  }
  const cx = (paint.cx / 100) * w
  const cy = (paint.cy / 100) * h
  return {
    fill: undefined,
    fillRadialGradientStartPoint: { x: cx, y: cy },
    fillRadialGradientStartRadius: 0,
    fillRadialGradientEndPoint: { x: cx, y: cy },
    fillRadialGradientEndRadius: Math.max(w, h) * 0.72,
    fillRadialGradientColorStops: colorStops,
  }
}

function solidPaintColor(value: string | undefined, fallback: string) {
  const paint = parsePaint(value, fallback)
  return paint.type === 'color' ? paint.color.trim() || fallback : (paint.stops[0]?.color ?? fallback)
}

function GridLayoutCanvas({
  node,
  w,
  h,
  mode,
  commonProps,
  effectiveFill,
  shapeShadowProps,
}: WidgetCanvasContext) {
  const wc = node.widgetConfig ?? {}
  const rows = Math.max(1, Math.min(24, Math.round(wc.layoutRowNum ?? wc.gridRows ?? 2)))
  const cols = Math.max(1, Math.min(24, Math.round(wc.layoutColumnNum ?? wc.gridCols ?? 3)))
  const hGap = wc.layoutHGap ?? wc.gap ?? 8
  const vGap = wc.layoutVGap ?? wc.vGap ?? 8
  const rawLayoutPadding = wc.layoutPadding ?? wc.gridPadding ?? 10
  const pad = Array.isArray(rawLayoutPadding) ? Number(rawLayoutPadding[0]) || 0 : rawLayoutPadding
  const nodePadding = Array.isArray(wc.padding) ? (wc.padding[0] ?? 0) : (wc.padding ?? wc.gridDataPadding ?? 0)
  const cellCr = wc.gridCornerRadius ?? 6
  const cellBg = wc.gridBackground ?? wc.gridCellBg ?? '#1e293b'
  const matchBg = wc.matchBackground ?? wc.gridMatchBg ?? '#0284c7'
  const overlay = wc.overlay ?? wc.gridOverlay ?? false
  const cr = node.cornerRadius ?? 0
  const gridVisible = wc.gridVisible !== false
  const previewVisible = wc.isGridVisibleOnPreview ?? wc.gridPreviewVisible ?? false
  const showGrid = mode === 'preview' ? Boolean(previewVisible) : gridVisible
  const [hovered, setHovered] = useState<string | null>(null)

  const innerW = Math.max(12, w - pad * 2)
  const innerH = Math.max(12, h - pad * 2)
  const cellW = Math.max(6, (innerW - hGap * (cols - 1)) / cols)
  const cellH = Math.max(6, (innerH - vGap * (rows - 1)) / rows)
  const bgFillProps = resolveKonvaFill(effectiveFill || '#0f172a', '#0f172a', w, h)
  const cellFillProps = resolveKonvaFill(cellBg, '#1e293b', cellW, cellH)
  const matchFillProps = resolveKonvaFill(matchBg, '#0284c7', cellW, cellH)
  const matchStroke = solidPaintColor(matchBg, '#0284c7')

  return (
    <Group {...commonProps}>
      <Rect width={w} height={h} cornerRadius={cr} {...bgFillProps} {...shapeShadowProps} />
      {showGrid
        ? Array.from({ length: rows }).map((_, r) =>
            Array.from({ length: cols }).map((__, c) => {
              const key = `${r}-${c}`
              const x = pad + c * (cellW + hGap)
              const y = pad + r * (cellH + vGap)
              const isHover = hovered === key
              const contentPad = Math.min(nodePadding, cellW / 2, cellH / 2)
              return (
                <Group key={key} listening={mode === 'preview'} onMouseEnter={() => setHovered(key)} onMouseLeave={() => setHovered(null)}>
                  <Rect
                    x={x}
                    y={y}
                    width={cellW}
                    height={cellH}
                    cornerRadius={cellCr}
                    {...cellFillProps}
                    stroke={isHover ? matchStroke : 'rgba(148,163,184,0.45)'}
                    strokeWidth={isHover ? 2 : 1}
                    dash={[4, 3]}
                    opacity={isHover ? 0.95 : 0.85}
                    globalCompositeOperation={overlay ? 'lighter' : undefined}
                  />
                  {isHover ? (
                    <Rect
                      x={x}
                      y={y}
                      width={cellW}
                      height={cellH}
                      cornerRadius={cellCr}
                      {...matchFillProps}
                      opacity={0.28}
                      listening={false}
                    />
                  ) : null}
                  {contentPad > 0 ? (
                    <Rect
                      x={x + contentPad}
                      y={y + contentPad}
                      width={Math.max(2, cellW - contentPad * 2)}
                      height={Math.max(2, cellH - contentPad * 2)}
                      cornerRadius={Math.max(0, cellCr - contentPad / 2)}
                      fill="transparent"
                      stroke="rgba(148,163,184,0.38)"
                      strokeWidth={1}
                      dash={[3, 2]}
                      listening={false}
                    />
                  ) : null}
                </Group>
              )
            }),
          )
        : null}
    </Group>
  )
}

export const gridLayoutWidget: WidgetDefinition = {
  type: 'grid-layout',
  label: '网格布局',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 200 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}><rect x="4" y="4" width="8.5" height="8.5" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /><rect x="15.5" y="4" width="8.5" height="8.5" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /><rect x="4" y="15.5" width="8.5" height="8.5" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /><rect x="15.5" y="15.5" width="8.5" height="8.5" rx="1.5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="1.4" /></svg>
  ),
  /** 对照 CDP editor.js BF (drawingGridInspector)：仅「网格」一个独特属性 */
  getInspectorSections: (_node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    return [
      {
        id: 'grid-layout-cdp',
        title: L('网格', 'Grid'),
        fields: [
          { kind: 'wBoolean', key: 'overlay', label: L('允许覆盖', 'Overlay'), fallback: false },
          { kind: 'wNumber', key: 'layoutRowNum', label: L('行数', 'Row Number'), min: 1, max: 24, step: 1, fallback: 2 },
          { kind: 'wNumber', key: 'layoutColumnNum', label: L('列数', 'Column Number'), min: 1, max: 24, step: 1, fallback: 3 },
          { kind: 'wNumber', key: 'layoutHGap', label: L('横向间距', 'Horizontal Spacing'), min: 0, max: 160, step: 1, fallback: 8 },
          { kind: 'wNumber', key: 'layoutVGap', label: L('纵向间距', 'Vertical Spacing'), min: 0, max: 160, step: 1, fallback: 8 },
          { kind: 'wBoolean', key: 'gridVisible', label: L('网格可见', 'Grid Visible'), fallback: true },
          { kind: 'wBoolean', key: 'isGridVisibleOnPreview', label: L('预览可见', 'Preview Visible'), fallback: false },
          { kind: 'wColor', key: 'gridBackground', label: L('网格背景', 'Grid Background'), fallback: '#1e293b' },
          { kind: 'wColor', key: 'matchBackground', label: L('匹配背景', 'Match Background'), fallback: '#0284c7' },
          { kind: 'color', key: 'fill', label: L('背景', 'Background'), fallback: '#0f172a' },
          { kind: 'wNumber', key: 'layoutPadding', label: L('内边距', 'Padding'), min: 0, max: 160, step: 1, fallback: 10 },
          { kind: 'wRange', key: 'gridCornerRadius', label: L('网格圆角', 'Grid Corner Radius'), min: 0, max: 32, step: 1, fallback: 6, suffix: 'px' },
          { kind: 'wNumber', key: 'padding', label: L('节点内边距', 'Node Padding'), min: 0, max: 160, step: 1, fallback: 6 },
        ],
      },
    ]
  },
  renderCanvas: (ctx) => <GridLayoutCanvas {...ctx} />,
}
