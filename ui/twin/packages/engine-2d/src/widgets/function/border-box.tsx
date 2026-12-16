import { Circle, Group, Rect } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const borderBoxWidget: WidgetDefinition = {
  type: 'border-box',
  label: 'Border 容器',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 360, height: 220 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect
        x="3"
        y="4"
        width="22"
        height="20"
        rx="2"
        fill="currentColor"
        fillOpacity="0.08"
        stroke="currentColor"
        strokeWidth="1.4"
      />
      <rect x="4.5" y="5.5" width="19" height="3.2" rx="0.8" fill="currentColor" fillOpacity="0.34" />
      <rect x="4.5" y="19.3" width="19" height="3.2" rx="0.8" fill="currentColor" fillOpacity="0.34" />
      <rect x="4.5" y="9.8" width="4" height="8.4" rx="0.8" fill="currentColor" fillOpacity="0.26" />
      <rect x="19.5" y="9.8" width="4" height="8.4" rx="0.8" fill="currentColor" fillOpacity="0.26" />
      <rect
        x="9.6"
        y="9.8"
        width="8.8"
        height="8.4"
        rx="0.8"
        fill="currentColor"
        fillOpacity="0.14"
        stroke="currentColor"
        strokeWidth="1"
      />
    </svg>
  ),
  /** 1:1 参照 CDP AF (drawingBorderInspector) 属性配置（无重复「基础」分组、无背景图片、无数据绑定） */
  getInspectorSections: () => [
    {
      id: 'border-box-layout',
      title: '布局容器',
      badge: 'CDP',
      fields: [
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
        { kind: 'wColor', key: 'regionEmptyBg', label: '占位背景', fallback: '#131d31' },
      ],
    },
    {
      id: 'border-box-left',
      title: '左侧区域',
      fields: [
        { kind: 'wBoolean', key: 'borderLeftVisible', label: '可见', fallback: true },
        { kind: 'wRange', key: 'borderLeftWidth', label: '宽度', min: 20, max: 240, step: 2, fallback: 64, suffix: 'px' },
      ],
    },
    {
      id: 'border-box-right',
      title: '右侧区域',
      fields: [
        { kind: 'wBoolean', key: 'borderRightVisible', label: '可见', fallback: true },
        { kind: 'wRange', key: 'borderRightWidth', label: '宽度', min: 20, max: 240, step: 2, fallback: 64, suffix: 'px' },
      ],
    },
    {
      id: 'border-box-top',
      title: '顶部区域',
      fields: [
        { kind: 'wBoolean', key: 'borderTopVisible', label: '可见', fallback: true },
        { kind: 'wRange', key: 'borderTopHeight', label: '高度', min: 20, max: 200, step: 2, fallback: 40, suffix: 'px' },
      ],
    },
    {
      id: 'border-box-bottom',
      title: '底部区域',
      fields: [
        { kind: 'wBoolean', key: 'borderBottomVisible', label: '可见', fallback: true },
        { kind: 'wRange', key: 'borderBottomHeight', label: '高度', min: 20, max: 200, step: 2, fallback: 36, suffix: 'px' },
      ],
    },
    {
      id: 'border-box-splitter',
      title: '分隔条',
      fields: [
        { kind: 'wBoolean', key: 'splitterVisible', label: '可见', fallback: true },
        { kind: 'wBoolean', key: 'splitterResizable', label: '可拖拽', fallback: true },
        { kind: 'wRange', key: 'splitterSize', label: '宽度', min: 1, max: 16, step: 1, fallback: 4, suffix: 'px' },
        { kind: 'wColor', key: 'splitLineColor', label: '颜色', fallback: '#334155' },
      ],
    },
    {
      id: 'border-box-splitter-icon',
      title: '分隔条图标',
      fields: [
        { kind: 'wBoolean', key: 'splitterIconVisible', label: '可见', fallback: true },
        { kind: 'wRange', key: 'splitterIconW', label: '宽度', min: 4, max: 24, step: 1, fallback: 10, suffix: 'px' },
        { kind: 'wRange', key: 'splitterIconH', label: '高度', min: 4, max: 24, step: 1, fallback: 10, suffix: 'px' },
      ],
    },
    buildBorderSection('border-box'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const topVis = wc.borderTopVisible ?? true
    const bottomVis = wc.borderBottomVisible ?? true
    const leftVis = wc.borderLeftVisible ?? true
    const rightVis = wc.borderRightVisible ?? true
    const spVis = wc.splitterVisible ?? true
    const sp = spVis ? Math.max(1, Math.min(16, wc.splitterSize ?? 4)) : 0
    const spColor = wc.splitLineColor || '#334155'
    const spIconVis = spVis && (wc.splitterIconVisible ?? true)
    const iconRadius = Math.max(1, Math.min(3, (wc.splitterIconW ?? 10) / 7))

    const topH = topVis ? Math.min(wc.borderTopHeight ?? 40, Math.max(16, h * 0.35)) : 0
    const bottomH = bottomVis ? Math.min(wc.borderBottomHeight ?? 36, Math.max(16, h * 0.35)) : 0
    const midY = topH + (topVis ? sp : 0)
    const midH = Math.max(16, h - topH - bottomH - (topVis ? sp : 0) - (bottomVis ? sp : 0))

    const leftW = leftVis ? Math.min(wc.borderLeftWidth ?? 64, Math.max(16, w * 0.35)) : 0
    const rightW = rightVis ? Math.min(wc.borderRightWidth ?? 64, Math.max(16, w * 0.35)) : 0
    const centerX = leftW + (leftVis ? sp : 0)
    const centerW = Math.max(16, w - leftW - rightW - (leftVis ? sp : 0) - (rightVis ? sp : 0))

    const emptyBg = wc.regionEmptyBg || 'rgba(56,189,248,0.07)'
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined
    const pad = 3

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
        {topVis && (
          <>
            <Rect
              x={pad}
              y={pad}
              width={Math.max(4, w - pad * 2)}
              height={Math.max(4, topH - pad * 2)}
              cornerRadius={3}
              fill={emptyBg}
              stroke="rgba(56,189,248,0.28)"
              strokeWidth={1}
              listening={false}
            />
            {spVis && (
              <>
                <Rect x={1} y={topH} width={Math.max(2, w - 2)} height={sp} fill={spColor} listening={false} />
                {spIconVis && (
                  <Circle x={w / 2} y={topH + sp / 2} radius={iconRadius} fill="#94a3b8" listening={false} />
                )}
              </>
            )}
          </>
        )}
        {leftVis && (
          <>
            <Rect
              x={pad}
              y={midY + pad}
              width={Math.max(4, leftW - pad * 2)}
              height={Math.max(4, midH - pad * 2)}
              cornerRadius={3}
              fill={emptyBg}
              stroke="rgba(56,189,248,0.28)"
              strokeWidth={1}
              listening={false}
            />
            {spVis && (
              <>
                <Rect x={leftW} y={midY} width={sp} height={midH} fill={spColor} listening={false} />
                {spIconVis && (
                  <Circle x={leftW + sp / 2} y={midY + midH / 2} radius={iconRadius} fill="#94a3b8" listening={false} />
                )}
              </>
            )}
          </>
        )}
        <Rect
          x={centerX + pad}
          y={midY + pad}
          width={Math.max(4, centerW - pad * 2)}
          height={Math.max(4, midH - pad * 2)}
          cornerRadius={3}
          fill="rgba(56,189,248,0.04)"
          stroke="rgba(56,189,248,0.34)"
          strokeWidth={1}
          dash={[4, 3]}
          listening={false}
        />
        {rightVis && (
          <>
            {spVis && (
              <>
                <Rect x={centerX + centerW} y={midY} width={sp} height={midH} fill={spColor} listening={false} />
                {spIconVis && (
                  <Circle
                    x={centerX + centerW + sp / 2}
                    y={midY + midH / 2}
                    radius={iconRadius}
                    fill="#94a3b8"
                    listening={false}
                  />
                )}
              </>
            )}
            <Rect
              x={centerX + centerW + (spVis ? sp : 0) + pad}
              y={midY + pad}
              width={Math.max(4, rightW - pad * 2)}
              height={Math.max(4, midH - pad * 2)}
              cornerRadius={3}
              fill={emptyBg}
              stroke="rgba(56,189,248,0.28)"
              strokeWidth={1}
              listening={false}
            />
          </>
        )}
        {bottomVis && (
          <>
            {spVis && (
              <>
                <Rect x={1} y={h - bottomH - sp} width={Math.max(2, w - 2)} height={sp} fill={spColor} listening={false} />
                {spIconVis && (
                  <Circle x={w / 2} y={h - bottomH - sp / 2} radius={iconRadius} fill="#94a3b8" listening={false} />
                )}
              </>
            )}
            <Rect
              x={pad}
              y={h - bottomH + pad}
              width={Math.max(4, w - pad * 2)}
              height={Math.max(4, bottomH - pad * 2)}
              cornerRadius={3}
              fill={emptyBg}
              stroke="rgba(56,189,248,0.28)"
              strokeWidth={1}
              listening={false}
            />
          </>
        )}
      </Group>
    )
  },
}
