import { Group, Rect, Text } from 'react-konva'

import { buildBorderSection } from '../helpers'
import type { WidgetDefinition } from '../types'

const DEFAULT_WORDS = [
  { name: '数字孪生', value: 100 },
  { name: '智慧园区', value: 86 },
  { name: '能效优化', value: 78 },
  { name: '冷机群控', value: 72 },
  { name: '配电监测', value: 66 },
  { name: '碳排核算', value: 60 },
  { name: '光伏储能', value: 54 },
  { name: 'AI 预测', value: 50 },
  { name: '告警联动', value: 44 },
  { name: '设备健康', value: 38 },
  { name: '边缘计算', value: 32 },
  { name: 'BIM 巡检', value: 28 },
]

const WORD_PALETTE = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#60a5fa', '#2dd4bf', '#fb923c']

export const chartWordcloudWidget: WidgetDefinition = {
  type: 'chart-wordcloud',
  label: '词云图',
  category: 'chart',
  inIconDesigner: false,
  defaultSize: { width: 340, height: 220 },
  dataEditorKind: 'pie',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-sky-400`}>
      <text x="14" y="13" textAnchor="middle" fill="currentColor" fontSize="8" fontWeight="bold">TWIN</text>
      <text x="8.5" y="21" textAnchor="middle" fill="#34d399" fontSize="6" fontWeight="bold">AI</text>
      <text x="19" y="21" textAnchor="middle" fill="#f59e0b" fontSize="6" fontWeight="bold">IoT</text>
    </svg>
  ),
  /** 参照 CDP Op.drawingWordCloud 属性配置（词条权重在「数据」页签维护，无重复「基础」分组） */
  getInspectorSections: () => [
    {
      id: 'chart-wordcloud-cdp',
      title: '词云图',
      badge: 'CDP',
      fields: [
        { kind: 'text', key: 'text', label: '图表标题', placeholder: '关键词云' },
        { kind: 'cfgRange', key: 'bubbleMinSize', label: '最小字号', min: 8, max: 24, step: 1, fallback: 11, suffix: 'px' },
        { kind: 'cfgRange', key: 'bubbleMaxSize', label: '最大字号', min: 20, max: 64, step: 2, fallback: 30, suffix: 'px' },
        { kind: 'cfgBoolean', key: 'showSplitLine', label: '允许文字旋转', fallback: true },
        { kind: 'color', key: 'fill', label: '背景', fallback: 'transparent' },
      ],
    },
    buildBorderSection('chart-wordcloud'),
  ],
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const cfg = node.chartConfig ?? {}
    const wc = node.widgetConfig ?? {}
    const pieData = node.chartData?.pieItems
    const words = pieData && pieData.length > 0 ? pieData : DEFAULT_WORDS
    const minFont = Math.max(8, Math.min(24, cfg.bubbleMinSize ?? 11))
    const maxFont = Math.max(minFont + 4, Math.min(64, cfg.bubbleMaxSize ?? 30))
    const allowRotate = cfg.showSplitLine !== false
    const cr = node.cornerRadius ?? 8
    const borderType = wc.borderType ?? 'solid'
    const dash = borderType === 'dashed' ? [5, 3] : borderType === 'dotted' ? [2, 3] : undefined
    const hasBg = Boolean(effectiveFill && effectiveFill !== 'transparent' && effectiveFill !== 'none' && effectiveFill !== '#1e293b')
    const titleH = node.text?.trim() ? 26 : 0

    const sorted = [...words].sort((a, b) => b.value - a.value)
    const vals = sorted.map((d) => d.value)
    const minV = Math.min(...vals)
    const maxV = Math.max(...vals)
    const span = Math.max(1, maxV - minV)

    // 确定性阿基米德螺旋排布 + 碰撞检测，无外部插件依赖
    const cx = w / 2
    const cy = titleH + (h - titleH) / 2
    const placed: Array<{ x: number; y: number; bw: number; bh: number; text: string; fontSize: number; color: string; rot: number }> = []
    const overlaps = (x: number, y: number, bw: number, bh: number) => {
      if (x < 6 || y < titleH + 4 || x + bw > w - 6 || y + bh > h - 6) return true
      for (const p of placed) {
        if (x < p.x + p.bw + 4 && x + bw + 4 > p.x && y < p.y + p.bh + 3 && y + bh + 3 > p.y) return true
      }
      return false
    }

    sorted.forEach((item, idx) => {
      const t = (item.value - minV) / span
      const fontSize = Math.round(minFont + t * (maxFont - minFont))
      const rot = allowRotate && idx > 0 && idx % 4 === 2 ? -15 : allowRotate && idx > 0 && idx % 5 === 3 ? 12 : 0
      const estW = Math.max(24, item.name.length * fontSize * 0.96)
      const estH = fontSize * 1.18
      let found = false
      for (let step = 0; step < 260; step++) {
        const angle = step * 0.35 + idx * 1.1
        const r = step * 0.95
        const px = cx + Math.cos(angle) * r * 1.35 - estW / 2
        const py = cy + Math.sin(angle) * r * 0.85 - estH / 2
        if (!overlaps(px, py, estW, estH)) {
          placed.push({
            x: px,
            y: py,
            bw: estW,
            bh: estH,
            text: item.name,
            fontSize,
            color: WORD_PALETTE[idx % WORD_PALETTE.length]!,
            rot,
          })
          found = true
          break
        }
      }
      if (!found && idx === 0) {
        placed.push({
          x: Math.max(6, cx - estW / 2),
          y: Math.max(titleH + 4, cy - estH / 2),
          bw: estW,
          bh: estH,
          text: item.name,
          fontSize,
          color: WORD_PALETTE[0]!,
          rot: 0,
        })
      }
    })

    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={cr}
          fill={hasBg ? effectiveFill : 'transparent'}
          stroke={effectiveStroke && effectiveStroke !== '#38bdf8' ? effectiveStroke : hasBg ? '#334155' : 'transparent'}
          strokeWidth={Math.max(0, effectiveStrokeWidth)}
          dash={dash}
          {...shapeShadowProps}
        />
        {node.text?.trim() ? (
          <Text
            x={10}
            y={6}
            width={Math.max(20, w - 20)}
            height={20}
            text={node.text.trim()}
            fill="#e2e8f0"
            fontSize={12}
            fontStyle="bold"
            listening={false}
          />
        ) : null}
        {placed.map((p, idx) => (
          <Text
            key={`${p.text}-${idx}`}
            x={p.x + p.bw / 2}
            y={p.y + p.bh / 2}
            offsetX={p.bw / 2}
            offsetY={p.bh / 2}
            width={p.bw}
            height={p.bh}
            align="center"
            verticalAlign="middle"
            rotation={p.rot}
            text={p.text}
            fill={p.color}
            fontSize={p.fontSize}
            fontStyle={idx < 3 ? 'bold' : 'normal'}
            listening={false}
          />
        ))}
      </Group>
    )
  },
}
