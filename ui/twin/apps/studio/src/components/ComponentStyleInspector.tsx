import { Bold, Code2, Italic, Link2, Sparkles } from 'lucide-react'
import { useState } from 'react'

import { CodeEditorModal } from '@/components/CodeEditorModal'
import { DraftNumberInput } from '@/components/DraftNumberInput'
import { buildPipePresetPatch, PIPE_PRESET_IDS, resolvePipePresetStyle } from '@/components/pipe-presets'
import {
  CollapsibleInspectorGroup,
  FONT_OPTIONS,
  compactSelectClass,
  normalizeHexColor,
} from '@/components/inspector/common'
import { NodeBasicSection, NodeCommonSections } from '@/components/inspector/nodeCommonSections'
import {
  getWidgetInspectorSections,
  type ComponentStyleSection,
  type FieldSpec,
} from '@/components/widget-inspector-specs'
import { DataSourceBindingDialog, formatBindingSlotSummary } from '@/components/DataSourceBindingDialog'
import { PropertyBindingDialog } from '@/components/PropertyBindingDialog'
import { useI18n } from '@/providers/I18nProvider'
import { useResourceStore } from '@/store/resource-store'
import { saveBlobFile } from '@/store/blob-storage'
import { useSceneListStore } from '@/store/scene-list-store'
import { useStudioStore } from '@/store/studio-store'
import { getWidgetCustomInspectorSections, getWidgetDef } from '@twin-studio/engine-2d'

import { isDataBindingDisabledType, type BindingSlot, type CustomProperty, type Node2D, type Node2DType, type SceneLayer } from '@twin-studio/schema'

export type { ComponentStyleSection }


const SYMBOL_OPTIONS = [
  { value: 'pump', label: '循环液泵' },
  { value: 'valve', label: '电控阀门' },
  { value: 'fan', label: '轴流风机' },
  { value: 'motor', label: '变频电机' },
  { value: 'tank', label: '压力储罐' },
  { value: 'transformer', label: '干式变电' },
  { value: 'sensor', label: '环境探头' },
  { value: 'cooler', label: '循环冷塔' },
  { value: 'hvac', label: '精密空调' },
  { value: 'cabinet', label: '高压配电柜' },
  { value: 'ups', label: '不间断电源' },
  { value: 'pv', label: '光伏发电板' },
  { value: 'charger', label: '直流充电桩' },
  { value: 'camera', label: '安防云台机' },
  { value: 'gate', label: '通道闸机' },
  { value: 'hydrant', label: '消防水栓' },
]

const PIPE_LINE_TYPES = new Set<Node2DType>(['pipe2d', 'line', 'dash-line', 'edge2d', 'arrow', 'double-arrow'])
const BASIC_SHAPE_TYPES = new Set<Node2DType>([
  'rect',
  'round-rect',
  'circle',
  'ellipse',
  'triangle',
  'right-triangle',
  'diamond',
  'parallelogram',
  'trapezoid',
  'pentagon',
  'hexagon',
  'polygon',
  'star',
  'pentagram',
  'n-star',
  'arc',
])
const SPECIAL_LINE_TYPES = new Set<Node2DType>(['dash-line', 'edge2d'])
const FLOW_FIELDS: FieldSpec[] = [
  { kind: 'boolean', key: 'flowEnabled', label: '流动' },
  { kind: 'boolean', key: 'flowGradient', label: '渐进色流动' },
  { kind: 'number', key: 'flowStep', label: '步进', min: 1, max: 50, step: 1 },
  { kind: 'number', key: 'flowSpeed', label: '流速', min: 0, max: 20, step: 0.1 },
  { kind: 'number', key: 'flowBeginPercent', label: '起步', min: 0, max: 1, step: 0.05 },
  { kind: 'color', key: 'flowGradientColor', label: '中间色', fallback: '#38bdf8' },
  { kind: 'color', key: 'flowGradientEdgeColor', label: '两端色', fallback: '#0ea5e9' },
  { kind: 'number', key: 'flowGap', label: '间隔', min: 0, max: 100, step: 1 },
  { kind: 'number', key: 'flowLength', label: '长度', min: 2, max: 200, step: 1 },
  { kind: 'number', key: 'flowPrecision', label: '精度', min: 0.1, max: 10, step: 0.1 },
]

const EDGE_ARROW_STYLE_OPTIONS = [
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
const POLYGON_TYPES = new Set<Node2DType>(['polygon', 'star', 'pentagram'])
const SLIDER_TYPES = new Set<Node2DType>([
  'slider',
  'range-slider',
  'multi-slider',
  'arc-slider',
  'arc-range-slider',
  'rate',
])
const TEXT_TYPES = new Set<Node2DType>(['text', 'text-box', 'count-card', 'flop', 'datetime-clock'])
const TABLE_TYPES = new Set<Node2DType>(['table', 'tree-table', 'data-list', 'data-tree'])
const BUTTON_TYPES = new Set<Node2DType>(['button', 'toggle-button', 'button-group', 'switch', 'switch-group', 'hotspot'])
const INPUT_TYPES = new Set<Node2DType>([
  'input',
  'input-number',
  'input-password',
  'input-email',
  'input-url',
  'input-percent',
  'textarea',
  'search-box',
  'date-picker',
  'date-range',
  'datetime-picker',
  'datetime-range',
  'year-picker',
  'month-picker',
  'time-picker',
  'time-range',
  'color-picker',
  'file-upload',
  'drop-upload',
])
const OPTION_INPUT_TYPES = new Set<Node2DType>([
  'select',
  'multi-select',
  'tpl-select',
  'tpl-multi-select',
  'radio-group',
  'checkbox-group',
  'cascader',
  'list-select',
  'button-group',
  'switch-group',
  'tab-box',
  'top-menu',
  'side-menu',
  'category-nav',
  'carousel',
])
const MEDIA_TYPES = new Set<Node2DType>(['iframe2d', 'video2d', 'audio2d', 'video-wall2d', 'embed-view', 'html-box'])

/**
 * 声明式组件外观注册表：根据 2D 节点类型返回专属外观配置分区。
 */
export function getComponentStyleSections(node: Node2D): ComponentStyleSection[] {
  const t = node.type
  const sections: ComponentStyleSection[] = []
  if (t === 'text') return sections

  // 1. ECharts 图表组件 (32 类：按图表类型细分专属配置，1:1 对标 CDP)
  if (t.startsWith('chart-')) {
    const isLineLike = t === 'chart-line' || t === 'chart-area' || t === 'chart-stacked-area'
    const isBarLike =
      t === 'chart-bar' ||
      t === 'chart-stacked-column' ||
      t === 'chart-hbar' ||
      t === 'chart-stacked-hbar' ||
      t === 'chart-percent-hbar' ||
      t === 'chart-histogram'
    const isPieLike = t === 'chart-pie' || t === 'chart-pie3d' || t === 'chart-rose'
    const isScatterLike = t === 'chart-scatter' || t === 'chart-dot' || t === 'chart-bubble'
    const isRadar = t === 'chart-radar'
    const isFunnel = t === 'chart-funnel'
    const isCandle = t === 'chart-candlestick'
    const isHeatmap = t === 'chart-heatmap'
    const isTreeOrSankey = t === 'chart-tree' || t === 'chart-sankey'
    const isSunburst = t === 'chart-sunburst'

    sections.push({
      id: 'chart-title-bg',
      title: '标题与底板',
      badge: t.replace('chart-', '').toUpperCase(),
      fields: [
        { kind: 'text', key: 'text', label: '图表标题', placeholder: '留空则隐藏标题' },
        {
          kind: 'cfgSelect',
          key: 'titleAlign',
          label: '标题对齐',
          options: [
            { value: 'left', label: '左对齐' },
            { value: 'center', label: '居中' },
            { value: 'right', label: '右对齐' },
          ],
        },
        { kind: 'cfgRange', key: 'titleFontSize', label: '标题字号', min: 10, max: 24, step: 1, fallback: 12, suffix: 'px' },
        { kind: 'color', key: 'textColor', label: '标题文字色', fallback: '#e2e8f0' },
        { kind: 'color', key: 'stroke', label: '主系列色', fallback: '#38bdf8' },
        { kind: 'color', key: 'fill', label: '底板背景色', fallback: '#0f172a' },
        { kind: 'range', key: 'cornerRadius', label: '底板圆角', min: 0, max: 24, step: 1, suffix: 'px' },
      ],
    })

    sections.push({
      id: 'chart-legend',
      title: '图例与提示框',
      fields: [
        { kind: 'boolean', key: 'chartShowLegend', label: '显示图例' },
        ...(node.chartShowLegend
          ? [
              {
                kind: 'cfgSelect' as const,
                key: 'legendPosition' as const,
                label: '图例位置',
                options: [
                  { value: 'top', label: '顶部' },
                  { value: 'bottom', label: '底部' },
                  { value: 'left', label: '左侧' },
                  { value: 'right', label: '右侧' },
                ],
              },
              { kind: 'cfgColor' as const, key: 'legendColor' as const, label: '图例文字色', fallback: '#94a3b8' },
            ]
          : []),
        { kind: 'cfgBoolean', key: 'tooltipEnabled', label: '开启悬浮提示', fallback: true },
        ...(node.chartConfig?.tooltipEnabled !== false && (isLineLike || isBarLike || isScatterLike || isCandle || t === 'chart-boxplot' || t === 'chart-butterfly')
          ? [
              {
                kind: 'cfgSelect' as const,
                key: 'tooltipTrigger' as const,
                label: '提示触发方式',
                options: [
                  { value: 'axis', label: '坐标轴触发' },
                  { value: 'item', label: '数据项触发' },
                ],
              },
              {
                kind: 'cfgSelect' as const,
                key: 'axisPointerType' as const,
                label: '坐标轴指示器',
                options: [
                  { value: 'line', label: '直线指示器' },
                  { value: 'shadow', label: '阴影指示器' },
                  { value: 'cross', label: '十字准星' },
                  { value: 'none', label: '无指示器' },
                ],
              },
            ]
          : []),
      ],
    })

    if (isLineLike) {
      const showSym = node.chartConfig?.showSymbol !== false
      const showLbl = Boolean(node.chartConfig?.showLabel)
      sections.push({
        id: 'chart-line-cfg',
        title: t === 'chart-line' ? '折线系列配置' : t === 'chart-stacked-area' ? '堆叠面积配置' : '面积折线配置',
        fields: [
          { kind: 'boolean', key: 'chartSmooth', label: '平滑曲线' },
          {
            kind: 'cfgSelect',
            key: 'lineStep',
            label: '阶梯折线',
            options: [
              { value: 'none', label: '普通折线' },
              { value: 'start', label: '前阶梯' },
              { value: 'middle', label: '中阶梯' },
              { value: 'end', label: '后阶梯' },
            ],
          },
          { kind: 'cfgRange', key: 'lineWidth', label: '线条宽度', min: 1, max: 8, step: 1, fallback: 2, suffix: 'px' },
          {
            kind: 'cfgSelect',
            key: 'lineType',
            label: '线条样式',
            options: [
              { value: 'solid', label: '实线' },
              { value: 'dashed', label: '虚线' },
              { value: 'dotted', label: '点线' },
            ],
          },
          { kind: 'cfgBoolean', key: 'showSymbol', label: '显示数据拐点', fallback: true },
          ...(showSym
            ? [
                {
                  kind: 'cfgSelect' as const,
                  key: 'symbolType' as const,
                  label: '拐点形状',
                  options: [
                    { value: 'circle', label: '圆形' },
                    { value: 'rect', label: '方形' },
                    { value: 'triangle', label: '三角形' },
                    { value: 'diamond', label: '菱形' },
                  ],
                },
                { kind: 'cfgRange' as const, key: 'symbolSize' as const, label: '拐点大小', min: 2, max: 16, step: 1, fallback: 6, suffix: 'px' },
              ]
            : []),
          ...(t !== 'chart-line'
            ? [{ kind: 'cfgRange' as const, key: 'areaOpacity' as const, label: '面积透明度', min: 0.05, max: 0.9, step: 0.05, fallback: 0.4 }]
            : []),
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示数值标签', fallback: false },
          ...(showLbl
            ? [
                {
                  kind: 'cfgSelect' as const,
                  key: 'labelPosition' as const,
                  label: '标签位置',
                  options: [
                    { value: 'top', label: '顶部' },
                    { value: 'inside', label: '内部' },
                    { value: 'right', label: '右侧' },
                    { value: 'center', label: '居中' },
                  ],
                },
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签颜色', fallback: '#e2e8f0' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 20, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else if (isBarLike) {
      const showBg = Boolean(node.chartConfig?.showBarBackground)
      const showLbl = Boolean(node.chartConfig?.showLabel)
      sections.push({
        id: 'chart-bar-cfg',
        title:
          t === 'chart-percent-hbar'
            ? '百分比条形配置'
            : t === 'chart-histogram'
              ? '直方图配置'
              : t === 'chart-hbar' || t === 'chart-stacked-hbar'
                ? '条形图配置'
                : '柱状图配置',
        fields: [
          { kind: 'cfgRange', key: 'barWidth', label: t === 'chart-percent-hbar' ? '条形粗细' : '柱条宽度', min: 6, max: 48, step: 2, fallback: 14, suffix: 'px' },
          { kind: 'cfgRange', key: 'barRadius', label: '柱条圆角', min: 0, max: 16, step: 1, fallback: 4, suffix: 'px' },
          ...(t === 'chart-percent-hbar'
            ? [
                { kind: 'cfgRange' as const, key: 'percentBarGap' as const, label: '分段间隙', min: 0, max: 12, step: 1, fallback: 0, suffix: 'px' },
                { kind: 'cfgBoolean' as const, key: 'showPercentSign' as const, label: '显示百分号 (%)', fallback: true },
              ]
            : [{ kind: 'cfgRange' as const, key: 'barGap' as const, label: '柱条间距', min: 0, max: 60, step: 4, fallback: t === 'chart-histogram' ? 4 : 24, suffix: '%' }]),
          ...(t === 'chart-histogram'
            ? [{ kind: 'cfgRange' as const, key: 'histogramBins' as const, label: '分箱数量', min: 3, max: 15, step: 1, fallback: 5 }]
            : []),
          { kind: 'cfgColor', key: 'barBorderColor', label: '边框颜色', fallback: 'transparent' },
          { kind: 'cfgRange', key: 'barBorderWidth', label: '边框宽度', min: 0, max: 6, step: 1, fallback: 0, suffix: 'px' },
          ...(t !== 'chart-percent-hbar'
            ? [
                { kind: 'cfgBoolean' as const, key: 'showBarBackground' as const, label: '显示背景槽', fallback: false },
                ...(showBg ? [{ kind: 'cfgColor' as const, key: 'barBackgroundColor' as const, label: '背景槽颜色', fallback: '#1e293b' }] : []),
              ]
            : []),
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示数值标签', fallback: false },
          ...(showLbl
            ? [
                {
                  kind: 'cfgSelect' as const,
                  key: 'labelPosition' as const,
                  label: '标签位置',
                  options: [
                    { value: 'top', label: '顶部' },
                    { value: 'inside', label: '内部' },
                    { value: 'right', label: '右侧' },
                    { value: 'center', label: '居中' },
                  ],
                },
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签颜色', fallback: '#e2e8f0' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 20, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else if (t === 'chart-ring') {
      const showBgRing = node.chartConfig?.pieShowRing !== false
      const showLbl = node.chartConfig?.showLabel !== false
      const showValLbl = node.chartConfig?.ringValueLabelVisible !== false
      sections.push({
        id: 'chart-ring-layout',
        title: '同心环图布局',
        fields: [
          { kind: 'cfgRange', key: 'centerX', label: '圆心 X', min: 15, max: 85, step: 2, fallback: 50, suffix: '%' },
          { kind: 'cfgRange', key: 'centerY', label: '圆心 Y', min: 15, max: 85, step: 2, fallback: 52, suffix: '%' },
          { kind: 'cfgRange', key: 'innerRadius', label: '最内环半径', min: 8, max: 60, step: 2, fallback: 22, suffix: '%' },
          { kind: 'cfgRange', key: 'outerRadius', label: '最外环半径', min: 40, max: 94, step: 2, fallback: 84, suffix: '%' },
          { kind: 'cfgRange', key: 'ringMaxValue', label: '满环基准值', min: 10, max: 500, step: 10, fallback: 100 },
          { kind: 'cfgRange', key: 'ringLevelGap', label: '环间距', min: 0, max: 50, step: 2, fallback: 24, suffix: '%' },
          {
            kind: 'cfgSelect',
            key: 'ringSortType',
            label: '环排序',
            options: [
              { value: 'none', label: '按数据顺序' },
              { value: 'ascending', label: '由内向外升序' },
              { value: 'descending', label: '由内向外降序' },
            ],
          },
          { kind: 'cfgBoolean', key: 'pieClockwise', label: '顺时针绘制', fallback: true },
          { kind: 'cfgRange', key: 'startAngle', label: '起始角度', min: 0, max: 360, step: 5, fallback: 90, suffix: '°' },
          { kind: 'cfgRange', key: 'pieTotalAngle', label: '总跨度角', min: 90, max: 360, step: 15, fallback: 270, suffix: '°' },
          { kind: 'cfgBoolean', key: 'pieShowZero', label: '显示零值环', fallback: true },
          { kind: 'cfgText', key: 'ringCenterTitle', label: '中心汇总文案', placeholder: '如：综合能效' },
        ],
      })
      sections.push({
        id: 'chart-ring-style',
        title: '环轨与底环样式',
        fields: [
          { kind: 'cfgBoolean', key: 'ringRoundCap', label: '圆角端点', fallback: true },
          { kind: 'cfgBoolean', key: 'pieShowRing', label: '显示底环轨道', fallback: true },
          ...(showBgRing ? [{ kind: 'cfgColor' as const, key: 'pieRingBgColor' as const, label: '底环颜色', fallback: '#1e293b' }] : []),
          { kind: 'cfgColor', key: 'pieBorderColor', label: '环边框色', fallback: 'transparent' },
          { kind: 'cfgRange', key: 'pieBorderWidth', label: '环边框宽', min: 0, max: 6, step: 0.5, fallback: 0, suffix: 'px' },
        ],
      })
      sections.push({
        id: 'chart-ring-labels',
        title: '环名称与数值标签',
        fields: [
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示环名称', fallback: true },
          { kind: 'cfgBoolean', key: 'ringValueLabelVisible', label: '显示环数值', fallback: true },
          ...(showLbl || showValLbl
            ? [
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签颜色', fallback: '#cbd5e1' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 18, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else if (isPieLike) {
      const showOuterLbl = node.chartConfig?.showLabel !== false
      const showInnerLbl = Boolean(node.chartConfig?.pieInnerLabelVisible)
      const showBgRing = Boolean(node.chartConfig?.pieShowRing)
      sections.push({
        id: 'chart-pie-layout',
        title:
          t === 'chart-rose'
            ? '玫瑰图布局'
            : t === 'chart-pie3d'
              ? '三维饼图布局'
              : '饼图布局',
        fields: [
          { kind: 'cfgRange', key: 'centerX', label: '圆心 X', min: 15, max: 85, step: 2, fallback: 50, suffix: '%' },
          { kind: 'cfgRange', key: 'centerY', label: '圆心 Y', min: 15, max: 85, step: 2, fallback: 52, suffix: '%' },
          { kind: 'cfgRange', key: 'innerRadius', label: '内半径', min: 0, max: 80, step: 2, fallback: t === 'chart-rose' ? 22 : t === 'chart-pie3d' ? 18 : 0, suffix: '%' },
          { kind: 'cfgRange', key: 'outerRadius', label: '外半径', min: 25, max: 92, step: 2, fallback: 70, suffix: '%' },
          { kind: 'cfgBoolean', key: 'pieClockwise', label: '顺时针绘制', fallback: true },
          { kind: 'cfgRange', key: 'startAngle', label: '起始角度', min: 0, max: 360, step: 5, fallback: 90, suffix: '°' },
          { kind: 'cfgRange', key: 'pieTotalAngle', label: '总跨度角', min: 60, max: 360, step: 10, fallback: 360, suffix: '°' },
          { kind: 'cfgRange', key: 'pieMinAngle', label: '最小扇区角', min: 0, max: 24, step: 1, fallback: 0, suffix: '°' },
          { kind: 'cfgRange', key: 'padAngle', label: '扇区间隙角', min: 0, max: 15, step: 1, fallback: 0, suffix: '°' },
          { kind: 'cfgBoolean', key: 'pieShowZero', label: '显示零值项', fallback: true },
          ...(t === 'chart-rose'
            ? [
                {
                  kind: 'cfgSelect' as const,
                  key: 'roseType' as const,
                  label: '玫瑰模式',
                  options: [
                    { value: 'radius', label: '半径模式' },
                    { value: 'area', label: '面积模式' },
                  ],
                },
              ]
            : []),
          ...(t === 'chart-pie3d'
            ? [
                { kind: 'cfgRange' as const, key: 'pieDepth' as const, label: '3D 厚度', min: 2, max: 40, step: 1, fallback: 20, suffix: 'px' },
                { kind: 'cfgRange' as const, key: 'pie3dScale' as const, label: '透视压扁比', min: 0.35, max: 0.95, step: 0.05, fallback: 0.58 },
                { kind: 'cfgRange' as const, key: 'pie3dOffset' as const, label: '扇区偏移', min: 0, max: 24, step: 1, fallback: 0, suffix: 'px' },
                { kind: 'cfgBoolean' as const, key: 'pie3dBottomVisible' as const, label: '显示底面厚度层', fallback: true },
              ]
            : []),
        ],
      })
      sections.push({
        id: 'chart-pie-style',
        title: '扇区样式与底环',
        fields: [
          { kind: 'cfgColor', key: 'pieBorderColor', label: '扇区边框色', fallback: '#0f172a' },
          { kind: 'cfgRange', key: 'pieBorderWidth', label: '扇区边框宽', min: 0, max: 8, step: 0.5, fallback: 1.5, suffix: 'px' },
          { kind: 'cfgRange', key: 'pieBorderRadius', label: '扇区圆角', min: 0, max: 16, step: 1, fallback: t === 'chart-rose' ? 5 : 2, suffix: 'px' },
          ...(t !== 'chart-pie3d'
            ? [
                { kind: 'cfgBoolean' as const, key: 'pieShowRing' as const, label: '显示背景底环', fallback: false },
                ...(showBgRing ? [{ kind: 'cfgColor' as const, key: 'pieRingBgColor' as const, label: '底环背景色', fallback: '#1e293b' }] : []),
              ]
            : []),
        ],
      })
      sections.push({
        id: 'chart-pie-labels',
        title: '内外标签与引导线',
        fields: [
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示外部引导标签', fallback: true },
          ...(showOuterLbl
            ? [
                { kind: 'cfgText' as const, key: 'pieOuterLabelFormatter' as const, label: '外标签格式', placeholder: '{b} {d}%' },
                { kind: 'cfgBoolean' as const, key: 'pieAvoidLabelOverlap' as const, label: '防标签重叠', fallback: true },
                { kind: 'cfgRange' as const, key: 'labelLineLength' as const, label: '引导线长度', min: 4, max: 28, step: 2, fallback: 10, suffix: 'px' },
                { kind: 'cfgColor' as const, key: 'pieLabelLineColor' as const, label: '引导线颜色', fallback: '#94a3b8' },
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签文字色', fallback: '#cbd5e1' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 20, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
          { kind: 'cfgBoolean', key: 'pieInnerLabelVisible', label: '显示扇区内部标签', fallback: false },
          ...(showInnerLbl
            ? [
                { kind: 'cfgText' as const, key: 'pieInnerLabelFormatter' as const, label: '内标签格式', placeholder: '{d}%' },
                { kind: 'cfgColor' as const, key: 'pieInnerLabelColor' as const, label: '内标签颜色', fallback: '#f8fafc' },
              ]
            : []),
        ],
      })
    } else if (isRadar) {
      const showAxisName = node.chartConfig?.radarShowAxisName !== false
      const showSplitArea = node.chartConfig?.radarShowSplitArea !== false
      const showSym = node.chartConfig?.showSymbol !== false
      sections.push({
        id: 'chart-radar-cfg',
        title: '雷达图布局与网格',
        fields: [
          {
            kind: 'cfgSelect',
            key: 'radarShape',
            label: '雷达形状',
            options: [
              { value: 'polygon', label: '多边形' },
              { value: 'circle', label: '圆形' },
            ],
          },
          { kind: 'cfgRange', key: 'centerX', label: '圆心 X', min: 15, max: 85, step: 2, fallback: 50, suffix: '%' },
          { kind: 'cfgRange', key: 'centerY', label: '圆心 Y', min: 15, max: 85, step: 2, fallback: 52, suffix: '%' },
          { kind: 'cfgRange', key: 'outerRadius', label: '外半径', min: 30, max: 88, step: 2, fallback: 62, suffix: '%' },
          { kind: 'cfgRange', key: 'startAngle', label: '起始角度', min: 0, max: 360, step: 5, fallback: 90, suffix: '°' },
          { kind: 'cfgBoolean', key: 'radarClockwise', label: '顺时针方向', fallback: false },
          { kind: 'cfgRange', key: 'splitNumber', label: '分割圈数', min: 2, max: 10, step: 1, fallback: 4 },
          { kind: 'cfgColor', key: 'radarAxisLineColor', label: '径向轴线色', fallback: '#475569' },
          { kind: 'cfgColor', key: 'splitLineColor', label: '网格线颜色', fallback: '#38bdf8' },
          { kind: 'cfgBoolean', key: 'radarShowSplitArea', label: '显示交替底纹', fallback: true },
          ...(showSplitArea ? [{ kind: 'cfgColor' as const, key: 'radarSplitAreaColor' as const, label: '底纹主色', fallback: '#38bdf8' }] : []),
          { kind: 'cfgBoolean', key: 'radarShowAxisName', label: '显示维度名称', fallback: true },
          ...(showAxisName
            ? [
                { kind: 'cfgRange' as const, key: 'radarNameGap' as const, label: '名称间距', min: 2, max: 28, step: 1, fallback: 8, suffix: 'px' },
                { kind: 'cfgColor' as const, key: 'radarAxisNameColor' as const, label: '维度名颜色', fallback: '#cbd5e1' },
                { kind: 'cfgRange' as const, key: 'axisFontSize' as const, label: '维度名字号', min: 8, max: 18, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
      sections.push({
        id: 'chart-radar-series',
        title: '雷达系列样式',
        fields: [
          { kind: 'cfgRange', key: 'lineWidth', label: '线条宽度', min: 1, max: 6, step: 0.5, fallback: 2, suffix: 'px' },
          { kind: 'cfgRange', key: 'areaOpacity', label: '区域填充透明度', min: 0, max: 0.9, step: 0.05, fallback: 0.35 },
          { kind: 'cfgBoolean', key: 'showSymbol', label: '显示拐点标记', fallback: true },
          ...(showSym
            ? [
                {
                  kind: 'cfgSelect' as const,
                  key: 'symbolType' as const,
                  label: '拐点形状',
                  options: [
                    { value: 'circle', label: '圆形' },
                    { value: 'rect', label: '方形' },
                    { value: 'triangle', label: '三角形' },
                    { value: 'diamond', label: '菱形' },
                  ],
                },
                { kind: 'cfgRange' as const, key: 'symbolSize' as const, label: '拐点大小', min: 2, max: 14, step: 1, fallback: 5, suffix: 'px' },
              ]
            : []),
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示数值标签', fallback: false },
        ],
      })
    } else if (isScatterLike) {
      const showLbl = Boolean(node.chartConfig?.showLabel)
      sections.push({
        id: 'chart-scatter-cfg',
        title: t === 'chart-bubble' ? '气泡图配置' : '散点 / 点图配置',
        fields: [
          {
            kind: 'cfgSelect',
            key: 'symbolType',
            label: '标记形状',
            options: [
              { value: 'circle', label: '圆形' },
              { value: 'rect', label: '方形' },
              { value: 'triangle', label: '三角形' },
              { value: 'diamond', label: '菱形' },
            ],
          },
          ...(t === 'chart-bubble'
            ? [
                { kind: 'cfgRange' as const, key: 'bubbleMinSize' as const, label: '最小气泡直径', min: 4, max: 28, step: 2, fallback: 10, suffix: 'px' },
                { kind: 'cfgRange' as const, key: 'bubbleMaxSize' as const, label: '最大气泡直径', min: 20, max: 72, step: 2, fallback: 44, suffix: 'px' },
              ]
            : [{ kind: 'cfgRange' as const, key: 'symbolSize' as const, label: '标记大小', min: 4, max: 24, step: 1, fallback: t === 'chart-dot' ? 7 : 11, suffix: 'px' }]),
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示数值标签', fallback: false },
          ...(showLbl
            ? [
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签颜色', fallback: '#e2e8f0' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 18, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else if (isFunnel) {
      sections.push({
        id: 'chart-funnel-cfg',
        title: '漏斗图配置',
        fields: [
          {
            kind: 'cfgSelect',
            key: 'funnelSort',
            label: '排序方式',
            options: [
              { value: 'descending', label: '降序 (上大下小)' },
              { value: 'ascending', label: '升序 (上小下大)' },
              { value: 'none', label: '按数据顺序' },
            ],
          },
          {
            kind: 'cfgSelect',
            key: 'funnelAlign',
            label: '对齐方式',
            options: [
              { value: 'center', label: '居中' },
              { value: 'left', label: '左对齐' },
              { value: 'right', label: '右对齐' },
            ],
          },
          { kind: 'cfgRange', key: 'funnelGap', label: '块间距', min: 0, max: 14, step: 1, fallback: 2, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示标签', fallback: true },
        ],
      })
    } else if (isCandle) {
      sections.push({
        id: 'chart-candle-cfg',
        title: 'K 线图配置',
        fields: [
          { kind: 'cfgColor', key: 'upColor', label: '阳线颜色 (涨)', fallback: '#22c55e' },
          { kind: 'cfgColor', key: 'downColor', label: '阴线颜色 (跌)', fallback: '#ef4444' },
          { kind: 'cfgBoolean', key: 'candleShowMA', label: '显示均线 (MA5)', fallback: false },
        ],
      })
    } else if (isHeatmap) {
      sections.push({
        id: 'chart-heat-cfg',
        title: '矩阵热力图配置',
        fields: [
          { kind: 'cfgColor', key: 'lowColor', label: '低温色', fallback: '#1e3a8a' },
          { kind: 'cfgColor', key: 'highColor', label: '高温色', fallback: '#ef4444' },
          { kind: 'cfgBoolean', key: 'showLabel', label: '单元格显示数值', fallback: true },
        ],
      })
    } else if (isTreeOrSankey) {
      sections.push({
        id: 'chart-flow-cfg',
        title: t === 'chart-tree' ? '架构图配置' : '桑基图配置',
        fields: [
          {
            kind: 'cfgSelect',
            key: 'orient',
            label: '布局方向',
            options: [
              { value: 'LR', label: '从左到右' },
              { value: 'TB', label: '从上到下' },
              { value: 'RL', label: '从右到左' },
              { value: 'BT', label: '从下到上' },
            ],
          },
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示节点标签', fallback: true },
        ],
      })
    } else if (isSunburst) {
      sections.push({
        id: 'chart-sunburst-cfg',
        title: '旭日图配置',
        fields: [
          { kind: 'cfgRange', key: 'innerRadius', label: '内半径', min: 0, max: 50, step: 2, fallback: 16, suffix: '%' },
          { kind: 'cfgRange', key: 'outerRadius', label: '外半径', min: 40, max: 90, step: 2, fallback: 78, suffix: '%' },
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示标签', fallback: true },
        ],
      })
    } else if (t === 'chart-map') {
      const showLbl = node.chartConfig?.showLabel !== false
      const showLines = node.chartConfig?.mapShowLines !== false
      sections.push({
        id: 'chart-map-cfg',
        title: '地图配置',
        fields: [
          {
            kind: 'cfgSelect',
            key: 'mapRegion',
            label: '地图范围',
            options: [
              { value: 'china', label: '中国区域' },
              { value: 'world', label: '世界地图' },
              { value: 'park', label: '园区平面' },
            ],
          },
          { kind: 'cfgColor', key: 'lowColor', label: '节点低值色', fallback: '#fbbf24' },
          { kind: 'cfgColor', key: 'highColor', label: '连线/高亮色', fallback: '#38bdf8' },
          { kind: 'cfgRange', key: 'mapPointSize', label: '标点大小', min: 4, max: 22, step: 1, fallback: 11, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'mapShowLines', label: '显示枢纽飞线', fallback: true },
          ...(showLines
            ? [
                { kind: 'cfgColor' as const, key: 'mapBorderColor' as const, label: '飞线颜色', fallback: '#38bdf8' },
                { kind: 'cfgRange' as const, key: 'mapBorderWidth' as const, label: '飞线线宽', min: 0.5, max: 5, step: 0.5, fallback: 2, suffix: 'px' },
              ]
            : []),
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示区域名称', fallback: true },
          ...(showLbl
            ? [
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '名称颜色', fallback: '#e2e8f0' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '名称字号', min: 8, max: 18, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else if (t === 'chart-rank') {
      const showLbl = node.chartConfig?.showLabel !== false
      const showBg = node.chartConfig?.showBarBackground !== false
      sections.push({
        id: 'chart-rank-cfg',
        title: '排行图配置',
        fields: [
          { kind: 'cfgRange', key: 'rankTopN', label: '最大展示条数', min: 3, max: 15, step: 1, fallback: 6 },
          { kind: 'cfgRange', key: 'barWidth', label: '排行条高度', min: 6, max: 28, step: 1, fallback: 12, suffix: 'px' },
          { kind: 'cfgRange', key: 'barRadius', label: '条形圆角', min: 0, max: 14, step: 1, fallback: 6, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'rankIgnoreZero', label: '忽略零值项', fallback: false },
          { kind: 'cfgBoolean', key: 'rankShowIndex', label: '显示排名序号', fallback: true },
          { kind: 'cfgBoolean', key: 'showBarBackground', label: '显示轨道背景', fallback: true },
          ...(showBg ? [{ kind: 'cfgColor' as const, key: 'barBackgroundColor' as const, label: '轨道背景色', fallback: '#1e293b' }] : []),
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示右侧数值', fallback: true },
          ...(showLbl
            ? [
                { kind: 'cfgText' as const, key: 'rankUnit' as const, label: '数值单位后缀', placeholder: '如：kWh / 台' },
                { kind: 'wRange' as const, key: 'unitFontSize' as const, label: '单位字体大小', min: 8, max: 48, step: 1, fallback: 11, suffix: 'px' },
                { kind: 'cfgColor' as const, key: 'rankNumColor' as const, label: '数值颜色', fallback: '#f8fafc' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '数值字号', min: 8, max: 18, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else if (t === 'chart-circle-pack') {
      const showLbl = node.chartConfig?.showLabel !== false
      sections.push({
        id: 'chart-circle-pack-cfg',
        title: '圆堆积图配置',
        fields: [
          { kind: 'cfgRange', key: 'bubbleMinSize', label: '最小圆直径', min: 6, max: 30, step: 2, fallback: 18, suffix: 'px' },
          { kind: 'cfgRange', key: 'bubbleMaxSize', label: '最大圆直径', min: 24, max: 80, step: 2, fallback: 58, suffix: 'px' },
          { kind: 'cfgRange', key: 'circlePackGap', label: '圆间距', min: 0, max: 20, step: 1, fallback: 4, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'circlePackColorsByLevel', label: '按层级着色', fallback: false },
          { kind: 'cfgColor', key: 'circlePackBorderColor', label: '描边颜色', fallback: '#38bdf8' },
          { kind: 'cfgRange', key: 'circlePackBorderWidth', label: '描边宽度', min: 0, max: 6, step: 0.5, fallback: 1.5, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'showLabel', label: '圆内显示标签', fallback: true },
          ...(showLbl
            ? [
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签颜色', fallback: '#f8fafc' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 18, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else if (t === 'chart-boxplot') {
      sections.push({
        id: 'chart-boxplot-cfg',
        title: '箱线图配置',
        fields: [
          { kind: 'cfgColor', key: 'upColor', label: '箱体描边色', fallback: '#38bdf8' },
          { kind: 'cfgColor', key: 'downColor', label: '填充主色', fallback: '#38bdf8' },
          { kind: 'cfgRange', key: 'boxBorderWidth', label: '箱体线宽', min: 1, max: 5, step: 0.5, fallback: 2, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'boxShowOutliers', label: '显示异常离群点', fallback: false },
        ],
      })
    } else if (t === 'chart-butterfly') {
      const showLbl = Boolean(node.chartConfig?.showLabel)
      sections.push({
        id: 'chart-butterfly-cfg',
        title: '蝴蝶图配置',
        fields: [
          { kind: 'cfgText', key: 'butterflyRightTitle', label: '正向系列标题', placeholder: '用电' },
          { kind: 'cfgColor', key: 'upColor', label: '正向柱色', fallback: '#38bdf8' },
          { kind: 'cfgText', key: 'butterflyLeftTitle', label: '反向系列标题', placeholder: '发电' },
          { kind: 'cfgColor', key: 'downColor', label: '反向柱色', fallback: '#34d399' },
          { kind: 'cfgRange', key: 'barWidth', label: '条形宽度', min: 6, max: 32, step: 1, fallback: 14, suffix: 'px' },
          { kind: 'cfgRange', key: 'barRadius', label: '条形圆角', min: 0, max: 16, step: 1, fallback: 5, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'showBarBackground', label: '显示背景槽', fallback: false },
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示两侧数值', fallback: true },
          ...(showLbl
            ? [
                { kind: 'cfgColor' as const, key: 'labelColor' as const, label: '标签颜色', fallback: '#e2e8f0' },
                { kind: 'cfgRange' as const, key: 'labelFontSize' as const, label: '标签字号', min: 8, max: 18, step: 1, fallback: 10, suffix: 'px' },
              ]
            : []),
        ],
      })
    } else {
      sections.push({
        id: 'chart-extra-cfg',
        title: '高级样式配置',
        fields: [
          { kind: 'cfgBoolean', key: 'showLabel', label: '显示数据标签', fallback: true },
          { kind: 'boolean', key: 'chartShowGrid', label: '显示网格/辅助线' },
        ],
      })
    }

    // 对所有直角坐标系图表补充「绘图区内边距」（多横轴 xAxisList / 多纵轴 yAxisList 在下方独立动态面板中配置）
    const isCartesian =
      isLineLike ||
      isBarLike ||
      isScatterLike ||
      isCandle ||
      t === 'chart-boxplot' ||
      t === 'chart-butterfly' ||
      t === 'chart-rank'
    if (isCartesian) {
      sections.push({
        id: 'chart-padding',
        title: '绘图区内边距',
        fields: [
          { kind: 'cfgRange', key: 'gridPaddingTop', label: '上边距', min: 4, max: 64, step: 2, fallback: 14, suffix: 'px' },
          { kind: 'cfgRange', key: 'gridPaddingRight', label: '右边距', min: 4, max: 64, step: 2, fallback: 14, suffix: 'px' },
          { kind: 'cfgRange', key: 'gridPaddingBottom', label: '下边距', min: 4, max: 64, step: 2, fallback: 24, suffix: 'px' },
          { kind: 'cfgRange', key: 'gridPaddingLeft', label: '左边距', min: 8, max: 88, step: 2, fallback: 36, suffix: 'px' },
        ],
      })
    }

    return sections
  }

  // 1.5 优先命中专属组件属性配置（12 功能 + 14 动画 + 21 数据）
  const widgetSpecific = getWidgetCustomInspectorSections(node) ?? getWidgetInspectorSections(node)
  if (widgetSpecific) {
    return widgetSpecific
  }

  // 2. 连线与跨越线（CDP comp.base.edge / comp.base.edgeCross）
  if (t === 'edge' || t === 'cross-line') {
    sections.push({
      id: 'edge-line',
      title: '连线',
      fields: [
        { kind: 'range', key: 'strokeWidth', label: '宽度', min: 1, max: 40, step: 1, suffix: 'px' },
        { kind: 'color', key: 'stroke', label: '颜色', fallback: '#38bdf8' },
        {
          kind: 'select',
          key: 'borderPattern',
          label: '样式',
          options: [
            { value: 'solid', label: '实线' },
            { value: 'dashed', label: '虚线' },
            { value: 'dotted', label: '点线' },
          ],
        },
        { kind: 'number', key: 'edgeGap', label: '间距', min: 0, max: 100, step: 1 },
        { kind: 'boolean', key: 'dashEnabled', label: '启用虚线' },
        {
          kind: 'select',
          key: 'dashPattern',
          label: '虚线样式',
          options: [
            { value: 'solid', label: '实线' },
            { value: 'dashed', label: '虚线' },
            { value: 'dotted', label: '点线' },
          ],
        },
        { kind: 'number', key: 'dashWidth', label: '虚线宽度', min: 1, max: 20, step: 1 },
        { kind: 'color', key: 'dashColor', label: '虚线颜色', fallback: '#ffffff' },
        { kind: 'number', key: 'dashOffset', label: '虚线偏移', min: -100, max: 100, step: 1 },
        { kind: 'boolean', key: 'border3d', label: '立体' },
        { kind: 'color', key: 'border3dColor', label: '立体颜色', fallback: '#ffffff' },
        { kind: 'boolean', key: 'dash3d', label: '虚线立体' },
        { kind: 'color', key: 'dash3dColor', label: '虚线立体颜色', fallback: '#070A1C' },
        {
          kind: 'select',
          key: 'capStyle',
          label: '线帽样式',
          options: [
            { value: 'butt', label: '平直' },
            { value: 'round', label: '圆形' },
            { value: 'square', label: '方型' },
          ],
        },
        {
          kind: 'select',
          key: 'joinStyle',
          label: '交汇样式',
          options: [
            { value: 'bevel', label: '斜角' },
            { value: 'round', label: '圆角' },
            { value: 'miter', label: '尖角' },
          ],
        },
        { kind: 'range', key: 'edgeWidth', label: '边缘宽度', min: 0, max: 30, step: 1, suffix: 'px' },
        { kind: 'color', key: 'edgeColor', label: '边缘颜色', fallback: '#0b1220' },
        {
          kind: 'select',
          key: 'edgeStyle',
          label: '连线类型',
          options: [
            { value: 'default', label: '默认' },
            { value: 'points', label: '多点' },
            { value: 'boundary', label: '边缘' },
            { value: 'cross', label: '跨越线' },
            { value: 'flex2', label: '弯曲' },
            { value: 'ortho2', label: '正交' },
            { value: 'h.v2', label: '先水平后垂直' },
            { value: 'v.h2', label: '先垂直后水平' },
            { value: 'extend.north2', label: '上延伸' },
            { value: 'extend.south2', label: '下延伸' },
            { value: 'extend.west2', label: '左延伸' },
            { value: 'extend.east2', label: '右延伸' },
          ],
        },
        { kind: 'number', key: 'cornerRadius', label: '圆角半径', min: 0, max: 60, step: 1 },
        ...(node.edgeStyle === 'ortho2' || node.edgeStyle === 'ortho'
          ? [{ kind: 'number' as const, key: 'edgeOrtho' as const, label: '正交比例', min: 0, max: 1, step: 0.01 }]
          : []),
      ],
    })
    const endpointSection = (side: 'source' | 'target', title: string) => {
      const prefix = side === 'source' ? 'edgeSource' : 'edgeTarget'
      return {
        id: `edge-${side}`,
        title,
        fields: [
          { kind: 'number' as const, key: `${prefix}AnchorX` as keyof Node2D, label: '锚点 X', min: 0, max: 1, step: 0.01 },
          { kind: 'number' as const, key: `${prefix}AnchorY` as keyof Node2D, label: '锚点 Y', min: 0, max: 1, step: 0.01 },
          { kind: 'number' as const, key: `${prefix}OffsetX` as keyof Node2D, label: '偏移 X', step: 1 },
          { kind: 'number' as const, key: `${prefix}OffsetY` as keyof Node2D, label: '偏移 Y', step: 1 },
          { kind: 'boolean' as const, key: `${prefix}ArrowShow` as keyof Node2D, label: '箭头显示' },
          {
            kind: 'select' as const,
            key: `${prefix}ArrowStyle` as keyof Node2D,
            label: '箭头样式',
            options: EDGE_ARROW_STYLE_OPTIONS,
          },
          {
            kind: 'number' as const,
            key: `${prefix}ArrowScale` as keyof Node2D,
            label: '箭头缩放',
            min: 0.1,
            max: 10,
            step: 0.1,
          },
        ],
      }
    }
    sections.push(endpointSection('source', '端点(起始)'))
    sections.push(endpointSection('target', '端点(终止)'))
    sections.push({
      id: 'edge-flow',
      title: '流动',
      fields: FLOW_FIELDS,
    })
    return sections
  }

  // 2.05 不规则图形（CDP comp.base.irregular / irregularInspector）
  if (t === 'irregular') {
    sections.push({
      id: 'irregular-style',
      title: '样式',
      fields: [
        { kind: 'color', key: 'fill', label: '背景', fallback: '#9c9c9c' },
        { kind: 'range', key: 'clipPercentage', label: '裁切', min: 0, max: 1, step: 0.01 },
        {
          kind: 'select',
          key: 'clipDirection',
          label: '裁切方向',
          options: [
            { value: 'none', label: '无' },
            { value: 'left', label: '左侧' },
            { value: 'right', label: '右侧' },
            { value: 'top', label: '顶部' },
            { value: 'bottom', label: '底部' },
          ],
        },
      ],
    })
    sections.push({
      id: 'irregular-border',
      title: '边框',
      fields: [
        { kind: 'boolean', key: 'closePath', label: '闭合' },
        { kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#9c9c9c' },
        { kind: 'range', key: 'strokeWidth', label: '边框宽度', min: 0, max: 20, step: 1, suffix: 'px' },
        { kind: 'dashPattern', key: 'borderDashPattern', label: '边框样式' },
        {
          kind: 'select',
          key: 'capStyle',
          label: '线帽样式',
          options: [
            { value: 'butt', label: '平直' },
            { value: 'round', label: '圆形' },
            { value: 'square', label: '方型' },
          ],
        },
        {
          kind: 'select',
          key: 'joinStyle',
          label: '交汇样式',
          options: [
            { value: 'miter', label: '尖角' },
            { value: 'round', label: '圆角' },
            { value: 'bevel', label: '斜角' },
          ],
        },
      ],
    })
    sections.push({
      id: 'irregular-flow',
      title: '流动',
      fields: FLOW_FIELDS,
    })
    return sections
  }

  // 2. 基础图形（CDP shapeBackgroundRepeate + border：样式 / 边框）
  if (BASIC_SHAPE_TYPES.has(t)) {
    sections.push({
      id: 'shape-style',
      title: '样式',
      fields: [
        { kind: 'color', key: 'fill', label: '背景', fallback: '#ffffff' },
        { kind: 'range', key: 'clipPercentage', label: '裁切', min: 0, max: 1, step: 0.01 },
        {
          kind: 'select',
          key: 'clipDirection',
          label: '裁切方向',
          options: [
            { value: 'none', label: '无' },
            { value: 'left', label: '左' },
            { value: 'right', label: '右' },
            { value: 'top', label: '上' },
            { value: 'bottom', label: '下' },
          ],
        },
        ...(t === 'arc'
          ? [
              { kind: 'number' as const, key: 'startAngle' as const, label: '起始角度', min: -360, max: 360, step: 1 },
              { kind: 'number' as const, key: 'endAngle' as const, label: '结束角度', min: -360, max: 720, step: 1 },
            ]
          : []),
      ],
    })
    sections.push({
      id: 'shape-border',
      title: '边框',
      fields: [
        ...(t === 'circle' || t === 'ellipse'
          ? [{ kind: 'boolean' as const, key: 'shapeCircle' as const, label: '正圆' }]
          : []),
        ...(t === 'arc'
          ? [
              { kind: 'boolean' as const, key: 'arcCircle' as const, label: '正圆' },
              { kind: 'boolean' as const, key: 'closePath' as const, label: '闭合' },
            ]
          : []),
        { kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#38bdf8' },
        { kind: 'range', key: 'strokeWidth', label: '边框宽度', min: 0, max: 20, step: 1, suffix: 'px' },
        { kind: 'dashPattern', key: 'borderDashPattern', label: '边框样式' },
        ...(t === 'polygon' || t === 'n-star'
          ? [{ kind: 'number' as const, key: 'sides' as const, label: '边数', min: 3, max: 24, step: 1 }]
          : []),
        ...(t === 'n-star'
          ? [{ kind: 'number' as const, key: 'starRatio' as const, label: '内径比例', min: 0.1, max: 0.9, step: 0.01 }]
          : []),
        {
          kind: 'select',
          key: 'capStyle',
          label: '线帽样式',
          options: [
            { value: 'butt', label: '平直' },
            { value: 'round', label: '圆形' },
            { value: 'square', label: '方型' },
          ],
        },
        {
          kind: 'select',
          key: 'joinStyle',
          label: '交汇样式',
          options: [
            { value: 'miter', label: '尖角' },
            { value: 'round', label: '圆角' },
            { value: 'bevel', label: '斜角' },
          ],
        },
        ...(t === 'round-rect'
          ? [{ kind: 'number' as const, key: 'cornerRadius' as const, label: '半径', min: 0, max: 100, step: 1 }]
          : []),
      ],
    })
    return sections
  }

  // 2.1 母线（CDP comp.base.edgeBus：仅颜色设置）
  if (t === 'bus-line') {
    sections.push({
      id: 'bus-line-color',
      title: '母线',
      fields: [{ kind: 'color', key: 'stroke', label: '颜色', fallback: '#000000' }],
    })
    return sections
  }

  // 2.2 折线类基础组件（虚线连接 / 连线折线）
  if (SPECIAL_LINE_TYPES.has(t)) {
    sections.push({
      id: 'line-style',
      title: '线条',
      fields: [
        { kind: 'color', key: 'stroke', label: '颜色', fallback: '#38bdf8' },
        { kind: 'range', key: 'strokeWidth', label: '宽度', min: 1, max: 24, step: 1, suffix: 'px' },
        {
          kind: 'select',
          key: 'borderPattern',
          label: '样式',
          options: [
            { value: 'solid', label: '实线' },
            { value: 'dashed', label: '虚线' },
            { value: 'dotted', label: '点线' },
          ],
        },
        {
          kind: 'select',
          key: 'capStyle',
          label: '线帽样式',
          options: [
            { value: 'butt', label: '平直' },
            { value: 'round', label: '圆形' },
            { value: 'square', label: '方型' },
          ],
        },
        {
          kind: 'select',
          key: 'joinStyle',
          label: '交汇样式',
          options: [
            { value: 'miter', label: '尖角' },
            { value: 'round', label: '圆角' },
            { value: 'bevel', label: '斜角' },
          ],
        },
        ...(t === 'dash-line'
          ? [{ kind: 'boolean' as const, key: 'dashFlow' as const, label: '启用虚线流动' }]
          : []),
      ],
    })
    sections.push({
      id: 'line-dash',
      title: '虚线',
      fields: [
        { kind: 'boolean', key: 'dashEnabled', label: '虚线' },
        {
          kind: 'select',
          key: 'dashPattern',
          label: '虚线样式',
          options: [
            { value: 'solid', label: '实线' },
            { value: 'dashed', label: '虚线' },
            { value: 'dotted', label: '点线' },
          ],
        },
        { kind: 'number', key: 'dashWidth', label: '宽度', min: 0, max: 20, step: 1 },
        { kind: 'color', key: 'dashColor', label: '颜色', fallback: '#ffffff' },
        { kind: 'boolean', key: 'dash3d', label: '立体' },
        { kind: 'color', key: 'dash3dColor', label: '立体颜色', fallback: '#ffffff' },
        { kind: 'number', key: 'dashOffset', label: '虚线偏移', min: -100, max: 100, step: 1 },
      ],
    })
    return sections
  }

  // 2. 管线与拓扑连线
  if (PIPE_LINE_TYPES.has(t)) {
    if (t === 'pipe2d') {
      sections.push({
        id: 'pipe2d-line',
        title: '管线',
        fields: [
          { kind: 'range', key: 'strokeWidth', label: '宽度', min: 1, max: 40, step: 1, suffix: 'px' },
          { kind: 'boolean', key: 'borderWidthAbsolute', label: '绝对宽度' },
          { kind: 'color', key: 'stroke', label: '颜色', fallback: '#38bdf8' },
          {
            kind: 'select',
            key: 'borderPattern',
            label: '边框样式',
            options: [
              { value: 'solid', label: '实线' },
              { value: 'dashed', label: '虚线' },
              { value: 'dotted', label: '点线' },
            ],
          },
          { kind: 'boolean', key: 'border3d', label: '立体' },
          { kind: 'color', key: 'border3dColor', label: '立体颜色', fallback: '#ffffff' },
          {
            kind: 'select',
            key: 'capStyle',
            label: '线帽样式',
            options: [
              { value: 'butt', label: '平直' },
              { value: 'round', label: '圆形' },
              { value: 'square', label: '方型' },
            ],
          },
          {
            kind: 'select',
            key: 'joinStyle',
            label: '交汇样式',
            options: [
              { value: 'bevel', label: '斜角' },
              { value: 'round', label: '圆角' },
              { value: 'miter', label: '尖角' },
            ],
          },
          { kind: 'boolean', key: 'dashEnabled', label: '启用虚线' },
          {
            kind: 'select',
            key: 'dashPattern',
            label: '虚线样式',
            options: [
              { value: 'solid', label: '实线' },
              { value: 'dashed', label: '虚线' },
              { value: 'dotted', label: '点线' },
            ],
          },
          { kind: 'number', key: 'dashWidth', label: '宽度', min: 1, max: 20, step: 1 },
          { kind: 'color', key: 'dashColor', label: '颜色', fallback: '#ffffff' },
          { kind: 'boolean', key: 'dash3d', label: '立体' },
          { kind: 'color', key: 'dash3dColor', label: '立体颜色', fallback: '#ffffff' },
          { kind: 'number', key: 'dashOffset', label: '虚线偏移', min: -100, max: 100, step: 1 },
          { kind: 'range', key: 'edgeWidth', label: '边缘宽度', min: 0, max: 30, step: 1, suffix: 'px' },
          { kind: 'color', key: 'edgeColor', label: '边缘颜色', fallback: '#0b1220' },
        ],
      })
      sections.push({
        id: 'pipe2d-flow',
        title: '流动',
        fields: FLOW_FIELDS,
      })
      return sections
    }
    sections.push({
      id: 'line-style',
      title: '管线与连线外观',
      fields: [
        { kind: 'color', key: 'stroke', label: '线条颜色', fallback: '#38bdf8' },
        { kind: 'range', key: 'strokeWidth', label: '线条粗细', min: 1, max: 16, step: 1, suffix: 'px' },
        ...(t === 'dash-line' || t === 'edge2d'
          ? [{ kind: 'boolean' as const, key: 'dashFlow' as const, label: '启用虚线流动' }]
          : []),
        ...(t === 'edge2d'
          ? [
              {
                kind: 'select' as const,
                key: 'edgeStyle' as const,
                label: '连线走向',
                options: [
                  { value: 'straight', label: '直线连接' },
                  { value: 'ortho', label: '正交折线' },
                ],
              },
            ]
          : []),
      ],
    })
    return sections
  }

  // 3. 进度条（统一支持线型 / 环形 / 仪表盘缺口，1:1 对标 CDP progress 完整属性）
  if (t === 'progress' || t === 'ring-progress') {
    const effectiveType = node.chartConfig?.progressType ?? (t === 'ring-progress' ? 'dashboard' : 'line')
    const isLine = effectiveType === 'line'
    const isRing = effectiveType === 'circle'
    const isValueMode = (node.chartConfig?.progressValueMode ?? 'percent') === 'value'
    sections.push({
      id: 'progress-base',
      title: '基础与数值',
      badge: isLine ? '线型进度' : isRing ? '环形进度' : '仪表盘进度',
      fields: [
        {
          kind: 'cfgSelect',
          key: 'progressType',
          label: '进度条类型',
          options: [
            { value: 'line', label: '线型' },
            { value: 'circle', label: '环形' },
            { value: 'dashboard', label: '仪表盘缺口' },
          ],
        },
        {
          kind: 'cfgSelect',
          key: 'progressValueMode',
          label: '数值模式',
          options: [
            { value: 'percent', label: '百分比模式' },
            { value: 'value', label: '值模式' },
          ],
        },
        ...(isValueMode
          ? [
              { kind: 'number' as const, key: 'value' as const, label: '值', step: 1 },
              { kind: 'cfgRange' as const, key: 'successValue' as const, label: '成功值', min: 0, max: Math.max(1, node.maxValue ?? 100), step: 1, fallback: 0 },
              { kind: 'number' as const, key: 'maxValue' as const, label: '最大值', min: 1, step: 1 },
            ]
          : [
              { kind: 'range' as const, key: 'value' as const, label: '百分比', min: 0, max: 100, step: 1, suffix: '%' },
              { kind: 'cfgRange' as const, key: 'successValue' as const, label: '成功百分比', min: 0, max: 100, step: 1, fallback: 0, suffix: '%' },
            ]),
        { kind: 'cfgBoolean', key: 'roundLinecap', label: '两端圆角', fallback: true },
        { kind: 'text', key: 'text', label: '指标名称', placeholder: '可选标题' },
      ],
    })

    if (isLine) {
      sections.push({
        id: 'progress-line-type',
        title: '线型样式',
        fields: [
          { kind: 'cfgBoolean', key: 'progressVertical', label: '垂直方向', fallback: false },
          {
            kind: 'cfgSelect',
            key: 'progressEndShape',
            label: '末端形状',
            options: [
              { value: 'default', label: '默认（圆角/平口）' },
              { value: 'shear', label: '斜切' },
              { value: 'diamond', label: '菱形箭头' },
            ],
          },
          { kind: 'cfgRange', key: 'progressEndShapeWidth', label: '末端形状宽度', min: 2, max: 32, step: 1, fallback: 10, suffix: 'px' },
          { kind: 'cfgRange', key: 'progressGapToBack', label: '距背景轨内边距', min: 0, max: 10, step: 1, fallback: 0, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'progressStripe', label: '开启条纹分段', fallback: false },
          { kind: 'cfgRange', key: 'progressStripeWidth', label: '条纹宽度', min: 2, max: 24, step: 1, fallback: 8, suffix: 'px' },
          { kind: 'cfgRange', key: 'progressStripeGap', label: '条纹间距', min: 1, max: 20, step: 1, fallback: 4, suffix: 'px' },
          { kind: 'cfgBoolean', key: 'progressStripeBack', label: '背景轨同步条纹', fallback: false },
        ],
      })
    } else if (isRing) {
      sections.push({
        id: 'progress-ring-type',
        title: '环形样式',
        fields: [
          { kind: 'cfgRange', key: 'ringRadius', label: '圆环半径', min: 40, max: 96, step: 2, fallback: 84, suffix: '%' },
          { kind: 'cfgRange', key: 'startAngle', label: '起始角度', min: -180, max: 180, step: 5, fallback: -90, suffix: '°' },
          { kind: 'cfgBoolean', key: 'ringClockwise', label: '顺时针方向', fallback: true },
          { kind: 'cfgBoolean', key: 'progressStripe', label: '开启放射条纹', fallback: false },
          { kind: 'cfgRange', key: 'progressStripeWidth', label: '条纹宽度', min: 2, max: 20, step: 1, fallback: 6, suffix: 'px' },
          { kind: 'cfgRange', key: 'stripeGapAngle', label: '条纹间隔角', min: 2, max: 24, step: 1, fallback: 6, suffix: '°' },
          { kind: 'cfgBoolean', key: 'progressStripeBack', label: '背景轨同步条纹', fallback: false },
        ],
      })
    } else {
      sections.push({
        id: 'progress-dashboard-type',
        title: '仪表盘样式',
        fields: [
          { kind: 'cfgRange', key: 'ringRadius', label: '圆环半径', min: 40, max: 96, step: 2, fallback: 84, suffix: '%' },
          { kind: 'cfgRange', key: 'dashboardOpenAngle', label: '缺口角度', min: 20, max: 240, step: 5, fallback: 90, suffix: '°' },
          {
            kind: 'cfgSelect',
            key: 'dashboardOpenDirection',
            label: '缺口方向',
            options: [
              { value: 'bottom', label: '下方' },
              { value: 'top', label: '上方' },
              { value: 'left', label: '左侧' },
              { value: 'right', label: '右侧' },
            ],
          },
          { kind: 'cfgBoolean', key: 'progressStripe', label: '开启放射条纹', fallback: false },
          { kind: 'cfgRange', key: 'progressStripeWidth', label: '条纹宽度', min: 2, max: 20, step: 1, fallback: 6, suffix: 'px' },
          { kind: 'cfgRange', key: 'stripeGapAngle', label: '条纹间隔角', min: 2, max: 24, step: 1, fallback: 6, suffix: '°' },
          { kind: 'cfgBoolean', key: 'progressStripeBack', label: '背景轨同步条纹', fallback: false },
        ],
      })
    }

    sections.push({
      id: 'progress-tracks',
      title: '背景线与进度线',
      fields: [
        { kind: 'cfgRange', key: 'backLineWidth', label: '背景轨粗细', min: 4, max: 36, step: 1, fallback: isLine ? 12 : 10, suffix: 'px' },
        { kind: 'cfgColor', key: 'gaugeTrackColor', label: '背景轨颜色', fallback: '#334155' },
        ...(isLine
          ? [{ kind: 'cfgRange' as const, key: 'backLineCornerRadius' as const, label: '背景轨圆角', min: 0, max: 20, step: 1, fallback: 6, suffix: 'px' }]
          : []),
        { kind: 'cfgRange', key: isLine ? 'barWidth' : 'lineWidth', label: '进度线粗细', min: 4, max: 36, step: 1, fallback: isLine ? 12 : 10, suffix: 'px' },
        { kind: 'color', key: 'stroke', label: '进度主色', fallback: '#38bdf8' },
        ...(isLine
          ? [{ kind: 'cfgRange' as const, key: 'barRadius' as const, label: '进度线圆角', min: 0, max: 20, step: 1, fallback: 6, suffix: 'px' }]
          : []),
        { kind: 'cfgColor', key: 'successColor', label: '已完成分段色', fallback: '#22c55e' },
        { kind: 'color', key: 'fill', label: '外框底板色', fallback: '#0f172a' },
      ],
    })

    sections.push({
      id: 'progress-label',
      title: '标签样式',
      fields: [
        { kind: 'cfgBoolean', key: isLine ? 'showLabel' : 'showValueLabel', label: '显示标签', fallback: true },
        ...(isLine
          ? [
              {
                kind: 'cfgSelect' as const,
                key: 'progressLabelPos' as const,
                label: '标签位置',
                options: [
                  { value: 'right', label: '右侧' },
                  { value: 'left', label: '左侧' },
                  { value: 'top', label: '顶部' },
                  { value: 'bottom', label: '底部' },
                  { value: 'inside', label: '进度条内部' },
                ],
              },
            ]
          : []),
        { kind: 'cfgText', key: 'valueFormatter', label: '格式化模板', placeholder: '{a}%' },
        { kind: 'cfgColor', key: 'labelColor', label: '标签文字色', fallback: '#e2e8f0' },
        { kind: 'cfgRange', key: 'labelFontSize', label: '标签字号', min: 8, max: 24, step: 1, fallback: isLine ? 12 : 16, suffix: 'px' },
      ],
    })

    return sections
  }

  // 3.4 水波图（1:1 对标 CDP liquid 完整 4 组属性）
  if (t === 'liquid') {
    sections.push({
      id: 'liquid-base',
      title: '基础与数值',
      badge: '水波图',
      fields: [
        { kind: 'range', key: 'value', label: '当前数值', min: node.minValue ?? 0, max: node.maxValue ?? 100, step: 1 },
        { kind: 'number', key: 'minValue', label: '最小值', step: 1 },
        { kind: 'number', key: 'maxValue', label: '最大值', step: 1 },
        {
          kind: 'cfgSelect',
          key: 'liquidShape',
          label: '裁剪形状',
          options: [
            { value: 'circle', label: '圆形' },
            { value: 'rect', label: '矩形' },
            { value: 'roundRect', label: '圆角矩形' },
            { value: 'diamond', label: '菱形' },
          ],
        },
        { kind: 'cfgColor', key: 'liquidBgColor', label: '容器内部背景', fallback: '#0c4a6e' },
        { kind: 'cfgBoolean', key: 'liquidReverse', label: '波浪反向流动', fallback: false },
        { kind: 'text', key: 'text', label: '指标名称', placeholder: '可选标题' },
        { kind: 'color', key: 'fill', label: '外框底板色', fallback: '#0f172a' },
      ],
    })
    sections.push({
      id: 'liquid-border',
      title: '边框样式',
      fields: [
        { kind: 'cfgBoolean', key: 'showLiquidBorder', label: '显示边框', fallback: true },
        { kind: 'cfgRange', key: 'liquidBorderWidth', label: '边框宽度', min: 1, max: 10, step: 1, fallback: 2, suffix: 'px' },
        { kind: 'cfgColor', key: 'liquidBorderColor', label: '边框颜色', fallback: '#38bdf8' },
      ],
    })
    sections.push({
      id: 'liquid-label',
      title: '标签样式',
      fields: [
        { kind: 'cfgBoolean', key: 'showValueLabel', label: '显示数值标签', fallback: true },
        { kind: 'cfgRange', key: 'liquidPrecision', label: '小数位数', min: 0, max: 4, step: 1, fallback: 0 },
        { kind: 'cfgText', key: 'valueFormatter', label: '格式化模板', placeholder: '{b}%（{a}原值 {b}百分比）' },
        { kind: 'cfgColor', key: 'labelColor', label: '文字颜色', fallback: '#f8fafc' },
        { kind: 'cfgRange', key: 'labelFontSize', label: '文字字号', min: 10, max: 36, step: 1, fallback: 18, suffix: 'px' },
      ],
    })
    return sections
  }

  // 3.5 仪表图（1:1 对标 CDP ht.drawing.gauge 完整属性集）
  if (t === 'gauge') {
    const showReadout = node.chartConfig?.gaugeShowReadout !== false
    const showValLine = node.chartConfig?.gaugeValueLineVisible !== false
    const showPointer = node.chartConfig?.gaugeShowPointer !== false

    sections.push({
      id: 'gauge-base',
      title: '基础与数值',
      badge: '仪表图',
      fields: [
        { kind: 'range', key: 'value', label: '当前数值', min: node.minValue ?? 0, max: node.maxValue ?? 100, step: 1, suffix: node.unit ?? '%' },
        { kind: 'number', key: 'minValue', label: '最小值', step: 1 },
        { kind: 'number', key: 'maxValue', label: '最大值', step: 1 },
        { kind: 'cfgRange', key: 'startAngle', label: '起始角度', min: -360, max: 360, step: 5, fallback: 150, suffix: '°' },
        { kind: 'cfgRange', key: 'endAngle', label: '结束角度', min: -360, max: 720, step: 5, fallback: 390, suffix: '°' },
        { kind: 'cfgBoolean', key: 'gaugeClockwise', label: '顺时针方向', fallback: true },
        { kind: 'cfgBoolean', key: 'gaugeShowReadout', label: '显示底部读数', fallback: true },
        ...(showReadout
          ? [
              { kind: 'text' as const, key: 'unit' as const, label: '单位符号', placeholder: '% / kW / ℃' },
              { kind: 'wRange' as const, key: 'unitFontSize' as const, label: '单位字体大小', min: 8, max: 64, step: 1, fallback: 13, suffix: 'px' },
              { kind: 'text' as const, key: 'text' as const, label: '指标名称', placeholder: '可选标题' },
            ]
          : []),
        { kind: 'color', key: 'fill', label: '外框底板色', fallback: '#0f172a' },
      ],
    })
    sections.push({
      id: 'gauge-value-line',
      title: '数值进度弧',
      fields: [
        { kind: 'cfgBoolean', key: 'gaugeValueLineVisible', label: '显示数值进度弧', fallback: true },
        ...(showValLine
          ? [
              { kind: 'cfgRange' as const, key: 'gaugeValueLineRadius' as const, label: '进度弧半径', min: 30, max: 100, step: 2, fallback: 100, suffix: '%' },
              { kind: 'cfgRange' as const, key: 'gaugeValueLineWidth' as const, label: '进度弧粗细', min: 2, max: 24, step: 1, fallback: 10, suffix: 'px' },
              {
                kind: 'cfgSelect' as const,
                key: 'gaugeValueLineCap' as const,
                label: '端点样式',
                options: [
                  { value: 'round', label: '圆头' },
                  { value: 'butt', label: '平头' },
                  { value: 'square', label: '方头' },
                ],
              },
              { kind: 'cfgColor' as const, key: 'gaugeValueLineColor' as const, label: '进度弧颜色', fallback: node.stroke || '#38bdf8' },
              { kind: 'cfgBoolean' as const, key: 'gaugeFitValueColor' as const, label: '颜色跟随分段区间', fallback: false },
            ]
          : []),
      ],
    })
    sections.push({
      id: 'gauge-pointer',
      title: '指针配置',
      fields: [
        { kind: 'cfgBoolean', key: 'gaugeShowPointer', label: '显示指针', fallback: true },
        ...(showPointer
          ? [
              {
                kind: 'cfgSelect' as const,
                key: 'gaugePointerStyle' as const,
                label: '指针样式',
                options: [
                  { value: 'taper', label: '锥形指针' },
                  { value: 'needle', label: '细长指针' },
                  { value: 'triangle', label: '外圈三角游标' },
                  { value: 'arrow', label: '箭头指针' },
                ],
              },
              { kind: 'cfgRange' as const, key: 'gaugePointerLength' as const, label: '指针长度', min: 10, max: 100, step: 2, fallback: 68, suffix: '%' },
              { kind: 'cfgRange' as const, key: 'gaugePointerWidth' as const, label: '指针宽度', min: 2, max: 20, step: 1, fallback: 4, suffix: 'px' },
              { kind: 'cfgRange' as const, key: 'gaugePointerOffsetX' as const, label: '径向偏移 X', min: -100, max: 100, step: 2, fallback: 0, suffix: '%' },
              { kind: 'cfgRange' as const, key: 'gaugePointerOffsetY' as const, label: '切向偏移 Y', min: -40, max: 40, step: 1, fallback: 0, suffix: 'px' },
              { kind: 'cfgColor' as const, key: 'gaugePointerColor' as const, label: '指针颜色', fallback: '#f8fafc' },
            ]
          : []),
      ],
    })
    return sections
  }

  // 4. 文本 / 数字牌 / 翻牌器 / 时钟
  if (TEXT_TYPES.has(t)) {
    sections.push({
      id: 'typography-style',
      title: '字体与排版外观',
      badge: '文本组件',
      fields: [
        { kind: 'text', key: 'text', label: '显示内容', placeholder: '输入文案或数值' },
        ...(t === 'count-card' || t === 'flop'
          ? [
              { kind: 'text' as const, key: 'unit' as const, label: '数值单位', placeholder: 'kWh / 台 / %' },
              { kind: 'wRange' as const, key: 'unitFontSize' as const, label: '单位字体大小', min: 8, max: 64, step: 1, fallback: 14, suffix: 'px' },
            ]
          : []),
        { kind: 'range', key: 'fontSize', label: '字号大小', min: 10, max: 64, step: 1, suffix: 'px' },
        {
          kind: 'select',
          key: 'fontFamily',
          label: '字体',
          options: [
            { value: '', label: '默认字体' },
            { value: 'Microsoft YaHei', label: '微软雅黑' },
            { value: 'SimHei', label: '黑体' },
            { value: 'SimSun', label: '宋体' },
            { value: 'KaiTi', label: '楷体' },
            { value: 'PingFang SC', label: '苹方' },
            { value: 'Noto Sans SC', label: '思源黑体' },
            { value: 'Arial', label: 'Arial' },
            { value: 'Times New Roman', label: 'Times New Roman' },
            { value: 'Courier New', label: 'Courier New' },
          ],
        },
        {
          kind: 'select',
          key: 'fontWeight',
          label: '字重',
          options: [
            { value: 'normal', label: '常规' },
            { value: 'bold', label: '加粗' },
          ],
        },
        {
          kind: 'select',
          key: 'fontStyle',
          label: '字形',
          options: [
            { value: 'normal', label: '常规' },
            { value: 'italic', label: '倾斜' },
          ],
        },
        {
          kind: 'select',
          key: 'textAlign',
          label: '水平对齐',
          options: [
            { value: 'left', label: '左对齐' },
            { value: 'center', label: '水平居中' },
            { value: 'right', label: '右对齐' },
          ],
        },
        {
          kind: 'select',
          key: 'verticalAlign',
          label: '垂直对齐',
          options: [
            { value: 'top', label: '顶部对齐' },
            { value: 'middle', label: '垂直居中' },
            { value: 'bottom', label: '底部对齐' },
          ],
        },
        { kind: 'color', key: 'textColor', label: '文字颜色', fallback: '#e2e8f0' },
        { kind: 'color', key: 'fill', label: '背景色', fallback: '#0f172a' },
        { kind: 'color', key: 'stroke', label: '边框色', fallback: '#38bdf8' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 24, step: 1, suffix: 'px' },
      ],
    })
    return sections
  }

  // 5. 表格 / 树 / 列表 / 分页
  if (TABLE_TYPES.has(t)) {
    sections.push({
      id: 'table-style',
      title: '表格与列表外观',
      badge: '数据展示',
      fields: [
        { kind: 'text', key: 'text', label: '标题', placeholder: '实时告警明细' },
        ...(t === 'table' || t === 'tree-table'
          ? [
              { kind: 'tags' as const, key: 'tableColumns' as const, label: '列标题（逗号分隔）', placeholder: '设备,状态,温度,负载' },
              { kind: 'color' as const, key: 'tableHeaderColor' as const, label: '表头背景色', fallback: '#1e293b' },
            ]
          : []),
        { kind: 'color', key: 'fill', label: '表体背景色', fallback: '#0f172a' },
        { kind: 'color', key: 'stroke', label: '边框 / 强调色', fallback: '#38bdf8' },
        { kind: 'range', key: 'fontSize', label: '字号', min: 10, max: 24, step: 1, suffix: 'px' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 20, step: 1, suffix: 'px' },
      ],
    })
    return sections
  }

  // 6. 按钮 / 开关 / 热区
  if (BUTTON_TYPES.has(t)) {
    sections.push({
      id: 'button-style',
      title: '交互控件外观',
      badge: '控制组件',
      fields: [
        { kind: 'text', key: 'text', label: '按钮文案', placeholder: '点击执行' },
        { kind: 'color', key: 'fill', label: '常态背景色', fallback: '#0284c7' },
        { kind: 'color', key: 'stroke', label: '边框 / 图标色', fallback: '#38bdf8' },
        { kind: 'color', key: 'hoverColor', label: '悬浮态高亮色', fallback: '#38bdf8' },
        { kind: 'range', key: 'fontSize', label: '字号', min: 10, max: 28, step: 1, suffix: 'px' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 28, step: 1, suffix: 'px' },
        ...(t === 'switch' || t === 'toggle-button'
          ? [{ kind: 'boolean' as const, key: 'checked' as const, label: '默认开启 / 激活' }]
          : []),
        { kind: 'boolean', key: 'disabled', label: '禁用态' },
        ...(OPTION_INPUT_TYPES.has(t)
          ? [{ kind: 'tags' as const, key: 'options' as const, label: '按钮项（逗号分隔）', placeholder: '自动,手动,停止' }]
          : []),
      ],
    })
    return sections
  }

  // 7. 滑块与评分
  if (SLIDER_TYPES.has(t)) {
    sections.push({
      id: 'slider-style',
      title: '滑块 / 评分外观',
      badge: '数值调节',
      fields: [
        { kind: 'text', key: 'text', label: '标签文案', placeholder: '目标设定' },
        { kind: 'range', key: 'value', label: '当前值', min: node.minValue ?? 0, max: node.maxValue ?? (t === 'rate' ? 5 : 100), step: 1 },
        { kind: 'number', key: 'minValue', label: '最小值', step: 1 },
        { kind: 'number', key: 'maxValue', label: '最大值', step: 1 },
        { kind: 'color', key: 'stroke', label: '激活滑轨色', fallback: '#38bdf8' },
        { kind: 'color', key: 'fill', label: '底板背景色', fallback: '#0f172a' },
        { kind: 'boolean', key: 'disabled', label: '禁用态' },
      ],
    })
    return sections
  }

  // 8. 表单输入与选择类组件
  if (INPUT_TYPES.has(t) || OPTION_INPUT_TYPES.has(t)) {
    sections.push({
      id: 'form-style',
      title: '表单与输入外观',
      badge: '表单组件',
      fields: [
        { kind: 'text', key: 'text', label: '标签 / 默认值', placeholder: '字段标题或默认内容' },
        { kind: 'text', key: 'placeholder', label: '占位提示', placeholder: '请输入…' },
        ...(OPTION_INPUT_TYPES.has(t)
          ? [{ kind: 'tags' as const, key: 'options' as const, label: '可选项（逗号分隔）', placeholder: '选项A,选项B,选项C' }]
          : []),
        { kind: 'color', key: 'fill', label: '输入框背景', fallback: '#0f172a' },
        { kind: 'color', key: 'stroke', label: '边框 / 聚焦色', fallback: '#38bdf8' },
        { kind: 'range', key: 'fontSize', label: '字号', min: 10, max: 24, step: 1, suffix: 'px' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 20, step: 1, suffix: 'px' },
        { kind: 'boolean', key: 'disabled', label: '禁用态' },
      ],
    })
    return sections
  }

  // 9. 媒体与嵌入视图
  if (MEDIA_TYPES.has(t)) {
    sections.push({
      id: 'media-style',
      title: '媒体与嵌入配置',
      badge: '功能媒体',
      fields: [
        { kind: 'text', key: 'text', label: '标题说明', placeholder: '监控画面 / 网页名称' },
        {
          kind: 'text',
          key: 'mediaUrl',
          label: t === 'iframe2d' || t === 'embed-view' ? '内嵌网页 URL' : '音视频流地址',
          placeholder: 'https://...',
        },
        { kind: 'color', key: 'fill', label: '底板色', fallback: '#0f172a' },
        { kind: 'color', key: 'stroke', label: '边框色', fallback: '#38bdf8' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 20, step: 1, suffix: 'px' },
      ],
    })
    return sections
  }

  // 10. 图片与图标组件（对标 CDP：图片与图标不含圆角设置）
  if (t === 'image' || t === 'image-card' || t === 'symbol' || t === 'icon-svg') {
    sections.push({
      id: 'media-icon-style',
      title: t === 'symbol' ? '工业矢量图标' : t === 'icon-svg' ? 'SVG 矢量图元' : '图片外观',
      badge: '图标 / 图片',
      fields: [
        ...(t === 'symbol' ? [{ kind: 'select' as const, key: 'symbolId' as const, label: '图标类型', options: SYMBOL_OPTIONS }] : []),
        ...(t === 'image' || t === 'image-card' ? [{ kind: 'imageUpload' as const, key: 'imageUrl' as const, label: '图片地址 / 上传' }] : []),
        { kind: 'text', key: 'text', label: '底部标注', placeholder: '可选文字标签' },
        { kind: 'color', key: 'stroke', label: '主色 / 描边色', fallback: '#38bdf8' },
        { kind: 'color', key: 'fill', label: '填充 / 底板色', fallback: '#0f172a' },
      ],
    })
    return sections
  }

  // 11. 动画特效组件
  if (t === 'border-flow' || t.startsWith('anim-')) {
    sections.push({
      id: 'anim-widget-style',
      title: '动画特效外观',
      badge: '动画组件',
      fields: [
        { kind: 'text', key: 'text', label: t === 'anim-marquee' ? '跑马灯滚动文案' : '特效标签', placeholder: '输入显示文案' },
        { kind: 'range', key: 'animSpeed', label: '动画速率倍率', min: 0.2, max: 4, step: 0.2, suffix: 'x' },
        { kind: 'color', key: 'stroke', label: '特效主色', fallback: '#38bdf8' },
        { kind: 'color', key: 'fill', label: '底板背景色', fallback: '#0f172a' },
        { kind: 'range', key: 'cornerRadius', label: '圆角', min: 0, max: 24, step: 1, suffix: 'px' },
      ],
    })
    return sections
  }

  // 12. 通用几何与预制监控面板/容器兜底
  sections.push({
    id: 'general-style',
    title: t.startsWith('panel') ? '监控面板外观' : '图形与外观样式',
    ...(t.startsWith('panel') ? { badge: '预制面板' } : {}),
    fields: [
      { kind: 'text', key: 'text', label: '显示文本 / 标题', placeholder: '输入显示文本' },
      { kind: 'color', key: 'fill', label: '填充色', fallback: '#1e293b' },
      { kind: 'color', key: 'stroke', label: '描边 / 主色', fallback: '#38bdf8' },
      { kind: 'range', key: 'strokeWidth', label: '描边宽度', min: 0, max: 12, step: 1, suffix: 'px' },
      { kind: 'range', key: 'cornerRadius', label: '圆角半径', min: 0, max: 32, step: 1, suffix: 'px' },
      ...(POLYGON_TYPES.has(t) ? [{ kind: 'range' as const, key: 'sides' as const, label: '边数 / 角数', min: 3, max: 12, step: 1 }] : []),
    ],
  })

  return sections
}

function DashPatternControl({
  label,
  value,
  onChange,
}: {
  label: string
  value?: number[]
  onChange: (next?: number[]) => void
}) {
  const presets = ['', '16,16', '32,32', '3,3']
  const [draft, setDraft] = useState<string | null>(null)
  const joined = (value ?? []).join(',')
  const selected = draft !== null ? 'custom' : presets.includes(joined) ? joined : 'custom'
  const text = draft ?? joined
  const parseAndApply = (raw: string) => {
    setDraft(raw)
    const parts = raw
      .split(/[,，\s]+/)
      .map((v) => v.trim())
      .filter(Boolean)
      .map((v) => Number(v))
      .filter((v) => Number.isFinite(v) && v >= 0)
    onChange(parts.length > 0 ? parts : undefined)
  }
  return (
    <label className="block space-y-1">
      <span className="text-[10px] text-slate-400">{label}</span>
      <div className="flex items-center gap-1.5">
        <select
          value={selected}
          onChange={(e) => {
            const next = e.target.value
            setDraft(null)
            if (next === '') onChange(undefined)
            else if (next === 'custom') onChange([8, 4])
            else onChange(next.split(',').map((v) => Number(v)))
          }}
          className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
        >
          <option value="">实线</option>
          <option value="16,16">16,16</option>
          <option value="32,32">32,32</option>
          <option value="3,3">3,3</option>
          <option value="custom">自定义</option>
        </select>
        {selected === 'custom' ? (
          <input
            type="text"
            value={text}
            placeholder="如 8,4"
            onChange={(e) => parseAndApply(e.target.value)}
            onBlur={() => setDraft(null)}
            className="w-20 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
          />
        ) : null}
      </div>
    </label>
  )
}

export function ComponentStyleInspector({
  node,
  layers,
  sceneNodes = [],
  hasDataBinding,
  iconMode = false,
  stateOptions = [],
  availableIconProps = [],
  onCreateIconProp,
  onChange,
  onEnableDataBinding,
}: {
  node: Node2D
  layers: SceneLayer[]
  sceneNodes?: Node2D[]
  hasDataBinding: boolean
  iconMode?: boolean
  stateOptions?: Array<{ label: string; value: string }>
  availableIconProps?: CustomProperty[]
  onCreateIconProp?: (prop: CustomProperty) => void
  onChange: (patch: Partial<Node2D>) => void
  onEnableDataBinding: () => void
}) {
  const [bindModal, setBindModal] = useState<{
    property: string
    label: string
    valueType: CustomProperty['type']
  } | null>(null)
  const [codeModal, setCodeModal] = useState<{
    key: 'mediaUrl' | 'iframeLoadedCode' | 'viewLoadedCode'
    title: string
    mode: 'function' | 'html'
    functionArgs?: string
    sampleCode?: string
    value: string
  } | null>(null)
  const { locale } = useI18n()

  const editingAssetId = useResourceStore((s) => s.editingAssetId)
  const isAssetDesignMode = Boolean(iconMode || editingAssetId)
  const bindings: BindingSlot[] = node.bindings ?? []
  const getBindingFor = (propKey: string) => bindings.find((b) => b.property === propKey)
  const openBindModal = (property: string, label: string, valueType: CustomProperty['type']) => {
    setBindModal({ property, label, valueType })
  }
  const parseBoundAttrs = (binding: BindingSlot | undefined): string[] => {
    if (!binding?.sourceId) return []
    return binding.sourceId
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => (s.startsWith('attr@') ? s.slice(5) : s))
  }
  const saveDataSourceBinding = (nextSlot: BindingSlot | null) => {
    if (!bindModal) return
    const filtered = bindings.filter((b) => b.property !== bindModal.property)
    onChange({
      bindings: nextSlot ? [...filtered, { ...nextSlot, property: bindModal.property }] : filtered,
    })
    setBindModal(null)
  }
  const savePropertyBinding = (boundAttrs: string[], expression: string) => {
    if (!bindModal) return
    if (boundAttrs.length === 0 && !expression.trim()) {
      onChange({ bindings: bindings.filter((b) => b.property !== bindModal.property) })
      setBindModal(null)
      return
    }
    const sourceId = boundAttrs.map((k) => `attr@${k}`).join(',')
    const existing = getBindingFor(bindModal.property)
    const nextBindings = existing
      ? bindings.map((b) =>
          b.property === bindModal.property
            ? { ...b, sourceType: 'attr', sourceId, expression: expression.trim() || undefined }
            : b,
        )
      : [
          ...bindings,
          {
            id: `pbind-${Date.now().toString(36)}`,
            property: bindModal.property,
            sourceType: 'attr',
            sourceId,
            expression: expression.trim() || undefined,
          },
        ]
    onChange({ bindings: nextBindings })
    setBindModal(null)
  }

  const sections = getComponentStyleSections(node)
  const isImageLike = node.type === 'image' || node.type === 'image-card'
  const isShapeLike =
    iconMode && sections.some((section) => section.id === 'general-style' || section.id === 'line-style')
  const iconSections = iconMode
    ? sections.filter((section) => {
        if (isImageLike && section.id === 'media-icon-style') return false
        if (isShapeLike && (section.id === 'general-style' || section.id === 'line-style')) return false
        return true
      })
    : sections

  const renderFieldControl = (field: FieldSpec) => {
    if (field.kind === 'text') {
      const val = String((node[field.key] as string | undefined) ?? '')
      return (
        <label key={String(field.key)} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={val}
            onChange={(e) => onChange({ [field.key]: e.target.value } as Partial<Node2D>)}
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'number') {
      const val = Number((node[field.key] as number | undefined) ?? 0)
      return (
        <label key={String(field.key)} className="flex items-center justify-between gap-2">
          <span className="text-[11px] text-slate-300">{field.label}</span>
          <DraftNumberInput
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={val}
            onValueChange={(next) => onChange({ [field.key]: next } as Partial<Node2D>)}
            className="w-24 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-right text-xs text-slate-100"
          />
        </label>
      )
    }

    if (field.kind === 'range') {
      const fallback = field.key === 'animSpeed' ? 1 : field.min
      const val = Number((node[field.key] as number | undefined) ?? fallback)
      return (
        <label key={String(field.key)} className="block space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>{field.label}</span>
            <span className="text-sky-300">
              {Number.isInteger(val) ? val : val.toFixed(1)}
              {field.suffix ?? ''}
            </span>
          </div>
          <input
            type="range"
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={val}
            onChange={(e) => onChange({ [field.key]: Number(e.target.value) } as Partial<Node2D>)}
            className="w-full accent-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'color') {
      const raw = String((node[field.key] as string | undefined) ?? field.fallback ?? '#38bdf8')
      const hex = raw.startsWith('#') && raw.length >= 7 ? raw.slice(0, 7) : field.fallback ?? '#38bdf8'
      return (
        <div key={String(field.key)} className="flex items-center justify-between">
          <span className="text-slate-300">{field.label}</span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-slate-500">{hex}</span>
            <input
              type="color"
              value={hex}
              onChange={(e) => onChange({ [field.key]: e.target.value } as Partial<Node2D>)}
              className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
          </div>
        </div>
      )
    }

    if (field.kind === 'boolean') {
      const checked = Boolean(node[field.key])
      return (
        <label key={String(field.key)} className="flex items-center gap-1.5 text-slate-300">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => onChange({ [field.key]: e.target.checked } as Partial<Node2D>)}
            className="accent-sky-500"
          />
          <span>{field.label}</span>
        </label>
      )
    }

    if (field.kind === 'select') {
      const val = String((node[field.key] as string | undefined) ?? field.options[0]?.value ?? '')
      return (
        <label key={String(field.key)} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <select
            value={val}
            onChange={(e) => onChange({ [field.key]: e.target.value } as Partial<Node2D>)}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
          >
            {field.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      )
    }

    if (field.kind === 'tags') {
      const list = (node[field.key] as string[] | undefined) ?? []
      return (
        <label key={field.key} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={list.join(',')}
            onChange={(e) => {
              const parts = e.target.value
                .split(/[,，]/)
                .map((s) => s.trim())
                .filter(Boolean)
              onChange({ [field.key]: parts } as Partial<Node2D>)
            }}
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100"
          />
        </label>
      )
    }

    if (field.kind === 'wVideoChannels') {
      const wc = node.widgetConfig ?? {}
      const defaultGrid = node.type === 'video-wall2d' ? 2 : 1
      const rows = Math.max(1, Math.min(6, Math.round(wc.videoRows ?? defaultGrid)))
      const cols = Math.max(1, Math.min(6, Math.round(wc.videoCols ?? defaultGrid)))
      const count = rows * cols
      const sourceMode = wc.videoSourceMode ?? 'url'
      const rawList = wc.videoChannels ?? []
      const channels = Array.from({ length: count }, (_, i) => ({
        url: rawList[i]?.url ?? (i === 0 ? node.mediaUrl ?? '' : ''),
        deviceId: rawList[i]?.deviceId ?? '',
        channelId: rawList[i]?.channelId ?? '',
        label: rawList[i]?.label ?? '',
      }))
      const updateChannel = (
        idx: number,
        patch: Partial<{ url: string; deviceId: string; channelId: string; label: string }>,
      ) => {
        const next = channels.map((ch, i) => (i === idx ? { ...ch, ...patch } : ch))
        onChange({
          ...(idx === 0 && patch.url !== undefined ? { mediaUrl: patch.url } : {}),
          widgetConfig: {
            ...wc,
            videoChannels: next,
          },
        })
      }
      return (
        <div key={field.key} className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>{field.label}</span>
            <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[9px] text-sky-300">
              {rows}×{cols} = {count} 路
            </span>
          </div>
          <div className="max-h-64 space-y-1.5 overflow-y-auto pr-0.5">
            {channels.map((ch, idx) => (
              <div
                key={idx}
                className="space-y-1 rounded border border-slate-800 bg-slate-950/70 p-1.5"
              >
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[10px] font-medium text-sky-400">
                    画面 {idx + 1}
                  </span>
                  <input
                    type="text"
                    value={ch.label}
                    placeholder={`CAM-${String(idx + 1).padStart(2, '0')}`}
                    onChange={(e) => updateChannel(idx, { label: e.target.value })}
                    className="w-24 rounded border border-slate-800 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-200 outline-none focus:border-sky-500"
                  />
                </div>
                {sourceMode === 'device' ? (
                  <div className="grid grid-cols-2 gap-1">
                    <input
                      type="text"
                      value={ch.deviceId}
                      placeholder="设备 ID"
                      onChange={(e) => updateChannel(idx, { deviceId: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                    />
                    <input
                      type="text"
                      value={ch.channelId}
                      placeholder="通道 ID"
                      onChange={(e) => updateChannel(idx, { channelId: e.target.value })}
                      className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                    />
                  </div>
                ) : (
                  <input
                    type="text"
                    value={ch.url}
                    placeholder="视频地址 (HLS / RTSP / WebRTC / MP4)"
                    onChange={(e) => updateChannel(idx, { url: e.target.value })}
                    className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      )
    }

    if (field.kind === 'wKeyValue') {
      const wc = node.widgetConfig ?? {}
      const rows = wc.iframeAttrs ?? []
      const updateRows = (next: Array<{ key: string; value: string }>) =>
        onChange({ widgetConfig: { ...wc, iframeAttrs: next } })
      return (
        <div key={field.key} className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400" title={field.tooltip}>
              {field.label}
            </span>
            <button
              type="button"
              onClick={() => updateRows([...rows, { key: '', value: '' }])}
              className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-sky-400 hover:bg-slate-700"
            >
              + 添加
            </button>
          </div>
          {field.tooltip ? (
            <p className="text-[9px] leading-tight text-slate-500">{field.tooltip}</p>
          ) : null}
          {rows.length > 0 ? (
            <div className="space-y-1">
              {rows.map((row, idx) => (
                <div key={idx} className="flex items-center gap-1">
                  <input
                    type="text"
                    value={row.key}
                    placeholder="属性名"
                    onChange={(e) =>
                      updateRows(rows.map((r, i) => (i === idx ? { ...r, key: e.target.value } : r)))
                    }
                    className="w-24 shrink-0 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                  />
                  <input
                    type="text"
                    value={row.value}
                    placeholder="属性值"
                    onChange={(e) =>
                      updateRows(rows.map((r, i) => (i === idx ? { ...r, value: e.target.value } : r)))
                    }
                    className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-1 text-[11px] text-slate-100 outline-none focus:border-sky-500"
                  />
                  <button
                    type="button"
                    onClick={() => updateRows(rows.filter((_, i) => i !== idx))}
                    className="shrink-0 rounded px-1 py-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                    title="删除"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded border border-dashed border-slate-800 py-1.5 text-center text-[10px] text-slate-500">
              暂无自定义属性
            </div>
          )}
        </div>
      )
    }

    if (field.kind === 'wCode') {
      const wc = node.widgetConfig ?? {}
      const val =
        field.key === 'mediaUrl'
          ? (node.mediaUrl ?? '')
          : String((wc as Record<string, unknown>)[field.key] ?? '')
      const isHtml = field.key === 'mediaUrl'
      const hasContent = val.trim().length > 0
      const functionArgs =
        field.key === 'viewLoadedCode'
          ? 'view, data, event'
          : 'iframe, data, event'
      const sampleCode = isHtml
        ? `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<style>
  html, body { margin: 0; padding: 12px; width: 100%; height: 100%; box-sizing: border-box; background: #0f172a; color: #e2e8f0; font-family: system-ui, sans-serif; }
  h3 { margin: 0 0 6px; font-size: 14px; color: #38bdf8; }
</style>
</head>
<body>
  <h3>自定义 HTML 面板</h3>
  <p>可编写任意 HTML / CSS / JS。</p>
</body>
</html>`
        : field.key === 'viewLoadedCode'
          ? `  // 嵌入视图加载完成后触发\n  console.log('嵌入视图已加载:', view, data);`
          : `  // IFRAME / HTML 文档加载完成后触发\n  console.log('文档已加载:', iframe, data);`

      return (
        <div key={field.key} className="flex items-center justify-between gap-2">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() =>
                setCodeModal({
                  key: field.key,
                  title: `${node.name} · ${field.label}`,
                  mode: isHtml ? 'html' : 'function',
                  functionArgs,
                  sampleCode,
                  value: val,
                })
              }
              className={`flex items-center gap-1 rounded border px-2 py-1 text-[10px] transition ${
                hasContent
                  ? 'border-sky-500/60 bg-sky-500/15 text-sky-300 hover:bg-sky-500/25'
                  : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-white'
              }`}
            >
              <Code2 className="size-3" />
              {isHtml ? (hasContent ? '编辑 HTML' : '编写 HTML') : hasContent ? '已配置函数' : '配置函数'}
            </button>
            {hasContent ? (
              <button
                type="button"
                title="清空"
                onClick={() => {
                  if (field.key === 'mediaUrl') {
                    onChange({ mediaUrl: '' })
                  } else {
                    onChange({ widgetConfig: { ...wc, [field.key]: '' } })
                  }
                }}
                className="rounded px-1 py-0.5 text-[11px] text-slate-500 hover:bg-slate-800 hover:text-rose-400"
              >
                ×
              </button>
            ) : null}
          </div>
        </div>
      )
    }

    if (field.kind === 'wSceneSelect') {
      const wc = node.widgetConfig ?? {}
      const byCat = useSceneListStore.getState().scenesByCategory
      const currentDocId = useStudioStore.getState().document.id
      const groups: Array<{ label: string; mode: '2d' | '3d'; items: Array<{ id: string; name: string }> }> = [
        {
          label: '工业组态 (2D)',
          mode: '2d',
          items: byCat.scada.filter((s) => s.id !== currentDocId).map((s) => ({ id: s.id, name: s.name })),
        },
        {
          label: '数据大屏 (2D)',
          mode: '2d',
          items: byCat.dashboard.filter((s) => s.id !== currentDocId).map((s) => ({ id: s.id, name: s.name })),
        },
        {
          label: '3D 场景',
          mode: '3d',
          items: byCat.scene3d.filter((s) => s.id !== currentDocId).map((s) => ({ id: s.id, name: s.name })),
        },
      ]
      const currentId = wc.embedSceneId ?? ''
      return (
        <div key={field.key} className="space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] text-slate-400">{field.label}</span>
            {currentId ? (
              <button
                type="button"
                onClick={() =>
                  onChange({
                    widgetConfig: {
                      ...wc,
                      embedSceneId: undefined,
                      embedSceneName: undefined,
                      embedSceneMode: undefined,
                    },
                  })
                }
                className="text-[10px] text-slate-400 hover:text-rose-400"
              >
                清空
              </button>
            ) : null}
          </div>
          <select
            value={currentId}
            onChange={(e) => {
              const nextId = e.target.value
              if (!nextId) {
                onChange({
                  widgetConfig: {
                    ...wc,
                    embedSceneId: undefined,
                    embedSceneName: undefined,
                    embedSceneMode: undefined,
                  },
                })
                return
              }
              let matchedName = nextId
              let matchedMode: '2d' | '3d' = '2d'
              for (const g of groups) {
                const found = g.items.find((it) => it.id === nextId)
                if (found) {
                  matchedName = found.name
                  matchedMode = g.mode
                  break
                }
              }
              onChange({
                widgetConfig: {
                  ...wc,
                  embedSceneId: nextId,
                  embedSceneName: matchedName,
                  embedSceneMode: matchedMode,
                },
              })
            }}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          >
            <option value="">— 请选择嵌入视图场景 —</option>
            {groups.map((g) =>
              g.items.length > 0 ? (
                <optgroup key={g.label} label={g.label}>
                  {g.items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.name}
                    </option>
                  ))}
                </optgroup>
              ) : null,
            )}
          </select>
        </div>
      )
    }

    if (field.kind === 'wNodeSelect') {
      const allNodes = useStudioStore.getState().document.nodes2d
      const candidates = allNodes.filter((n) => n.id !== node.id && n.type !== 'edge2d')
      const currentVal = node.widgetConfig?.animTargetNodeId ?? ''
      return (
        <label key={field.key} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <select
            value={currentVal}
            onChange={(e) =>
              onChange({
                widgetConfig: {
                  ...(node.widgetConfig ?? {}),
                  animTargetNodeId: e.target.value || undefined,
                },
              })
            }
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          >
            <option value="">— 请选择画布中的目标节点 —</option>
            {candidates.map((cand) => (
              <option key={cand.id} value={cand.id}>
                {cand.name} ({cand.type})
              </option>
            ))}
          </select>
        </label>
      )
    }

    if (field.kind === 'wImageList') {
      const imgs = node.widgetConfig?.frameImages ?? []
      const updateImgs = (next: string[]) =>
        onChange({
          widgetConfig: {
            ...(node.widgetConfig ?? {}),
            frameImages: next,
            ...(next.length > 0 ? { frameCount: next.length } : {}),
          },
        })
      const moveImg = (idx: number, delta: -1 | 1) => {
        const target = idx + delta
        if (target < 0 || target >= imgs.length) return
        const next = [...imgs]
        const [moved] = next.splice(idx, 1)
        next.splice(target, 0, moved!)
        updateImgs(next)
      }
      return (
        <div key={field.key} className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-slate-400">
            <span>
              {field.label}
              {imgs.length > 0 ? <span className="ml-1 text-sky-400">({imgs.length} 帧)</span> : null}
            </span>
            {imgs.length > 0 ? (
              <button
                type="button"
                onClick={() => updateImgs([])}
                className="text-[10px] text-slate-500 hover:text-rose-400"
              >
                清空
              </button>
            ) : null}
          </div>
          <label className="flex cursor-pointer items-center justify-center rounded border border-dashed border-sky-500/50 bg-slate-800/80 px-2 py-1.5 text-[11px] text-sky-300 transition hover:border-sky-400 hover:bg-slate-800">
            + 批量上传帧图片（可多选）
            <input
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={async (e) => {
                const fileList = Array.from(e.target.files ?? []).sort((a, b) =>
                  a.name.localeCompare(b.name, undefined, { numeric: true }),
                )
                if (fileList.length === 0) return
                const added: string[] = []
                const stamp = Date.now().toString(36)
                for (let i = 0; i < fileList.length; i++) {
                  const url = await saveBlobFile(`frame-img-${stamp}-${i}`, fileList[i]!)
                  added.push(url)
                }
                updateImgs([...imgs, ...added])
                e.target.value = ''
              }}
            />
          </label>
          {imgs.length > 0 ? (
            <div className="max-h-40 space-y-1 overflow-y-auto rounded border border-slate-800 bg-slate-950/70 p-1">
              {imgs.map((src, idx) => (
                <div
                  key={`${src.slice(-16)}-${idx}`}
                  className="flex items-center gap-1.5 rounded bg-slate-900/80 px-1.5 py-1"
                >
                  <span className="w-5 shrink-0 font-mono text-[10px] text-slate-500">#{idx + 1}</span>
                  <img
                    src={src}
                    alt={`帧 ${idx + 1}`}
                    className="h-7 w-7 shrink-0 rounded border border-slate-700 bg-slate-950 object-contain"
                  />
                  <span className="min-w-0 flex-1 truncate text-[10px] text-slate-300">第 {idx + 1} 帧</span>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveImg(idx, -1)}
                    title="上移"
                    className="rounded px-1 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-sky-300 disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    disabled={idx === imgs.length - 1}
                    onClick={() => moveImg(idx, 1)}
                    title="下移"
                    className="rounded px-1 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-sky-300 disabled:opacity-30"
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    onClick={() => updateImgs(imgs.filter((_, i) => i !== idx))}
                    title="删除"
                    className="rounded px-1 text-[10px] text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      )
    }

    if (field.kind === 'imageUpload') {
      return (
        <div key={field.key} className="space-y-1.5">
          <div className="text-[10px] text-slate-400">{field.label}</div>
          <div className="flex items-center gap-2">
            {node.imageUrl ? (
              <img
                src={node.imageUrl}
                alt={node.name}
                className="h-12 w-12 shrink-0 rounded border border-slate-700 bg-slate-950 object-contain"
              />
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-dashed border-slate-700 bg-slate-950 text-[9px] text-slate-500">
                无图
              </div>
            )}
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <label className="flex cursor-pointer items-center justify-center rounded border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-sky-300 hover:border-sky-500">
                {node.imageUrl ? '更换图片' : '上传图片'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    const blobKey = `icon-img-${Date.now().toString(36)}`
                    const url = await saveBlobFile(blobKey, file)
                    onChange({ imageUrl: url, iconName: `idb:${blobKey}` })
                    e.target.value = ''
                  }}
                />
              </label>
              {node.imageUrl ? (
                <button
                  type="button"
                  onClick={() => onChange({ imageUrl: undefined, iconName: undefined })}
                  className="rounded border border-slate-700/80 bg-slate-950 px-2 py-0.5 text-[10px] text-slate-400 hover:border-rose-500/60 hover:text-rose-300"
                >
                  清除图片
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )
    }

    const patchChartCfg = (patch: Partial<NonNullable<Node2D['chartConfig']>>) => {
      const extra: Partial<Node2D> = {}
      if ((node.type === 'progress' || node.type === 'ring-progress') && patch.progressType) {
        if ((patch.progressType === 'circle' || patch.progressType === 'dashboard') && node.height < 96) {
          extra.width = 156
          extra.height = 156
        } else if (patch.progressType === 'line' && node.height >= 120 && node.width <= 180) {
          extra.width = 240
          extra.height = 36
        }
      }
      onChange({ ...extra, chartConfig: { ...(node.chartConfig ?? {}), ...patch } })
    }

    if (field.kind === 'cfgText') {
      const val = String((node.chartConfig?.[field.key] as string | undefined) ?? '')
      return (
        <label key={`cfg-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={val}
            onChange={(e) => patchChartCfg({ [field.key]: e.target.value })}
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'cfgRange') {
      const val = Number((node.chartConfig?.[field.key] as number | undefined) ?? field.fallback)
      return (
        <label key={`cfg-${String(field.key)}`} className="block space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>{field.label}</span>
            <span className="text-sky-300">
              {Number.isInteger(val) ? val : val.toFixed(2)}
              {field.suffix ?? ''}
            </span>
          </div>
          <input
            type="range"
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={val}
            onChange={(e) => patchChartCfg({ [field.key]: Number(e.target.value) })}
            className="w-full accent-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'cfgColor') {
      const raw = String((node.chartConfig?.[field.key] as string | undefined) ?? field.fallback)
      const hex = raw.startsWith('#') && raw.length >= 7 ? raw.slice(0, 7) : field.fallback
      return (
        <div key={`cfg-${String(field.key)}`} className="flex items-center justify-between">
          <span className="text-slate-300">{field.label}</span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-slate-500">{hex}</span>
            <input
              type="color"
              value={hex}
              onChange={(e) => patchChartCfg({ [field.key]: e.target.value })}
              className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
          </div>
        </div>
      )
    }

    if (field.kind === 'cfgBoolean') {
      const raw = node.chartConfig?.[field.key] as boolean | undefined
      const checked = raw !== undefined ? raw : Boolean(field.fallback)
      return (
        <label key={`cfg-${String(field.key)}`} className="flex items-center gap-1.5 text-slate-300">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => patchChartCfg({ [field.key]: e.target.checked })}
            className="accent-sky-500"
          />
          <span>{field.label}</span>
        </label>
      )
    }

    if (field.kind === 'cfgSelect') {
      const val = String((node.chartConfig?.[field.key] as string | undefined) ?? field.options[0]?.value ?? '')
      return (
        <label key={`cfg-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <select
            value={val}
            onChange={(e) => patchChartCfg({ [field.key]: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
          >
            {field.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      )
    }

    const patchWidgetCfg = (patch: Partial<NonNullable<Node2D['widgetConfig']>>) => {
      onChange({ widgetConfig: { ...(node.widgetConfig ?? {}), ...patch } })
    }

    if (field.kind === 'wText') {
      const val = String((node.widgetConfig?.[field.key] as string | undefined) ?? '')
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={val}
            onChange={(e) => patchWidgetCfg({ [field.key]: e.target.value })}
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'wNumber') {
      const val = Number((node.widgetConfig?.[field.key] as number | undefined) ?? field.fallback ?? 0)
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <DraftNumberInput
            value={val}
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            onValueChange={(next) => patchWidgetCfg({ [field.key]: next })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'wRange') {
      const val = Number((node.widgetConfig?.[field.key] as number | undefined) ?? field.fallback)
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>{field.label}</span>
            <span className="text-sky-300">
              {Number.isInteger(val) ? val : val.toFixed(2)}
              {field.suffix ?? ''}
            </span>
          </div>
          <input
            type="range"
            min={field.min}
            max={field.max}
            step={field.step ?? 1}
            value={val}
            onChange={(e) => patchWidgetCfg({ [field.key]: Number(e.target.value) })}
            className="w-full accent-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'wColor') {
      const raw = String((node.widgetConfig?.[field.key] as string | undefined) ?? field.fallback)
      const hex = raw.startsWith('#') && raw.length >= 7 ? raw.slice(0, 7) : field.fallback
      return (
        <div key={`w-${String(field.key)}`} className="flex items-center justify-between">
          <span className="text-slate-300">{field.label}</span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-slate-500">{hex}</span>
            <input
              type="color"
              value={hex}
              onChange={(e) => patchWidgetCfg({ [field.key]: e.target.value })}
              className="h-6 w-10 cursor-pointer rounded border border-slate-700 bg-transparent"
            />
          </div>
        </div>
      )
    }

    if (field.kind === 'wBoolean') {
      const raw = node.widgetConfig?.[field.key] as boolean | undefined
      const checked = raw !== undefined ? raw : Boolean(field.fallback)
      return (
        <label key={`w-${String(field.key)}`} className="flex items-center gap-1.5 text-slate-300">
          <input
            type="checkbox"
            checked={checked}
            onChange={(e) => patchWidgetCfg({ [field.key]: e.target.checked })}
            className="accent-sky-500"
          />
          <span>{field.label}</span>
        </label>
      )
    }

    if (field.kind === 'wSelect') {
      const val = String((node.widgetConfig?.[field.key] as string | undefined) ?? field.options[0]?.value ?? '')
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <select
            value={val}
            onChange={(e) => patchWidgetCfg({ [field.key]: e.target.value })}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-200"
          >
            {field.options.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </label>
      )
    }

    if (field.kind === 'wTags') {
      const list = (node.widgetConfig?.[field.key] as string[] | undefined) ?? []
      return (
        <label key={`w-${String(field.key)}`} className="block space-y-1">
          <span className="text-[10px] text-slate-400">{field.label}</span>
          <input
            value={list.join(', ')}
            onChange={(e) =>
              patchWidgetCfg({
                [field.key]: e.target.value
                  .split(/[,，]/)
                  .map((s) => s.trim())
                  .filter(Boolean),
              })
            }
            placeholder={field.placeholder}
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
      )
    }

    if (field.kind === 'dashPattern') {
      return (
        <DashPatternControl
          key={field.key}
          label={field.label}
          value={node.borderDashPattern}
          onChange={(next) => onChange({ borderDashPattern: next })}
        />
      )
    }

    return null
  }

  const resolveFieldBindMeta = (field: FieldSpec): { property: string; label: string; valueType: CustomProperty['type'] } => {
    const prefix =
      field.kind.startsWith('cfg') ? 'chartConfig.' : field.kind.startsWith('w') ? 'widgetConfig.' : ''
    const property = `${prefix}${String(field.key)}`
    const valueType: CustomProperty['type'] =
      field.kind === 'number' || field.kind === 'range' || field.kind === 'cfgRange' || field.kind === 'wNumber' || field.kind === 'wRange'
        ? 'number'
        : field.kind === 'boolean' || field.kind === 'cfgBoolean' || field.kind === 'wBoolean'
          ? 'boolean'
          : field.kind === 'color' || field.kind === 'cfgColor' || field.kind === 'wColor'
            ? 'color'
            : 'string'
    return { property, label: field.label, valueType }
  }

  const renderField = (field: FieldSpec) => {
    const control = renderFieldControl(field)
    if (!control) return null
    if (!isAssetDesignMode) return control
    const meta = resolveFieldBindMeta(field)
    const bound = getBindingFor(meta.property)
    const boundKeys = parseBoundAttrs(bound)
    const primaryProp = boundKeys.length === 1 ? availableIconProps.find((p) => p.key === boundKeys[0]) : undefined
    const boundSummary = formatBindingSlotSummary(bound)
    return (
      <div key={`wrap-${meta.property}`} className="space-y-0.5">
        <div className="flex items-start gap-1">
          <div className="min-w-0 flex-1">{control}</div>
          <button
            type="button"
            title={bound ? `已绑定 ${boundSummary || bound.sourceId}（点击编辑或解绑）` : `将「${meta.label}」绑定到资产属性 (attr@)`}
            onClick={() => openBindModal(meta.property, meta.label, meta.valueType)}
            className={`mt-0.5 shrink-0 rounded border p-1 transition ${
              bound
                ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                : 'border-slate-800 bg-slate-950/70 text-slate-500 hover:border-sky-500/60 hover:text-sky-300'
            }`}
          >
            <Link2 className="size-3" />
          </button>
        </div>
        {bound ? (
          <div className="flex items-center justify-between gap-1 pl-0.5 text-[10px] text-emerald-400/90">
            <span className="truncate font-mono">{bound.sourceId}</span>
            {primaryProp !== undefined ? (
              <span className="truncate text-slate-400" title={String(primaryProp.value ?? '')}>
                当前值: {String(primaryProp.value ?? '') || '—'}
              </span>
            ) : null}
          </div>
        ) : null}
      </div>
    )
  }

  const renderPipePresets = () => (
    <div className="space-y-1">
      <span className="block text-[9px] leading-3 text-slate-500">预置样式</span>
      <div className="grid grid-cols-4 gap-1">
        {PIPE_PRESET_IDS.map((id) => {
          const style = resolvePipePresetStyle(id, 2)
          const strokeWidth = Math.max(1, Math.min(5, Number(style.strokeWidth ?? 2)))
          const strokeDash = style.borderDashPattern?.map((n) => Math.max(0.5, n * 0.4)).join(' ')
          const dashStroke = style.dashCustomPattern?.map((n) => Math.max(0.5, n * 0.4)).join(' ')
          const dashWidth = Math.max(1, Math.min(5, Number(style.dashWidth ?? 2)))
          const flowStroke = style.flowGradientColor || '#38bdf8'
          const flowDash = `${Math.max(1, Number(style.flowLength ?? 4) * 0.35)} ${Math.max(1, Number(style.flowGap ?? 8) * 0.35)}`
          const selected = node.pipelinePreset === id
          return (
            <button
              key={id}
              type="button"
              title={`预置样式 ${id}`}
              onClick={() => onChange(buildPipePresetPatch(id, node))}
              className={`flex h-7 items-center justify-center rounded border p-0.5 transition-colors ${
                selected
                  ? 'border-sky-500 bg-sky-500/20'
                  : 'border-slate-700 bg-slate-950 hover:border-sky-500/70'
              }`}
            >
              <svg viewBox="0 0 64 20" className="h-full w-full" aria-hidden="true">
                <line
                  x1="5"
                  y1="10"
                  x2="59"
                  y2="10"
                  stroke={style.stroke || '#38bdf8'}
                  strokeWidth={strokeWidth}
                  strokeDasharray={strokeDash || undefined}
                  strokeLinecap={(style.capStyle as 'butt' | 'round' | 'square') ?? 'round'}
                />
                {style.border3d ? (
                  <line
                    x1="5"
                    y1="10"
                    x2="59"
                    y2="10"
                    stroke={style.border3dColor || '#ffffff'}
                    strokeWidth={Math.max(0.8, strokeWidth * 0.35)}
                    strokeDasharray={strokeDash || undefined}
                    strokeLinecap={(style.capStyle as 'butt' | 'round' | 'square') ?? 'round'}
                  />
                ) : null}
                {style.dashEnabled ? (
                  <line
                    x1="5"
                    y1="10"
                    x2="59"
                    y2="10"
                    stroke={style.dashColor || '#ffffff'}
                    strokeWidth={dashWidth}
                    strokeDasharray={dashStroke || undefined}
                    strokeLinecap={(style.capStyle as 'butt' | 'round' | 'square') ?? 'round'}
                  />
                ) : null}
                {style.dashEnabled && style.dash3d ? (
                  <line
                    x1="5"
                    y1="10"
                    x2="59"
                    y2="10"
                    stroke={style.dash3dColor || '#070A1C'}
                    strokeWidth={Math.max(0.8, dashWidth * 0.35)}
                    strokeDasharray={dashStroke || undefined}
                    strokeLinecap={(style.capStyle as 'butt' | 'round' | 'square') ?? 'round'}
                  />
                ) : null}
                {style.flowEnabled && id === 22
                  ? [18, 34, 50].map((x) => (
                      <polygon
                        key={`arrow-${x}`}
                        points={`${x + 5},10 ${x - 1},7.5 ${x - 1},12.5`}
                        fill={flowStroke}
                      />
                    ))
                  : null}
                {style.flowEnabled && id !== 22 ? (
                  <line
                    x1="5"
                    y1="10"
                    x2="59"
                    y2="10"
                    stroke={flowStroke}
                    strokeWidth={Math.max(1.5, strokeWidth * 0.65)}
                    strokeDasharray={flowDash}
                    strokeLinecap="butt"
                  />
                ) : null}
              </svg>
            </button>
          )
        })}
      </div>
    </div>
  )

  const renderSections = (list: ComponentStyleSection[]) =>
    list.map((section) => (
      <CollapsibleInspectorGroup key={section.id} title={section.title} badge={section.badge} defaultOpen>
        {section.id === 'pipe2d-line' && node.type === 'pipe2d' ? renderPipePresets() : null}
        <div className="space-y-2">{section.fields.map(renderField)}</div>
      </CollapsibleInspectorGroup>
    ))

  const renderNumber = (
    key: keyof Node2D,
    label: string,
    fallback = 0,
    step = 1,
    min?: number,
    max?: number,
  ) => (
    <label key={String(key)} className="flex items-center justify-between gap-2">
      <span className="text-[11px] text-slate-300">{label}</span>
      <DraftNumberInput
        min={min}
        max={max}
        step={step}
        value={Number((node[key] as number | undefined) ?? fallback)}
        onValueChange={(next) => onChange({ [key]: next } as Partial<Node2D>)}
        className="w-24 rounded border border-slate-700 bg-slate-950 px-2 py-1 text-right text-xs text-slate-100"
      />
    </label>
  )

  const renderToggle = (key: keyof Node2D, label: string, fallback = false) => (
    <label key={String(key)} className="flex items-center gap-1.5 text-[11px] text-slate-300">
      <input
        type="checkbox"
        checked={Boolean((node[key] as boolean | undefined) ?? fallback)}
        onChange={(e) => onChange({ [key]: e.target.checked } as Partial<Node2D>)}
        className="accent-sky-500"
      />
      <span>{label}</span>
    </label>
  )



  const commonNumField = (
    label: string,
    key: keyof Node2D,
    fallback: number,
    opts?: { min?: number; max?: number; step?: number },
  ) => (
    <label className="block min-w-0 space-y-0.5">
      <span className="block truncate text-[9px] leading-3 text-slate-500">{label}</span>
      <DraftNumberInput
        min={opts?.min}
        max={opts?.max}
        step={opts?.step ?? 1}
        value={Number((node[key] as number | undefined) ?? fallback)}
        onValueChange={(next) => onChange({ [key]: next } as Partial<Node2D>)}
        className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-right text-[10px] text-slate-100 outline-none focus:border-sky-500"
      />
    </label>
  )

  const commonColorField = (label: string, key: keyof Node2D, fallback: string) => (
    <label className="block min-w-0 space-y-0.5">
      <span className="block truncate text-[9px] leading-3 text-slate-500">{label}</span>
      <input
        type="color"
        value={normalizeHexColor(node[key] as string | undefined, fallback)}
        onChange={(e) => onChange({ [key]: e.target.value } as Partial<Node2D>)}
        className="h-7 w-full cursor-pointer rounded border border-slate-700 bg-slate-950"
      />
    </label>
  )



  const componentTypeLabel =
    locale === 'en-US'
      ? node.type === 'text'
        ? 'Text'
        : node.type === 'pipe2d'
          ? 'Pipeline'
          : node.type === 'edge'
            ? 'Edge'
            : node.type === 'cross-line'
              ? 'Cross Line'
              : node.type
      : node.type === 'text'
        ? '文本'
        : getWidgetDef(node.type)?.label ?? node.type

  const renderTextComponentSection = () => {
    if (node.type !== 'text') return null
    const weightIsBold = node.fontWeight === 'bold'
    const styleIsItalic = node.fontStyle === 'italic'
    return (
      <CollapsibleInspectorGroup title="组件" defaultOpen>
        <label className="block space-y-1">
          <span className="text-[10px] text-slate-400">内容</span>
          <textarea
            rows={3}
            value={node.text ?? ''}
            onChange={(e) => onChange({ text: e.target.value })}
            placeholder="请输入文本内容"
            className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-100 outline-none focus:border-sky-500"
          />
        </label>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">字体</span>
            <select
              value={node.fontFamily ?? ''}
              onChange={(e) => onChange({ fontFamily: e.target.value })}
              className={compactSelectClass}
            >
              {FONT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          {commonNumField('字体大小', 'fontSize', 14, { min: 6, max: 200 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <div className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">字形</span>
            <div className="flex h-7 items-center gap-1">
              <button
                type="button"
                title="加粗"
                aria-pressed={weightIsBold}
                onClick={() => onChange({ fontWeight: weightIsBold ? 'normal' : 'bold' })}
                className={`flex h-7 w-9 items-center justify-center rounded border transition-colors ${
                  weightIsBold
                    ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                }`}
              >
                <Bold className="size-3.5" />
              </button>
              <button
                type="button"
                title="倾斜"
                aria-pressed={styleIsItalic}
                onClick={() => onChange({ fontStyle: styleIsItalic ? 'normal' : 'italic' })}
                className={`flex h-7 w-9 items-center justify-center rounded border transition-colors ${
                  styleIsItalic
                    ? 'border-sky-500 bg-sky-500/20 text-sky-300'
                    : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-500 hover:text-sky-300'
                }`}
              >
                <Italic className="size-3.5" />
              </button>
            </div>
          </div>
          {commonColorField('文本颜色', 'textColor', '#e2e8f0')}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {commonColorField('背景颜色', 'textBackground', '#0f172a')}
          {commonNumField('字符间距', 'letterSpacing', 0, { step: 0.5 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">左右对齐</span>
            <select
              value={node.textAlign ?? 'left'}
              onChange={(e) => onChange({ textAlign: e.target.value as Node2D['textAlign'] })}
              className={compactSelectClass}
            >
              <option value="left">左对齐</option>
              <option value="center">水平居中</option>
              <option value="right">右对齐</option>
            </select>
          </label>
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">上下对齐</span>
            <select
              value={node.verticalAlign ?? 'top'}
              onChange={(e) => onChange({ verticalAlign: e.target.value as Node2D['verticalAlign'] })}
              className={compactSelectClass}
            >
              <option value="top">顶部对齐</option>
              <option value="middle">垂直居中</option>
              <option value="bottom">底部对齐</option>
            </select>
          </label>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {commonNumField('垂直间距', 'lineHeight', 1.2, { min: 1, max: 3, step: 0.1 })}
          {commonNumField('圆角半径', 'cornerRadius', 0, { min: 0 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {commonColorField('描边颜色', 'textBorderColor', '#38bdf8')}
          {commonNumField('描边宽度', 'textBorderWidth', 0, { min: 0 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {commonColorField('边框颜色', 'textFrameColor', '#38bdf8')}
          {commonNumField('边框宽度', 'textFrameWidth', 0, { min: 0 })}
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <label className="block min-w-0 space-y-0.5">
            <span className="block truncate text-[9px] leading-3 text-slate-500">文本装饰</span>
            <select
              value={node.textDecoration ?? 'none'}
              onChange={(e) => onChange({ textDecoration: e.target.value as Node2D['textDecoration'] })}
              className={compactSelectClass}
            >
              <option value="none">无</option>
              <option value="overline">上划线</option>
              <option value="underline">下划线</option>
              <option value="line-through">删除线</option>
            </select>
          </label>
        </div>
      </CollapsibleInspectorGroup>
    )
  }


  return (
    <div className="space-y-3.5">
      {!iconMode ? <NodeBasicSection node={node} componentTypeLabel={componentTypeLabel} onChange={onChange} /> : null}

      {iconMode && isImageLike ? (
        <CollapsibleInspectorGroup title="图片" defaultOpen>
          <div className="space-y-2">
            {renderField({ kind: 'imageUpload', key: 'imageUrl', label: '图片资源' })}
            {renderField({
              kind: 'select',
              key: 'imageStretch',
              label: '拉伸方式',
              options: [
                { value: 'fill', label: '拉伸填充' },
                { value: 'uniform', label: '等比缩放' },
                { value: 'center', label: '居中显示' },
              ],
            })}
          </div>
        </CollapsibleInspectorGroup>
      ) : null}

      {iconMode && isShapeLike ? (
        <>
          <CollapsibleInspectorGroup title="图形" defaultOpen>
            <div className="space-y-1.5">
              {renderField({ kind: 'color', key: 'fill', label: '背景颜色', fallback: '#1e293b' })}
              {renderNumber('strokeWidth', '边框宽度', 2, 1, 0)}
              {renderField({ kind: 'color', key: 'stroke', label: '边框颜色', fallback: '#38bdf8' })}
              {renderField({
                kind: 'select',
                key: 'borderPattern',
                label: '边框样式',
                options: [
                  { value: 'solid', label: '实线' },
                  { value: 'dashed', label: '虚线' },
                  { value: 'dotted', label: '点线' },
                ],
              })}
              {renderField({
                kind: 'select',
                key: 'capStyle',
                label: '端点样式',
                options: [
                  { value: 'butt', label: '平直' },
                  { value: 'round', label: '圆形' },
                  { value: 'square', label: '方形' },
                ],
              })}
              {renderField({
                kind: 'select',
                key: 'joinStyle',
                label: '转角样式',
                options: [
                  { value: 'miter', label: '尖角' },
                  { value: 'round', label: '圆角' },
                  { value: 'bevel', label: '斜角' },
                ],
              })}
              {node.type === 'rect' || node.type === 'round-rect' || node.type === 'panel'
                ? renderNumber('cornerRadius', '圆角半径', node.type === 'round-rect' ? 16 : 0, 1, 0)
                : null}
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title="虚线" defaultOpen>
            <div className="space-y-1.5">
              {renderToggle('dashEnabled', '虚线', false)}
              {renderField({
                kind: 'select',
                key: 'dashPattern',
                label: '虚线样式',
                options: [
                  { value: 'solid', label: '实线' },
                  { value: 'dashed', label: '虚线' },
                  { value: 'dotted', label: '点线' },
                ],
              })}
              {renderNumber('dashWidth', '宽度', 1, 1, 0)}
              {renderField({ kind: 'color', key: 'dashColor', label: '颜色', fallback: '#38bdf8' })}
              {renderToggle('dash3d', '立体', false)}
              {renderField({ kind: 'color', key: 'dash3dColor', label: '立体颜色', fallback: '#ffffff' })}
              {renderNumber('dashOffset', '虚线偏移', 0, 1)}
            </div>
          </CollapsibleInspectorGroup>
        </>
      ) : null}

      {renderTextComponentSection()}

      {renderSections(iconMode ? iconSections : sections)}

      {!iconMode ? <NodeCommonSections node={node} layers={layers} sceneNodes={sceneNodes} onChange={onChange} /> : null}

      {(node.type === 'legend' ||
        (node.type.startsWith('chart-') &&
          node.type !== 'chart-candlestick' &&
          node.type !== 'chart-boxplot' &&
          node.type !== 'chart-map')) ? (
        <CollapsibleInspectorGroup
          title="配色方案"
          badge={`${(node.chartConfig?.colors && node.chartConfig.colors.length > 0 ? node.chartConfig.colors : ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee']).length} 色`}
          defaultOpen
        >
          {(() => {
            const DEFAULT_COLORS = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee']
            const PRESETS: Array<{ label: string; colors: string[] }> = [
              { label: '科技蓝绿', colors: ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee'] },
              { label: '暖阳活力', colors: ['#f97316', '#facc15', '#fb7185', '#38bdf8', '#34d399', '#c084fc'] },
              { label: '霓虹青紫', colors: ['#22d3ee', '#818cf8', '#e879f9', '#34d399', '#f472b6', '#60a5fa'] },
              { label: '工业告警', colors: ['#22c55e', '#38bdf8', '#f59e0b', '#ef4444', '#a855f7', '#64748b'] },
            ]
            const colors =
              node.chartConfig?.colors && node.chartConfig.colors.length > 0
                ? node.chartConfig.colors
                : DEFAULT_COLORS
            const setColors = (next: string[]) =>
              onChange({ chartConfig: { ...(node.chartConfig ?? {}), colors: next } })
            return (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-1">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => setColors(p.colors)}
                      className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300 hover:border-sky-500 hover:text-sky-300"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {colors.map((c, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-0.5 rounded border border-slate-800 bg-slate-950 p-0.5"
                    >
                      <input
                        type="color"
                        title={`第 ${idx + 1} 项颜色`}
                        value={c.startsWith('#') ? c.slice(0, 7) : '#38bdf8'}
                        onChange={(e) => setColors(colors.map((item, i) => (i === idx ? e.target.value : item)))}
                        className="h-5 w-6 cursor-pointer rounded border-0 bg-transparent"
                      />
                      {colors.length > 1 ? (
                        <button
                          type="button"
                          title="删除颜色"
                          onClick={() => setColors(colors.filter((_, i) => i !== idx))}
                          className="px-0.5 text-[10px] text-slate-500 hover:text-rose-400"
                        >
                          ×
                        </button>
                      ) : null}
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() => setColors([...colors, DEFAULT_COLORS[colors.length % DEFAULT_COLORS.length]!])}
                    className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
                  >
                    + 加色
                  </button>
                </div>
                <p className="text-[10px] text-slate-500">按数据项/系列顺序自动循环取色，外部绑定数据无需返回颜色字段。</p>
              </div>
            )
          })()}
        </CollapsibleInspectorGroup>
      ) : null}

      {node.type.startsWith('chart-') &&
      node.type !== 'chart-pie' &&
      node.type !== 'chart-ring' &&
      node.type !== 'chart-pie3d' &&
      node.type !== 'chart-rose' &&
      node.type !== 'chart-radar' &&
      node.type !== 'chart-circle-pack' &&
      node.type !== 'chart-map' &&
      node.type !== 'chart-funnel' &&
      node.type !== 'chart-sunburst' &&
      node.type !== 'chart-tree' &&
      node.type !== 'chart-sankey' ? (
        <>
          <CollapsibleInspectorGroup
            title="横轴列表"
            badge={`${(node.chartConfig?.xAxisList && node.chartConfig.xAxisList.length > 0 ? node.chartConfig.xAxisList : [{}]).length} 条`}
            defaultOpen={false}
          >
            {(() => {
              const isHoriz =
                node.type === 'chart-hbar' ||
                node.type === 'chart-stacked-hbar' ||
                node.type === 'chart-percent-hbar' ||
                node.type === 'chart-butterfly' ||
                node.type === 'chart-rank'
              const isValueX = isHoriz || node.type === 'chart-dot' || node.type === 'chart-scatter' || node.type === 'chart-bubble'
              const defaultXAxis: NonNullable<NonNullable<Node2D['chartConfig']>['xAxisList']>[number] = {
                name: node.chartConfig?.xAxisName ?? '',
                type: (isValueX ? 'value' : 'category') as 'category' | 'value' | 'time' | 'log',
                position: 'bottom' as const,
                visible: node.chartConfig?.showXAxis !== false,
                reverse: false,
                offset: 0,
                boundaryGap: node.type === 'chart-bar' || node.type === 'chart-stacked-column' || node.type === 'chart-histogram',
                showAxisLine: true,
                axisLineColor: '#475569',
                showAxisTick: false,
                labelColor: node.chartConfig?.axisColor ?? '#94a3b8',
                labelFontSize: node.chartConfig?.axisFontSize ?? 10,
                labelRotate: node.chartConfig?.xAxisLabelRotate ?? 0,
                labelFormatter: '',
                showSplitLine: isValueX && node.chartShowGrid !== false,
                splitLineType: (node.chartConfig?.splitLineType ?? 'dashed') as 'dashed' | 'solid' | 'dotted',
                splitLineColor: node.chartConfig?.splitLineColor ?? '#334155',
              }
              const list =
                node.chartConfig?.xAxisList && node.chartConfig.xAxisList.length > 0
                  ? node.chartConfig.xAxisList
                  : [defaultXAxis]
              const setList = (next: typeof list) =>
                onChange({ chartConfig: { ...(node.chartConfig ?? {}), xAxisList: next } })
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">支持多条底部/顶部横轴独立配置</span>
                    <button
                      type="button"
                      onClick={() =>
                        setList([
                          ...list,
                          {
                            ...defaultXAxis,
                            name: `横轴${list.length + 1}`,
                            position: list.length % 2 === 1 ? 'top' : 'bottom',
                            offset: list.length >= 2 ? 24 : 0,
                            showSplitLine: false,
                          },
                        ])
                      }
                      className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
                    >
                      + 添加横轴
                    </button>
                  </div>
                  {list.map((ax, idx) => {
                    const patchAx = (patch: Partial<typeof ax>) =>
                      setList(list.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
                    return (
                      <div key={idx} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/70 p-2 text-[10px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-medium text-sky-300">横轴 X{idx + 1}</span>
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1 text-slate-400">
                              <input
                                type="checkbox"
                                checked={ax.visible !== false}
                                onChange={(e) => patchAx({ visible: e.target.checked })}
                                className="accent-sky-400"
                              />
                              显示
                            </label>
                            {list.length > 1 ? (
                              <button
                                type="button"
                                onClick={() => setList(list.filter((_, i) => i !== idx))}
                                className="text-rose-400 hover:underline"
                              >
                                删除
                              </button>
                            ) : null}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="space-y-0.5">
                            <span className="text-slate-400">名称 / 单位</span>
                            <input
                              type="text"
                              value={ax.name ?? ''}
                              placeholder="如：时间 / h"
                              onChange={(e) => patchAx({ name: e.target.value })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">轴类型</span>
                            <select
                              value={ax.type ?? (isValueX ? 'value' : 'category')}
                              onChange={(e) => patchAx({ type: e.target.value as 'category' | 'value' | 'time' | 'log' })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                            >
                              <option value="category">类目轴</option>
                              <option value="value">数值轴</option>
                              <option value="time">时间轴</option>
                              <option value="log">对数轴</option>
                            </select>
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">位置</span>
                            <select
                              value={ax.position ?? 'bottom'}
                              onChange={(e) => patchAx({ position: e.target.value as 'bottom' | 'top' })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                            >
                              <option value="bottom">底部</option>
                              <option value="top">顶部</option>
                            </select>
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">偏移 (px)</span>
                            <DraftNumberInput
                              min={0}
                              max={120}
                              value={ax.offset ?? 0}
                              onValueChange={(next) => patchAx({ offset: next })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">最小值 (留空自动)</span>
                            <input
                              type="number"
                              value={ax.min ?? ''}
                              placeholder="自动"
                              onChange={(e) => patchAx({ min: e.target.value === '' ? undefined : Number(e.target.value) })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">最大值 (留空自动)</span>
                            <input
                              type="number"
                              value={ax.max ?? ''}
                              placeholder="自动"
                              onChange={(e) => patchAx({ max: e.target.value === '' ? undefined : Number(e.target.value) })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">标签旋转 (°)</span>
                            <DraftNumberInput
                              min={-90}
                              max={90}
                              step={15}
                              value={ax.labelRotate ?? 0}
                              onValueChange={(next) => patchAx({ labelRotate: next })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">字号 (px)</span>
                            <DraftNumberInput
                              min={8}
                              max={18}
                              value={ax.labelFontSize ?? 10}
                              onValueChange={(next) => patchAx({ labelFontSize: next })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">标签格式</span>
                            <input
                              type="text"
                              value={ax.labelFormatter ?? ''}
                              placeholder="{value}"
                              onChange={(e) => patchAx({ labelFormatter: e.target.value })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-100"
                            />
                          </label>
                          <div className="flex items-end gap-1.5">
                            <label className="space-y-0.5">
                              <span className="text-slate-400">字色</span>
                              <input
                                type="color"
                                value={(ax.labelColor ?? '#94a3b8').startsWith('#') ? (ax.labelColor ?? '#94a3b8').slice(0, 7) : '#94a3b8'}
                                onChange={(e) => patchAx({ labelColor: e.target.value })}
                                className="block h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="text-slate-400">轴色</span>
                              <input
                                type="color"
                                value={(ax.axisLineColor ?? '#475569').startsWith('#') ? (ax.axisLineColor ?? '#475569').slice(0, 7) : '#475569'}
                                onChange={(e) => patchAx({ axisLineColor: e.target.value })}
                                className="block h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                              />
                            </label>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-800/80 pt-1.5 text-slate-300">
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={ax.showAxisLine !== false} onChange={(e) => patchAx({ showAxisLine: e.target.checked })} className="accent-sky-400" />
                            轴线
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={Boolean(ax.showAxisTick)} onChange={(e) => patchAx({ showAxisTick: e.target.checked })} className="accent-sky-400" />
                            刻度
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={Boolean(ax.reverse)} onChange={(e) => patchAx({ reverse: e.target.checked })} className="accent-sky-400" />
                            反向
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={Boolean(ax.showSplitLine)} onChange={(e) => patchAx({ showSplitLine: e.target.checked })} className="accent-sky-400" />
                            网格线
                          </label>
                        </div>
                        {ax.showSplitLine ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={ax.splitLineType ?? 'dashed'}
                              onChange={(e) => patchAx({ splitLineType: e.target.value as 'dashed' | 'solid' | 'dotted' })}
                              className="flex-1 rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-200"
                            >
                              <option value="dashed">虚线网格</option>
                              <option value="solid">实线网格</option>
                              <option value="dotted">点线网格</option>
                            </select>
                            <input
                              type="color"
                              value={(ax.splitLineColor ?? '#334155').startsWith('#') ? (ax.splitLineColor ?? '#334155').slice(0, 7) : '#334155'}
                              onChange={(e) => patchAx({ splitLineColor: e.target.value })}
                              className="h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                            />
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              )
            })()}
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup
            title="纵轴列表"
            badge={`${(node.chartConfig?.yAxisList && node.chartConfig.yAxisList.length > 0 ? node.chartConfig.yAxisList : [{}]).length} 条`}
            defaultOpen={false}
          >
            {(() => {
              const isHoriz =
                node.type === 'chart-hbar' ||
                node.type === 'chart-stacked-hbar' ||
                node.type === 'chart-percent-hbar' ||
                node.type === 'chart-butterfly' ||
                node.type === 'chart-rank'
              const defaultYAxis: NonNullable<NonNullable<Node2D['chartConfig']>['yAxisList']>[number] = {
                name: node.chartConfig?.yAxisName ?? '',
                type: (isHoriz ? 'category' : 'value') as 'value' | 'category' | 'time' | 'log',
                position: 'left' as const,
                visible: node.chartConfig?.showYAxis !== false,
                reverse: false,
                offset: 0,
                alignTicks: true,
                showAxisLine: true,
                axisLineColor: '#475569',
                showAxisTick: false,
                labelColor: node.chartConfig?.axisColor ?? '#94a3b8',
                labelFontSize: node.chartConfig?.axisFontSize ?? 10,
                labelRotate: 0,
                labelFormatter: '',
                showSplitLine: !isHoriz && node.chartShowGrid !== false,
                splitLineType: (node.chartConfig?.splitLineType ?? 'dashed') as 'dashed' | 'solid' | 'dotted',
                splitLineColor: node.chartConfig?.splitLineColor ?? '#334155',
              }
              const list =
                node.chartConfig?.yAxisList && node.chartConfig.yAxisList.length > 0
                  ? node.chartConfig.yAxisList
                  : [defaultYAxis]
              const setList = (next: typeof list) =>
                onChange({ chartConfig: { ...(node.chartConfig ?? {}), yAxisList: next } })
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">支持双 Y 轴 / 多纵轴（左/右侧）</span>
                    <button
                      type="button"
                      onClick={() =>
                        setList([
                          ...list,
                          {
                            ...defaultYAxis,
                            name: `纵轴${list.length + 1}`,
                            position: list.length % 2 === 1 ? 'right' : 'left',
                            offset: list.length >= 2 ? 40 : 0,
                            showSplitLine: false,
                          },
                        ])
                      }
                      className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
                    >
                      + 添加纵轴
                    </button>
                  </div>
                  {list.map((ax, idx) => {
                    const patchAx = (patch: Partial<typeof ax>) =>
                      setList(list.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
                    return (
                      <div key={idx} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/70 p-2 text-[10px]">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-medium text-emerald-300">纵轴 Y{idx + 1}</span>
                          <div className="flex items-center gap-2">
                            <label className="flex items-center gap-1 text-slate-400">
                              <input
                                type="checkbox"
                                checked={ax.visible !== false}
                                onChange={(e) => patchAx({ visible: e.target.checked })}
                                className="accent-sky-400"
                              />
                              显示
                            </label>
                            {list.length > 1 ? (
                              <button
                                type="button"
                                onClick={() => setList(list.filter((_, i) => i !== idx))}
                                className="text-rose-400 hover:underline"
                              >
                                删除
                              </button>
                            ) : null}
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="space-y-0.5">
                            <span className="text-slate-400">名称 / 单位</span>
                            <input
                              type="text"
                              value={ax.name ?? ''}
                              placeholder="如：℃ / kW"
                              onChange={(e) => patchAx({ name: e.target.value })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">轴类型</span>
                            <select
                              value={ax.type ?? (isHoriz ? 'category' : 'value')}
                              onChange={(e) => patchAx({ type: e.target.value as 'value' | 'category' | 'time' | 'log' })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                            >
                              <option value="value">数值轴</option>
                              <option value="category">类目轴</option>
                              <option value="time">时间轴</option>
                              <option value="log">对数轴</option>
                            </select>
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">位置</span>
                            <select
                              value={ax.position ?? 'left'}
                              onChange={(e) => patchAx({ position: e.target.value as 'left' | 'right' })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-100"
                            >
                              <option value="left">左侧</option>
                              <option value="right">右侧</option>
                            </select>
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">偏移 (px)</span>
                            <DraftNumberInput
                              min={0}
                              max={120}
                              value={ax.offset ?? 0}
                              onValueChange={(next) => patchAx({ offset: next })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">最小值 (留空自动)</span>
                            <input
                              type="number"
                              value={ax.min ?? ''}
                              placeholder="自动"
                              onChange={(e) => patchAx({ min: e.target.value === '' ? undefined : Number(e.target.value) })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">最大值 (留空自动)</span>
                            <input
                              type="number"
                              value={ax.max ?? ''}
                              placeholder="自动"
                              onChange={(e) => patchAx({ max: e.target.value === '' ? undefined : Number(e.target.value) })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">分割段数</span>
                            <input
                              type="number"
                              min={2}
                              max={20}
                              value={ax.splitNumber ?? ''}
                              placeholder="默认 5"
                              onChange={(e) => patchAx({ splitNumber: e.target.value === '' ? undefined : Math.max(2, Number(e.target.value)) })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">字号 (px)</span>
                            <DraftNumberInput
                              min={8}
                              max={18}
                              value={ax.labelFontSize ?? 10}
                              onValueChange={(next) => patchAx({ labelFontSize: next })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">标签格式</span>
                            <input
                              type="text"
                              value={ax.labelFormatter ?? ''}
                              placeholder="{value}%"
                              onChange={(e) => patchAx({ labelFormatter: e.target.value })}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-slate-100"
                            />
                          </label>
                          <div className="flex items-end gap-1.5">
                            <label className="space-y-0.5">
                              <span className="text-slate-400">字色</span>
                              <input
                                type="color"
                                value={(ax.labelColor ?? '#94a3b8').startsWith('#') ? (ax.labelColor ?? '#94a3b8').slice(0, 7) : '#94a3b8'}
                                onChange={(e) => patchAx({ labelColor: e.target.value })}
                                className="block h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="text-slate-400">轴色</span>
                              <input
                                type="color"
                                value={(ax.axisLineColor ?? '#475569').startsWith('#') ? (ax.axisLineColor ?? '#475569').slice(0, 7) : '#475569'}
                                onChange={(e) => patchAx({ axisLineColor: e.target.value })}
                                className="block h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                              />
                            </label>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-slate-800/80 pt-1.5 text-slate-300">
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={ax.showAxisLine !== false} onChange={(e) => patchAx({ showAxisLine: e.target.checked })} className="accent-sky-400" />
                            轴线
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={Boolean(ax.showAxisTick)} onChange={(e) => patchAx({ showAxisTick: e.target.checked })} className="accent-sky-400" />
                            刻度
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={Boolean(ax.reverse)} onChange={(e) => patchAx({ reverse: e.target.checked })} className="accent-sky-400" />
                            反向
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={ax.alignTicks !== false} onChange={(e) => patchAx({ alignTicks: e.target.checked })} className="accent-sky-400" />
                            对齐刻度
                          </label>
                          <label className="flex items-center gap-1">
                            <input type="checkbox" checked={ax.showSplitLine !== false} onChange={(e) => patchAx({ showSplitLine: e.target.checked })} className="accent-sky-400" />
                            网格线
                          </label>
                        </div>
                        {ax.showSplitLine !== false ? (
                          <div className="flex items-center gap-1.5">
                            <select
                              value={ax.splitLineType ?? 'dashed'}
                              onChange={(e) => patchAx({ splitLineType: e.target.value as 'dashed' | 'solid' | 'dotted' })}
                              className="flex-1 rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-slate-200"
                            >
                              <option value="dashed">虚线网格</option>
                              <option value="solid">实线网格</option>
                              <option value="dotted">点线网格</option>
                            </select>
                            <input
                              type="color"
                              value={(ax.splitLineColor ?? '#334155').startsWith('#') ? (ax.splitLineColor ?? '#334155').slice(0, 7) : '#334155'}
                              onChange={(e) => patchAx({ splitLineColor: e.target.value })}
                              className="h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                            />
                          </div>
                        ) : null}
                      </div>
                    )
                  })}
                </div>
              )
            })()}
          </CollapsibleInspectorGroup>
        </>
      ) : null}

      {node.type === 'gauge' ? (
        <>
          <CollapsibleInspectorGroup
            title="表盘弧线列表"
            badge={`${(node.chartConfig?.gaugeLines !== undefined ? node.chartConfig.gaugeLines : [{ radius: 100, width: node.chartConfig?.lineWidth ?? 10, color: node.chartConfig?.gaugeTrackColor ?? '#334155', cap: 'round' as const, fitValueColor: Boolean(node.chartConfig?.gaugeFitValueColor), splitSegments: node.chartConfig?.gaugeSplitSegments ?? [] }]).length} 条`}
            defaultOpen={false}
          >
            {(() => {
              const defaultLines = [
                {
                  radius: 100,
                  width: node.chartConfig?.lineWidth ?? 10,
                  color: node.chartConfig?.gaugeTrackColor ?? '#334155',
                  cap: 'round' as const,
                  fitValueColor: Boolean(node.chartConfig?.gaugeFitValueColor),
                  splitSegments: node.chartConfig?.gaugeSplitSegments ?? [],
                },
              ]
              const lines = node.chartConfig?.gaugeLines !== undefined ? node.chartConfig.gaugeLines : defaultLines
              const setLines = (next: typeof lines) =>
                onChange({ chartConfig: { ...(node.chartConfig ?? {}), gaugeLines: next } })
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">支持多层同心环与分段告警色</span>
                    <button
                      type="button"
                      onClick={() =>
                        setLines([
                          ...lines,
                          {
                            radius: Math.max(40, 100 - lines.length * 14),
                            width: 6,
                            color: '#334155',
                            cap: 'round',
                            fitValueColor: false,
                            splitSegments: [],
                          },
                        ])
                      }
                      className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
                    >
                      + 添加弧线
                    </button>
                  </div>
                  {lines.length === 0 ? (
                    <p className="text-[10px] text-slate-500">已隐藏所有表盘弧线，点击「+ 添加弧线」新增。</p>
                  ) : (
                    lines.map((ln, idx) => {
                      const segs = ln.splitSegments ?? []
                      const updateLine = (patch: Partial<typeof ln>) =>
                        setLines(lines.map((item, i) => (i === idx ? { ...item, ...patch } : item)))
                      return (
                        <div key={idx} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/70 p-2">
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1.5">
                              <input
                                type="color"
                                value={ln.color.startsWith('#') ? ln.color.slice(0, 7) : '#334155'}
                                onChange={(e) => updateLine({ color: e.target.value })}
                                className="h-5 w-6 cursor-pointer rounded border border-slate-700 bg-transparent"
                              />
                              <select
                                value={ln.cap ?? 'round'}
                                onChange={(e) => updateLine({ cap: e.target.value as 'butt' | 'round' | 'square' })}
                                className="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200"
                              >
                                <option value="butt">平头</option>
                                <option value="round">圆头</option>
                                <option value="square">方头</option>
                              </select>
                              <label className="flex items-center gap-1 text-[10px] text-slate-400">
                                <input
                                  type="checkbox"
                                  checked={Boolean(ln.fitValueColor)}
                                  onChange={(e) => updateLine({ fitValueColor: e.target.checked })}
                                  className="accent-sky-400"
                                />
                                随值变色
                              </label>
                            </div>
                            <button
                              type="button"
                              onClick={() => setLines(lines.filter((_, i) => i !== idx))}
                              className="text-[10px] text-rose-400 hover:underline"
                            >
                              删
                            </button>
                          </div>
                          <div className="grid grid-cols-2 gap-1 text-[10px]">
                            <label className="space-y-0.5">
                              <span className="text-slate-400">半径%</span>
                              <DraftNumberInput
                                min={20}
                                max={110}
                                value={ln.radius}
                                onValueChange={(next) => updateLine({ radius: next })}
                                className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="text-slate-400">线宽px</span>
                              <DraftNumberInput
                                min={1}
                                max={32}
                                value={ln.width}
                                onValueChange={(next) => updateLine({ width: next })}
                                className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                              />
                            </label>
                          </div>
                          <div className="space-y-1 border-t border-slate-800/80 pt-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] text-slate-400">分段色带</span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateLine({
                                    splitSegments:
                                      segs.length === 0
                                        ? [
                                            { to: 30, color: '#22c55e' },
                                            { to: 75, color: '#38bdf8' },
                                            { to: node.maxValue ?? 100, color: '#ef4444' },
                                          ]
                                        : [...segs, { to: node.maxValue ?? 100, color: '#f59e0b' }],
                                  })
                                }
                                className="text-[10px] text-sky-400 hover:underline"
                              >
                                + 分段
                              </button>
                            </div>
                            {segs.map((seg, sIdx) => (
                              <div key={sIdx} className="flex items-center gap-1">
                                <input
                                  type="color"
                                  value={seg.color}
                                  onChange={(e) =>
                                    updateLine({ splitSegments: segs.map((s, si) => (si === sIdx ? { ...s, color: e.target.value } : s)) })
                                  }
                                  className="h-4 w-5 cursor-pointer rounded border border-slate-700 bg-transparent"
                                />
                                <span className="text-[10px] text-slate-500">至</span>
                                <DraftNumberInput
                                  value={seg.to}
                                  onValueChange={(next) =>
                                    updateLine({ splitSegments: segs.map((s, si) => (si === sIdx ? { ...s, to: next } : s)) })
                                  }
                                  className="w-14 flex-1 rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-[10px] text-slate-100"
                                />
                                <button
                                  type="button"
                                  onClick={() => updateLine({ splitSegments: segs.filter((_, si) => si !== sIdx) })}
                                  className="text-[10px] text-rose-400 hover:underline"
                                >
                                  ×
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )
                    })
                  )}
                </div>
              )
            })()}
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup
            title="刻度线列表"
            badge={`${(node.chartConfig?.gaugeTicks !== undefined ? node.chartConfig.gaugeTicks : [{ position: 'inside' as const, radius: 86, interval: 20, length: 9, width: 1.8, color: '#cbd5e1' }, { position: 'inside' as const, radius: 86, interval: 5, length: 5, width: 1, color: '#64748b' }]).length} 层`}
            defaultOpen={false}
          >
            {(() => {
              const defaultTicks = [
                { position: 'inside' as const, radius: 86, interval: 20, length: 9, width: 1.8, color: '#cbd5e1' },
                { position: 'inside' as const, radius: 86, interval: 5, length: 5, width: 1, color: '#64748b' },
              ]
              const ticks = node.chartConfig?.gaugeTicks !== undefined ? node.chartConfig.gaugeTicks : defaultTicks
              const setTicks = (next: typeof ticks) =>
                onChange({ chartConfig: { ...(node.chartConfig ?? {}), gaugeTicks: next } })
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">主刻度 / 次刻度多层叠加</span>
                    <button
                      type="button"
                      onClick={() =>
                        setTicks([...ticks, { position: 'inside', radius: 86, interval: 10, length: 6, width: 1.2, color: '#94a3b8' }])
                      }
                      className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
                    >
                      + 添加刻度层
                    </button>
                  </div>
                  {ticks.length === 0 ? (
                    <p className="text-[10px] text-slate-500">已隐藏刻度线，点击「+ 添加刻度层」新增。</p>
                  ) : (
                    ticks.map((tk, idx) => (
                      <div key={idx} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/70 p-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={tk.color.startsWith('#') ? tk.color.slice(0, 7) : '#cbd5e1'}
                              onChange={(e) => setTicks(ticks.map((item, i) => (i === idx ? { ...item, color: e.target.value } : item)))}
                              className="h-5 w-6 cursor-pointer rounded border border-slate-700 bg-transparent"
                            />
                            <select
                              value={tk.position}
                              onChange={(e) =>
                                setTicks(ticks.map((item, i) => (i === idx ? { ...item, position: e.target.value as 'inside' | 'outside' } : item)))
                              }
                              className="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200"
                            >
                              <option value="inside">内侧</option>
                              <option value="outside">外侧</option>
                            </select>
                          </div>
                          <button
                            type="button"
                            onClick={() => setTicks(ticks.filter((_, i) => i !== idx))}
                            className="text-[10px] text-rose-400 hover:underline"
                          >
                            删除
                          </button>
                        </div>
                        <div className="grid grid-cols-4 gap-1 text-[10px]">
                          <label className="space-y-0.5">
                            <span className="text-slate-400">步长</span>
                            <DraftNumberInput
                              min={1}
                              value={tk.interval}
                              onValueChange={(next) => setTicks(ticks.map((item, i) => (i === idx ? { ...item, interval: next } : item)))}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">长度</span>
                            <DraftNumberInput
                              min={2}
                              max={24}
                              value={tk.length}
                              onValueChange={(next) => setTicks(ticks.map((item, i) => (i === idx ? { ...item, length: next } : item)))}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">粗细</span>
                            <DraftNumberInput
                              min={0.5}
                              max={6}
                              step={0.5}
                              value={tk.width}
                              onValueChange={(next) => setTicks(ticks.map((item, i) => (i === idx ? { ...item, width: next } : item)))}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">半径%</span>
                            <DraftNumberInput
                              min={30}
                              max={110}
                              value={tk.radius}
                              onValueChange={(next) => setTicks(ticks.map((item, i) => (i === idx ? { ...item, radius: next } : item)))}
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-slate-100"
                            />
                          </label>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )
            })()}
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup
            title="图标刻度列表"
            badge={`${(node.chartConfig?.gaugeIconTicks ?? []).length} 层`}
            defaultOpen={false}
          >
            {(() => {
              const iconTicks = node.chartConfig?.gaugeIconTicks ?? []
              const setIconTicks = (next: typeof iconTicks) =>
                onChange({ chartConfig: { ...(node.chartConfig ?? {}), gaugeIconTicks: next } })
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">沿表盘圆弧分布的图标刻度</span>
                    <button
                      type="button"
                      onClick={() =>
                        setIconTicks([
                          ...iconTicks,
                          { icon: 'circle', color: '#38bdf8', radius: 92, interval: 20, size: 6, autoRotate: true },
                        ])
                      }
                      className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
                    >
                      + 添加图标刻度
                    </button>
                  </div>
                  {iconTicks.length === 0 ? (
                    <p className="text-[10px] text-slate-500">未配置图标刻度，点击「+ 添加图标刻度」新增圆点/三角/菱形刻度。</p>
                  ) : (
                    iconTicks.map((it, idx) => (
                      <div key={idx} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/70 p-2">
                        <div className="flex items-center justify-between gap-1">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={it.color.startsWith('#') ? it.color.slice(0, 7) : '#38bdf8'}
                              onChange={(e) => setIconTicks(iconTicks.map((item, i) => (i === idx ? { ...item, color: e.target.value } : item)))}
                              className="h-5 w-6 cursor-pointer rounded border border-slate-700 bg-transparent"
                            />
                            <select
                              value={it.icon}
                              onChange={(e) =>
                                setIconTicks(
                                  iconTicks.map((item, i) =>
                                    i === idx ? { ...item, icon: e.target.value as 'circle' | 'diamond' | 'triangle' | 'rect' | 'star' } : item,
                                  ),
                                )
                              }
                              className="rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-[10px] text-slate-200"
                            >
                              <option value="circle">圆点</option>
                              <option value="diamond">菱形</option>
                              <option value="triangle">三角</option>
                              <option value="rect">方块</option>
                              <option value="star">星形</option>
                            </select>
                            <label className="flex items-center gap-1 text-[10px] text-slate-400">
                              <input
                                type="checkbox"
                                checked={it.autoRotate !== false}
                                onChange={(e) =>
                                  setIconTicks(iconTicks.map((item, i) => (i === idx ? { ...item, autoRotate: e.target.checked } : item)))
                                }
                                className="accent-sky-400"
                              />
                              旋转
                            </label>
                          </div>
                          <button
                            type="button"
                            onClick={() => setIconTicks(iconTicks.filter((_, i) => i !== idx))}
                            className="text-[10px] text-rose-400 hover:underline"
                          >
                            删除
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-1 text-[10px]">
                          <label className="space-y-0.5">
                            <span className="text-slate-400">步长</span>
                            <DraftNumberInput
                              min={1}
                              value={it.interval}
                              onValueChange={(next) =>
                                setIconTicks(iconTicks.map((item, i) => (i === idx ? { ...item, interval: next } : item)))
                              }
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">尺寸px</span>
                            <DraftNumberInput
                              min={2}
                              max={24}
                              value={it.size}
                              onValueChange={(next) =>
                                setIconTicks(iconTicks.map((item, i) => (i === idx ? { ...item, size: next } : item)))
                              }
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">半径%</span>
                            <DraftNumberInput
                              min={20}
                              max={115}
                              value={it.radius}
                              onValueChange={(next) =>
                                setIconTicks(iconTicks.map((item, i) => (i === idx ? { ...item, radius: next } : item)))
                              }
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-slate-100"
                            />
                          </label>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )
            })()}
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup
            title="刻度数字列表"
            badge={`${(node.chartConfig?.gaugeLabels !== undefined ? node.chartConfig.gaugeLabels : node.chartConfig?.gaugeShowScaleLabels === false ? [] : [{ radius: node.chartConfig?.gaugeLabelRadius ?? 64, interval: node.chartConfig?.gaugeLabelInterval ?? 20, color: node.chartConfig?.labelColor ?? '#94a3b8', fontSize: node.chartConfig?.labelFontSize ?? 10, formatter: node.chartConfig?.gaugeLabelFormatter ?? '{value}' }]).length} 层`}
            defaultOpen={false}
          >
            {(() => {
              const defaultLabels =
                node.chartConfig?.gaugeShowScaleLabels === false
                  ? []
                  : [
                      {
                        radius: node.chartConfig?.gaugeLabelRadius ?? 64,
                        interval: node.chartConfig?.gaugeLabelInterval ?? 20,
                        color: node.chartConfig?.labelColor ?? '#94a3b8',
                        fontSize: node.chartConfig?.labelFontSize ?? 10,
                        formatter: node.chartConfig?.gaugeLabelFormatter ?? '{value}',
                      },
                    ]
              const labels = node.chartConfig?.gaugeLabels !== undefined ? node.chartConfig.gaugeLabels : defaultLabels
              const setLabels = (next: typeof labels) =>
                onChange({ chartConfig: { ...(node.chartConfig ?? {}), gaugeLabels: next } })
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">支持多层数字与 {'{value}'} 模板</span>
                    <button
                      type="button"
                      onClick={() =>
                        setLabels([
                          ...labels,
                          { radius: 64, interval: 20, color: '#94a3b8', fontSize: 10, formatter: '{value}' },
                        ])
                      }
                      className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
                    >
                      + 添加数字层
                    </button>
                  </div>
                  {labels.length === 0 ? (
                    <p className="text-[10px] text-slate-500">已隐藏圆弧刻度数字，点击「+ 添加数字层」新增。</p>
                  ) : (
                    labels.map((lb, idx) => (
                      <div key={idx} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/70 p-2">
                        <div className="flex items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <input
                              type="color"
                              value={lb.color.startsWith('#') ? lb.color.slice(0, 7) : '#94a3b8'}
                              onChange={(e) => setLabels(labels.map((item, i) => (i === idx ? { ...item, color: e.target.value } : item)))}
                              className="h-5 w-6 cursor-pointer rounded border border-slate-700 bg-transparent"
                            />
                            <input
                              type="text"
                              value={lb.formatter ?? '{value}'}
                              placeholder="{value}"
                              onChange={(e) => setLabels(labels.map((item, i) => (i === idx ? { ...item, formatter: e.target.value } : item)))}
                              className="w-24 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-100"
                            />
                          </div>
                          <button
                            type="button"
                            onClick={() => setLabels(labels.filter((_, i) => i !== idx))}
                            className="text-[10px] text-rose-400 hover:underline"
                          >
                            删除
                          </button>
                        </div>
                        <div className="grid grid-cols-3 gap-1 text-[10px]">
                          <label className="space-y-0.5">
                            <span className="text-slate-400">步长</span>
                            <DraftNumberInput
                              min={1}
                              value={lb.interval}
                              onValueChange={(next) =>
                                setLabels(labels.map((item, i) => (i === idx ? { ...item, interval: next } : item)))
                              }
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">字号px</span>
                            <DraftNumberInput
                              min={8}
                              max={24}
                              value={lb.fontSize}
                              onValueChange={(next) =>
                                setLabels(labels.map((item, i) => (i === idx ? { ...item, fontSize: next } : item)))
                              }
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-slate-100"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-slate-400">半径%</span>
                            <DraftNumberInput
                              min={20}
                              max={115}
                              value={lb.radius}
                              onValueChange={(next) =>
                                setLabels(labels.map((item, i) => (i === idx ? { ...item, radius: next } : item)))
                              }
                              className="w-full rounded border border-slate-700 bg-slate-900 px-1 py-0.5 text-right text-slate-100"
                            />
                          </label>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )
            })()}
          </CollapsibleInspectorGroup>
        </>
      ) : null}

      {node.type === 'liquid' ? (
        <CollapsibleInspectorGroup
          title="波浪配置"
          badge={`${(node.chartConfig?.liquidWaves && node.chartConfig.liquidWaves.length > 0 ? node.chartConfig.liquidWaves : [{ color: node.stroke || '#38bdf8', length: 56, height: 6, speed: 1, opacity: 0.8 }, { color: '#0ea5e9', length: 44, height: 5, speed: 1.5, opacity: 0.42 }]).length} 层`}
          defaultOpen
        >
          {(() => {
            const defaultWaves = [
              { color: node.stroke || '#38bdf8', length: 56, height: 6, speed: 1, opacity: 0.8 },
              { color: node.chartConfig?.liquidBackWaveColor ?? '#0ea5e9', length: 44, height: 5, speed: 1.5, opacity: 0.42 },
            ]
            const waves =
              node.chartConfig?.liquidWaves && node.chartConfig.liquidWaves.length > 0
                ? node.chartConfig.liquidWaves
                : defaultWaves
            const wavePalette = ['#38bdf8', '#0ea5e9', '#22d3ee', '#34d399', '#818cf8']
            const setWaves = (next: typeof waves) => {
              onChange({ chartConfig: { ...(node.chartConfig ?? {}), liquidWaves: next } })
            }
            return (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400">支持叠加多层独立水波</span>
                  <button
                    type="button"
                    onClick={() =>
                      setWaves([
                        ...waves,
                        {
                          color: wavePalette[waves.length % wavePalette.length]!,
                          length: Math.max(24, 56 - waves.length * 8),
                          height: 5,
                          speed: Number((1 + waves.length * 0.4).toFixed(1)),
                          opacity: 0.5,
                        },
                      ])
                    }
                    className="rounded border border-sky-500/40 px-1.5 py-0.5 text-[10px] text-sky-300 hover:bg-sky-500/15"
                  >
                    + 添加水波
                  </button>
                </div>
                {waves.map((wave, idx) => (
                  <div key={idx} className="space-y-1.5 rounded border border-slate-800 bg-slate-950/70 p-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="color"
                          value={wave.color.startsWith('#') ? wave.color.slice(0, 7) : '#38bdf8'}
                          onChange={(e) =>
                            setWaves(waves.map((wItem, i) => (i === idx ? { ...wItem, color: e.target.value } : wItem)))
                          }
                          className="h-5 w-7 cursor-pointer rounded border border-slate-700 bg-transparent"
                        />
                        <span className="text-[11px] font-medium text-slate-200">水波 #{idx + 1}</span>
                      </div>
                      {waves.length > 1 ? (
                        <button
                          type="button"
                          onClick={() => setWaves(waves.filter((_, i) => i !== idx))}
                          className="text-[10px] text-rose-400 hover:underline"
                        >
                          删除
                        </button>
                      ) : null}
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[10px]">
                      <label className="space-y-0.5">
                        <span className="text-slate-400">波长</span>
                        <DraftNumberInput
                          min={12}
                          max={200}
                          value={wave.length}
                          onValueChange={(next) =>
                            setWaves(waves.map((wItem, i) => (i === idx ? { ...wItem, length: next } : wItem)))
                          }
                          className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-slate-400">波高</span>
                        <DraftNumberInput
                          min={1}
                          max={24}
                          value={wave.height}
                          onValueChange={(next) =>
                            setWaves(waves.map((wItem, i) => (i === idx ? { ...wItem, height: next } : wItem)))
                          }
                          className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                        />
                      </label>
                      <label className="space-y-0.5">
                        <span className="text-slate-400">流速</span>
                        <DraftNumberInput
                          min={0.1}
                          max={6}
                          step={0.1}
                          value={wave.speed}
                          onValueChange={(next) =>
                            setWaves(waves.map((wItem, i) => (i === idx ? { ...wItem, speed: next } : wItem)))
                          }
                          className="w-full rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-right text-slate-100"
                        />
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            )
          })()}
        </CollapsibleInspectorGroup>
      ) : null}

      {iconMode ? (
        <>
          <CollapsibleInspectorGroup title="控制" defaultOpen>
            <div className="grid grid-cols-2 gap-x-3 gap-y-1.5">
              {renderToggle('selectable', '可选择', true)}
              {renderToggle('movable', '可移动', true)}
              {renderToggle('editable', '可编辑', true)}
              {renderToggle('pixelPerfect', '像素对齐', true)}
              {renderToggle('interactive', '可交互', true)}
              {renderToggle('visible', '可见', true)}
              {renderToggle('gray', '灰度', false)}
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title="变换" defaultOpen>
            <div className="space-y-1.5">
              {renderNumber('x', 'X', 0, 1)}
              {renderNumber('y', 'Y', 0, 1)}
              {renderNumber('width', '宽', 140, 1)}
              {renderNumber('height', '高', 84, 1)}
              {renderNumber('anchorX', '锚点 X', 0, 0.01, 0, 1)}
              {renderNumber('anchorY', '锚点 Y', 0, 0.01, 0, 1)}
              {renderNumber('scaleX', 'X 缩放', 1, 0.01)}
              {renderNumber('scaleY', 'Y 缩放', 1, 0.01)}
              {renderNumber('rotation', '旋转 (°)', 0, 1)}
              {renderField({ kind: 'range', key: 'opacity', label: '不透明度', min: 0, max: 1, step: 0.05, suffix: '' })}
              {renderNumber('clipPercentage', '裁剪比例', 1, 0.01, 0, 1)}
              {renderField({
                kind: 'select',
                key: 'clipDirection',
                label: '裁剪方向',
                options: [
                  { value: 'none', label: '无' },
                  { value: 'left', label: '从左' },
                  { value: 'right', label: '从右' },
                  { value: 'top', label: '从上' },
                  { value: 'bottom', label: '从下' },
                ],
              })}
              {renderField({
                kind: 'select',
                key: 'cursor',
                label: '鼠标样式',
                options: [
                  { value: 'default', label: '默认' },
                  { value: 'pointer', label: '指针' },
                  { value: 'move', label: '移动' },
                  { value: 'crosshair', label: '十字' },
                  { value: 'not-allowed', label: '禁用' },
                ],
              })}
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title="基础" defaultOpen>
            <div className="space-y-1.5">
              <label className="block space-y-1">
                <span className="text-[10px] text-slate-400">名称</span>
                <input
                  value={node.name}
                  onChange={(e) => onChange({ name: e.target.value })}
                  className="w-full rounded border border-slate-700 bg-slate-950 px-2 py-1 text-slate-100 outline-none focus:border-sky-500"
                />
              </label>
              {renderField({ kind: 'text', key: 'prefix', label: '前缀', placeholder: '可选前缀' })}
              {renderField({
                kind: 'select',
                key: 'state',
                label: '状态',
                options: [
                  { value: '', label: '默认' },
                  ...stateOptions,
                ],
              })}
            </div>
          </CollapsibleInspectorGroup>

          <CollapsibleInspectorGroup title="阴影" defaultOpen>
            <div className="space-y-1.5">
              {renderToggle('shadowEnabled', '启用阴影', false)}
              {renderToggle('shadowInset', '内阴影', false)}
              {renderField({ kind: 'color', key: 'shadowColor', label: '阴影颜色', fallback: '#000000' })}
              {renderNumber('shadowBlur', '模糊', 6, 1, 0)}
              {renderNumber('shadowOffsetX', '偏移 X', 3, 1)}
              {renderNumber('shadowOffsetY', '偏移 Y', 3, 1)}
            </div>
          </CollapsibleInspectorGroup>
        </>
      ) : null}

      {!iconMode ? (
        <>
          {!hasDataBinding && !isDataBindingDisabledType(node.type) ? (
            <section className="rounded-lg border border-dashed border-slate-700 bg-slate-950/60 p-2 text-[11px] text-slate-400">
              <div className="flex items-center justify-between gap-2">
                <span>纯静态装饰图元（未启用数据与交互）</span>
                <button
                  type="button"
                  onClick={onEnableDataBinding}
                  className="flex shrink-0 items-center gap-0.5 rounded bg-emerald-600/20 px-1.5 py-0.5 text-[10px] text-emerald-300 hover:bg-emerald-600/35"
                >
                  <Sparkles className="size-3" /> 启用数据
                </button>
              </div>
            </section>
          ) : null}
        </>
      ) : null}
      {bindModal ? (
        isAssetDesignMode ? (
          <PropertyBindingDialog
            key={`${node.id}-${bindModal.property}`}
            open
            title={bindModal.label}
            targetProperty={bindModal.property}
            valueType={bindModal.valueType}
            availableProps={availableIconProps}
            initialAttrs={parseBoundAttrs(getBindingFor(bindModal.property))}
            initialExpression={getBindingFor(bindModal.property)?.expression}
            onCreateProp={onCreateIconProp}
            onClose={() => setBindModal(null)}
            onConfirm={(res) => savePropertyBinding(res.boundAttrs, res.expression)}
          />
        ) : (
          <DataSourceBindingDialog
            key={`${node.id}-ds-${bindModal.property}`}
            open
            title={bindModal.label}
            targetProperty={bindModal.property}
            valueType={bindModal.valueType}
            initialBinding={getBindingFor(bindModal.property)}
            onClose={() => setBindModal(null)}
            onConfirm={(slot) => saveDataSourceBinding(slot)}
          />
        )
      ) : null}
      {codeModal ? (
        <CodeEditorModal
          open
          title={codeModal.title}
          mode={codeModal.mode}
          functionArgs={codeModal.functionArgs}
          value={codeModal.value}
          sampleCode={codeModal.sampleCode}
          onClose={() => setCodeModal(null)}
          onSave={(nextVal) => {
            if (codeModal.key === 'mediaUrl') {
              onChange({ mediaUrl: nextVal })
            } else {
              onChange({
                widgetConfig: {
                  ...(node.widgetConfig ?? {}),
                  [codeModal.key]: nextVal,
                },
              })
            }
          }}
        />
      ) : null}
    </div>
  )
}
