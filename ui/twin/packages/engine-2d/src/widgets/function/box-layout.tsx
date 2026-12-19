import { Group, Rect } from 'react-konva'

import { isGradientPaint } from '../../GradientColorPicker'
import { paintToKonvaProps } from '../../weatherStyle'
import { buildBorderSection, resolveBorderDash } from '../helpers'
import type { WidgetDefinition } from '../types'

export const boxLayoutWidget: WidgetDefinition = {
  type: 'box-layout',
  label: '盒布局',
  category: 'function',
  inIconDesigner: false,
  defaultSize: { width: 300, height: 180 },
  dataEditorKind: 'generic',
  renderGlyph: (className = 'size-8') => (
    <svg viewBox="0 0 28 28" className={`${className} shrink-0 text-violet-400`}>
      <rect
        x="3.5"
        y="4.5"
        width="21"
        height="19"
        rx="2"
        fill="currentColor"
        fillOpacity="0.1"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeDasharray="3 2"
      />
      <rect
        x="7.5"
        y="8.5"
        width="13"
        height="11"
        rx="1.5"
        fill="currentColor"
        fillOpacity="0.24"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path
        d="M14 4.5v4M14 19.5v4M3.5 14h4M20.5 14h4"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
        opacity="0.65"
      />
    </svg>
  ),
  /** 参照 CDP ht.drawing.box 组件属性（容器(配置)：background）+ 边框独有属性 */
  getInspectorSections: (_node, locale = 'zh-CN') => {
    const en = locale === 'en-US'
    const L = (zh: string, enText: string) => (en ? enText : zh)
    return [
      {
        id: 'box-layout-config',
        title: L('容器(配置)', 'Container (Config)'),
        fields: [
          {
            kind: 'color',
            key: 'fill',
            label: L('背景', 'Background'),
            fallback: '#ffffff',
          },
        ],
      },
      buildBorderSection('box-layout', locale),
    ]
  },
  renderCanvas: ({ node, w, h, commonProps, effectiveFill, effectiveStroke, effectiveStrokeWidth, shapeShadowProps }) => {
    const backgroundSource = isGradientPaint(node.fill)
      ? node.fill
      : effectiveFill || node.fill || 'rgba(181,208,255,0.15)'
    const backgroundProps = paintToKonvaProps(backgroundSource, 0, 0, w, h, '#ffffff')
    const { dash, dashOffset } = resolveBorderDash(node)
    return (
      <Group {...commonProps}>
        <Rect
          width={w}
          height={h}
          cornerRadius={Math.max(0, node.cornerRadius ?? 0)}
          {...backgroundProps}
          stroke={effectiveStroke}
          strokeWidth={Math.max(0, effectiveStrokeWidth)}
          dash={dash}
          dashOffset={dashOffset}
          {...shapeShadowProps}
        />
      </Group>
    )
  },
}
