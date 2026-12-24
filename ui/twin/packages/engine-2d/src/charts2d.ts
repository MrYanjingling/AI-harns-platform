import { resolveSankeyChartConfig, resolveSankeyLayout } from './sankeyChartStyle'
import type { Node2D } from '@twin-studio/schema'
import { resolveAxisChartConfig } from './axisChartStyle'
import { resolveWordCloudConfig } from './wordCloudStyle'
import { resolveWordCloudLayout, wordCloudColorToCss } from './wordCloudDraw'
import { resolveFunnelConfig, getFunnelItems } from './funnelStyle'
import { resolveChordConfig } from './chordStyle'
import { getRankItems, resolveRankChartConfig, type RankSourceItem } from './rankChartStyle'
import { chordColorToCss, resolveChordLayout } from './chordDraw'
import { funnelColorToCss, resolveFunnelLayout } from './funnelDraw'
import { getRadarIndicators, getRadarSeries, resolveRadarConfig } from './radarStyle'
import { getTidyTreeItems, resolveTidyTreeConfig } from './tidyTreeStyle'
import { getBubbleChartCategories, getBubbleChartSeries, resolveBubbleChartConfig } from './bubbleChartStyle'
import { getSunburstItems, getSunburstLabel, mergeSunburstItemStyle, mergeSunburstLabelStyle, resolveSunburstConfig } from './sunburstStyle'
import type * as echarts from 'echarts'

const PALETTE = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee', '#fb7185']

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '').trim()
  if (clean.length === 3) {
    const r = parseInt(clean[0]! + clean[0]!, 16)
    const g = parseInt(clean[1]! + clean[1]!, 16)
    const b = parseInt(clean[2]! + clean[2]!, 16)
    return `rgba(${r},${g},${b},${alpha})`
  }
  if (clean.length >= 6) {
    const r = parseInt(clean.slice(0, 2), 16)
    const g = parseInt(clean.slice(2, 4), 16)
    const b = parseInt(clean.slice(4, 6), 16)
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r},${g},${b},${alpha})`
    }
  }
  return hex
}

function vGrad(color: string, topAlpha = 0.95, bottomAlpha = 0.25) {
  return {
    type: 'linear' as const,
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: hexToRgba(color, topAlpha) },
      { offset: 1, color: hexToRgba(color, bottomAlpha) },
    ],
  }
}

function hGrad(color: string, leftAlpha = 0.3, rightAlpha = 0.95) {
  return {
    type: 'linear' as const,
    x: 0,
    y: 0,
    x2: 1,
    y2: 0,
    colorStops: [
      { offset: 0, color: hexToRgba(color, leftAlpha) },
      { offset: 1, color: hexToRgba(color, rightAlpha) },
    ],
  }
}

export function buildEChartsOption(node: Node2D): echarts.EChartsOption {
  const cfg = node.chartConfig ?? {}
  const cd = node.chartData
  const customCats = cd?.categories && cd.categories.length > 0 ? cd.categories : undefined
  const customSeries = cd?.series && cd.series.length > 0 ? (cd.series as unknown as MixedSeriesInput[]) : undefined
  const primaryColor = node.stroke && node.stroke !== 'transparent' ? node.stroke : PALETTE[0]!
  const palette = cfg.colors && cfg.colors.length > 0 ? cfg.colors : [primaryColor, ...PALETTE.slice(1)]
  const pickColor = (idx: number) => palette[idx % palette.length]!

  const titleText = (node.text ?? '').trim()
  const hasTitle = titleText.length > 0
  const titleAlign = cfg.titleAlign ?? 'left'
  const title = hasTitle
    ? {
        show: true,
        text: titleText,
        left: titleAlign === 'center' ? 'center' : titleAlign === 'right' ? 'right' : 8,
        top: 6,
        textStyle: { color: node.textColor ?? '#e2e8f0', fontSize: cfg.titleFontSize ?? 12, fontWeight: 600 },
      }
    : { show: false }

  const legendPos = cfg.legendPosition ?? 'top'
  const showLegend = Boolean(node.chartShowLegend)
  const legend = showLegend
    ? {
        show: true,
        itemWidth: 10,
        itemHeight: 6,
        itemGap: 10,
        ...(legendPos === 'bottom'
          ? { bottom: 2, left: 'center' }
          : legendPos === 'left'
            ? { left: 4, top: 'middle', orient: 'vertical' as const }
            : legendPos === 'right'
              ? { right: 4, top: 'middle', orient: 'vertical' as const }
              : { right: 8, top: 6 }),
        textStyle: { color: cfg.legendColor ?? '#94a3b8', fontSize: 10 },
      }
    : { show: false }

  const topPad = cfg.gridPaddingTop ?? (hasTitle || (showLegend && legendPos === 'top') ? 32 : 14)
  const rightPad = cfg.gridPaddingRight ?? 14
  const bottomPad = cfg.gridPaddingBottom ?? (showLegend && legendPos === 'bottom' ? 32 : 24)
  const leftPad = cfg.gridPaddingLeft ?? 36
  const base = {
    backgroundColor: 'transparent',
    color: palette,
    title,
    legend,
    tooltip:
      cfg.tooltipEnabled === false
        ? { show: false }
        : {
            show: true,
            trigger: cfg.tooltipTrigger ?? 'item',
            axisPointer: { type: cfg.axisPointerType ?? 'line' },
          },
    animation: false,
  }
  const showXAxis = cfg.showXAxis !== false
  const showYAxis = cfg.showYAxis !== false
  const axisLabel = { color: cfg.axisColor ?? '#94a3b8', fontSize: cfg.axisFontSize ?? 10, margin: 8 }
  const xAxisLabel = { ...axisLabel, rotate: cfg.xAxisLabelRotate ?? 0 }
  const axisLine = { show: true, lineStyle: { color: 'rgba(148,163,184,0.28)', width: 1 } }
  const axisTick = { show: false }
  const axisNameStyle = { color: cfg.axisColor ?? '#64748b', fontSize: cfg.axisFontSize ?? 10 }
  const splitLine = {
    show: node.chartShowGrid !== false,
    lineStyle: {
      color: cfg.splitLineColor ?? 'rgba(148,163,184,0.14)',
      type: (cfg.splitLineType ?? 'dashed') as 'dashed' | 'solid' | 'dotted',
    },
  }
  const labelColor = cfg.labelColor ?? '#cbd5e1'
  const labelFontSize = cfg.labelFontSize ?? 10
  const labelPosition: 'top' | 'inside' | 'right' =
    cfg.labelPosition === 'inside' || cfg.labelPosition === 'center'
      ? 'inside'
      : cfg.labelPosition === 'right'
        ? 'right'
        : 'top'
  const barBgColor = cfg.barBackgroundColor ?? 'rgba(148,163,184,0.12)'
  const barBorderColor = cfg.barBorderColor && cfg.barBorderColor !== 'transparent' ? cfg.barBorderColor : undefined
  const barBorderWidth = cfg.barBorderWidth ?? 0
  const lineStep = cfg.lineStep && cfg.lineStep !== 'none' ? cfg.lineStep : false
  const lineType = (cfg.lineType ?? 'solid') as 'solid' | 'dashed' | 'dotted'
  const hasRightY = Boolean(cfg.yAxisList?.some((a) => a.position === 'right' && a.visible !== false))
  const hasTopX = Boolean(cfg.xAxisList?.some((a) => a.position === 'top' && a.visible !== false))
  const gridRect = {
    left: leftPad,
    right: hasRightY ? Math.max(rightPad, 40) : rightPad,
    top: hasTopX ? Math.max(topPad, 34) : topPad,
    bottom: bottomPad,
  }
  const yAxisCount = cfg.yAxisList && cfg.yAxisList.length > 0 ? cfg.yAxisList.length : 1
  const resolveSeriesYAxisIndex = (s: { name: string; yAxisIndex?: number }, idx: number) =>
    yAxisCount > 1 ? Math.min(yAxisCount - 1, s.yAxisIndex ?? idx % yAxisCount) : 0

  type MixedSeriesKind = 'line' | 'area' | 'bar' | 'scatter' | 'percentBar' | 'histogram' | 'candlestick' | 'boxplot' | 'rangeBar'
  type MixedSeriesInput = {
    name: string
    color?: string
    seriesType?: MixedSeriesKind
    stack?: string
    yAxisIndex?: number
    style?: {
      smooth?: boolean
      lineWidth?: number
      lineType?: 'solid' | 'dashed' | 'dotted'
      showSymbol?: boolean
      symbolType?: 'circle' | 'rect' | 'triangle' | 'diamond'
      symbolSize?: number
      areaOpacity?: number
      barWidth?: number
      barRadius?: number
      showBarBackground?: boolean
      barBorderWidth?: number
      upColor?: string
      downColor?: string
      boxBorderWidth?: number
      showLabel?: boolean
    }
    data: Array<number | null>
  }

  const buildMixedSeriesItem = (
    s: MixedSeriesInput,
    idx: number,
    totalCount: number,
    defaultKind: MixedSeriesKind,
    defaultStack?: string,
  ): echarts.SeriesOption => {
    const kind: MixedSeriesKind = s.seriesType ?? defaultKind
    const data: number[] = s.data.map((v: number | null) => (v === null ? 0 : v))
    const sColor = pickColor(idx)
    const yIdx = resolveSeriesYAxisIndex(s, idx)
    const stackKey = s.stack !== undefined ? s.stack : s.seriesType ? undefined : defaultStack
    const isTop = idx === totalCount - 1
    const st = s.style ?? {}
    const effShowLabel = st.showLabel ?? Boolean(cfg.showLabel)

    if (kind === 'scatter') {
      return {
        name: s.name,
        type: 'scatter',
        yAxisIndex: yIdx,
        symbol: st.symbolType ?? cfg.symbolType ?? 'circle',
        symbolSize: st.symbolSize ?? cfg.symbolSize ?? 9,
        label: { show: effShowLabel, position: 'top', color: labelColor, fontSize: labelFontSize },
        itemStyle: {
          color: hexToRgba(sColor, 0.88),
          borderColor: '#ffffff',
          borderWidth: 1.5,
          shadowBlur: 10,
          shadowColor: hexToRgba(sColor, 0.55),
        },
        data: data,
      }
    }

    if (kind === 'candlestick') {
      const up = st.upColor ?? cfg.upColor ?? '#22c55e'
      const down = st.downColor ?? cfg.downColor ?? '#ef4444'
      return {
        name: s.name,
        type: 'candlestick',
        yAxisIndex: yIdx,
        itemStyle: { color: up, color0: down, borderColor: up, borderColor0: down },
        data: data.map((v, i) => {
          const prev = i > 0 ? (data[i - 1] ?? v * 0.94) : v * 0.94
          const low = Math.min(prev, v) * 0.92
          const high = Math.max(prev, v) * 1.08
          return [Number(prev.toFixed(1)), v, Number(low.toFixed(1)), Number(high.toFixed(1))]
        }),
      }
    }

    if (kind === 'boxplot') {
      return {
        name: s.name,
        type: 'boxplot',
        yAxisIndex: yIdx,
        itemStyle: {
          color: hexToRgba(sColor, 0.22),
          borderColor: sColor,
          borderWidth: st.boxBorderWidth ?? cfg.boxBorderWidth ?? 1.8,
        },
        data: data.map((v) => [
          Number((v * 0.72).toFixed(1)),
          Number((v * 0.86).toFixed(1)),
          v,
          Number((v * 1.12).toFixed(1)),
          Number((v * 1.26).toFixed(1)),
        ]),
      }
    }

    if (kind === 'bar' || kind === 'percentBar' || kind === 'histogram' || kind === 'rangeBar') {
      const isPercent = kind === 'percentBar'
      const isHist = kind === 'histogram'
      const effectiveStack = isPercent ? (stackKey ?? 'pct') : stackKey
      const r = st.barRadius ?? cfg.barRadius ?? (isHist ? 3 : 4)
      return {
        name: s.name,
        type: 'bar',
        yAxisIndex: yIdx,
        stack: effectiveStack,
        barWidth: isHist ? undefined : (st.barWidth ?? cfg.barWidth ?? 14),
        barGap: `${cfg.barGap ?? 24}%`,
        barCategoryGap: isHist ? '4%' : undefined,
        showBackground: st.showBarBackground ?? Boolean(cfg.showBarBackground),
        backgroundStyle: { color: barBgColor, borderRadius: r },
        data: data,
        itemStyle: {
          color: vGrad(sColor, 0.96, 0.35),
          borderColor: barBorderColor,
          borderWidth: st.barBorderWidth ?? barBorderWidth,
          borderRadius: !effectiveStack || isTop ? [r, r, 0, 0] : 0,
          shadowBlur: 8,
          shadowColor: hexToRgba(sColor, 0.3),
        },
        label: {
          show: effShowLabel,
          position: labelPosition,
          color: labelColor,
          fontSize: labelFontSize,
          formatter: isPercent ? '{c}%' : undefined,
        },
      }
    }

    // 'line' | 'area'
    const isAreaKind = kind === 'area'
    return {
      name: s.name,
      type: 'line',
      yAxisIndex: yIdx,
      stack: stackKey,
      smooth: !lineStep && (st.smooth ?? node.chartSmooth !== false),
      step: lineStep,
      showSymbol: st.showSymbol ?? cfg.showSymbol !== false,
      symbol: st.symbolType ?? cfg.symbolType ?? 'circle',
      symbolSize: st.symbolSize ?? cfg.symbolSize ?? 6,
      data: data,
      itemStyle: {
        color: '#ffffff',
        borderColor: sColor,
        borderWidth: 2,
      },
      label: { show: effShowLabel, position: labelPosition, color: labelColor, fontSize: labelFontSize },
      lineStyle: {
        color: sColor,
        width: st.lineWidth ?? cfg.lineWidth ?? 2.4,
        type: st.lineType ?? lineType,
        shadowBlur: 10,
        shadowColor: hexToRgba(sColor, 0.5),
      },
      areaStyle: isAreaKind
        ? { color: vGrad(sColor, st.areaOpacity ?? cfg.areaOpacity ?? 0.42, 0.03) }
        : undefined,
    }
  }

  const buildXAxes = (
    fallback: Record<string, unknown>,
    catData?: string[],
    defaultBoundaryGap?: boolean,
  ): echarts.XAXisComponentOption[] => {
    const raw = cfg.xAxisList
    if (!raw || raw.length === 0) return [fallback as echarts.XAXisComponentOption]
    return raw.map((ax, idx) => {
      const t = ax.type ?? (fallback.type as 'category' | 'value' | 'time' | 'log' | undefined) ?? 'category'
      const lblColor = ax.labelColor ?? cfg.axisColor ?? '#94a3b8'
      const lblSize = ax.labelFontSize ?? cfg.axisFontSize ?? 10
      return {
        show: ax.visible !== false,
        type: t,
        name: ax.name || undefined,
        nameTextStyle: { color: lblColor, fontSize: lblSize },
        position: ax.position ?? (idx % 2 === 1 ? 'top' : 'bottom'),
        offset: ax.offset ?? 0,
        inverse: Boolean(ax.reverse),
        min: ax.min,
        max: ax.max,
        splitNumber: ax.splitNumber,
        boundaryGap: t === 'category' ? (ax.boundaryGap ?? defaultBoundaryGap) : undefined,
        data: t === 'category' ? catData : undefined,
        axisLabel: {
          color: lblColor,
          fontSize: lblSize,
          margin: 8,
          rotate: ax.labelRotate ?? 0,
          formatter: ax.labelFormatter?.trim() || undefined,
        },
        axisLine: {
          show: ax.showAxisLine !== false,
          lineStyle: { color: ax.axisLineColor ?? 'rgba(148,163,184,0.28)', width: 1 },
        },
        axisTick: { show: Boolean(ax.showAxisTick) },
        splitLine: {
          show: Boolean(ax.showSplitLine),
          lineStyle: {
            color: ax.splitLineColor ?? cfg.splitLineColor ?? 'rgba(148,163,184,0.14)',
            type: (ax.splitLineType ?? cfg.splitLineType ?? 'dashed') as 'dashed' | 'solid' | 'dotted',
          },
        },
      } as echarts.XAXisComponentOption
    })
  }

  const buildYAxes = (
    fallback: Record<string, unknown>,
    catData?: string[],
  ): echarts.YAXisComponentOption[] => {
    const raw = cfg.yAxisList
    if (!raw || raw.length === 0) return [fallback as echarts.YAXisComponentOption]
    return raw.map((ax, idx) => {
      const t = ax.type ?? (fallback.type as 'value' | 'category' | 'time' | 'log' | undefined) ?? 'value'
      const lblColor = ax.labelColor ?? cfg.axisColor ?? '#94a3b8'
      const lblSize = ax.labelFontSize ?? cfg.axisFontSize ?? 10
      return {
        show: ax.visible !== false,
        type: t,
        name: ax.name || undefined,
        nameTextStyle: { color: lblColor, fontSize: lblSize },
        position: ax.position ?? (idx % 2 === 1 ? 'right' : 'left'),
        offset: ax.offset ?? 0,
        inverse: Boolean(ax.reverse),
        alignTicks: ax.alignTicks !== false,
        min: ax.min,
        max: ax.max,
        splitNumber: ax.splitNumber,
        data: t === 'category' ? catData : undefined,
        axisLabel: {
          color: lblColor,
          fontSize: lblSize,
          margin: 8,
          rotate: ax.labelRotate ?? 0,
          formatter: ax.labelFormatter?.trim() || undefined,
        },
        axisLine: {
          show: ax.showAxisLine !== false,
          lineStyle: { color: ax.axisLineColor ?? 'rgba(148,163,184,0.28)', width: 1 },
        },
        axisTick: { show: Boolean(ax.showAxisTick) },
        splitLine: {
          show: ax.showSplitLine !== false,
          lineStyle: {
            color: ax.splitLineColor ?? cfg.splitLineColor ?? 'rgba(148,163,184,0.14)',
            type: (ax.splitLineType ?? cfg.splitLineType ?? 'dashed') as 'dashed' | 'solid' | 'dotted',
          },
        },
      } as echarts.YAXisComponentOption
    })
  }

  switch (node.type) {
    case 'chart-ring': {
      const innerR = cfg.innerRadius ?? 22
      const outerR = cfg.outerRadius ?? 84
      const cxNum = cfg.centerX ?? 50
      const cyNum = cfg.centerY ?? (hasTitle ? 57 : 52)
      const clockwise = cfg.pieClockwise !== false
      const startAng = cfg.startAngle ?? 90
      const totalAng = cfg.pieTotalAngle ?? 270
      const endAng = totalAng < 360 ? (clockwise ? startAng - totalAng : startAng + totalAng) : undefined
      const rawItems =
        cd?.pieItems && cd.pieItems.length > 0
          ? cd.pieItems
          : [
              { value: 84, name: '空调系统', color: primaryColor },
              { value: 68, name: '算力机柜', color: PALETTE[1]! },
              { value: 52, name: '配电储能', color: PALETTE[2]! },
              { value: 36, name: '照明其他', color: PALETTE[3]! },
            ]
      const filtered = cfg.pieShowZero === false ? rawItems.filter((it) => it.value > 0) : [...rawItems]
      if (cfg.ringSortType === 'ascending') {
        filtered.sort((a, b) => a.value - b.value)
      } else if (cfg.ringSortType === 'descending') {
        filtered.sort((a, b) => b.value - a.value)
      }
      const maxVal = Math.max(
        1,
        cfg.ringMaxValue ?? Math.max(100, ...filtered.map((it) => it.value)),
      )
      const showBgRing = cfg.pieShowRing !== false
      const ringBgColor = cfg.pieRingBgColor ?? 'rgba(148,163,184,0.14)'
      const borderColor = cfg.pieBorderColor && cfg.pieBorderColor !== 'transparent' ? cfg.pieBorderColor : undefined
      const borderWidth = cfg.pieBorderWidth ?? 0
      const showNameLbl = cfg.showLabel !== false
      const showValLbl = cfg.ringValueLabelVisible !== false
      const gapPct = cfg.ringLevelGap ?? 24

      return {
        ...base,
        ...(cfg.ringCenterTitle
          ? {
              graphic: [
                {
                  type: 'text',
                  left: `${cxNum}%`,
                  top: `${cyNum - 3}%`,
                  style: {
                    text: cfg.ringCenterTitle,
                    fill: labelColor,
                    fontSize: Math.max(11, labelFontSize + 2),
                    fontWeight: 600,
                    align: 'center',
                  },
                },
              ],
            }
          : {}),
        polar: {
          center: [`${cxNum}%`, `${cyNum}%`],
          radius: [`${innerR}%`, `${outerR}%`],
        },
        angleAxis: {
          max: maxVal,
          startAngle: startAng,
          endAngle: endAng,
          clockwise,
          show: false,
        },
        radiusAxis: {
          type: 'category',
          data: filtered.map((it) => it.name),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            show: showNameLbl,
            color: labelColor,
            fontSize: labelFontSize,
            margin: 6,
            interval: 0,
          },
        },
        series: [
          {
            type: 'bar',
            coordinateSystem: 'polar',
            roundCap: cfg.ringRoundCap !== false,
            barCategoryGap: `${gapPct}%`,
            showBackground: showBgRing,
            backgroundStyle: { color: ringBgColor },
            label: {
              show: showValLbl,
              position: 'middle',
              color: '#f8fafc',
              fontSize: Math.max(8, labelFontSize - 1),
              fontWeight: 600,
              formatter: '{c}',
            },
            data: filtered.map((it, idx) => {
              const segColor = pickColor(idx)
              return {
                value: it.value,
                name: it.name,
                itemStyle: {
                  color: hGrad(segColor, 0.55, 1),
                  borderColor,
                  borderWidth,
                  shadowBlur: 8,
                  shadowColor: hexToRgba(segColor, 0.35),
                },
              }
            }),
          },
        ],
      }
    }

    case 'chart-pie':
    case 'chart-pie3d':
    case 'chart-rose': {
      const isRose = node.type === 'chart-rose'
      const is3D = node.type === 'chart-pie3d'
      const innerR = cfg.innerRadius ?? (isRose ? 22 : is3D ? 18 : 0)
      const outerR = cfg.outerRadius ?? (isRose ? 72 : is3D ? 70 : 68)
      const cxNum = cfg.centerX ?? 50
      const cyNum = cfg.centerY ?? (hasTitle ? 57 : 52)
      const clockwise = cfg.pieClockwise !== false
      const startAng = cfg.startAngle ?? 90
      const totalAng = cfg.pieTotalAngle ?? 360
      const endAng = totalAng < 360 ? (clockwise ? startAng - totalAng : startAng + totalAng) : undefined
      const borderColor = cfg.pieBorderColor ?? 'rgba(15,23,42,0.8)'
      const borderWidth = cfg.pieBorderWidth ?? (is3D ? 2 : 1.5)
      const borderRadius = cfg.pieBorderRadius ?? (isRose ? 5 : 2)
      const rawItems =
        cd?.pieItems && cd.pieItems.length > 0
          ? cd.pieItems
          : [
              { value: 42, name: '空调系统', color: primaryColor },
              { value: 31, name: '算力机柜', color: PALETTE[1]! },
              { value: 19, name: '配电储能', color: PALETTE[2]! },
              { value: 14, name: '照明其他', color: PALETTE[3]! },
            ]
      const filteredItems = cfg.pieShowZero === false ? rawItems.filter((it) => it.value > 0) : rawItems
      const pieData = filteredItems.map((it, idx) => {
        const segColor = pickColor(idx)
        return {
          value: it.value,
          name: it.name,
          itemStyle: {
            color: vGrad(segColor, 1, 0.72),
            borderColor,
            borderWidth,
          },
        }
      })

      const depthOffset = is3D ? Math.round((cfg.pieDepth ?? 10) / 2) : 0
      const show3DBottom = is3D && cfg.pie3dBottomVisible !== false
      const pie3dScale = is3D ? (cfg.pie3dScale ?? 0.75) : 1
      const effectiveOuterR = Math.round(outerR * (is3D ? 0.7 + pie3dScale * 0.3 : 1))
      const showInnerLabel = Boolean(cfg.pieInnerLabelVisible)
      const showOuterLabel = cfg.showLabel !== false
      return {
        ...base,
        series: [
          ...(!is3D && cfg.pieShowRing
            ? [
                {
                  type: 'pie' as const,
                  radius: [`${Math.max(0, innerR - 2)}%`, `${Math.min(96, outerR + 3)}%`],
                  center: [`${cxNum}%`, `${cyNum}%`],
                  silent: true,
                  label: { show: false },
                  labelLine: { show: false },
                  data: [{ value: 1, itemStyle: { color: cfg.pieRingBgColor ?? 'rgba(148,163,184,0.14)' } }],
                },
              ]
            : []),
          ...(show3DBottom
            ? [
                {
                  type: 'pie' as const,
                  radius: [`${innerR}%`, `${effectiveOuterR}%`],
                  center: [`${cxNum}%`, `${cyNum + depthOffset}%`],
                  clockwise,
                  startAngle: startAng,
                  endAngle: endAng,
                  padAngle: cfg.padAngle ?? 0,
                  silent: true,
                  label: { show: false },
                  labelLine: { show: false },
                  itemStyle: { opacity: 0.42 },
                  data: filteredItems.map((d, idx) => ({
                    value: d.value,
                    name: d.name,
                    itemStyle: { color: hexToRgba(d.color || (idx === 0 ? primaryColor : PALETTE[idx % PALETTE.length]!), 0.45) },
                  })),
                },
              ]
            : []),
          {
            type: 'pie',
            roseType: isRose ? (cfg.roseType ?? 'radius') : undefined,
            radius: [`${innerR}%`, `${effectiveOuterR}%`],
            center: [`${cxNum}%`, `${cyNum}%`],
            clockwise,
            startAngle: startAng,
            endAngle: endAng,
            minAngle: cfg.pieMinAngle ?? 0,
            padAngle: cfg.padAngle ?? 0,
            selectedOffset: cfg.pie3dOffset ?? 6,
            avoidLabelOverlap: cfg.pieAvoidLabelOverlap !== false,
            itemStyle: {
              borderRadius,
              borderColor,
              borderWidth,
              shadowBlur: 14,
              shadowColor: 'rgba(0,0,0,0.35)',
            },
            label: {
              show: showOuterLabel,
              color: labelColor,
              fontSize: labelFontSize,
              formatter: cfg.pieOuterLabelFormatter?.trim() || '{b} {d}%',
            },
            labelLine: {
              show: showOuterLabel,
              length: cfg.labelLineLength ?? 10,
              length2: cfg.labelLineLength ?? 10,
              lineStyle: { color: cfg.pieLabelLineColor ?? 'rgba(148,163,184,0.45)' },
            },
            data: pieData,
          },
          ...(showInnerLabel
            ? [
                {
                  type: 'pie' as const,
                  roseType: isRose ? (cfg.roseType ?? 'radius') : undefined,
                  radius: [`${innerR}%`, `${effectiveOuterR}%`],
                  center: [`${cxNum}%`, `${cyNum}%`],
                  clockwise,
                  startAngle: startAng,
                  endAngle: endAng,
                  silent: true,
                  itemStyle: { color: 'transparent', borderWidth: 0 },
                  label: {
                    show: true,
                    position: 'inside' as const,
                    color: cfg.pieInnerLabelColor ?? '#f8fafc',
                    fontSize: labelFontSize,
                    fontWeight: 600,
                    formatter: cfg.pieInnerLabelFormatter?.trim() || '{d}%',
                  },
                  labelLine: { show: false },
                  data: filteredItems.map((d) => ({ value: d.value, name: d.name })),
                },
              ]
            : []),
        ],
      }
    }

    case 'chart-radar': {
      const radarCfg = resolveRadarConfig(node.widgetConfig ?? {}, node)
      const radarIndicators = getRadarIndicators(node, radarCfg)
      const radarSeries = getRadarSeries(node, radarCfg)
      const visibleRadarSeries = radarSeries.filter((item) => item.visible)
      const indicatorOptions = radarIndicators.map((indicator, index) => {
        const dataMax = Math.max(1, ...visibleRadarSeries.map((item) => Number(item.value[index]) || 0))
        return {
          name: indicator.name,
          min: indicator.min ?? 0,
          max: indicator.max ?? dataMax,
        }
      })
      const splitAreaColors = Array.isArray(radarCfg.splitArea.color) ? (radarCfg.splitArea.color as string[]) : []
      return {
        ...base,
        radar: {
          shape: radarCfg.isCircle ? 'circle' : 'polygon',
          splitNumber: radarCfg.splitNumber,
          startAngle: radarCfg.startAngle,
          center: [
            radarCfg.centerX <= 1 ? `${radarCfg.centerX * 100}%` : radarCfg.centerX,
            radarCfg.centerY <= 1 ? `${radarCfg.centerY * 100}%` : radarCfg.centerY,
          ],
          radius: radarCfg.outerRadius <= 1 ? `${radarCfg.outerRadius * 100}%` : radarCfg.outerRadius,
          indicator: indicatorOptions,
          axisName: {
            show: radarCfg.axisName.visible !== false,
            color: String(radarCfg.axisName.color || '#79a5d1'),
            fontSize: 14,
          },
          axisLine: {
            show: radarCfg.axisLine.visible !== false,
            lineStyle: {
              color: String(radarCfg.axisLine.color || 'rgba(86,96,214,0.5)'),
              width: Number(radarCfg.axisLine.width) || 1,
            },
          },
          axisTick: {
            show: radarCfg.axisTick.visible === true,
            length: Number(radarCfg.axisTick.length) || 5,
            lineStyle: {
              color: String(radarCfg.axisTick.color || 'rgba(86,96,214,0.5)'),
              width: Number(radarCfg.axisTick.width) || 1,
            },
          },
          axisLabel: {
            show: radarCfg.axisLabel.visible === true,
            color: String(radarCfg.axisLabel.color || '#ffffff'),
            fontSize: 14,
          },
          splitLine: {
            show: radarCfg.splitLine.visible !== false,
            lineStyle: {
              color: String(radarCfg.splitLine.color || 'rgba(145,175,255,0.3)'),
              width: Number(radarCfg.splitLine.width) || 1,
            },
          },
          splitArea: {
            show: radarCfg.splitArea.visible !== false,
            areaStyle: {
              color: splitAreaColors.length > 0 ? splitAreaColors : ['rgba(212,225,255,0.05)'],
            },
          },
        },
        series: [
          {
            type: 'radar',
            data: visibleRadarSeries.map((item) => ({
              name: item.name,
              value: item.value,
              lineStyle: {
                color: String(item.lineStyle.color || pickColor(item.index)),
                width: Number(item.lineStyle.width) || 1,
              },
              areaStyle:
                item.areaStyle.visible === false
                  ? undefined
                  : {
                      color: String(item.areaStyle.color || pickColor(item.index)),
                      opacity: Number(item.areaStyle.opacity) || 0.5,
                    },
              symbol: item.symbolStyle.icon ? 'image' : 'circle',
              symbolSize: Math.max(Number(item.symbolStyle.width) || 5, Number(item.symbolStyle.height) || 5),
            })),
          },
        ],
      }
    }

    case 'chart-scatter':
    case 'chart-dot':
      return {
        ...base,
        grid: gridRect,
        xAxis: buildXAxes({ show: showXAxis, type: 'value', name: cfg.xAxisName, nameTextStyle: axisNameStyle, axisLabel: xAxisLabel, axisLine, axisTick, splitLine }),
        yAxis: buildYAxes({ show: showYAxis, type: 'value', name: cfg.yAxisName, nameTextStyle: axisNameStyle, axisLabel, axisLine, axisTick, splitLine }),
        series: [
          {
            name: '分布点',
            type: 'scatter',
            symbol: cfg.symbolType ?? 'circle',
            symbolSize: cfg.symbolSize ?? (node.type === 'chart-dot' ? 8 : 11),
            label: { show: Boolean(cfg.showLabel), position: 'top', color: labelColor, fontSize: labelFontSize },
            itemStyle: {
              color: hexToRgba(primaryColor, 0.85),
              borderColor: '#ffffff',
              borderWidth: 1.5,
              shadowBlur: 10,
              shadowColor: hexToRgba(primaryColor, 0.55),
            },
            data:
              cd?.scatterPoints && cd.scatterPoints.length > 0
                ? cd.scatterPoints.map((p) => [p.x, p.y])
                : [
                    [12, 42],
                    [24, 68],
                    [36, 55],
                    [48, 84],
                    [62, 74],
                    [78, 91],
                    [88, 64],
                  ],
          },
        ],
      }

    case 'chart-bubble': {
      const bubbleCfg = resolveBubbleChartConfig(node.widgetConfig ?? {}, node)
      const bubbleSeries = getBubbleChartSeries(node, bubbleCfg)
      const bubbleCategories = getBubbleChartCategories(node)
      const bubbleValues = bubbleSeries.flatMap((s) => s.data.filter((v) => Number.isFinite(v)))
      const minValue = bubbleValues.length > 0 ? Math.min(...bubbleValues) : 0
      const maxValue = bubbleValues.length > 0 ? Math.max(...bubbleValues) : 0
      return {
        ...base,
        grid: gridRect,
        xAxis: buildXAxes({ show: showXAxis, type: 'category', data: bubbleCategories, name: bubbleCfg.xAxisList?.[0]?.name ?? '', nameTextStyle: axisNameStyle, axisLabel: xAxisLabel, axisLine, axisTick, splitLine }, bubbleCategories, false),
        yAxis: buildYAxes({ show: showYAxis, type: 'value', name: bubbleCfg.yAxisList?.[0]?.name ?? '', nameTextStyle: axisNameStyle, axisLabel, axisLine, axisTick, splitLine }),
        series: bubbleSeries.map((s, idx) => {
          const style = s.scatterStyle ?? {}
          const minSize = Math.max(1, Number(style.size) || 5)
          const maxSize = Math.max(minSize, Number(style.maxSize) || minSize)
          const color = typeof s.color === 'string' ? s.color : primaryColor
          return {
            name: s.displayName || s.name,
            type: 'scatter' as const,
            symbol: String(style.type || 'circle') as 'circle',
            symbolSize: (value: unknown) => {
              const n = Array.isArray(value) ? Number(value[1]) : Number(value)
              if (maxValue > minValue && maxSize > minSize && Number.isFinite(n)) {
                const ratio = Math.max(0, Math.min(1, (n - minValue) / (maxValue - minValue)))
                return minSize + ratio * (maxSize - minSize)
              }
              return minSize
            },
            label: { show: Boolean(s.labelStyle.visible), position: String(s.labelStyle.position || 'top') as any, color: (s.labelStyle.color as string) || labelColor, fontSize: labelFontSize },
            itemStyle: {
              color,
              borderColor: color,
              borderWidth: Math.max(0, Number(style.borderWidth) || 1),
            },
            data: s.data.map((value, i) => ({ name: bubbleCategories[i] ?? String(i + 1), value: Number.isFinite(value) ? value : 0, size: maxSize, seriesIndex: idx })),
          }
        }),
      }
    }

    case 'chart-stacked-area': {
      const cats = customCats ?? ['00h', '04h', '08h', '12h', '16h', '20h']
      const list = customSeries ?? [
        { name: '光伏', data: [16, 22, 46, 72, 58, 28] },
        { name: '储能', data: [24, 28, 34, 40, 44, 34] },
        { name: '市电', data: [18, 16, 22, 16, 24, 30] },
      ]
      return {
        ...base,
        grid: gridRect,
        xAxis: buildXAxes({ show: showXAxis, type: 'category', boundaryGap: false, name: cfg.xAxisName, nameTextStyle: axisNameStyle, data: cats, axisLabel: xAxisLabel, axisLine, axisTick }, cats, false),
        yAxis: buildYAxes({ show: showYAxis, type: 'value', name: cfg.yAxisName, nameTextStyle: axisNameStyle, axisLabel, axisLine, axisTick, splitLine }),
        series: list.map((s, idx) => buildMixedSeriesItem(s, idx, list.length, 'area', 't')),
      }
    }

    case 'chart-stacked-column': {
      const cats = customCats ?? ['1#', '2#', '3#', '4#', '5#']
      const list = customSeries ?? [
        { name: '暖通', data: [34, 46, 40, 54, 48] },
        { name: '照明', data: [18, 24, 26, 20, 26] },
        { name: '动力', data: [14, 18, 14, 22, 18] },
      ]
      return {
        ...base,
        grid: gridRect,
        xAxis: buildXAxes({ show: showXAxis, type: 'category', name: cfg.xAxisName, nameTextStyle: axisNameStyle, data: cats, axisLabel: xAxisLabel, axisLine, axisTick }, cats, true),
        yAxis: buildYAxes({ show: showYAxis, type: 'value', name: cfg.yAxisName, nameTextStyle: axisNameStyle, axisLabel, axisLine, axisTick, splitLine }),
        series: list.map((s, idx) => buildMixedSeriesItem(s, idx, list.length, 'bar', 's')),
      }
    }

    case 'chart-percent-column': {
      const cats = customCats ?? ['1#', '2#', '3#', '4#', '5#']
      const rawList = customSeries ?? [
        { name: '暖通', data: [52, 48, 50, 56, 52] },
        { name: '照明', data: [28, 30, 32, 22, 28] },
        { name: '动力', data: [20, 22, 18, 22, 20] },
      ]
      const colTotals = cats.map((_, colIdx) =>
        rawList.reduce((acc, s) => acc + Math.max(0, s.data[colIdx] ?? 0), 0),
      )
      const pctSeries = rawList.map((s) => ({
        ...s,
        data: cats.map((_, colIdx) => {
          const total = colTotals[colIdx] ?? 0
          const val = Math.max(0, s.data[colIdx] ?? 0)
          return total > 0 ? Math.round((val / total) * 1000) / 10 : 0
        }),
      }))
      return {
        ...base,
        grid: gridRect,
        xAxis: buildXAxes({ show: showXAxis, type: 'category', name: cfg.xAxisName, nameTextStyle: axisNameStyle, data: cats, axisLabel: xAxisLabel, axisLine, axisTick }, cats, true),
        yAxis: buildYAxes({
          show: showYAxis,
          type: 'value',
          max: 100,
          name: cfg.yAxisName,
          nameTextStyle: axisNameStyle,
          axisLabel: { ...axisLabel, formatter: '{value}%' },
          axisLine,
          axisTick,
          splitLine,
        }),
        series: pctSeries.map((s, idx) => buildMixedSeriesItem(s, idx, pctSeries.length, 'bar', 'pct-col')),
      }
    }

    case 'chart-rank': {
      const rc = resolveRankChartConfig(node.widgetConfig ?? {}, node)
      const snapshots = getRankItems(node)
      const snapshot = snapshots[0]
      const source = snapshot ? snapshot.dataSource.filter((it) => it.visible !== false && (!rc.ignoreZero || it.num !== 0)) : []
      const axis = rc.xAxisStyle
      const axisLabelStyle = axis.axisLabel
      const axisFont = /(\d+(?:\.\d+)?)px/.exec(axisLabelStyle.font || '')
      const rankColor = (raw: unknown, fallback: string): any => {
        if (Array.isArray(raw) && (raw[0] === 'linear' || raw[0] === 'radial')) {
          const stops: Array<{ offset: number; color: string }> = []
          for (let i = 5; i + 1 < raw.length; i += 2) {
            const color = String(raw[i + 1] ?? '')
            if (!color) continue
            stops.push({ offset: Math.max(0, Math.min(1, Number(raw[i]) || 0)), color })
          }
          if (stops.length > 0) {
            if (raw[0] === 'radial') return { type: 'radial', x: 0.5, y: 0.5, r: 0.5, colorStops: stops }
            return { type: 'linear', x: Number(raw[1]) || 0, y: Number(raw[2]) || 0, x2: Number(raw[3]) || 1, y2: Number(raw[4]) || 0, colorStops: stops }
          }
        }
        return typeof raw === 'string' && raw.trim() ? raw : fallback
      }
      const formatNumber = (value: number): string => {
        const decimal = Math.max(0, Math.min(10, Math.round(Number(rc.numLabelStyle.decimal) || 2)))
        let text = value.toFixed(decimal)
        if (rc.numLabelStyle.separatorVisible) {
          const sep = String(rc.numLabelStyle.separator || ',')
          const gap = ' '.repeat(Math.max(0, Number(rc.numLabelStyle.separatorGap) || 0))
          const [intPart, frac] = text.split('.')
          text = (intPart ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, sep + gap) + (frac !== undefined ? `.${frac}` : '')
        }
        return text
      }
      const barRadius = Math.max(0, Number(rc.barStyle.cornerRadius) || 0)
      const rankBackgrounds = Array.isArray(rc.rankBackgrounds) ? rc.rankBackgrounds : null
      return {
        ...base,
        grid: {
          left: Math.max(leftPad, rc.padding[3]),
          right: Math.max(rightPad, rc.padding[1]),
          top: Math.max(topPad, rc.padding[0]),
          bottom: Math.max(bottomPad, rc.padding[2]),
        },
        xAxis: {
          show: axis.visible !== false,
          type: 'value',
          min: 0,
          max: rc.maxNum,
          position: axis.position === 'top' ? 'top' : 'bottom',
          axisLabel: {
            show: axisLabelStyle.visible !== false,
            color: axisLabelStyle.color,
            fontSize: axisFont ? Number(axisFont[1]) || 10 : 10,
            rotate: Number(axisLabelStyle.angle) || 0,
            margin: Number(axisLabelStyle.axisGap) || 2,
            formatter: axisLabelStyle.formatter ? (v: number) => String(axisLabelStyle.formatter).replace(/\{value\}/g, formatNumber(v)) : undefined,
          },
          axisTick: { show: axis.axisTick.visible !== false, inside: Boolean(axis.axisTick.inside), length: Number(axis.axisTick.length) || 3, lineStyle: { color: axis.axisTick.color, width: Number(axis.axisTick.width) || 1 } },
          axisLine: { show: axis.axisLine.visible !== false, lineStyle: { color: axis.axisLine.color, width: Number(axis.axisLine.width) || 1 } },
          splitLine: { show: Boolean(axis.splitLine.visible), lineStyle: { color: axis.splitLine.color, width: Number(axis.splitLine.width) || 1 } },
        },
        yAxis: {
          show: true,
          type: 'category',
          inverse: true,
          data: source.map((it) => it.label),
          axisLabel: { color: labelColor, fontSize: labelFontSize },
          axisLine: { show: false },
          axisTick: { show: false },
        },
        series: [{
          type: 'bar',
          name: snapshot?.name ?? '',
          barWidth: rc.barHeight,
          barCategoryGap: rc.barLineGap,
          showBackground: Boolean(rc.barStyle.bottomBackground || rc.barStyle.bottomBackgroundImage),
          backgroundStyle: { color: typeof rc.barStyle.bottomBackground === 'string' && rc.barStyle.bottomBackground ? rc.barStyle.bottomBackground : 'rgba(148,163,184,0.12)', borderRadius: barRadius },
          label: {
            show: rc.numLabelStyle.visible !== false,
            position: rc.numLabelStyle.position === 'barLeft' ? 'left' : rc.numLabelStyle.position === 'inBar' ? 'insideRight' : 'right',
            color: rc.numLabelStyle.color,
            fontSize: Number(/(\d+(?:\.\d+)?)px/.exec(rc.numLabelStyle.font || '')?.[1]) || 10,
            formatter: (p: { value?: number }) => formatNumber(Number(p.value) || 0),
          },
          itemStyle: {
            borderRadius: barRadius,
            ...(Number(rc.barStyle.shadowBlur) > 0 && rc.barStyle.shadowColor ? { shadowColor: rc.barStyle.shadowColor, shadowBlur: Number(rc.barStyle.shadowBlur) || 0, shadowOffsetX: Number(rc.barStyle.shadowOffsetX) || 0, shadowOffsetY: Number(rc.barStyle.shadowOffsetY) || 0 } : {}),
          },
          data: source.map((it: RankSourceItem, idx: number) => {
            const rawBg = rankBackgrounds && rankBackgrounds[idx] !== undefined ? rankBackgrounds[idx] : rc.barStyle.background
            return {
              value: it.num,
              itemStyle: { color: rankColor(rawBg, rc.colors[idx % Math.max(1, rc.colors.length)] ?? '#69c1f2') },
            }
          }),
        }],
      } as any
    }

    case 'chart-hbar': {
      const isRank = false as boolean
      const topN = isRank ? Math.max(2, cfg.rankTopN ?? 6) : 99
      const rawCats = customCats ?? ['F区', 'E区', 'D区', 'C区', 'B区', 'A区']
      const rawSeries: MixedSeriesInput[] =
        customSeries && customSeries.length > 0
          ? customSeries
          : [{ name: isRank ? '排行' : '数值', data: [28, 38, 54, 68, 82, 95] }]
      const keptIndices = rawCats
        .map((_, i) => i)
        .filter((i) => !(isRank && cfg.rankIgnoreZero && rawSeries.every((s) => (s.data[i] ?? 0) === 0)))
        .slice(-topN)
      const rankUnit = cfg.rankUnit ?? ''
      const showIdx = isRank && cfg.rankShowIndex !== false
      const displayCats = keptIndices.map((origIdx, pos) =>
        showIdx ? `#${keptIndices.length - pos} ${rawCats[origIdx] ?? ''}` : (rawCats[origIdx] ?? ''),
      )
      return {
        ...base,
        grid: { left: Math.max(leftPad, showIdx ? 60 : 46), right: Math.max(gridRect.right, 34), top: gridRect.top, bottom: gridRect.bottom },
        xAxis: buildXAxes({ show: showXAxis, type: 'value', name: cfg.xAxisName, nameTextStyle: axisNameStyle, axisLabel: xAxisLabel, axisLine, axisTick, splitLine }),
        yAxis: buildYAxes({ show: showYAxis, type: 'category', name: cfg.yAxisName, nameTextStyle: axisNameStyle, data: displayCats, axisLabel, axisLine, axisTick }, displayCats),
        series: rawSeries.map((s, idx) => {
          const st = s.style ?? {}
          const col = cfg.colors && cfg.colors.length > 0 ? pickColor(idx) : isRank && idx === 0 ? '#fbbf24' : pickColor(idx)
          const r = st.barRadius ?? cfg.barRadius ?? 6
          return {
            name: s.name,
            type: (s.seriesType === 'line' || s.seriesType === 'area' ? 'line' : s.seriesType === 'scatter' ? 'scatter' : 'bar') as 'bar' | 'line' | 'scatter',
            stack: s.stack,
            barWidth: st.barWidth ?? cfg.barWidth ?? 12,
            showBackground: st.showBarBackground ?? cfg.showBarBackground ?? (isRank && rawSeries.length === 1),
            backgroundStyle: { color: barBgColor, borderRadius: r },
            itemStyle: {
              color: hGrad(col, 0.35, 1),
              borderColor: barBorderColor,
              borderWidth: st.barBorderWidth ?? barBorderWidth,
              borderRadius: [0, r, r, 0],
              shadowBlur: 8,
              shadowColor: hexToRgba(col, 0.35),
            },
            label: {
              show: st.showLabel ?? cfg.showLabel ?? isRank,
              position: 'right' as const,
              color: isRank ? (cfg.rankNumColor ?? labelColor) : labelColor,
              fontSize: labelFontSize,
              fontWeight: 600,
              formatter: rankUnit
                ? node.widgetConfig?.unitFontSize
                  ? `{c}{u|${rankUnit}}`
                  : `{c}${rankUnit}`
                : '{c}',
              ...(rankUnit && node.widgetConfig?.unitFontSize
                ? {
                    rich: {
                      u: {
                        fontSize: node.widgetConfig.unitFontSize,
                        color: node.widgetConfig.unitColor ?? (isRank ? (cfg.rankNumColor ?? labelColor) : labelColor),
                      },
                    },
                  }
                : {}),
            },
            data: keptIndices.map((origIdx) => s.data[origIdx] ?? 0),
          }
        }),
      }
    }

    case 'chart-stacked-hbar':
    case 'chart-percent-hbar': {
      const pct = node.type === 'chart-percent-hbar'
      const showPctSign = cfg.showPercentSign !== false
      const pGap = pct ? (cfg.percentBarGap ?? 0) : 0
      const hCats = customCats ?? ['A楼', 'B楼', 'C楼', 'D楼']
      const rawSeries: MixedSeriesInput[] =
        customSeries && customSeries.length > 0
          ? customSeries
          : [
              { name: '运行', data: pct ? [60, 52, 70, 48] : [60, 48, 72, 54] },
              { name: '待机', data: pct ? [28, 34, 22, 36] : [28, 32, 20, 30] },
              { name: '告警', data: pct ? [12, 14, 8, 16] : [12, 14, 8, 16] },
            ]
      const rowTotals = hCats.map((_, rowIdx) =>
        rawSeries.reduce((acc, s) => acc + Math.max(0, s.data[rowIdx] ?? 0), 0),
      )
      return {
        ...base,
        grid: { ...gridRect, left: Math.max(leftPad, 42) },
        xAxis: buildXAxes({ show: showXAxis, type: 'value', max: pct ? 100 : undefined, axisLabel: pct && showPctSign ? { ...xAxisLabel, formatter: '{value}%' } : xAxisLabel, axisLine, axisTick, splitLine }),
        yAxis: buildYAxes({ show: showYAxis, type: 'category', data: hCats, axisLabel, axisLine, axisTick }, hCats),
        series: rawSeries.map((s, idx) => {
          const st = s.style ?? {}
          const col = pickColor(idx)
          const isFirst = idx === 0
          const isLast = idx === rawSeries.length - 1
          const r = st.barRadius ?? cfg.barRadius ?? 4
          const seriesVals = hCats.map((_, rowIdx) => {
            const v = Math.max(0, s.data[rowIdx] ?? 0)
            if (!pct) return v
            const tot = rowTotals[rowIdx] ?? 0
            return tot > 0 ? Number(((v / tot) * 100).toFixed(1)) : 0
          })
          return {
            name: s.name,
            type: 'bar' as const,
            stack: s.stack ?? 'h',
            barWidth: st.barWidth ?? cfg.barWidth ?? 14,
            label: {
              show: st.showLabel ?? Boolean(cfg.showLabel),
              position: (labelPosition === 'right' ? 'right' : 'inside') as 'inside' | 'right',
              color: labelColor,
              fontSize: labelFontSize,
              formatter: pct ? (showPctSign ? '{c}%' : '{c}') : undefined,
            },
            itemStyle: {
              color: hGrad(col, 0.55, 0.95),
              borderColor: pGap > 0 ? '#0f172a' : barBorderColor,
              borderWidth: pGap > 0 ? pGap : (st.barBorderWidth ?? barBorderWidth),
              borderRadius: [isFirst ? r : 0, isLast ? r : 0, isLast ? r : 0, isFirst ? r : 0],
            },
            data: seriesVals,
          }
        }),
      }
    }

    case 'chart-histogram': {
      const bins = Math.max(3, Math.min(15, Array.isArray(customCats) && customCats.length > 0 ? customCats.length : 5))
      const step = Math.round(100 / bins)
      const defaultBins = Array.from({ length: bins }, (_, i) => `${i * step}-${Math.min(100, (i + 1) * step)}`)
      const defaultCounts = Array.from({ length: bins }, (_, i) => Math.round(62 * Math.exp(-Math.pow((i - (bins - 1) / 2) / (bins / 3), 2)) + 10))
      const histCats = customCats ?? defaultBins
      const list: MixedSeriesInput[] =
        customSeries && customSeries.length > 0 ? customSeries : [{ name: '频次', data: defaultCounts }]
      return {
        ...base,
        grid: gridRect,
        xAxis: buildXAxes({ show: showXAxis, type: 'category', name: cfg.xAxisName, nameTextStyle: axisNameStyle, data: histCats, axisLabel: xAxisLabel, axisLine, axisTick }, histCats, true),
        yAxis: buildYAxes({ show: showYAxis, type: 'value', name: cfg.yAxisName, nameTextStyle: axisNameStyle, axisLabel, axisLine, axisTick, splitLine }),
        series: list.map((s, idx) => buildMixedSeriesItem(s, idx, list.length, 'histogram')),
      }
    }

    case 'chart-boxplot': {
      const rows =
        cd?.boxplotRows && cd.boxplotRows.length > 0
          ? cd.boxplotRows
          : [
              { label: '机房A', values: [22, 30, 36, 44, 52] as [number, number, number, number, number] },
              { label: '机房B', values: [26, 34, 42, 50, 58] as [number, number, number, number, number] },
              { label: '机房C', values: [18, 28, 34, 40, 48] as [number, number, number, number, number] },
              { label: '机房D', values: [30, 38, 46, 54, 64] as [number, number, number, number, number] },
            ]
      const boxCats = rows.map((r) => r.label)
      return {
        ...base,
        grid: gridRect,
        xAxis: buildXAxes(
          {
            show: showXAxis,
            type: 'category',
            name: cfg.xAxisName,
            nameTextStyle: axisNameStyle,
            data: boxCats,
            axisLabel: xAxisLabel,
            axisLine,
            axisTick,
          },
          boxCats,
          true,
        ),
        yAxis: buildYAxes({ show: showYAxis, type: 'value', name: cfg.yAxisName, nameTextStyle: axisNameStyle, axisLabel, axisLine, axisTick, splitLine }),
        series: [
          {
            name: '箱线分布',
            type: 'boxplot',
            itemStyle: {
              color: hexToRgba(cfg.downColor ?? cfg.upColor ?? primaryColor, 0.22),
              borderColor: cfg.upColor ?? primaryColor,
              borderWidth: cfg.boxBorderWidth ?? 2,
            },
            data: rows.map((r) => r.values),
          },
          ...(cfg.boxShowOutliers
            ? [
                {
                  name: '异常点',
                  type: 'scatter' as const,
                  symbolSize: 6,
                  itemStyle: { color: '#f43f5e' },
                  data: rows.map((r, idx) => [idx, (r.values?.[4] ?? 0) + 8]),
                },
              ]
            : []),
        ],
      }
    }

    case 'chart-circle-pack': {
      const items =
        cd?.pieItems && cd.pieItems.length > 0
          ? cd.pieItems
          : [
              { name: '算力', value: 52 },
              { name: '冷站', value: 42 },
              { name: '储能', value: 34 },
              { name: '光伏', value: 28 },
              { name: '安防', value: 22 },
            ]
      const gap = (cfg.circlePackGap ?? 4) * 0.6
      const coords = [
        [46, 54],
        [72 + gap * 0.4, 46],
        [28 - gap * 0.4, 38],
        [62 + gap * 0.3, 74 + gap * 0.3],
        [32 - gap * 0.3, 70 + gap * 0.3],
      ]
      return {
        ...base,
        grid: { left: 8, right: 8, top: hasTitle ? 28 : 8, bottom: 8 },
        xAxis: { show: false, min: 0, max: 100 },
        yAxis: { show: false, min: 0, max: 100 },
        series: [
          {
            type: 'scatter',
            symbolSize: (d: number[]) => Math.max(cfg.bubbleMinSize ?? 18, Math.min(cfg.bubbleMaxSize ?? 58, (d[2] ?? 30) * 1.05)),
            label: {
              show: cfg.showLabel !== false,
              color: labelColor,
              fontSize: labelFontSize,
              fontWeight: 600,
              formatter: (p: unknown) => String((p as { data: { name: string } }).data.name),
            },
            data: items.slice(0, 5).map((it, idx) => {
              const c = cfg.circlePackColorsByLevel
                ? hexToRgba(pickColor(0), Math.max(0.35, 1 - idx * 0.14))
                : pickColor(idx)
              const pos = coords[idx] ?? [50, 50]
              return {
                name: it.name,
                value: [pos[0]!, pos[1]!, it.value],
                itemStyle: {
                  color: vGrad(c, 0.85, 0.35),
                  borderColor: cfg.circlePackBorderColor ?? c,
                  borderWidth: cfg.circlePackBorderWidth ?? 1.5,
                  shadowBlur: 12,
                  shadowColor: hexToRgba(c, 0.45),
                },
              }
            }),
          },
        ],
      }
    }

    case 'chart-butterfly': {
      const bfCats = customCats ?? ['A区', 'B区', 'C区', 'D区']
      return {
        ...base,
        grid: { ...gridRect, left: Math.max(leftPad, 42) },
        xAxis: buildXAxes({ show: showXAxis, type: 'value', name: cfg.xAxisName, nameTextStyle: axisNameStyle, axisLabel: xAxisLabel, axisLine, axisTick, splitLine }),
        yAxis: buildYAxes({ show: showYAxis, type: 'category', name: cfg.yAxisName, nameTextStyle: axisNameStyle, data: bfCats, axisLabel, axisLine, axisTick }, bfCats),
        series: [
          {
            name: cfg.butterflyRightTitle?.trim() || customSeries?.[0]?.name || '用电',
            type: 'bar',
            stack: 'total',
            barWidth: cfg.barWidth ?? 14,
            showBackground: Boolean(cfg.showBarBackground),
            backgroundStyle: { color: barBgColor },
            data: customSeries?.[0]?.data ?? [65, 82, 54, 76],
            itemStyle: { color: hGrad(cfg.upColor ?? primaryColor, 0.45, 0.95), borderRadius: [0, cfg.barRadius ?? 5, cfg.barRadius ?? 5, 0] },
            label: { show: cfg.showLabel ?? false, position: 'right', color: labelColor, fontSize: labelFontSize },
          },
          {
            name: cfg.butterflyLeftTitle?.trim() || customSeries?.[1]?.name || '发电',
            type: 'bar',
            stack: 'total',
            barWidth: cfg.barWidth ?? 14,
            showBackground: Boolean(cfg.showBarBackground),
            backgroundStyle: { color: barBgColor },
            data: (customSeries?.[1]?.data ?? [42, 55, 38, 60]).map((v) => -Math.abs(Number(v) || 0)),
            itemStyle: { color: hGrad(cfg.downColor ?? PALETTE[1]!, 0.95, 0.45), borderRadius: [cfg.barRadius ?? 5, 0, 0, cfg.barRadius ?? 5] },
            label: { show: cfg.showLabel ?? false, position: 'left', color: labelColor, fontSize: labelFontSize },
          },
        ],
      }
    }

    case 'chart-candlestick': {
      const up = cfg.upColor ?? '#22c55e'
      const down = cfg.downColor ?? '#ef4444'
      const ohlc =
        cd?.ohlcRows && cd.ohlcRows.length > 0
          ? cd.ohlcRows
          : [
              { label: '周一', open: 20, close: 34, low: 15, high: 38 },
              { label: '周二', open: 34, close: 28, low: 24, high: 36 },
              { label: '周三', open: 28, close: 42, low: 26, high: 45 },
              { label: '周四', open: 42, close: 39, low: 35, high: 48 },
              { label: '周五', open: 39, close: 52, low: 37, high: 55 },
            ]
      const ma5 = ohlc.map((_, idx) => {
        const slice = ohlc.slice(Math.max(0, idx - 2), idx + 1)
        const avg = slice.reduce((acc, r) => acc + r.close, 0) / slice.length
        return Number(avg.toFixed(1))
      })
      const ohlcCats = ohlc.map((r) => r.label)
      return {
        ...base,
        grid: gridRect,
        xAxis: buildXAxes(
          {
            show: showXAxis,
            type: 'category',
            name: cfg.xAxisName,
            nameTextStyle: axisNameStyle,
            data: ohlcCats,
            axisLabel: xAxisLabel,
            axisLine,
            axisTick,
          },
          ohlcCats,
          true,
        ),
        yAxis: buildYAxes({ show: showYAxis, type: 'value', scale: true, name: cfg.yAxisName, nameTextStyle: axisNameStyle, axisLabel, axisLine, axisTick, splitLine }),
        series: [
          {
            name: 'K线',
            type: 'candlestick',
            data: ohlc.map((r) => [r.open, r.close, r.low, r.high]),
            itemStyle: { color: up, color0: down, borderColor: up, borderColor0: down },
          },
          ...(cfg.candleShowMA
            ? [
                {
                  name: 'MA5',
                  type: 'line' as const,
                  smooth: true,
                  showSymbol: false,
                  lineStyle: { color: '#fbbf24', width: 1.5 },
                  data: ma5,
                },
              ]
            : []),
        ],
      }
    }

    case 'chart-funnel': {
      const funnelCfg = resolveFunnelConfig(node.widgetConfig ?? {}, node)
      const layout = resolveFunnelLayout(node, funnelCfg, {})
      const items = getFunnelItems(node)
      const content = layout.contentRect
      return {
        ...base,
        title: { show: false },
        tooltip: {
          ...base.tooltip,
          trigger: 'item',
          formatter: (params: any) => {
            const item = layout.items.find((entry) => entry.name === params?.name)
            if (!item) return String(params?.name ?? '')
            const template = funnelCfg.toolTipFormatter || '{a}: {b}'
            return template
              .replace(/\{a\}/g, item.name)
              .replace(/\{b\}/g, String(item.value))
              .replace(/\{c\}/g, String(item.percent))
              .replace(/\{d\}/g, `${(item.percent * 100).toFixed(2)}%`)
          },
        },
        legend: { show: Boolean(funnelCfg.legendStyle.visible) },
        grid: { show: false },
        xAxis: { show: false },
        yAxis: { show: false },
        series: [
          {
            type: 'funnel',
            left: content.x,
            top: content.y,
            width: Math.max(1, content.width),
            height: Math.max(1, content.height),
            min: funnelCfg.min,
            max: funnelCfg.max,
            gap: funnelCfg.gap,
            funnelAlign: funnelCfg.funnelAlign as 'left' | 'center' | 'right',
            sort: 'descending',
            label: {
              show: funnelCfg.labelStyle.visible !== false,
              position: funnelCfg.labelStyle.position || 'inside',
              color: funnelColorToCss(funnelCfg.labelStyle.color, 'rgb(255,255,255)'),
              fontSize: Number(/(\d+(?:\.\d+)?)px/.exec(String(funnelCfg.labelStyle.font || ''))?.[1]) || 14,
              rotate: Number(funnelCfg.labelStyle.rotate) || 0,
              formatter: (params: any) => {
                const item = layout.items.find((entry) => entry.name === params?.name)
                return item ? item.labelText : String(params?.name ?? '')
              },
            },
            labelLine: {
              show: funnelCfg.labelLineStyle.visible !== false,
              length: Number(funnelCfg.labelLineStyle.length) || 6,
              lineStyle: {
                width: Number(funnelCfg.labelLineStyle.width) || 1,
                color: funnelColorToCss(funnelCfg.labelLineStyle.color, 'rgba(255,255,255,0.7)'),
                type: Array.isArray(funnelCfg.labelLineStyle.pattern) && funnelCfg.labelLineStyle.pattern.length > 0 ? 'dashed' : 'solid',
              },
            },
            itemStyle: {
              borderRadius: Number(funnelCfg.funnelStyle.cornerRadius) || 0,
            },
            data: items.map((item, index) => {
              const color = funnelCfg.colors.length > 0 ? funnelCfg.colors[index % funnelCfg.colors.length] : '#69c1f2'
              return {
                name: String(item.displayName ?? item.name ?? `data_${index}`),
                value: Number(item.value ?? 0),
                itemStyle: { color: funnelColorToCss(color, '#69c1f2') },
              }
            }),
          },
        ],
      }
    }

    case 'chart-chord': {
      const chordCfg = resolveChordConfig(node.widgetConfig ?? {}, node)
      const chordLayout = resolveChordLayout(node, chordCfg)
      const nodes = chordLayout.nodes.map((entry) => {
        const item = entry.data
        const color = chordColorToCss(item.itemStyle?.color || chordCfg.colors[entry.dataIndex % chordCfg.colors.length] || '#69c1f2', '#69c1f2')
        const labelStyle = { ...chordCfg.labelStyle, ...(item.labelStyle ?? {}) }
        return {
          name: entry.label,
          symbolSize: Math.max(8, chordCfg.dataWidth),
          itemStyle: { color },
          label: { show: true, position: 'right' as const, color: chordColorToCss(labelStyle.color, '#fff'), fontSize: Number(/(\d+(?:\.\d+)?)px/.exec(String(labelStyle.font || ''))?.[1]) || 14 },
        }
      })
      const links = chordLayout.edges.map((edge) => {
        const lineStyle = { ...chordCfg.lineStyle, ...(edge.lineStyle ?? {}) }
        return {
          source: edge.source,
          target: edge.target,
          value: Math.max(0, edge.value),
          lineStyle: {
            color: lineStyle.color ? chordColorToCss(lineStyle.color, '#69c1f2') : undefined,
            opacity: Math.max(0, Math.min(1, Number(lineStyle.opacity ?? 0.5))),
            width: Math.max(1, chordCfg.dataWidth / 2),
            curveness: 0.35,
          },
        }
      })
      return {
        ...base,
        title: { show: false },
        tooltip: { ...base.tooltip, trigger: 'item' },
        series: [
          {
            type: 'graph',
            layout: 'circular',
            circular: { rotateLabel: true },
            top: 18,
            bottom: 18,
            left: '16%',
            right: '16%',
            roam: false,
            data: nodes,
            links,
            lineStyle: { opacity: Math.max(0, Math.min(1, Number(chordCfg.lineStyle.opacity ?? 0.5))) },
          },
        ],
      }
    }

    case 'chart-sankey': {
      const sankeyCfg = resolveSankeyChartConfig(node.widgetConfig ?? {}, node)
      const sankeyLayout = resolveSankeyLayout(node, sankeyCfg)
      const isVert = sankeyCfg.vertical
      const nodeW = sankeyCfg.dataWidth
      const nodeGap = sankeyCfg.dataGap
      const lineStyleCfg = sankeyCfg.lineStyle as Record<string, any>
      const labelStyleCfg = sankeyCfg.labelStyle as Record<string, any>
      const itemStyleCfg = sankeyCfg.itemStyle as Record<string, any>
      const colorType = String(lineStyleCfg.colorType || 'sourceToTarget')
      const lineColor = colorType === 'source' ? 'source' : colorType === 'target' ? 'target' : colorType === 'sourceToTarget' ? 'gradient' : chordColorToCss(lineStyleCfg.color, '#69c1f2')
      const labelFont = String(labelStyleCfg.font || '14px sans-serif, Arial')
      const labelFontSize = Number(/(\d+(?:\.\d+)?)px/.exec(labelFont)?.[1]) || 14
      const labelFontWeight = /bold/i.test(labelFont) ? ('bold' as const) : ('normal' as const)
      const labelFontStyle = /italic/i.test(labelFont) ? ('italic' as const) : ('normal' as const)
      const labelFormatter = String(labelStyleCfg.formatter || '').trim()
      const showLbl = labelStyleCfg.visible !== false
      const sankeyNodes = sankeyLayout.nodes.map((entry) => {
        const n = entry.raw
        const itemStyle = { ...itemStyleCfg, ...(n.itemStyle && typeof n.itemStyle === 'object' ? n.itemStyle as Record<string, unknown> : {}) }
        const labelStyle = { ...labelStyleCfg, ...(n.labelStyle && typeof n.labelStyle === 'object' ? n.labelStyle as Record<string, unknown> : {}) }
        return {
          name: entry.name,
          value: entry.value,
          depth: entry.depth,
          itemStyle: {
            color: chordColorToCss(itemStyle.color || entry.color || sankeyCfg.colors[entry.index % Math.max(1, sankeyCfg.colors.length)] || '#69c1f2', '#69c1f2'),
            borderColor: itemStyle.borderColor ? chordColorToCss(itemStyle.borderColor, '#fff') : undefined,
            borderWidth: Math.max(0, Number(itemStyle.borderWidth) || 0),
            borderRadius: Number(itemStyle.cornerRadius) || 0,
          },
          label: {
            show: labelStyle.visible !== false,
            position: labelStyle.position || 'right',
            distance: Number(labelStyle.distance) || 5,
            rotate: Number(labelStyle.rotate) || 0,
            color: chordColorToCss(labelStyle.color || '#fff', '#fff'),
            fontFamily: labelFont.replace(/^.*?(\d+(?:\.\d+)?)px\s*/, '') || 'sans-serif',
            fontSize: labelFontSize,
            fontWeight: labelFontWeight,
            fontStyle: labelFontStyle,
            backgroundColor: labelStyle.background ? chordColorToCss(labelStyle.background, 'transparent') : undefined,
            borderColor: labelStyle.borderColor ? chordColorToCss(labelStyle.borderColor, '#fff') : undefined,
            borderWidth: Math.max(0, Number(labelStyle.borderWidth) || 0),
            borderRadius: Number(labelStyle.cornerRadius) || 0,
            padding: Array.isArray(labelStyle.padding) ? labelStyle.padding : undefined,
            formatter: labelFormatter
              ? (params: any) => String(labelFormatter).replace(/\{a\}/g, String(params?.name ?? '')).replace(/\{b\}/g, String(params?.value ?? ''))
              : undefined,
          },
        }
      })
      const sankeyLinks = sankeyLayout.links.map((entry) => {
        const style = { ...lineStyleCfg, ...(entry.raw.lineStyle && typeof entry.raw.lineStyle === 'object' ? entry.raw.lineStyle as Record<string, unknown> : {}) }
        return {
          source: entry.source,
          target: entry.target,
          value: entry.value,
          lineStyle: {
            color: chordColorToCss(style.color || lineStyleCfg.color || '#fff', '#fff'),
            opacity: Math.max(0, Math.min(1, Number(style.opacity ?? lineStyleCfg.opacity ?? 0.4))),
            curveness: Math.max(0, Math.min(1, Number(style.curveness ?? lineStyleCfg.curveness ?? 0.5))),
          },
        }
      })
      return {
        ...base,
        tooltip: { ...base.tooltip, trigger: 'item' },
        series: [
          {
            type: 'sankey',
            orient: isVert ? 'vertical' : 'horizontal',
            left: 16,
            right: isVert ? 16 : 64,
            top: node.text ? 34 : 14,
            bottom: 16,
            nodeWidth: nodeW,
            nodeGap,
            nodeAlign: sankeyCfg.dataAlign === 'right' ? 'right' : sankeyCfg.dataAlign === 'left' ? 'left' : sankeyCfg.dataAlign === 'none' ? 'left' : 'justify',
            draggable: sankeyCfg.draggable,
            emphasis: { focus: sankeyCfg.hoverStyle.focus === 'none' ? 'none' : sankeyCfg.hoverStyle.focus === 'self' ? 'self' : 'adjacency' },
            lineStyle: { color: lineColor, curveness: Number(lineStyleCfg.curveness ?? 0.5), opacity: Number(lineStyleCfg.opacity ?? 0.4) },
            label: {
              show: showLbl,
              color: chordColorToCss(labelStyleCfg.color || '#e2e8f0', '#e2e8f0'),
              fontSize: labelFontSize,
              fontFamily: labelFont.replace(/^.*?(\d+(?:\.\d+)?)px\s*/, '') || 'sans-serif',
            },
            data: sankeyNodes,
            links: sankeyLinks,
          },
        ],
      }
    }

    case 'chart-sunburst': {
      const sunburstCfg = resolveSunburstConfig(node.widgetConfig ?? {}, node)
      const sunburstItems = getSunburstItems(node, sunburstCfg)
      const buildSunburstData = (items: typeof sunburstItems, depth = 0): any[] =>
        items
          .filter((item) => item.visible && (sunburstCfg.showZero || item.value > 0))
          .map((item) => {
            const itemStyle = mergeSunburstItemStyle(sunburstCfg, depth, item)
            const labelStyle = mergeSunburstLabelStyle(sunburstCfg, depth, item)
            const colorValue = itemStyle.color || item.color || sunburstCfg.colors[depth % Math.max(1, sunburstCfg.colors.length)] || '#69c1f2'
            const borderColor = itemStyle.borderColor || sunburstCfg.borderColors[depth % Math.max(1, sunburstCfg.borderColors.length)] || '#ffffff'
            const labelFont = String(labelStyle.font || '14px arial, sans-serif')
            const labelFontSize = Number(/(\d+(?:\.\d+)?)px/.exec(labelFont)?.[1]) || 14
            return {
              name: getSunburstLabel(item),
              ...(item.children.length === 0 ? { value: Math.max(0, item.value) } : {}),
              itemStyle: {
                color: chordColorToCss(colorValue, '#69c1f2'),
                borderColor: chordColorToCss(borderColor, '#ffffff'),
                borderWidth: Math.max(0, Number(itemStyle.borderWidth) || 0),
                borderRadius: Math.max(0, Number(itemStyle.outerCornerRadius) || 0),
              },
              label: {
                show: labelStyle.visible !== false,
                color: chordColorToCss(labelStyle.color || '#ffffff', '#ffffff'),
                fontFamily: labelFont.replace(/^.*?(\d+(?:\.\d+)?)px\s*/, '') || 'sans-serif',
                fontSize: labelFontSize,
                rotate: labelStyle.rotateType === 'radial' ? 'radial' : labelStyle.rotateType === 'tangential' ? 'tangential' : (Number(labelStyle.rotate) || 0),
              },
              ...(item.children.length > 0 ? { children: buildSunburstData(item.children, depth + 1) } : {}),
            }
          })
      const showLbl = sunburstCfg.labelStyle.visible !== false
      const innerR = Math.max(0, Number(sunburstCfg.innerRadius) || 0) * 100
      const outerR = Math.max(0, Number(sunburstCfg.outerRadius) || 1) * 100
      return {
        ...base,
        tooltip: { ...base.tooltip, trigger: 'item' },
        series: [
          {
            type: 'sunburst',
            radius: [`${innerR}%`, `${outerR}%`],
            center: [`${Math.max(0, Number(sunburstCfg.centerX) || 0.5) * 100}%`, `${Math.max(0, Number(sunburstCfg.centerY) || 0.5) * 100}%`],
            sort: sunburstCfg.sortType === 'asc' ? 'asc' : sunburstCfg.sortType === 'desc' ? 'desc' : undefined,
            clockwise: sunburstCfg.clockwise,
            startAngle: sunburstCfg.startAngle,
            minAngle: sunburstCfg.minAngle,
            minShowLabelAngle: sunburstCfg.minShowLabelAngle,
            nodeClick: sunburstCfg.clickDrill ? 'zoom' : false,
            itemStyle: {
              color: chordColorToCss(sunburstCfg.colors[0] || '#69c1f2', '#69c1f2'),
              borderColor: chordColorToCss(sunburstCfg.borderColors[0] || '#ffffff', '#ffffff'),
              borderWidth: Math.max(0, Number(sunburstCfg.itemStyle.borderWidth) || 0),
              borderRadius: Math.max(0, Number(sunburstCfg.itemStyle.innerCornerRadius) || 0),
            },
            label: {
              show: showLbl,
              color: chordColorToCss(sunburstCfg.labelStyle.color || '#f8fafc', '#f8fafc'),
              fontSize: Number(/(\d+(?:\.\d+)?)px/.exec(String(sunburstCfg.labelStyle.font || ''))?.[1]) || 10,
            },
            emphasis: { focus: sunburstCfg.hoverStyle.focus === 'none' ? 'none' : sunburstCfg.hoverStyle.focus === 'self' ? 'self' : 'ancestor' },
            data: buildSunburstData(sunburstItems),
          } as any,
        ],
      }
    }

    case 'chart-axis': {
      const axisCfg = resolveAxisChartConfig(node.widgetConfig)
      const [padTop, padRight, padBottom, padLeft] = axisCfg.padding
      const xStyle = axisCfg.xAxisStyle
      const yStyle = axisCfg.yAxisStyle
      const xLabel = xStyle.tickLabel as Record<string, any>
      const yLabel = yStyle.tickLabel as Record<string, any>
      const xLine = xStyle.axisLine as Record<string, any>
      const yLine = yStyle.axisLine as Record<string, any>
      const xTick = xStyle.tickLine as Record<string, any>
      const yTick = yStyle.tickLine as Record<string, any>
      const xPosition = String(xLine.vAlign || 'top') === 'top' ? 'top' : 'bottom'
      const yPosition = String(yLine.align || 'left') === 'right' ? 'right' : 'left'
      return {
        ...base,
        title: { show: false },
        legend: { show: false },
        grid: { left: padLeft, right: padRight, top: padTop, bottom: padBottom, containLabel: false },
        xAxis: axisCfg.xVisible
          ? {
              type: 'value',
              position: xPosition,
              axisLine: { show: true, lineStyle: { color: xLine.color, width: xLine.width } },
              axisTick: { show: true, lineStyle: { color: xTick.color } },
              axisLabel: {
                show: xLabel.visible !== false,
                color: xLabel.color,
                fontFamily: String(xLabel.font || ''),
                rotate: Number(xLabel.rotate) || 0,
                formatter: (value: number) => String(value),
              },
              splitLine: { show: false },
            }
          : { show: false, type: 'value' },
        yAxis: axisCfg.yVisible
          ? {
              type: 'value',
              position: yPosition,
              axisLine: { show: true, lineStyle: { color: yLine.color, width: yLine.width } },
              axisTick: { show: true, lineStyle: { color: yTick.color } },
              axisLabel: {
                show: yLabel.visible !== false,
                color: yLabel.color,
                fontFamily: String(yLabel.font || ''),
                rotate: Number(yLabel.rotate) || 0,
                formatter: (value: number) => String(value),
              },
              splitLine: { show: false },
            }
          : { show: false, type: 'value' },
        series: [{ type: 'line', data: [], silent: true }],
      }
    }

    case 'chart-wordcloud': {
      const wc = resolveWordCloudConfig(node.widgetConfig ?? {}, node)
      if (wc.loading) {
        return {
          ...base,
          title: { show: false },
          legend: { show: false },
          tooltip: { show: false },
          grid: { show: false },
          xAxis: { show: false },
          yAxis: { show: false },
          series: [],
          graphic: [],
        }
      }
      const layout = resolveWordCloudLayout(node, wc)
      const toEChartsFill = (value: unknown): unknown => {
        if (Array.isArray(value)) {
          const kind = value[0]
          if (kind === 'linear' || kind === 'radial') {
            const stops: Array<{ offset: number; color: string }> = []
            const start = kind === 'radial' ? 4 : 5
            for (let i = start; i + 1 < value.length; i += 2) {
              const color = String(value[i + 1] ?? '')
              if (!color) continue
              stops.push({ offset: Math.max(0, Math.min(1, Number(value[i]) || 0)), color })
            }
            if (stops.length > 0) {
              if (kind === 'radial') return { type: 'radial', x: 0.5, y: 0.5, r: 0.5, colorStops: stops }
              return {
                type: 'linear',
                x: Number(value[1]) || 0,
                y: Number(value[2]) || 0,
                x2: Number.isFinite(Number(value[3])) ? Number(value[3]) : 1,
                y2: Number(value[4]) || 0,
                colorStops: stops,
              }
            }
          }
        }
        return wordCloudColorToCss(value)
      }
      const graphic = layout.wordItemList
        .filter((word) => Boolean(word.centerPoint && word.text && (word.spite || layout.single)))
        .map((word) => {
          const finalFont = layout.single
            ? word.font
            : word.font.replace(/\d+px/, `${Math.max(1, 12 * word.scale).toFixed(2)}px`)
          return {
            type: 'text',
            x: word.centerPoint!.x,
            y: word.centerPoint!.y,
            rotation: word.rotate,
            style: {
              text: word.text,
              fill: toEChartsFill(word.color),
              font: finalFont,
              align: 'center',
              verticalAlign: 'middle',
            },
          }
        })
      return {
        ...base,
        title: { show: false },
        legend: { show: false },
        tooltip: { show: false },
        grid: { show: false },
        xAxis: { show: false },
        yAxis: { show: false },
        series: [],
        graphic,
      }
    }

    case 'chart-treemap': {
      const showVal = cfg.showValueLabel !== false
      const showLbl = cfg.showLabel !== false
      const gapW = cfg.treemapGap ?? 2
      const radius = cfg.barRadius ?? 4
      const showBreadcrumb = cfg.treemapBreadcrumb !== false
      const pieData = node.chartData?.pieItems
      const rawItems = pieData && pieData.length > 0
        ? pieData
        : [
            { name: '暖通空调', value: 420 },
            { name: '算力机房', value: 360 },
            { name: '动力配电', value: 260 },
            { name: '储能系统', value: 210 },
            { name: '照明系统', value: 180 },
            { name: '给排水', value: 120 },
          ]
      return {
        ...base,
        tooltip: { ...base.tooltip, trigger: 'item', formatter: '{b}: {c}' },
        series: [
          {
            type: 'treemap',
            roam: false,
            nodeClick: showBreadcrumb ? 'zoomToNode' : false,
            left: 8,
            right: 8,
            top: node.text ? 30 : 8,
            bottom: showBreadcrumb ? 26 : 8,
            breadcrumb: {
              show: showBreadcrumb,
              bottom: 2,
              height: 18,
              itemStyle: { color: '#1e293b', borderColor: '#334155', textStyle: { color: '#cbd5e1', fontSize: 10 } },
            },
            label: {
              show: showLbl,
              color: '#f8fafc',
              fontSize: 11,
              formatter: showVal ? '{b}\n{c}' : '{b}',
            },
            itemStyle: {
              borderColor: '#0f172a',
              borderWidth: gapW,
              gapWidth: gapW,
              borderRadius: radius,
            },
            data: rawItems.map((it, i) => ({
              name: it.name,
              value: it.value,
              itemStyle: { color: PALETTE[i % PALETTE.length] },
            })),
          },
        ],
      }
    }

    case 'chart-tree': {
      const tidyCfg = resolveTidyTreeConfig(node.widgetConfig ?? {}, node)
      const treeItems = getTidyTreeItems(node, tidyCfg)
      const convertTree = (item: (typeof treeItems)[number]): Record<string, unknown> => ({
        name: item.name,
        value: item.value,
        ...(item.children.length > 0 ? { children: item.children.map(convertTree) } : {}),
      })
      const data = treeItems.length > 0 ? [convertTree(treeItems[0]!)] : []
      const lineColor = String(tidyCfg.lineStyle.color || 'rgb(66,117,255)')
      const itemColor = String(tidyCfg.itemStyle.color || 'rgb(105,193,242)')
      return {
        ...base,
        tooltip: { ...base.tooltip, trigger: 'item', triggerOn: 'mousemove' },
        series: [
          {
            type: 'tree',
            layout: tidyCfg.layout === 'radial' ? 'radial' : 'orthogonal',
            orient: tidyCfg.layout === 'radial' ? undefined : (tidyCfg.orient as 'LR' | 'RL' | 'TB' | 'BT'),
            edgeShape: tidyCfg.edgeShape === 'curve' ? 'curve' : 'polyline',
            left: tidyCfg.padding[3]! <= 1 ? `${tidyCfg.padding[3]! * 100}%` : tidyCfg.padding[3],
            right: tidyCfg.padding[1]! <= 1 ? `${tidyCfg.padding[1]! * 100}%` : tidyCfg.padding[1],
            top: tidyCfg.padding[0]! <= 1 ? `${tidyCfg.padding[0]! * 100}%` : tidyCfg.padding[0],
            bottom: tidyCfg.padding[2]! <= 1 ? `${tidyCfg.padding[2]! * 100}%` : tidyCfg.padding[2],
            symbol: 'circle',
            symbolSize: Math.max(4, Number(tidyCfg.itemStyle.width) || 8),
            initialTreeDepth: tidyCfg.initialTreeDepth,
            itemStyle: {
              color: itemColor,
              borderWidth: Number(tidyCfg.itemStyle.borderWidth) || 1,
            },
            lineStyle: {
              color: lineColor,
              width: Number(tidyCfg.lineStyle.width) || 1,
              curveness: Number(tidyCfg.lineStyle.curveness) || 0.5,
            },
            label: {
              show: tidyCfg.labelStyle.visible !== false,
              color: String(tidyCfg.labelStyle.color || 'rgb(255,255,255)'),
              fontSize: 14,
            },
            data,
          },
        ],
      }
    }

    default: {
      const isBar = node.type === 'chart-bar'
      const isArea = node.type === 'chart-area'
      const defaultSeries = isBar
        ? [
            { name: '计划', color: primaryColor, data: [42, 58, 52, 74, 82, 68] },
            { name: '实际', color: PALETTE[1]!, data: [34, 49, 60, 68, 76, 62] },
          ]
        : [
            { name: '主指标', color: primaryColor, data: [36, 54, 48, 74, 82, 66] },
            { name: '参考线', color: PALETTE[1]!, data: [24, 38, 44, 52, 64, 58] },
          ]
      const list: MixedSeriesInput[] = customSeries ?? defaultSeries
      const cats = customCats ?? ['00h', '04h', '08h', '12h', '16h', '20h']
      const defaultKind: MixedSeriesKind = isBar ? 'bar' : isArea ? 'area' : 'line'
      return {
        ...base,
        grid: gridRect,
        xAxis: buildXAxes(
          {
            show: showXAxis,
            type: 'category',
            boundaryGap: isBar || list.some((s) => s.seriesType === 'bar' || s.seriesType === 'histogram' || s.seriesType === 'candlestick' || s.seriesType === 'boxplot'),
            name: cfg.xAxisName,
            nameTextStyle: axisNameStyle,
            data: cats,
            axisLabel: xAxisLabel,
            axisLine,
            axisTick,
          },
          cats,
          isBar,
        ),
        yAxis: buildYAxes({ show: showYAxis, type: 'value', name: cfg.yAxisName, nameTextStyle: axisNameStyle, axisLabel, axisLine, axisTick, splitLine }),
        series: list.map((s, idx) => buildMixedSeriesItem(s, idx, list.length, defaultKind)),
      }
    }
  }
}
