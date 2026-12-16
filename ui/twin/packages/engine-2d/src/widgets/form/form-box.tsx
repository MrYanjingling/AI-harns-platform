import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const formBoxWidget: WidgetDefinition = {
  type: 'form-box',
  label: '表单容器',
  category: 'form',
  inIconDesigner: false,
  defaultSize: { width: 380, height: 220 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-amber-400`}>
      <rect x="3" y="4" width="22" height="20" rx="2" fill="currentColor" fillOpacity="0.1" stroke="currentColor" strokeWidth="1.4" strokeDasharray="3 2" />
      <rect x="5.5" y="7.5" width="4.5" height="2.4" rx="0.8" fill="currentColor" fillOpacity="0.7" />
      <rect x="11.5" y="7" width="11" height="3.4" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1" />
      <rect x="5.5" y="13.5" width="4.5" height="2.4" rx="0.8" fill="currentColor" fillOpacity="0.7" />
      <rect x="11.5" y="13" width="11" height="3.4" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1" />
      <rect x="16.5" y="18.8" width="6" height="2.8" rx="1" fill="currentColor" fillOpacity="0.85" />
    </svg>
  ),
  /** 参照 CDP WI("form") (Jp = ht.drawing.form) 属性配置（无数据绑定、无重复「基础」分组、无背景图片） */
  getInspectorSections: () => [
    {
      id: 'form-box-cdp',
      title: '表单容器',
      badge: 'CDP',
      fields: [
        { kind: 'wRange', key: 'gridCols', label: '表单列数', min: 1, max: 4, step: 1, fallback: 2 },
        { kind: 'wRange', key: 'rowHeight', label: '行高', min: 28, max: 72, step: 2, fallback: 40, suffix: 'px' },
        { kind: 'wRange', key: 'gap', label: '水平间距', min: 0, max: 36, step: 2, fallback: 10, suffix: 'px' },
        { kind: 'wRange', key: 'vGap', label: '垂直间距', min: 0, max: 36, step: 2, fallback: 10, suffix: 'px' },
        { kind: 'wRange', key: 'gridPadding', label: '内边距', min: 0, max: 40, step: 2, fallback: 12, suffix: 'px' },
        { kind: 'wBoolean', key: 'scrollable', label: '自动调整位置', fallback: true },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    buildBorderSection('form-box'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const cols = Math.max(1, Math.min(4, Math.round(wc.gridCols ?? 2)))
    const rowH = Math.max(28, Math.min(72, wc.rowHeight ?? 40))
    const hGap = wc.gap ?? 10
    const vGap = wc.vGap ?? 10
    const pad = wc.gridPadding ?? 12
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'dashed'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? 'rgba(15,23,42,0.55)' : effectiveFill || '#0f172a'
    const innerW = Math.max(24, w - pad * 2)
    const innerH = Math.max(24, h - pad * 2)
    const cellW = Math.max(36, (innerW - hGap * (cols - 1)) / cols)
    const rows = Math.max(1, Math.min(6, Math.floor((innerH + vGap) / (rowH + vGap))))

    const cells: Array<{ x: number; y: number; idx: number }> = []
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        cells.push({ x: pad + c * (cellW + hGap), y: pad + r * (rowH + vGap), idx: r * cols + c + 1 })
      }
    }

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgFill}
          stroke={effectiveStroke || '#f59e0b'}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {cells.map((cell) => (
          <Group key={cell.idx} x={cell.x} y={cell.y} listening={false}>
            <Rect
              width={cellW}
              height={rowH}
              cornerRadius={4}
              fill="rgba(245,158,11,0.06)"
              stroke="rgba(245,158,11,0.28)"
              strokeWidth={1}
              dash={[3, 2]}
            />
            <Text
              x={8}
              y={0}
              width={Math.max(20, cellW - 16)}
              height={rowH}
              verticalAlign="middle"
              text={`表单项 ${cell.idx}`}
              fill="#94a3b8"
              fontSize={10}
              ellipsis
              wrap="none"
            />
          </Group>
        ))}
      </Group>
    )
  },
}
