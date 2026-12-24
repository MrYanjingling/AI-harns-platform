import type { Node2D } from '@twin-studio/schema'

export type ProgressRecord = Record<string, any>
function asRecord(v: unknown): ProgressRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as ProgressRecord) : {} }
function num(v: unknown, f: number): number { const n = Number(v); return Number.isFinite(n) ? n : f }
function bool(v: unknown, f: boolean): boolean {
  if (typeof v === 'boolean') return v
  if (typeof v === 'string') {
    const lower = v.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return f
}
function str(v: unknown, f = ''): string { return typeof v === 'string' ? v : f }
function merge(base: ProgressRecord, raw: unknown): ProgressRecord { return { ...base, ...asRecord(raw) } }
function cornerRadius(v: unknown, fallback: number): number {
  if (Array.isArray(v)) return Math.max(0, num(v[0], fallback))
  return Math.max(0, num(v, fallback))
}

export interface ProgressConfig {
  [key: string]: unknown
  progressType: 'line' | 'circle' | 'dashboard'
  valueMode: boolean
  percent: number
  successPercent: number
  value: number
  successValue: number
  minValue: number
  maxValue: number
  roundLinecap: boolean
  transition: ProgressRecord
  lineTypeStyle: ProgressRecord
  ringTypeStyle: ProgressRecord
  dashboardTypeStyle: ProgressRecord
  labelStyle: ProgressRecord
  backLineStyle: ProgressRecord
  progressLineStyle: ProgressRecord
  draw: string
}

const DEFAULT_LINE_TYPE_STYLE: ProgressRecord = {
  vertical: false,
  image: '',
  clipImage: '',
  cornerRadius: 0,
  endShape: '',
  endShapeWidth: 2,
  gapToBackLine: 0,
  pointerImage: '',
  pointerImageWidth: 4,
  pointerImageHeight: 4,
  pointerImageOffsetX: 0,
  pointerImageOffsetY: 0,
  stripe: false,
  stripeWidth: 1,
  stripeAngle: 30,
  stripeGap: 2,
  stripeBackLine: false,
}

const DEFAULT_RING_TYPE_STYLE: ProgressRecord = {
  radius: 50,
  startAngle: -90,
  clockwise: true,
  pointerImage: '',
  pointerImageWidth: 4,
  pointerImageHeight: 4,
  pointerImageOffset: 0,
  stripe: false,
  stripeWidth: 1,
  stripeGapAngle: 6,
  stripeIcon: '',
  stripeBackLine: false,
  stripeBackLineIcon: '',
  pathMode: false,
  pathImage: '',
  pathImageGapAngle: 1,
  pathImageSizeDecrementValue: 0,
}

const DEFAULT_DASHBOARD_TYPE_STYLE: ProgressRecord = {
  radius: 50,
  openAngle: 75,
  openDirection: 'bottom',
  pointerImage: '',
  pointerImageWidth: 4,
  pointerImageHeight: 4,
  pointerImageOffset: 0,
  stripe: false,
  stripeWidth: 1,
  stripeGapAngle: 6,
  stripeIcon: '',
  stripeBackLine: false,
  stripeBackLineIcon: '',
}

const DEFAULT_LABEL_STYLE: ProgressRecord = {
  visible: true,
  color: 'rgb(99,164,255)',
  font: '14px arial, sans-serif',
  position: 'right',
  width: 0,
  leftGap: 6,
  rightGap: 6,
  offsetX: 0,
  offsetY: 0,
  rotate: 0,
  overflow: 'clip',
  ellipsis: '...',
  formatter: '{a}%',
  valueModeFormatter: '{a}%',
  getFormatter: '',
  rich: [],
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

const DEFAULT_BACK_LINE_STYLE: ProgressRecord = {
  width: 10,
  color: 'rgba(176,209,255,0.12)',
  image: '',
  cornerRadius: 0,
}

const DEFAULT_PROGRESS_LINE_STYLE: ProgressRecord = {
  width: 5,
  gradientAlongShape: true,
  color: 'linear-gradient(90deg, rgb(61,94,255) 0%, rgb(51,201,255) 100%)',
  successColor: 'rgb(82,196,26)',
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

const DEFAULT_TRANSITION: ProgressRecord = {
  enabled: true,
  duration: 500,
  frames: 0,
  easing: '',
}

export function createDefaultProgressConfig(): ProgressConfig {
  return {
    progressType: 'line',
    valueMode: false,
    percent: 80,
    successPercent: 0,
    value: 80,
    successValue: 0,
    minValue: 0,
    maxValue: 100,
    roundLinecap: true,
    transition: { ...DEFAULT_TRANSITION },
    lineTypeStyle: { ...DEFAULT_LINE_TYPE_STYLE },
    ringTypeStyle: { ...DEFAULT_RING_TYPE_STYLE },
    dashboardTypeStyle: { ...DEFAULT_DASHBOARD_TYPE_STYLE },
    labelStyle: { ...DEFAULT_LABEL_STYLE, rich: [] },
    backLineStyle: { ...DEFAULT_BACK_LINE_STYLE },
    progressLineStyle: { ...DEFAULT_PROGRESS_LINE_STYLE },
    draw: '',
  }
}

export function resolveProgressConfig(widgetConfig: Record<string, any> | undefined, node?: Node2D): ProgressConfig {
  const wc = asRecord(widgetConfig)
  const raw = wc.progressConfig && typeof wc.progressConfig === 'object' ? asRecord(wc.progressConfig) : wc
  const base = createDefaultProgressConfig()
  const progressTypeRaw = str(raw.progressType ?? raw.chartConfig?.progressType, base.progressType)
  const valueModeRaw = raw.valueMode ?? raw.chartConfig?.progressValueMode
  const valueMode = typeof valueModeRaw === 'string' ? valueModeRaw === 'value' : bool(valueModeRaw, base.valueMode)
  const nodeValue = node && typeof node.value === 'number' && Number.isFinite(node.value) ? node.value : undefined
  const minValue = num(node?.minValue ?? raw.minValue, base.minValue)
  const maxValue = Math.max(minValue + 0.0001, num(node?.maxValue ?? raw.maxValue, base.maxValue))
  const range = Math.max(0.0001, maxValue - minValue)
  const hasExplicitRange = Boolean(
    node && (node.minValue !== undefined || (node.maxValue !== undefined && node.maxValue !== 100)),
  )
  const percentFromRange = (v: number | undefined) => (
    v === undefined ? undefined : Math.max(0, Math.min(100, ((v - minValue) / range) * 100))
  )
  const percent = valueMode
    ? percentFromRange(nodeValue ?? num(raw.value, base.value)) ?? Math.max(0, num(raw.percent, base.percent))
    : nodeValue !== undefined && hasExplicitRange
      ? percentFromRange(nodeValue) ?? Math.max(0, num(raw.percent, base.percent))
      : Math.max(0, num(nodeValue ?? raw.percent ?? raw.value, base.percent))
  const value = Math.max(0, num(valueMode ? (nodeValue ?? raw.value) : raw.value, base.value))
  const successPercent = valueMode
    ? percentFromRange(num(raw.successValue, base.successValue)) ?? Math.max(0, num(raw.successPercent, base.successPercent))
    : Math.max(0, num(raw.successPercent ?? raw.successValue, base.successPercent))
  const successValue = Math.max(0, num(raw.successValue ?? raw.successPercent, base.successValue))
  const lineRaw = asRecord(raw.lineTypeStyle ?? raw.chartConfig)
  const ringRaw = asRecord(raw.ringTypeStyle ?? raw.chartConfig)
  const dashRaw = asRecord(raw.dashboardTypeStyle ?? raw.chartConfig)
  const labelRaw = asRecord(raw.labelStyle ?? raw.chartConfig)
  const backRaw = asRecord(raw.backLineStyle ?? raw.chartConfig)
  const progRaw = asRecord(raw.progressLineStyle ?? raw.chartConfig)
  const transitionRaw = asRecord(raw.transition)
  const endShapeRaw = str(lineRaw.endShape ?? raw.progressEndShape, str(base.lineTypeStyle.endShape, ''))
  const openDirRaw = str(dashRaw.openDirection ?? raw.dashboardOpenDirection, str(base.dashboardTypeStyle.openDirection, 'bottom'))
  const labelPosRaw = str(labelRaw.position ?? raw.progressLabelPos, str(base.labelStyle.position, 'right'))
  const overflowRaw = str(labelRaw.overflow, str(base.labelStyle.overflow, 'clip'))
  const backColor = backRaw.color ?? raw.gaugeTrackColor
  const progColor = progRaw.color ?? raw.stroke ?? raw.chartConfig?.stroke
  return {
    progressType: progressTypeRaw === 'circle' || progressTypeRaw === 'dashboard' ? progressTypeRaw : 'line',
    valueMode,
    percent,
    successPercent,
    value,
    successValue,
    minValue,
    maxValue,
    roundLinecap: bool(raw.roundLinecap ?? raw.chartConfig?.roundLinecap, base.roundLinecap),
    transition: {
      ...merge(base.transition, transitionRaw),
      enabled: bool(transitionRaw.enabled, bool(base.transition.enabled, true)),
      duration: Math.max(0, num(transitionRaw.duration, num(base.transition.duration, 500))),
      frames: Math.max(0, num(transitionRaw.frames, num(base.transition.frames, 0))),
      easing: str(transitionRaw.easing, str(base.transition.easing, '')),
    },
    lineTypeStyle: {
      ...merge(base.lineTypeStyle, lineRaw),
      vertical: bool(lineRaw.vertical ?? raw.chartConfig?.progressVertical, base.lineTypeStyle.vertical),
      image: str(lineRaw.image, base.lineTypeStyle.image),
      clipImage: str(lineRaw.clipImage, base.lineTypeStyle.clipImage),
      cornerRadius: cornerRadius(lineRaw.cornerRadius, num(base.lineTypeStyle.cornerRadius, 0)),
      endShape: endShapeRaw === 'shear' || endShapeRaw === 'diamond' ? endShapeRaw : '',
      endShapeWidth: Math.max(0, num(lineRaw.endShapeWidth ?? raw.chartConfig?.progressEndShapeWidth, base.lineTypeStyle.endShapeWidth)),
      gapToBackLine: Math.max(0, num(lineRaw.gapToBackLine ?? raw.chartConfig?.progressGapToBack, base.lineTypeStyle.gapToBackLine)),
      pointerImage: str(lineRaw.pointerImage, base.lineTypeStyle.pointerImage),
      pointerImageWidth: Math.max(0, num(lineRaw.pointerImageWidth, base.lineTypeStyle.pointerImageWidth)),
      pointerImageHeight: Math.max(0, num(lineRaw.pointerImageHeight, base.lineTypeStyle.pointerImageHeight)),
      pointerImageOffsetX: num(lineRaw.pointerImageOffsetX, base.lineTypeStyle.pointerImageOffsetX),
      pointerImageOffsetY: num(lineRaw.pointerImageOffsetY, base.lineTypeStyle.pointerImageOffsetY),
      stripe: bool(lineRaw.stripe ?? raw.chartConfig?.progressStripe, base.lineTypeStyle.stripe),
      stripeWidth: Math.max(0, num(lineRaw.stripeWidth ?? raw.chartConfig?.progressStripeWidth, base.lineTypeStyle.stripeWidth)),
      stripeAngle: num(lineRaw.stripeAngle, base.lineTypeStyle.stripeAngle),
      stripeGap: Math.max(0, num(lineRaw.stripeGap ?? raw.chartConfig?.progressStripeGap, base.lineTypeStyle.stripeGap)),
      stripeBackLine: bool(lineRaw.stripeBackLine ?? raw.chartConfig?.progressStripeBack, base.lineTypeStyle.stripeBackLine),
    },
    ringTypeStyle: {
      ...merge(base.ringTypeStyle, ringRaw),
      radius: Math.max(0, num(ringRaw.radius ?? raw.chartConfig?.ringRadius, base.ringTypeStyle.radius)),
      startAngle: num(ringRaw.startAngle ?? raw.chartConfig?.startAngle, base.ringTypeStyle.startAngle),
      clockwise: bool(ringRaw.clockwise ?? raw.chartConfig?.ringClockwise, base.ringTypeStyle.clockwise),
      pointerImage: str(ringRaw.pointerImage, base.ringTypeStyle.pointerImage),
      pointerImageWidth: Math.max(0, num(ringRaw.pointerImageWidth, base.ringTypeStyle.pointerImageWidth)),
      pointerImageHeight: Math.max(0, num(ringRaw.pointerImageHeight, base.ringTypeStyle.pointerImageHeight)),
      pointerImageOffset: num(ringRaw.pointerImageOffset, base.ringTypeStyle.pointerImageOffset),
      stripe: bool(ringRaw.stripe ?? raw.chartConfig?.progressStripe, base.ringTypeStyle.stripe),
      stripeWidth: Math.max(0, num(ringRaw.stripeWidth ?? raw.chartConfig?.progressStripeWidth, base.ringTypeStyle.stripeWidth)),
      stripeGapAngle: Math.max(0, num(ringRaw.stripeGapAngle ?? raw.chartConfig?.stripeGapAngle, base.ringTypeStyle.stripeGapAngle)),
      stripeIcon: str(ringRaw.stripeIcon, base.ringTypeStyle.stripeIcon),
      stripeBackLine: bool(ringRaw.stripeBackLine ?? raw.chartConfig?.progressStripeBack, base.ringTypeStyle.stripeBackLine),
      stripeBackLineIcon: str(ringRaw.stripeBackLineIcon, base.ringTypeStyle.stripeBackLineIcon),
      pathMode: bool(ringRaw.pathMode, base.ringTypeStyle.pathMode),
      pathImage: str(ringRaw.pathImage, base.ringTypeStyle.pathImage),
      pathImageGapAngle: num(ringRaw.pathImageGapAngle, base.ringTypeStyle.pathImageGapAngle),
      pathImageSizeDecrementValue: Math.max(0, num(ringRaw.pathImageSizeDecrementValue, base.ringTypeStyle.pathImageSizeDecrementValue)),
    },
    dashboardTypeStyle: {
      ...merge(base.dashboardTypeStyle, dashRaw),
      radius: Math.max(0, num(dashRaw.radius ?? raw.chartConfig?.ringRadius, base.dashboardTypeStyle.radius)),
      openAngle: Math.max(0, num(dashRaw.openAngle ?? raw.chartConfig?.dashboardOpenAngle, base.dashboardTypeStyle.openAngle)),
      openDirection: openDirRaw === 'top' || openDirRaw === 'left' || openDirRaw === 'right' ? openDirRaw : 'bottom',
      pointerImage: str(dashRaw.pointerImage, base.dashboardTypeStyle.pointerImage),
      pointerImageWidth: Math.max(0, num(dashRaw.pointerImageWidth, base.dashboardTypeStyle.pointerImageWidth)),
      pointerImageHeight: Math.max(0, num(dashRaw.pointerImageHeight, base.dashboardTypeStyle.pointerImageHeight)),
      pointerImageOffset: num(dashRaw.pointerImageOffset, base.dashboardTypeStyle.pointerImageOffset),
      stripe: bool(dashRaw.stripe ?? raw.chartConfig?.progressStripe, base.dashboardTypeStyle.stripe),
      stripeWidth: Math.max(0, num(dashRaw.stripeWidth ?? raw.chartConfig?.progressStripeWidth, base.dashboardTypeStyle.stripeWidth)),
      stripeGapAngle: Math.max(0, num(dashRaw.stripeGapAngle ?? raw.chartConfig?.stripeGapAngle, base.dashboardTypeStyle.stripeGapAngle)),
      stripeIcon: str(dashRaw.stripeIcon, base.dashboardTypeStyle.stripeIcon),
      stripeBackLine: bool(dashRaw.stripeBackLine ?? raw.chartConfig?.progressStripeBack, base.dashboardTypeStyle.stripeBackLine),
      stripeBackLineIcon: str(dashRaw.stripeBackLineIcon, base.dashboardTypeStyle.stripeBackLineIcon),
    },
    labelStyle: {
      ...merge(base.labelStyle, labelRaw),
      visible: bool(labelRaw.visible ?? raw.chartConfig?.showLabel ?? raw.chartConfig?.showValueLabel, base.labelStyle.visible),
      color: str(labelRaw.color ?? raw.chartConfig?.labelColor, str(base.labelStyle.color, 'rgb(99,164,255)')),
      font: str(labelRaw.font ?? (raw.chartConfig?.labelFontSize ? `${raw.chartConfig.labelFontSize}px arial, sans-serif` : ''), str(base.labelStyle.font, '14px arial, sans-serif')),
      position: labelPosRaw === 'left' || labelPosRaw === 'top' || labelPosRaw === 'bottom' || labelPosRaw === 'inside' || labelPosRaw === 'center' ? labelPosRaw : 'right',
      width: Math.max(0, num(labelRaw.width, base.labelStyle.width)),
      leftGap: Math.max(0, num(labelRaw.leftGap, base.labelStyle.leftGap)),
      rightGap: Math.max(0, num(labelRaw.rightGap, base.labelStyle.rightGap)),
      offsetX: num(labelRaw.offsetX, base.labelStyle.offsetX),
      offsetY: num(labelRaw.offsetY, base.labelStyle.offsetY),
      rotate: num(labelRaw.rotate, base.labelStyle.rotate),
      overflow: overflowRaw === 'ellipsis' ? 'ellipsis' : 'clip',
      ellipsis: str(labelRaw.ellipsis, base.labelStyle.ellipsis),
      formatter: str(labelRaw.formatter ?? raw.chartConfig?.valueFormatter, str(base.labelStyle.formatter, '{a}%')),
      valueModeFormatter: (() => {
        const rawFmt = str(labelRaw.valueModeFormatter, '')
        if (!rawFmt || rawFmt === '{a}') return '{a}%'
        return rawFmt
      })(),
      getFormatter: str(labelRaw.getFormatter, base.labelStyle.getFormatter),
      rich: Array.isArray(labelRaw.rich) ? labelRaw.rich : [],
      shadowColor: str(labelRaw.shadowColor, base.labelStyle.shadowColor),
      shadowBlur: Math.max(0, num(labelRaw.shadowBlur, base.labelStyle.shadowBlur)),
      shadowOffsetX: num(labelRaw.shadowOffsetX, base.labelStyle.shadowOffsetX),
      shadowOffsetY: num(labelRaw.shadowOffsetY, base.labelStyle.shadowOffsetY),
    },
    backLineStyle: {
      ...merge(base.backLineStyle, backRaw),
      width: Math.max(0, num(backRaw.width ?? raw.chartConfig?.backLineWidth ?? raw.chartConfig?.barWidth ?? raw.chartConfig?.lineWidth, base.backLineStyle.width)),
      color: str(backColor, str(base.backLineStyle.color, 'rgba(176,209,255,0.12)')),
      image: str(backRaw.image, base.backLineStyle.image),
      cornerRadius: cornerRadius(backRaw.cornerRadius ?? raw.chartConfig?.backLineCornerRadius, num(base.backLineStyle.cornerRadius, 0)),
    },
    progressLineStyle: {
      ...merge(base.progressLineStyle, progRaw),
      width: Math.max(0, num(progRaw.width ?? raw.chartConfig?.barWidth ?? raw.chartConfig?.lineWidth, base.progressLineStyle.width)),
      gradientAlongShape: bool(progRaw.gradientAlongShape, base.progressLineStyle.gradientAlongShape),
      color: str(progColor, str(base.progressLineStyle.color, 'linear-gradient(90deg, rgb(61,94,255) 0%, rgb(51,201,255) 100%)')),
      successColor: str(progRaw.successColor ?? raw.chartConfig?.successColor, str(base.progressLineStyle.successColor, 'rgb(82,196,26)')),
      shadowColor: str(progRaw.shadowColor, base.progressLineStyle.shadowColor),
      shadowBlur: Math.max(0, num(progRaw.shadowBlur, base.progressLineStyle.shadowBlur)),
      shadowOffsetX: num(progRaw.shadowOffsetX, base.progressLineStyle.shadowOffsetX),
      shadowOffsetY: num(progRaw.shadowOffsetY, base.progressLineStyle.shadowOffsetY),
    },
    draw: str(raw.draw, base.draw),
  }
}

export interface ProgressValues {
  ratio: number
  successRatio: number
  percent: number
  successPercent: number
  value: number
  successValue: number
  maxValue: number
  labelText: string
}

export function resolveProgressValues(
  node: Node2D,
  display?: { active?: number; success?: number },
): ProgressValues {
  const config = resolveProgressConfig(node.widgetConfig ?? {}, node)
  const maxValue = Math.max(config.minValue + 0.0001, config.maxValue)
  const range = Math.max(0.0001, maxValue - config.minValue)
  const activeRaw =
    display?.active !== undefined && Number.isFinite(display.active) ? Math.max(0, display.active) : undefined
  const successRaw =
    display?.success !== undefined && Number.isFinite(display.success) ? Math.max(0, display.success) : undefined
  const percent = config.valueMode
    ? Math.max(0, Math.min(100, (((activeRaw ?? config.value) - config.minValue) / range) * 100))
    : Math.max(0, Math.min(100, activeRaw ?? config.percent))
  const successPercent = config.valueMode
    ? Math.max(0, Math.min(100, (((successRaw ?? config.successValue) - config.minValue) / range) * 100))
    : Math.max(0, Math.min(100, successRaw ?? config.successPercent))
  const value = config.valueMode ? (activeRaw ?? config.value) : (percent / 100) * maxValue
  const successValue = config.valueMode ? (successRaw ?? config.successValue) : (successPercent / 100) * maxValue
  const raw = config.valueMode ? value : percent
  const max = config.valueMode ? maxValue : 100
  let labelText = config.valueMode
    ? (config.labelStyle.valueModeFormatter || '{a}%')
    : (config.labelStyle.formatter || '{a}%')
  labelText = String(labelText).replace(/\{a\}/g, String(Number(raw.toFixed(2)))).replace(/\{b\}/g, String(Number(max.toFixed(2))))
  if (config.labelStyle.getFormatter.trim()) {
    try {
      const code = config.labelStyle.getFormatter
      let fn: ((...args: unknown[]) => unknown) | null = null
      try {
        const expr = new Function(`return (${code})`)()
        if (typeof expr === 'function') fn = expr as (...args: unknown[]) => unknown
      } catch {
        // 作为函数体解析
      }
      if (!fn) {
        fn = new Function('info', 'data', 'view', code) as (...args: unknown[]) => unknown
      }
      const custom = fn({ value: raw, percent, max, data: node }, node, { width: node.width, height: node.height })
      if (custom !== undefined && custom !== null) labelText = String(custom)
    } catch {
      // ignore invalid formatter
    }
  }
  return { ratio: percent / 100, successRatio: successPercent / 100, percent, successPercent, value, successValue, maxValue, labelText }
}

export function progressParseFont(font: string): {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
} {
  const raw = (font || '14px arial, sans-serif').trim() || '14px arial, sans-serif'
  const tokens = raw.split(/\s+/)
  let fontSize = 14
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  let familyStart = -1
  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i] ?? ''
    const sizeMatch = /^(\d+(?:\.\d+)?)px(?:\/.*)?$/i.exec(token)
    if (sizeMatch) {
      fontSize = Math.max(6, Number(sizeMatch[1]) || 14)
      familyStart = i + 1
      break
    }
    const lower = token.toLowerCase()
    if (lower === 'italic' || lower === 'oblique') fontStyle = 'italic'
    else if (lower === 'bold' || lower === 'normal' || /^[1-9]00$/.test(lower)) {
      if (lower === 'bold' || (/^[1-9]00$/.test(lower) && Number(lower) >= 600)) fontWeight = 'bold'
    }
  }
  const fontFamily =
    familyStart >= 0 && familyStart < tokens.length
      ? tokens.slice(familyStart).join(' ')
      : familyStart === -1
        ? raw
        : 'arial, sans-serif'
  return { fontSize, fontFamily: fontFamily || 'arial, sans-serif', fontWeight, fontStyle }
}

export function progressFontSpec(font: ReturnType<typeof progressParseFont>): string {
  const prefix = [font.fontStyle === 'italic' ? 'italic' : '', font.fontWeight === 'bold' ? 'bold' : '']
    .filter(Boolean)
    .join(' ')
  return `${prefix ? `${prefix} ` : ''}${font.fontSize}px ${font.fontFamily}`
}
