import { Group, Line } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const perspectiveBoxWidget: WidgetDefinition = {
  type: 'perspective-box',
  label: '透视变形',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 220, height: 150 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <polygon
        points="6.5,5.5 21.5,5.5 25,22.5 3,22.5"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinejoin="round"
      />
      <line x1="14" y1="5.5" x2="14" y2="22.5" stroke="currentColor" strokeWidth="1" opacity="0.55" />
      <line x1="4.8" y1="14" x2="23.2" y2="14" stroke="currentColor" strokeWidth="1" opacity="0.55" />
    </svg>
  ),
  /** 参照 CDP Op.drawingPrspective 属性配置（无数据绑定、无重复「基础」分组、无背景图片） */
  getInspectorSections: () => [
    {
      id: 'perspective-box-cdp',
      title: '透视变形',
      badge: 'CDP',
      fields: [
        {
          kind: 'wSelect',
          key: 'perspectiveDir',
          label: '透视方向',
          options: [
            { value: 'top', label: '向上收缩' },
            { value: 'bottom', label: '向下收缩' },
            { value: 'left', label: '向左收缩' },
            { value: 'right', label: '向右收缩' },
          ],
        },
        { kind: 'wRange', key: 'perspectiveDepth', label: '透视深度', min: 0, max: 60, step: 2, fallback: 20, suffix: 'px' },
        { kind: 'wRange', key: 'skewX', label: '水平倾斜', min: -45, max: 45, step: 1, fallback: 0, suffix: '°' },
        { kind: 'wRange', key: 'skewY', label: '垂直倾斜', min: -45, max: 45, step: 1, fallback: 0, suffix: '°' },
        { kind: 'wBoolean', key: 'showLinkLine', label: '显示透视网格', fallback: true },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    buildBorderSection('perspective-box'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const dir = wc.perspectiveDir ?? 'top'
    const rawDepth = wc.perspectiveDepth ?? 20
    const dX = Math.min(rawDepth, w * 0.35)
    const dY = Math.min(rawDepth, h * 0.35)
    const skewX = Math.tan(((wc.skewX ?? 0) * Math.PI) / 180)
    const skewY = Math.tan(((wc.skewY ?? 0) * Math.PI) / 180)
    const showGrid = wc.showLinkLine ?? true
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    // 计算四角坐标 [TL, TR, BR, BL]
    let tl: [number, number] = [0, 0]
    let tr: [number, number] = [w, 0]
    let br: [number, number] = [w, h]
    let bl: [number, number] = [0, h]
    if (dir === 'top') {
      tl = [dX, 0]
      tr = [w - dX, 0]
    } else if (dir === 'bottom') {
      bl = [dX, h]
      br = [w - dX, h]
    } else if (dir === 'left') {
      tl = [0, dY]
      bl = [0, h - dY]
    } else {
      tr = [w, dY]
      br = [w, h - dY]
    }

    const lerp = (a: [number, number], b: [number, number], t: number): [number, number] => [
      a[0] + (b[0] - a[0]) * t,
      a[1] + (b[1] - a[1]) * t,
    ]
    const topMid = lerp(tl, tr, 0.5)
    const botMid = lerp(bl, br, 0.5)
    const leftMid = lerp(tl, bl, 0.5)
    const rightMid = lerp(tr, br, 0.5)

    return (
      <Group {...commonProps}>
        <Group x={w / 2} y={h / 2} offsetX={w / 2} offsetY={h / 2} skewX={skewX} skewY={skewY}>
          <Line
            points={[tl[0], tl[1], tr[0], tr[1], br[0], br[1], bl[0], bl[1]]}
            closed
            fill={effectiveFill === '#1e293b' ? 'rgba(15,23,42,0.55)' : effectiveFill || '#0f172a'}
            stroke={effectiveStroke || '#38bdf8'}
            strokeWidth={Math.max(1, effectiveStrokeWidth)}
            dash={dash}
            lineJoin="round"
            {...shapeShadowProps}
          />
          {showGrid && (
            <>
              <Line
                points={[topMid[0], topMid[1], botMid[0], botMid[1]]}
                stroke="rgba(56,189,248,0.32)"
                strokeWidth={1}
                dash={[4, 3]}
                listening={false}
              />
              <Line
                points={[leftMid[0], leftMid[1], rightMid[0], rightMid[1]]}
                stroke="rgba(56,189,248,0.32)"
                strokeWidth={1}
                dash={[4, 3]}
                listening={false}
              />
            </>
          )}
        </Group>
      </Group>
    )
  },
}
