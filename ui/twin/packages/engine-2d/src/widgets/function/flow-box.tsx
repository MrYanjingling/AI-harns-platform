import { Group, Rect } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const SAMPLE_RATIOS = [0.28, 0.36, 0.24, 0.42, 0.3]

export const flowBoxWidget: WidgetDefinition = {
  type: 'flow-box',
  label: 'Flow 容器',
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
        strokeDasharray="3 2"
      />
      <rect x="6" y="7.5" width="7" height="5" rx="1" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.1" />
      <rect x="15" y="7.5" width="7" height="5" rx="1" fill="currentColor" fillOpacity="0.32" stroke="currentColor" strokeWidth="1.1" />
      <rect x="6" y="15" width="4.5" height="5" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.1" />
      <rect x="12.5" y="15" width="9.5" height="5" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  ),
  /** 参照 CDP ht.drawing.flow 属性配置（无重复「基础」分组、无背景图片、无数据绑定） */
  getInspectorSections: () => [
    {
      id: 'flow-box-cdp',
      title: 'Flow 容器',
      badge: 'CDP',
      fields: [
        {
          kind: 'wSelect',
          key: 'boxAlign',
          label: '水平对齐',
          options: [
            { value: 'left', label: '左对齐' },
            { value: 'center', label: '水平居中' },
            { value: 'right', label: '右对齐' },
          ],
        },
        {
          kind: 'wSelect',
          key: 'boxVAlign',
          label: '垂直对齐',
          options: [
            { value: 'top', label: '顶部对齐' },
            { value: 'middle', label: '垂直居中' },
            { value: 'bottom', label: '底部对齐' },
          ],
        },
        { kind: 'wRange', key: 'gap', label: '水平间距', min: 0, max: 48, step: 2, fallback: 8, suffix: 'px' },
        { kind: 'wRange', key: 'vGap', label: '垂直间距', min: 0, max: 48, step: 2, fallback: 8, suffix: 'px' },
        { kind: 'wRange', key: 'gridPadding', label: '内边距', min: 0, max: 48, step: 2, fallback: 10, suffix: 'px' },
        { kind: 'wBoolean', key: 'scrollable', label: '超出时允许滚动', fallback: false },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    buildBorderSection('flow-box'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const hGap = wc.gap ?? 8
    const vGap = wc.vGap ?? 8
    const pad = wc.gridPadding ?? 10
    const align = wc.boxAlign ?? 'left'
    const vAlign = wc.boxVAlign ?? 'top'
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'dashed'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const innerW = Math.max(24, w - pad * 2)
    const innerH = Math.max(24, h - pad * 2)
    const itemH = Math.max(20, Math.min(44, (innerH - vGap) / 2))

    // 流式自动换行布局
    const rows: number[][] = []
    let curRow: number[] = []
    let curW = 0
    for (const ratio of SAMPLE_RATIOS) {
      const itemW = Math.max(24, Math.min(innerW, Math.round(innerW * ratio)))
      if (curRow.length > 0 && curW + hGap + itemW > innerW) {
        rows.push(curRow)
        curRow = [itemW]
        curW = itemW
      } else {
        curRow.push(itemW)
        curW += (curRow.length > 1 ? hGap : 0) + itemW
      }
    }
    if (curRow.length > 0) rows.push(curRow)

    const totalH = rows.length * itemH + Math.max(0, rows.length - 1) * vGap
    const startY =
      vAlign === 'bottom'
        ? pad + Math.max(0, innerH - totalH)
        : vAlign === 'middle'
          ? pad + Math.max(0, (innerH - totalH) / 2)
          : pad

    const rects: Array<{ x: number; y: number; width: number; height: number }> = []
    rows.forEach((row, rIdx) => {
      const y = startY + rIdx * (itemH + vGap)
      if (y + itemH > h - pad + 1) return
      const rowW = row.reduce((acc, v) => acc + v, 0) + Math.max(0, row.length - 1) * hGap
      let x =
        align === 'right'
          ? pad + Math.max(0, innerW - rowW)
          : align === 'center'
            ? pad + Math.max(0, (innerW - rowW) / 2)
            : pad
      for (const itemW of row) {
        rects.push({ x, y, width: itemW, height: itemH })
        x += itemW + hGap
      }
    })

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={effectiveFill === '#1e293b' ? 'rgba(15,23,42,0.45)' : effectiveFill || '#0f172a'}
          stroke={effectiveStroke || '#38bdf8'}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {rects.map((r, idx) => (
          <Rect
            key={idx}
            x={r.x}
            y={r.y}
            width={r.width}
            height={r.height}
            cornerRadius={4}
            fill="rgba(56,189,248,0.1)"
            stroke="rgba(56,189,248,0.38)"
            strokeWidth={1}
            listening={false}
          />
        ))}
      </Group>
    )
  },
}
