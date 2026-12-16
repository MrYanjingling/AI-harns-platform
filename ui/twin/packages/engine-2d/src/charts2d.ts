import type { Node2D } from '@twin-studio/schema'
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
  const customSeries = cd?.series && cd.series.length > 0 ? cd.series : undefined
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

  type MixedSeriesKind = 'line' | 'area' | 'bar' | 'scatter' | 'percentBar' | 'histogram' | 'candlestick' | 'boxplot'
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
    data: number[]
  }

  const buildMixedSeriesItem = (
    s: MixedSeriesInput,
    idx: number,
    totalCount: number,
    defaultKind: MixedSeriesKind,
    defaultStack?: string,
  ): echarts.SeriesOption => {
    const kind: MixedSeriesKind = s.seriesType ?? defaultKind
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
        data: s.data,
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
        data: s.data.map((v, i) => {
          const prev = i > 0 ? (s.data[i - 1] ?? v * 0.94) : v * 0.94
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
        data: s.data.map((v) => [
          Number((v * 0.72).toFixed(1)),
          Number((v * 0.86).toFixed(1)),
          v,
          Number((v * 1.12).toFixed(1)),
          Number((v * 1.26).toFixed(1)),
        ]),
      }
    }

    if (kind === 'bar' || kind === 'percentBar' || kind === 'histogram') {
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
        data: s.data,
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
      data: s.data,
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
      const indicators =
        cd?.radarItems && cd.radarItems.length > 0
          ? cd.radarItems.map((r) => ({ name: r.name, max: r.max }))
          : [
              { name: '能效', max: 100 },
              { name: '负载', max: 100 },
              { name: '温控', max: 100 },
              { name: '安全', max: 100 },
              { name: '健康', max: 100 },
            ]
      const values =
        cd?.radarItems && cd.radarItems.length > 0
          ? cd.radarItems.map((r) => r.value)
          : [88, 76, 82, 91, 84]
      const areaTint = cfg.radarSplitAreaColor ?? '#38bdf8'
      return {
        ...base,
        radar: {
          shape: cfg.radarShape ?? 'polygon',
          splitNumber: cfg.splitNumber ?? 4,
          startAngle: cfg.startAngle ?? 90,
          center: [`${cfg.centerX ?? 50}%`, `${cfg.centerY ?? (hasTitle ? 57 : 52)}%`],
          radius: `${cfg.outerRadius ?? 62}%`,
          indicator: cfg.radarClockwise ? [...indicators].reverse() : indicators,
          axisNameGap: cfg.radarNameGap ?? 8,
          axisName: {
            show: cfg.radarShowAxisName !== false,
            color: cfg.radarAxisNameColor ?? '#cbd5e1',
            fontSize: cfg.axisFontSize ?? 10,
          },
          axisLine: { lineStyle: { color: cfg.radarAxisLineColor ?? 'rgba(148,163,184,0.28)' } },
          splitLine: { lineStyle: { color: cfg.splitLineColor ?? 'rgba(56,189,248,0.22)' } },
          splitArea: {
            show: cfg.radarShowSplitArea !== false,
            areaStyle: {
              color: [hexToRgba(areaTint, 0.1), 'rgba(15,23,42,0.12)'],
            },
          },
        },
        series: [
          {
            type: 'radar',
            symbol: cfg.showSymbol === false ? 'none' : (cfg.symbolType ?? 'circle'),
            symbolSize: cfg.symbolSize ?? 5,
            label: { show: Boolean(cfg.showLabel), color: labelColor, fontSize: labelFontSize },
            data: [
              {
                value: cfg.radarClockwise ? [...values].reverse() : values,
                name: '综合评分',
                lineStyle: { color: pickColor(0), width: cfg.lineWidth ?? 2, shadowBlur: 10, shadowColor: hexToRgba(pickColor(0), 0.7) },
                areaStyle: { color: vGrad(pickColor(0), cfg.areaOpacity ?? 0.42, 0.08) },
                itemStyle: { color: '#ffffff', borderColor: pickColor(0), borderWidth: 2 },
              },
            ],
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
      const bMin = cfg.bubbleMinSize ?? 10
      const bMax = Math.max(bMin + 4, cfg.bubbleMaxSize ?? 44)
      return {
        ...base,
        grid: gridRect,
        xAxis: buildXAxes({ show: showXAxis, type: 'value', name: cfg.xAxisName, nameTextStyle: axisNameStyle, axisLabel: xAxisLabel, axisLine, axisTick, splitLine }),
        yAxis: buildYAxes({ show: showYAxis, type: 'value', name: cfg.yAxisName, nameTextStyle: axisNameStyle, axisLabel, axisLine, axisTick, splitLine }),
        series: [
          {
            name: '气泡分布',
            type: 'scatter',
            symbol: cfg.symbolType ?? 'circle',
            symbolSize: (val: number[]) => Math.max(bMin, Math.min(bMax, (val[2] ?? 24) * (bMax / 55))),
            label: { show: Boolean(cfg.showLabel), color: labelColor, fontSize: labelFontSize },
            itemStyle: {
              color: vGrad(primaryColor, 0.85, 0.25),
              borderColor: primaryColor,
              borderWidth: 1.5,
              shadowBlur: 12,
              shadowColor: hexToRgba(primaryColor, 0.45),
            },
            data:
              cd?.scatterPoints && cd.scatterPoints.length > 0
                ? cd.scatterPoints.map((p) => [p.x, p.y, p.size ?? 24])
                : [
                    [15, 36, 26],
                    [30, 68, 46],
                    [48, 52, 34],
                    [66, 82, 54],
                    [84, 46, 32],
                  ],
          },
        ],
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

    case 'chart-hbar':
    case 'chart-rank': {
      const isRank = node.type === 'chart-rank'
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
      const bins = Math.max(3, Math.min(15, cfg.histogramBins ?? 5))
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
                  data: rows.map((r, idx) => [idx, r.values[4] + 8]),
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

    case 'chart-map': {
      const regionPresets: Record<string, Array<{ name: string; value: number[] }>> = {
        china: [
          { name: '华北中心', value: [52, 54] },
          { name: '西北节点', value: [22, 62] },
          { name: '华东园区', value: [78, 66] },
          { name: '华南基地', value: [68, 28] },
        ],
        world: [
          { name: '亚太枢纽', value: [74, 52] },
          { name: '欧洲节点', value: [48, 68] },
          { name: '北美中心', value: [20, 60] },
          { name: '澳新节点', value: [82, 24] },
        ],
        park: [
          { name: '中央冷站', value: [50, 50] },
          { name: 'A栋算力楼', value: [26, 70] },
          { name: 'B栋研发楼', value: [76, 68] },
          { name: '储能站', value: [34, 26] },
          { name: '变电站', value: [74, 28] },
        ],
      }
      const pts =
        cd?.mapPoints && cd.mapPoints.length > 0
          ? cd.mapPoints.map((p) => ({ name: p.name, value: [p.x, p.y] }))
          : (regionPresets[cfg.mapRegion ?? 'china'] ?? regionPresets.china!)
      const hub = pts[0]?.value ?? [52, 54]
      const lines = pts.slice(1).map((p) => ({ coords: [hub, p.value] }))
      const lineCol = cfg.mapBorderColor ?? cfg.highColor ?? primaryColor
      return {
        ...base,
        grid: { left: 10, right: 10, top: hasTitle ? 28 : 10, bottom: 10 },
        xAxis: { show: false, min: 0, max: 100 },
        yAxis: { show: false, min: 0, max: 100 },
        series: [
          ...(cfg.mapShowLines !== false
            ? [
                {
                  type: 'lines' as const,
                  coordinateSystem: 'cartesian2d' as const,
                  lineStyle: { color: lineCol, width: cfg.mapBorderWidth ?? 2, curveness: 0.25, shadowBlur: 8, shadowColor: hexToRgba(lineCol, 0.6) },
                  data: lines,
                },
              ]
            : []),
          {
            type: 'effectScatter',
            coordinateSystem: 'cartesian2d',
            symbolSize: cfg.mapPointSize ?? 11,
            itemStyle: { color: cfg.lowColor ?? '#fbbf24', shadowBlur: 10, shadowColor: hexToRgba(cfg.lowColor ?? '#fbbf24', 0.7) },
            label: {
              show: cfg.showLabel ?? true,
              position: 'top',
              color: labelColor,
              fontSize: labelFontSize,
              formatter: (p: unknown) => String((p as { data: { name: string } }).data.name),
            },
            data: pts,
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
            data: (customSeries?.[1]?.data ?? [42, 55, 38, 60]).map((v) => -Math.abs(v)),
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
      const sort = cfg.funnelSort ?? 'descending'
      const align = cfg.funnelAlign ?? 'center'
      const gap = cfg.funnelGap ?? 4
      const showLbl = cfg.showLabel !== false
      const lblPos = cfg.labelPosition === 'outside' || cfg.labelPosition === 'right' ? 'right' : 'inside'
      const pieData = node.chartData?.pieItems
      const items =
        pieData && pieData.length > 0
          ? pieData
          : [
              { name: '总接入', value: 100 },
              { name: '告警过滤', value: 74 },
              { name: '工单派发', value: 52 },
              { name: '现场处理', value: 36 },
              { name: '闭环验证', value: 24 },
            ]
      return {
        ...base,
        tooltip: { ...base.tooltip, trigger: 'item', formatter: '{b}: {c}' },
        series: [
          {
            type: 'funnel',
            left: '12%',
            right: lblPos === 'right' ? '26%' : '12%',
            top: node.text ? 34 : 14,
            bottom: node.chartShowLegend ? 32 : 14,
            sort,
            funnelAlign: align,
            gap,
            label: { show: showLbl, position: lblPos, color: '#f8fafc', fontSize: 11 },
            itemStyle: { borderColor: '#0f172a', borderWidth: 1 },
            data: items.map((it, i) => ({
              name: it.name,
              value: it.value,
              itemStyle: { color: PALETTE[i % PALETTE.length] },
            })),
          },
        ],
      }
    }

    case 'chart-chord': {
      const showLbl = cfg.showLabel !== false
      const symSize = cfg.symbolSize ?? 22
      const lw = cfg.lineWidth ?? 2.5
      const op = cfg.areaOpacity ?? 0.55
      const nodeNames =
        customCats && customCats.length >= 3
          ? customCats
          : ['市电', '光伏', '储能', '冷站', '机房', '照明']
      const nodes = nodeNames.map((name, i) => ({
        name,
        symbolSize: symSize,
        category: i,
        itemStyle: { color: PALETTE[i % PALETTE.length] },
      }))
      const links: Array<{ source: string; target: string; value: number; lineStyle: { width: number; color: string; opacity: number; curveness: number } }> = []
      if (customSeries && customSeries.length > 0) {
        customSeries.forEach((s, si) => {
          const src = nodeNames[si % nodeNames.length]!
          s.data.forEach((val, di) => {
            const dst = nodeNames[di % nodeNames.length]!
            if (src !== dst && Number(val) > 0) {
              links.push({
                source: src,
                target: dst,
                value: Number(val),
                lineStyle: { width: Math.max(1, Math.min(8, lw)), color: PALETTE[si % PALETTE.length]!, opacity: op, curveness: 0.35 },
              })
            }
          })
        })
      } else {
        const defaultPairs: Array<[number, number, number]> = [
          [0, 3, 45], [0, 4, 52], [0, 5, 28],
          [1, 2, 34], [1, 4, 26], [1, 5, 18],
          [2, 3, 22], [2, 4, 30], [3, 4, 15],
        ]
        for (const [si, ti, v] of defaultPairs) {
          links.push({
            source: nodeNames[si]!,
            target: nodeNames[ti]!,
            value: v,
            lineStyle: { width: Math.max(1.2, (v / 52) * lw * 1.6), color: PALETTE[si % PALETTE.length]!, opacity: op, curveness: 0.35 },
          })
        }
      }
      return {
        ...base,
        tooltip: { ...base.tooltip, trigger: 'item' },
        series: [
          {
            type: 'graph',
            layout: 'circular',
            circular: { rotateLabel: true },
            top: node.text ? 34 : 18,
            bottom: node.chartShowLegend ? 32 : 18,
            left: '16%',
            right: '16%',
            roam: false,
            label: { show: showLbl, position: 'right', color: '#e2e8f0', fontSize: 11 },
            categories: nodeNames.map((name) => ({ name })),
            data: nodes,
            links,
          },
        ],
      }
    }

    case 'chart-sankey': {
      const isVert = cfg.orient === 'TB' || cfg.orient === 'BT'
      const nodeW = cfg.barWidth ?? 16
      const nodeGap = cfg.funnelGap ?? 10
      const op = cfg.areaOpacity ?? 0.45
      const showLbl = cfg.showLabel !== false
      const sankeyNodes = [
        { name: '市电输入' },
        { name: '屋顶光伏' },
        { name: '储能放电' },
        { name: '暖通冷站' },
        { name: '算力机房' },
        { name: '动力照明' },
        { name: 'A栋负荷' },
        { name: 'B栋负荷' },
      ].map((n, i) => ({ ...n, itemStyle: { color: PALETTE[i % PALETTE.length] } }))
      const sankeyLinks = [
        { source: '市电输入', target: '暖通冷站', value: 42 },
        { source: '市电输入', target: '算力机房', value: 56 },
        { source: '市电输入', target: '动力照明', value: 24 },
        { source: '屋顶光伏', target: '动力照明', value: 18 },
        { source: '屋顶光伏', target: '算力机房', value: 16 },
        { source: '储能放电', target: '暖通冷站', value: 14 },
        { source: '暖通冷站', target: 'A栋负荷', value: 32 },
        { source: '暖通冷站', target: 'B栋负荷', value: 24 },
        { source: '算力机房', target: 'A栋负荷', value: 48 },
        { source: '算力机房', target: 'B栋负荷', value: 24 },
        { source: '动力照明', target: 'B栋负荷', value: 42 },
      ]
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
            emphasis: { focus: 'adjacency' },
            lineStyle: { color: 'gradient', curveness: 0.5, opacity: op },
            label: { show: showLbl, color: '#e2e8f0', fontSize: 11 },
            data: sankeyNodes,
            links: sankeyLinks,
          },
        ],
      }
    }

    case 'chart-sunburst': {
      const innerR = cfg.innerRadius ?? 16
      const outerR = cfg.outerRadius ?? 82
      const br = cfg.barRadius ?? 4
      const showLbl = cfg.showLabel !== false
      const pieData = node.chartData?.pieItems
      const sunburstData =
        pieData && pieData.length > 0
          ? pieData.map((it, i) => ({
              name: it.name,
              value: it.value,
              itemStyle: { color: PALETTE[i % PALETTE.length] },
              children: [
                { name: `${it.name}-主`, value: Math.round(it.value * 0.62) },
                { name: `${it.name}-备`, value: Math.max(1, Math.round(it.value * 0.38)) },
              ],
            }))
          : [
              {
                name: '暖通',
                itemStyle: { color: PALETTE[0] },
                children: [
                  { name: '冷机', value: 42 },
                  { name: '水泵', value: 24 },
                  { name: '冷却塔', value: 18 },
                ],
              },
              {
                name: '算力',
                itemStyle: { color: PALETTE[1] },
                children: [
                  { name: 'GPU集群', value: 58 },
                  { name: '存储', value: 22 },
                ],
              },
              {
                name: '配电',
                itemStyle: { color: PALETTE[2] },
                children: [
                  { name: 'UPS', value: 26 },
                  { name: '照明', value: 16 },
                ],
              },
            ]
      return {
        ...base,
        tooltip: { ...base.tooltip, trigger: 'item' },
        series: [
          {
            type: 'sunburst',
            radius: [`${innerR}%`, `${outerR}%`],
            center: ['50%', node.text ? '55%' : '50%'],
            sort: undefined,
            itemStyle: { borderRadius: br, borderColor: '#0f172a', borderWidth: 1.5 },
            label: { show: showLbl, color: '#f8fafc', fontSize: 10, rotate: 'radial' },
            data: sunburstData,
          },
        ],
      }
    }

    case 'chart-heatmap': {
      const lowCol = cfg.lowColor || '#1e3a8a'
      const highCol = cfg.highColor || '#ef4444'
      const showLbl = cfg.showLabel !== false
      const showVisualMap = node.chartShowLegend !== false
      const xCats = customCats && customCats.length > 0 ? customCats : ['00h', '04h', '08h', '12h', '16h', '20h']
      const ySeries =
        customSeries && customSeries.length > 0
          ? customSeries
          : [
              { name: 'A区机房', data: [22, 24, 28, 34, 31, 26] },
              { name: 'B区冷站', data: [18, 19, 25, 30, 29, 23] },
              { name: 'C区配电', data: [25, 27, 33, 38, 36, 30] },
              { name: 'D区储能', data: [20, 22, 26, 32, 28, 24] },
            ]
      const yCats = ySeries.map((s) => s.name)
      const points: Array<[number, number, number]> = []
      let minV = Infinity
      let maxV = -Infinity
      ySeries.forEach((s, yi) => {
        xCats.forEach((_, xi) => {
          const val = Number(s.data[xi] ?? 0)
          if (val < minV) minV = val
          if (val > maxV) maxV = val
          points.push([xi, yi, val])
        })
      })
      if (!Number.isFinite(minV)) minV = 0
      if (!Number.isFinite(maxV) || maxV <= minV) maxV = minV + 10
      return {
        ...base,
        tooltip: { ...base.tooltip, position: 'top' },
        grid: {
          left: 56,
          right: showVisualMap ? 56 : 16,
          top: node.text ? 34 : 14,
          bottom: 28,
        },
        xAxis: {
          type: 'category',
          name: cfg.xAxisName,
          nameTextStyle: axisNameStyle,
          data: xCats,
          splitArea: { show: true, areaStyle: { color: ['rgba(15,23,42,0.2)', 'rgba(30,41,59,0.2)'] } },
          axisLabel: xAxisLabel,
          axisLine,
          axisTick,
        },
        yAxis: {
          type: 'category',
          name: cfg.yAxisName,
          nameTextStyle: axisNameStyle,
          data: yCats,
          splitArea: { show: true },
          axisLabel,
          axisLine,
          axisTick,
        },
        visualMap: {
          show: showVisualMap,
          min: minV,
          max: maxV,
          calculable: false,
          orient: 'vertical',
          right: 6,
          top: 'center',
          itemWidth: 10,
          itemHeight: 90,
          textStyle: { color: '#94a3b8', fontSize: 10 },
          inRange: {
            color: [lowCol, '#38bdf8', '#f59e0b', highCol],
          },
        },
        series: [
          {
            type: 'heatmap',
            data: points,
            label: { show: showLbl, color: '#f8fafc', fontSize: 10 },
            itemStyle: { borderColor: '#0f172a', borderWidth: 1.5, borderRadius: 2 },
          },
        ],
      }
    }

    case 'chart-axis': {
      const isVertical = cfg.orient === 'TB' || cfg.orient === 'BT'
      const minV = node.minValue ?? 0
      const maxV = node.maxValue ?? 100
      const splitNum = cfg.splitNumber ?? 5
      const axCol = cfg.axisColor || '#64748b'
      const lw = cfg.lineWidth ?? 1.5
      const fs = cfg.axisFontSize ?? 11
      const showLbl = cfg.showLabel !== false
      const showSplit = Boolean(cfg.showSplitLine)
      const axisSpec = {
        type: 'value' as const,
        min: minV,
        max: maxV,
        splitNumber: splitNum,
        name: node.text?.trim() || undefined,
        nameTextStyle: { color: '#cbd5e1', fontSize: fs },
        axisLine: { show: true, lineStyle: { color: axCol, width: lw } },
        axisTick: { show: true, lineStyle: { color: axCol, width: lw } },
        axisLabel: { show: showLbl, color: '#94a3b8', fontSize: fs },
        splitLine: { show: showSplit, lineStyle: { color: 'rgba(148,163,184,0.2)', type: 'dashed' as const } },
      }
      return {
        ...base,
        title: { show: false },
        legend: { show: false },
        grid: isVertical
          ? { left: 48, right: 14, top: 24, bottom: 16 }
          : { left: 16, right: 20, top: 14, bottom: 30 },
        xAxis: isVertical
          ? { type: 'value', min: 0, max: 1, show: false }
          : axisSpec,
        yAxis: isVertical
          ? axisSpec
          : { type: 'value', min: 0, max: 1, show: false },
        series: [{ type: 'line', data: [], silent: true }],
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
      const showLbl = cfg.showLabel !== false
      const layout = cfg.treeLayout ?? 'orthogonal'
      const orient = cfg.orient ?? 'LR'
      const edgeShape = cfg.treeEdgeShape ?? 'curve'
      const symType = cfg.symbolType ?? 'circle'
      const symSize = cfg.symbolSize ?? 10
      const lw = cfg.lineWidth ?? 1.5
      const rootName = node.text?.trim() || '智慧园区总控'
      const pieData = node.chartData?.pieItems
      const children =
        pieData && pieData.length > 0
          ? pieData.map((it, i) => ({
              name: it.name,
              value: it.value,
              itemStyle: { color: PALETTE[i % PALETTE.length] },
            }))
          : [
              {
                name: '暖通冷站',
                children: [{ name: '1# 离心冷机' }, { name: '2# 冷却塔' }],
              },
              {
                name: '供配电',
                children: [{ name: '高压进线柜' }, { name: '储能变流器' }],
              },
              {
                name: '安防消防',
                children: [{ name: '视频监控' }, { name: '烟感报警' }],
              },
            ]
      return {
        ...base,
        tooltip: { ...base.tooltip, trigger: 'item', triggerOn: 'mousemove' },
        series: [
          {
            type: 'tree',
            layout,
            orient: layout === 'radial' ? undefined : orient,
            edgeShape: layout === 'radial' ? 'curve' : edgeShape,
            left: layout === 'radial' ? '18%' : orient === 'RL' ? '16%' : '18%',
            right: layout === 'radial' ? '18%' : orient === 'LR' ? '22%' : '16%',
            top: layout === 'radial' ? '14%' : orient === 'BT' ? '18%' : '12%',
            bottom: layout === 'radial' ? '14%' : orient === 'TB' ? '18%' : '12%',
            symbol: symType,
            symbolSize: symSize,
            initialTreeDepth: 3,
            itemStyle: {
              color: primaryColor,
              borderColor: '#e0f2fe',
              borderWidth: 1.5,
            },
            lineStyle: {
              color: '#475569',
              width: lw,
              curveness: 0.45,
            },
            label: {
              show: showLbl,
              position: layout === 'radial' ? 'top' : orient === 'TB' ? 'top' : orient === 'BT' ? 'bottom' : orient === 'RL' ? 'right' : 'left',
              verticalAlign: 'middle',
              align: layout === 'radial' ? 'center' : orient === 'LR' ? 'right' : orient === 'RL' ? 'left' : 'center',
              color: '#e2e8f0',
              fontSize: 11,
            },
            leaves: {
              label: {
                show: showLbl,
                position: layout === 'radial' ? 'top' : orient === 'TB' ? 'bottom' : orient === 'BT' ? 'top' : orient === 'RL' ? 'left' : 'right',
                verticalAlign: 'middle',
                align: layout === 'radial' ? 'center' : orient === 'LR' ? 'left' : orient === 'RL' ? 'right' : 'center',
                color: '#cbd5e1',
                fontSize: 10,
              },
            },
            data: [{ name: rootName, children }],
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
