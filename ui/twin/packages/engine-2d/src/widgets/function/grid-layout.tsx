import { Group, Rect } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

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
  /** 1:1 对照 CDP editor.js BF (drawingGridInspector) getCompProperties() */
  getInspectorSections: () => [
    {
      id: 'grid-layout-cdp',
      title: '网格',
      badge: 'CDP',
      fields: [
        { kind: 'wBoolean', key: 'gridOverlay', label: '允许覆盖', fallback: false },
        { kind: 'wRange', key: 'gridRows', label: '行数', min: 1, max: 12, step: 1, fallback: 2 },
        { kind: 'wRange', key: 'gridCols', label: '列数', min: 1, max: 12, step: 1, fallback: 3 },
        { kind: 'wRange', key: 'gap', label: '水平间距', min: 0, max: 48, step: 2, fallback: 8, suffix: 'px' },
        { kind: 'wRange', key: 'vGap', label: '垂直间距', min: 0, max: 48, step: 2, fallback: 8, suffix: 'px' },
        { kind: 'wBoolean', key: 'gridVisible', label: '网格可见', fallback: true },
        { kind: 'wBoolean', key: 'gridPreviewVisible', label: '预览可见', fallback: false },
        { kind: 'wColor', key: 'gridCellBg', label: '网格背景', fallback: '#1e293b' },
        { kind: 'wColor', key: 'gridMatchBg', label: '匹配背景', fallback: '#0284c7' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        { kind: 'wRange', key: 'gridPadding', label: '内边距', min: 0, max: 48, step: 2, fallback: 10, suffix: 'px' },
        { kind: 'wRange', key: 'gridCornerRadius', label: '网格圆角', min: 0, max: 24, step: 1, fallback: 6, suffix: 'px' },
        { kind: 'wRange', key: 'gridDataPadding', label: '节点内边距', min: 0, max: 32, step: 2, fallback: 6, suffix: 'px' },
      ],
    },
    buildBorderSection('grid-layout'),
  ],
  renderCanvas: ({ node, w, h, mode, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const rows = Math.max(1, Math.min(12, Math.round(wc.gridRows ?? 2)))
    const cols = Math.max(1, Math.min(12, Math.round(wc.gridCols ?? 3)))
    const hGap = wc.gap ?? 8
    const vGap = wc.vGap ?? 8
    const pad = wc.gridPadding ?? 10
    const cellCr = wc.gridCornerRadius ?? 6
    const cellBg = wc.gridCellBg ?? '#1e293b'
    const cr = node.cornerRadius ?? 8
    const showGrid = mode === 'preview' ? Boolean(wc.gridPreviewVisible) : wc.gridVisible !== false

    const innerW = Math.max(12, w - pad * 2)
    const innerH = Math.max(12, h - pad * 2)
    const cellW = Math.max(6, (innerW - hGap * (cols - 1)) / cols)
    const cellH = Math.max(6, (innerH - vGap * (rows - 1)) / rows)

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={effectiveFill || '#0f172a'}
          stroke={effectiveStroke || '#334155'}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={wc.borderType === 'dashed' ? [6, 4] : wc.borderType === 'dotted' ? [2, 3] : undefined}
          {...shapeShadowProps}
        />
        {showGrid
          ? Array.from({ length: rows }).map((_, r) =>
              Array.from({ length: cols }).map((__, c) => (
                <Rect
                  key={`${r}-${c}`}
                  x={pad + c * (cellW + hGap)}
                  y={pad + r * (cellH + vGap)}
                  width={cellW}
                  height={cellH}
                  cornerRadius={cellCr}
                  fill={cellBg}
                  stroke="#334155"
                  strokeWidth={1}
                  dash={[4, 3]}
                  opacity={0.85}
                  listening={false}
                />
              )),
            )
          : null}
      </Group>
    )
  },
}
