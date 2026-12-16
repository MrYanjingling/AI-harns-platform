import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection, buildLabelSection } from '../helpers'
import type { WidgetDefinition } from '../types'

export const paginationWidget: WidgetDefinition = {
  type: 'pagination',
  label: '分页',
  category: 'data',
  inIconDesigner: false,
  defaultSize: { width: 320, height: 40 },
  dataEditorKind: 'scalar',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-emerald-400`}>
      <rect x="2.5" y="8.5" width="6.5" height="11" rx="1.6" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.25" />
      <rect x="10.75" y="8.5" width="6.5" height="11" rx="1.6" fill="currentColor" fillOpacity="0.45" stroke="currentColor" strokeWidth="1.35" />
      <rect x="19" y="8.5" width="6.5" height="11" rx="1.6" fill="currentColor" fillOpacity="0.14" stroke="currentColor" strokeWidth="1.25" />
    </svg>
  ),
  /** 参照 CDP Op.drawingPagination (current / pageSize / pageCount / itemCount) 属性配置（无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'pagination-cdp',
      title: '分页',
      badge: 'CDP',
      fields: [
        { kind: 'wNumber', key: 'total', label: '总条数 (itemCount)', min: 0, step: 10, fallback: 100 },
        { kind: 'wNumber', key: 'pageSize', label: '每页条数 (pageSize)', min: 1, max: 200, step: 5, fallback: 10 },
        { kind: 'wNumber', key: 'currentPage', label: '当前页码 (current)', min: 1, step: 1, fallback: 1 },
        { kind: 'wRange', key: 'itemWidth', label: '按钮宽度', min: 20, max: 48, step: 2, fallback: 26, suffix: 'px' },
        { kind: 'wRange', key: 'itemHeight', label: '按钮高度', min: 20, max: 40, step: 2, fallback: 26, suffix: 'px' },
        { kind: 'wRange', key: 'gap', label: '按钮间距', min: 2, max: 16, step: 1, fallback: 5, suffix: 'px' },
        { kind: 'wColor', key: 'activeColor', label: '当前页高亮色', fallback: '#0284c7' },
        { kind: 'color', key: 'fill', label: '背景', fallback: '#0f172a' },
      ],
    },
    {
      id: 'pagination-control',
      title: '组件控制',
      fields: [
        { kind: 'boolean', key: 'disabled', label: '禁用' },
        { kind: 'wBoolean', key: 'showTotal', label: '显示总条数', fallback: true },
        { kind: 'wBoolean', key: 'firstAndLastVisible', label: '显示首尾页按钮', fallback: true },
        { kind: 'wBoolean', key: 'showJumper', label: '显示页码跳转', fallback: false },
        { kind: 'wBoolean', key: 'hideOnSinglePage', label: '单页时隐藏', fallback: false },
      ],
    },
    buildLabelSection('pagination', 20),
    buildBorderSection('pagination'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const wc = node.widgetConfig ?? {}
    const total = Math.max(0, Math.round(wc.total ?? 100))
    const pageSize = Math.max(1, Math.round(wc.pageSize ?? 10))
    const pageCount = Math.max(1, Math.ceil(total / pageSize))
    const current = Math.max(1, Math.min(pageCount, Math.round(wc.currentPage ?? (node.value || 1))))
    const isDisabled = Boolean(node.disabled)
    const showTotal = wc.showTotal ?? true
    const showFirstLast = wc.firstAndLastVisible ?? true
    const showJumper = Boolean(wc.showJumper)
    const hideOnSingle = Boolean(wc.hideOnSinglePage) && pageCount <= 1

    const btnW = Math.max(20, Math.min(48, wc.itemWidth ?? 26))
    const btnH = Math.min(Math.max(18, wc.itemHeight ?? 26), Math.max(18, h - 8))
    const gap = wc.gap ?? 5
    const btnY = (h - btnH) / 2
    const cr = node.cornerRadius ?? 6
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined

    const bgFill = effectiveFill === '#1e293b' ? '#0f172a' : effectiveFill || '#0f172a'
    const activeCol = isDisabled ? '#475569' : wc.activeColor || '#0284c7'
    const textCol = isDisabled ? '#64748b' : node.textColor || '#cbd5e1'
    const fontSize = Math.max(10, Math.min(18, node.fontSize || 11))

    // 计算可见页码窗口（最多 5 页）
    const maxBtns = Math.min(5, pageCount)
    let startPage = Math.max(1, current - Math.floor(maxBtns / 2))
    if (startPage + maxBtns - 1 > pageCount) startPage = Math.max(1, pageCount - maxBtns + 1)
    const pageNums = Array.from({ length: maxBtns }, (_, i) => startPage + i)

    let cursorX = 10
    const totalLabel = `共 ${total} 条`
    const totalW = showTotal ? Math.max(54, totalLabel.length * fontSize * 0.92 + 6) : 0
    if (showTotal) cursorX += totalW + gap

    const buttons: Array<{ key: string; label: string; active?: boolean }> = []
    if (showFirstLast) buttons.push({ key: 'first', label: '«' })
    buttons.push({ key: 'prev', label: '‹' })
    for (const p of pageNums) {
      buttons.push({ key: `p-${p}`, label: String(p), active: p === current })
    }
    buttons.push({ key: 'next', label: '›' })
    if (showFirstLast) buttons.push({ key: 'last', label: '»' })

    const buttonsStartX = cursorX
    const jumperX = buttonsStartX + buttons.length * (btnW + gap) + 4

    return (
      <Group {...commonProps} opacity={hideOnSingle ? 0.3 : 1}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={bgFill}
          stroke={effectiveStroke || '#334155'}
          strokeWidth={Math.max(1, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {showTotal && (
          <Text
            x={10}
            y={0}
            width={totalW}
            height={h}
            verticalAlign="middle"
            text={totalLabel}
            fontSize={fontSize}
            fill="#94a3b8"
            ellipsis
            wrap="none"
            listening={false}
          />
        )}
        {buttons.map((b, idx) => {
          const bx = buttonsStartX + idx * (btnW + gap)
          if (bx + btnW > w - 6) return null
          return (
            <Group key={b.key} x={bx} y={btnY} listening={false}>
              <Rect
                width={btnW}
                height={btnH}
                cornerRadius={4}
                fill={b.active ? activeCol : 'rgba(30,41,59,0.85)'}
                stroke={b.active ? activeCol : '#334155'}
                strokeWidth={1}
              />
              <Text
                width={btnW}
                height={btnH}
                align="center"
                verticalAlign="middle"
                text={b.label}
                fontSize={fontSize}
                fontStyle={b.active ? 'bold' : 'normal'}
                fill={b.active ? '#ffffff' : textCol}
              />
            </Group>
          )
        })}
        {showJumper && jumperX + 68 <= w - 4 && (
          <Group x={jumperX} y={btnY} listening={false}>
            <Text x={0} y={0} width={26} height={btnH} verticalAlign="middle" text="跳至" fontSize={fontSize} fill="#94a3b8" />
            <Rect x={28} y={0} width={28} height={btnH} cornerRadius={4} fill="#020617" stroke="#334155" strokeWidth={1} />
            <Text x={28} y={0} width={28} height={btnH} align="center" verticalAlign="middle" text={String(current)} fontSize={fontSize} fill={textCol} />
            <Text x={60} y={0} width={16} height={btnH} verticalAlign="middle" text="页" fontSize={fontSize} fill="#94a3b8" />
          </Group>
        )}
      </Group>
    )
  },
}
