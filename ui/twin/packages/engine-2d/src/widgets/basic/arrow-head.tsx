import type { Node2D } from '@twin-studio/schema'
import { Circle, Group, Line } from 'react-konva'

import type { ComponentStyleSection } from '../types'

export type ArrowHeadStyle =
  | 'solid'
  | 'concave'
  | 'empty'
  | 'line'
  | 'circle'
  | 'diamond'
  | 'double'
  | 'double2'
  | 'doubleLine'
  | 'doubleLine2'

export const ARROW_STYLE_OPTIONS: Array<{ value: ArrowHeadStyle; label: string }> = [
  { value: 'solid', label: '实心三角形' },
  { value: 'concave', label: '凹三角形' },
  { value: 'empty', label: '空心三角形' },
  { value: 'line', label: '线型' },
  { value: 'circle', label: '圆点' },
  { value: 'diamond', label: '菱形' },
  { value: 'double', label: '双三角形一' },
  { value: 'double2', label: '双三角形二' },
  { value: 'doubleLine', label: '双线型一' },
  { value: 'doubleLine2', label: '双线型二' },
]
export const CDP_ARROW_STYLE_OPTIONS: Array<{ value: ArrowHeadStyle; label: string }> = [
  { value: 'concave', label: '凹三角形' },
  { value: 'solid', label: '三角形' },
  { value: 'double', label: '双三角形一' },
  { value: 'double2', label: '双三角形二' },
  { value: 'doubleLine', label: '双线型一' },
  { value: 'doubleLine2', label: '双线型二' },
  { value: 'empty', label: '空心三角形' },
  { value: 'line', label: '线型' },
]

/** 构造参照 CDP 的箭头属性分区（仅颜色 + 箭头样式） */
export function buildArrowInspectorSections(
  _node: Node2D,
  isTwoWay: boolean,
): ComponentStyleSection[] {
  const options = isTwoWay
    ? CDP_ARROW_STYLE_OPTIONS.filter((item) => item.value !== 'empty')
    : CDP_ARROW_STYLE_OPTIONS
  return [
    {
      id: isTwoWay ? 'double-arrow-style' : 'arrow-style',
      title: '箭头',
      fields: [
        { kind: 'color', key: 'stroke', label: '颜色', fallback: '#5bb5f9' },
        { kind: 'select', key: 'arrowStyle', label: '样式', options },
      ],
    },
  ]
}

/**
 * 在局部坐标系以 (x, y) 为箭尖、rotation 为指向角度（0=向右，180=向左）绘制 10 种 CDP 箭头样式
 */
export function ArrowHead({
  x,
  y,
  rotation,
  style = 'solid',
  size = 12,
  color,
  strokeWidth = 2,
}: {
  x: number
  y: number
  rotation: number
  style?: ArrowHeadStyle
  size?: number
  color: string
  strokeWidth?: number
}) {
  const s = Math.max(6, size)
  const half = s * 0.48
  const sw = Math.max(1.5, strokeWidth)

  return (
    <Group x={x} y={y} rotation={rotation} listening={false}>
      {style === 'solid' ? (
        <Line points={[-s, -half, 0, 0, -s, half]} closed fill={color} stroke={color} strokeWidth={1} />
      ) : null}
      {style === 'concave' ? (
        <Line
          points={[-s * 1.15, -half * 1.1, 0, 0, -s * 1.15, half * 1.1, -s * 0.72, 0]}
          closed
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      ) : null}
      {style === 'empty' ? (
        <Line
          points={[-s, -half, 0, 0, -s, half]}
          closed
          fill="transparent"
          stroke={color}
          strokeWidth={sw}
          lineJoin="round"
        />
      ) : null}
      {style === 'line' ? (
        <Line
          points={[-s, -half, 0, 0, -s, half]}
          stroke={color}
          strokeWidth={sw}
          lineCap="round"
          lineJoin="round"
        />
      ) : null}
      {style === 'circle' ? (
        <Circle x={-s * 0.45} y={0} radius={s * 0.42} fill={color} />
      ) : null}
      {style === 'diamond' ? (
        <Line
          points={[-s * 1.25, 0, -s * 0.62, -half, 0, 0, -s * 0.62, half]}
          closed
          fill={color}
          stroke={color}
          strokeWidth={1}
        />
      ) : null}
      {style === 'double' ? (
        <>
          <Line points={[-s * 0.85, -half * 0.9, 0, 0, -s * 0.85, half * 0.9]} closed fill={color} />
          <Line
            points={[-s * 1.65, -half * 0.9, -s * 0.8, 0, -s * 1.65, half * 0.9]}
            closed
            fill={color}
          />
        </>
      ) : null}
      {style === 'double2' ? (
        <>
          <Line
            points={[-s * 0.95, -half, 0, 0, -s * 0.95, half, -s * 0.6, 0]}
            closed
            fill={color}
          />
          <Line
            points={[-s * 1.75, -half, -s * 0.8, 0, -s * 1.75, half, -s * 1.4, 0]}
            closed
            fill={color}
          />
        </>
      ) : null}
      {style === 'doubleLine' ? (
        <>
          <Line
            points={[-s * 0.8, -half, 0, 0, -s * 0.8, half]}
            stroke={color}
            strokeWidth={sw}
            lineCap="round"
            lineJoin="round"
          />
          <Line
            points={[-s * 1.45, -half, -s * 0.65, 0, -s * 1.45, half]}
            stroke={color}
            strokeWidth={sw}
            lineCap="round"
            lineJoin="round"
          />
        </>
      ) : null}
      {style === 'doubleLine2' ? (
        <>
          <Line points={[-s * 0.85, -half * 0.9, 0, 0, -s * 0.85, half * 0.9]} closed fill={color} />
          <Line
            points={[-s * 1.55, -half, -s * 0.75, 0, -s * 1.55, half]}
            stroke={color}
            strokeWidth={sw}
            lineCap="round"
            lineJoin="round"
          />
        </>
      ) : null}
    </Group>
  )
}
