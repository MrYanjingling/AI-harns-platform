import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'

export type FormInputRecord = Record<string, any>
function asRecord(v: unknown): FormInputRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as FormInputRecord) : {} }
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
function merge(base: FormInputRecord, raw: unknown): FormInputRecord { return { ...base, ...asRecord(raw) } }
function pad4(v: unknown, fallback: [number, number, number, number]): [number, number, number, number] {
  if (Array.isArray(v)) {
    const a = v.map((x) => num(x, 0))
    if (a.length === 1) return [a[0]!, a[0]!, a[0]!, a[0]!]
    if (a.length === 2) return [a[0]!, a[1]!, a[0]!, a[1]!]
    if (a.length === 3) return [a[0]!, a[1]!, a[2]!, a[1]!]
    return [a[0] ?? 0, a[1] ?? 0, a[2] ?? 0, a[3] ?? 0]
  }
  if (typeof v === 'number' && Number.isFinite(v)) return [v, v, v, v]
  return [...fallback] as [number, number, number, number]
}
function cornerRadius(v: unknown, fallback: number): number {
  if (Array.isArray(v)) return Math.max(0, num(v[0], fallback))
  return Math.max(0, num(v, fallback))
}

export interface FormInputConfig {
  [key: string]: unknown
  dName: string
  itemPadding: [number, number, number, number]
  labelWidth: number
  key: string
  itemLabel: string
  labelPosition: 'left' | 'right' | 'top' | 'bottom'
  labelOffsetX: number
  labelAlign: 'left' | 'center' | 'right'
  labelVAlign: 'top' | 'middle' | 'bottom'
  labelFont: string
  labelColor: string
  errorMsgVisible: boolean
  errorMsgPosition: 'left' | 'right' | 'top' | 'bottom'
  errorMsgFont: string
  errorMsgColor: string
  validationRules: FormInputRecord
  value: string
  placeholder: string
  placeholderLabelColor: string
  background: string
  backgroundImage: string
  padding: [number, number, number, number]
  labelStyle: FormInputRecord
  borderStyle: FormInputRecord
  clearButtonStyle: FormInputRecord
  hoverStyle: FormInputRecord
  selectStyle: FormInputRecord
  warnStyle: FormInputRecord
  disabledStyle: FormInputRecord
  popoverStyle: FormInputRecord
  prefixStyle: FormInputRecord
  disabled: boolean
  instant: boolean
  warning: boolean
  enterEndable: boolean
  escCancelable: boolean
  selectTextOnFocus: boolean
  maxLength: number
  keep: boolean
  transition: FormInputRecord
  handleEvent: string
}

const DEFAULT_LABEL_STYLE: FormInputRecord = {
  color: 'rgb(99,164,255)',
  font: '14px arial, sans-serif',
  align: 'left',
  textOverflow: 'clip',
  formatter: '',
  getFormatter: '',
  shadowColor: '',
  shadowBlur: 6,
  shadowOffsetX: 3,
  shadowOffsetY: 3,
}

const DEFAULT_BORDER_STYLE: FormInputRecord = {
  color: 'rgba(0,138,255,0.00)',
  width: 1,
  pattern: [],
  dashOffset: 0,
  cap: 'butt',
  join: 'round',
  cornerRadius: 3,
  simpleMode: false,
}

const DEFAULT_CLEAR_STYLE: FormInputRecord = {
  icon: 'drawing.clear',
  width: 16,
  height: 16,
  rightGap: 12,
  showWhenHover: true,
  cursor: 'pointer',
}

const DEFAULT_HOVER_STYLE: FormInputRecord = {
  borderColor: 'rgba(69,153,255,0.60)',
  background: '',
  backgroundImage: '',
  cursor: 'text',
}

const DEFAULT_SELECT_STYLE: FormInputRecord = {
  borderColor: 'rgba(69,153,255,0.60)',
  background: 'rgba(0,138,255,0.20)',
  backgroundImage: '',
  labelColor: '',
}

const DEFAULT_WARN_STYLE: FormInputRecord = {
  borderColor: 'rgb(255,120,80)',
  background: 'rgba(255,190,184,0.08)',
  backgroundImage: '',
}

const DEFAULT_DISABLED_STYLE: FormInputRecord = {
  borderColor: 'rgba(201,221,255,0.10)',
  background: 'rgba(184,203,255,0.05)',
  backgroundImage: '',
  labelColor: 'rgba(130,138,161,0.38)',
  cursor: 'not-allowed',
}

const DEFAULT_POPOVER_STYLE: FormInputRecord = {
  trigger: 'hover',
  placement: 'top',
  image: '',
  distance: 0,
  width: 0,
  height: 0,
  hidelater: true,
}

const DEFAULT_PREFIX_STYLE: FormInputRecord = {
  text: '',
  textFont: '12px sans-serif, Arial',
  textColor: 'rgb(0,0,0)',
  textLeftGap: 6,
  textRightGap: 6,
  textBackground: 'rgb(247,247,247)',
  icon: '',
  iconWidth: 12,
  iconHeight: 12,
  iconLeftGap: 6,
  iconRightGap: 6,
}

const DEFAULT_VALIDATION_RULES: FormInputRecord = {
  required: false,
  minLength: 0,
  maxLength: 0,
  type: '',
}

const DEFAULT_TRANSITION: FormInputRecord = {
  enabled: true,
  duration: 500,
  frames: 0,
  easing: '',
}

export function createDefaultFormInputConfig(): FormInputConfig {
  return {
    dName: 'input',
    itemPadding: [3, 3, 3, 3],
    labelWidth: 0.2,
    key: '',
    itemLabel: 'Label',
    labelPosition: 'left',
    labelOffsetX: 0,
    labelAlign: 'left',
    labelVAlign: 'middle',
    labelFont: '14px sans-serif, Arial',
    labelColor: 'rgb(0,0,0)',
    errorMsgVisible: false,
    errorMsgPosition: 'right',
    errorMsgFont: '12px sans-serif, Arial',
    errorMsgColor: 'rgb(212,0,0)',
    validationRules: { ...DEFAULT_VALIDATION_RULES },
    value: '',
    placeholder: 'Input',
    placeholderLabelColor: 'rgb(91,106,138)',
    background: 'rgba(181,208,255,0.08)',
    backgroundImage: '',
    padding: [0, 0, 0, 20],
    labelStyle: { ...DEFAULT_LABEL_STYLE },
    borderStyle: { ...DEFAULT_BORDER_STYLE, pattern: [] },
    clearButtonStyle: { ...DEFAULT_CLEAR_STYLE },
    hoverStyle: { ...DEFAULT_HOVER_STYLE },
    selectStyle: { ...DEFAULT_SELECT_STYLE },
    warnStyle: { ...DEFAULT_WARN_STYLE },
    disabledStyle: { ...DEFAULT_DISABLED_STYLE },
    popoverStyle: { ...DEFAULT_POPOVER_STYLE },
    prefixStyle: { ...DEFAULT_PREFIX_STYLE },
    disabled: false,
    instant: false,
    warning: false,
    enterEndable: true,
    escCancelable: true,
    selectTextOnFocus: true,
    maxLength: 0,
    keep: false,
    transition: { ...DEFAULT_TRANSITION },
    handleEvent: '',
  }
}

export function resolveFormInputConfig(widgetConfig: Record<string, any> | undefined): FormInputConfig {
  const wc = asRecord(widgetConfig)
  const raw = wc.formInputConfig && typeof wc.formInputConfig === 'object' ? asRecord(wc.formInputConfig) : wc
  const base = createDefaultFormInputConfig()
  const labelRaw = asRecord(raw.labelStyle)
  const borderRaw = asRecord(raw.borderStyle)
  const clearRaw = asRecord(raw.clearButtonStyle)
  const hoverRaw = asRecord(raw.hoverStyle)
  const selectRaw = asRecord(raw.selectStyle)
  const warnRaw = asRecord(raw.warnStyle)
  const disabledRaw = asRecord(raw.disabledStyle)
  const popoverRaw = asRecord(raw.popoverStyle)
  const prefixRaw = asRecord(raw.prefixStyle)
  const validationRaw = asRecord(raw.validationRules)
  const transitionRaw = asRecord(raw.transition)
  const labelPositionRaw = str(raw.labelPosition, base.labelPosition)
  const labelAlignRaw = str(raw.labelAlign, base.labelAlign)
  const labelVAlignRaw = str(raw.labelVAlign, base.labelVAlign)
  const errorPositionRaw = str(raw.errorMsgPosition, base.errorMsgPosition)
  const labelAlignValue = labelAlignRaw === 'center' || labelAlignRaw === 'right' ? labelAlignRaw : 'left'
  const labelVAlignValue = labelVAlignRaw === 'top' || labelVAlignRaw === 'bottom' ? labelVAlignRaw : 'middle'
  const validationTypeRaw = str(validationRaw.type, base.validationRules.type)
  let borderPattern = borderRaw.pattern
  if (typeof borderPattern === 'string') borderPattern = borderPattern.split(',').map((v) => Number(v.trim())).filter((v) => Number.isFinite(v) && v > 0)
  else if (!Array.isArray(borderPattern)) borderPattern = []
  return {
    dName: 'input',
    itemPadding: pad4(raw.itemPadding, base.itemPadding),
    labelWidth: Math.max(0, num(raw.labelWidth, base.labelWidth)),
    key: str(raw.key, base.key),
    itemLabel: str(raw.itemLabel, base.itemLabel),
    labelPosition: labelPositionRaw === 'right' || labelPositionRaw === 'top' || labelPositionRaw === 'bottom' ? labelPositionRaw : 'left',
    labelOffsetX: num(raw.labelOffsetX, base.labelOffsetX),
    labelAlign: labelAlignValue,
    labelVAlign: labelVAlignValue,
    labelFont: str(raw.labelFont, base.labelFont),
    labelColor: str(raw.labelColor, base.labelColor),
    errorMsgVisible: bool(raw.errorMsgVisible, base.errorMsgVisible),
    errorMsgPosition: errorPositionRaw === 'left' || errorPositionRaw === 'top' || errorPositionRaw === 'bottom' ? errorPositionRaw : 'right',
    errorMsgFont: str(raw.errorMsgFont, base.errorMsgFont),
    errorMsgColor: str(raw.errorMsgColor, base.errorMsgColor),
    validationRules: {
      required: bool(validationRaw.required, false),
      minLength: Math.max(0, num(validationRaw.minLength, 0)),
      maxLength: Math.max(0, num(validationRaw.maxLength, 0)),
      type: validationTypeRaw === 'Email' || validationTypeRaw === 'URL' ? validationTypeRaw : '',
    },
    value: str(raw.value, base.value),
    placeholder: str(raw.placeholder, base.placeholder),
    placeholderLabelColor: str(raw.placeholderLabelColor, base.placeholderLabelColor),
    background: str(raw.background, base.background),
    backgroundImage: str(raw.backgroundImage, base.backgroundImage),
    padding: pad4(raw.padding, base.padding),
    labelStyle: {
      ...merge(base.labelStyle, labelRaw),
      color: str(labelRaw.color, str(base.labelStyle.color, 'rgb(99,164,255)')),
      font: str(labelRaw.font, str(base.labelStyle.font, '14px arial, sans-serif')),
      align: str(labelRaw.align, str(base.labelStyle.align, 'left')),
      textOverflow: str(labelRaw.textOverflow, str(base.labelStyle.textOverflow, 'clip')),
      formatter: str(labelRaw.formatter, str(base.labelStyle.formatter, '')),
      getFormatter: str(labelRaw.getFormatter, str(base.labelStyle.getFormatter, '')),
      shadowColor: str(labelRaw.shadowColor, str(base.labelStyle.shadowColor, '')),
      shadowBlur: Math.max(0, num(labelRaw.shadowBlur, num(base.labelStyle.shadowBlur, 6))),
      shadowOffsetX: num(labelRaw.shadowOffsetX, num(base.labelStyle.shadowOffsetX, 3)),
      shadowOffsetY: num(labelRaw.shadowOffsetY, num(base.labelStyle.shadowOffsetY, 3)),
    },
    borderStyle: {
      ...merge(base.borderStyle, borderRaw),
      color: str(borderRaw.color, str(base.borderStyle.color, 'rgba(0,138,255,0.00)')),
      width: Math.max(0, num(borderRaw.width, num(base.borderStyle.width, 1))),
      pattern: borderPattern,
      dashOffset: Math.max(0, num(borderRaw.dashOffset, num(base.borderStyle.dashOffset, 0))),
      cap: str(borderRaw.cap, str(base.borderStyle.cap, 'butt')),
      join: str(borderRaw.join, str(base.borderStyle.join, 'round')),
      cornerRadius: cornerRadius(borderRaw.cornerRadius, num(base.borderStyle.cornerRadius, 3)),
      simpleMode: bool(borderRaw.simpleMode, bool(base.borderStyle.simpleMode, false)),
    },
    clearButtonStyle: {
      ...merge(base.clearButtonStyle, clearRaw),
      icon: str(clearRaw.icon, str(base.clearButtonStyle.icon, 'drawing.clear')),
      width: Math.max(1, num(clearRaw.width, num(base.clearButtonStyle.width, 16))),
      height: Math.max(1, num(clearRaw.height, num(base.clearButtonStyle.height, 16))),
      rightGap: Math.max(0, num(clearRaw.rightGap, num(base.clearButtonStyle.rightGap, 12))),
      showWhenHover: bool(clearRaw.showWhenHover, bool(base.clearButtonStyle.showWhenHover, true)),
      cursor: str(clearRaw.cursor, str(base.clearButtonStyle.cursor, 'pointer')),
    },
    hoverStyle: {
      ...merge(base.hoverStyle, hoverRaw),
      borderColor: str(hoverRaw.borderColor, str(base.hoverStyle.borderColor, 'rgba(69,153,255,0.60)')),
      background: str(hoverRaw.background, str(base.hoverStyle.background, '')),
      backgroundImage: str(hoverRaw.backgroundImage, str(base.hoverStyle.backgroundImage, '')),
      cursor: str(hoverRaw.cursor, str(base.hoverStyle.cursor, 'text')),
    },
    selectStyle: {
      ...merge(base.selectStyle, selectRaw),
      borderColor: str(selectRaw.borderColor, str(base.selectStyle.borderColor, 'rgba(69,153,255,0.60)')),
      background: str(selectRaw.background, str(base.selectStyle.background, 'rgba(0,138,255,0.20)')),
      backgroundImage: str(selectRaw.backgroundImage, str(base.selectStyle.backgroundImage, '')),
      labelColor: str(selectRaw.labelColor, str(base.selectStyle.labelColor, '')),
    },
    warnStyle: {
      ...merge(base.warnStyle, warnRaw),
      borderColor: str(warnRaw.borderColor, str(base.warnStyle.borderColor, 'rgb(255,120,80)')),
      background: str(warnRaw.background, str(base.warnStyle.background, 'rgba(255,190,184,0.08)')),
      backgroundImage: str(warnRaw.backgroundImage, str(base.warnStyle.backgroundImage, '')),
    },
    disabledStyle: {
      ...merge(base.disabledStyle, disabledRaw),
      borderColor: str(disabledRaw.borderColor, str(base.disabledStyle.borderColor, 'rgba(201,221,255,0.10)')),
      background: str(disabledRaw.background, str(base.disabledStyle.background, 'rgba(184,203,255,0.05)')),
      backgroundImage: str(disabledRaw.backgroundImage, str(base.disabledStyle.backgroundImage, '')),
      labelColor: str(disabledRaw.labelColor, str(base.disabledStyle.labelColor, 'rgba(130,138,161,0.38)')),
      cursor: str(disabledRaw.cursor, str(base.disabledStyle.cursor, 'not-allowed')),
    },
    popoverStyle: {
      ...merge(base.popoverStyle, popoverRaw),
      trigger: str(popoverRaw.trigger, str(base.popoverStyle.trigger, 'hover')),
      placement: str(popoverRaw.placement, str(base.popoverStyle.placement, 'top')),
      image: str(popoverRaw.image, str(base.popoverStyle.image, '')),
      distance: num(popoverRaw.distance, num(base.popoverStyle.distance, 0)),
      width: Math.max(0, num(popoverRaw.width, num(base.popoverStyle.width, 0))),
      height: Math.max(0, num(popoverRaw.height, num(base.popoverStyle.height, 0))),
      hidelater: bool(popoverRaw.hidelater, bool(base.popoverStyle.hidelater, true)),
    },
    prefixStyle: {
      ...merge(base.prefixStyle, prefixRaw),
      text: str(prefixRaw.text, str(base.prefixStyle.text, '')),
      textFont: str(prefixRaw.textFont, str(base.prefixStyle.textFont, '12px sans-serif, Arial')),
      textColor: str(prefixRaw.textColor, str(base.prefixStyle.textColor, 'rgb(0,0,0)')),
      textLeftGap: Math.max(0, num(prefixRaw.textLeftGap, num(base.prefixStyle.textLeftGap, 6))),
      textRightGap: Math.max(0, num(prefixRaw.textRightGap, num(base.prefixStyle.textRightGap, 6))),
      textBackground: str(prefixRaw.textBackground, str(base.prefixStyle.textBackground, 'rgb(247,247,247)')),
      icon: str(prefixRaw.icon, str(base.prefixStyle.icon, '')),
      iconWidth: Math.max(1, num(prefixRaw.iconWidth, num(base.prefixStyle.iconWidth, 12))),
      iconHeight: Math.max(1, num(prefixRaw.iconHeight, num(base.prefixStyle.iconHeight, 12))),
      iconLeftGap: Math.max(0, num(prefixRaw.iconLeftGap, num(base.prefixStyle.iconLeftGap, 6))),
      iconRightGap: Math.max(0, num(prefixRaw.iconRightGap, num(base.prefixStyle.iconRightGap, 6))),
    },
    disabled: bool(raw.disabled, base.disabled),
    instant: bool(raw.instant, base.instant),
    warning: bool(raw.warning, base.warning),
    enterEndable: bool(raw.enterEndable, base.enterEndable),
    escCancelable: bool(raw.escCancelable, base.escCancelable),
    selectTextOnFocus: bool(raw.selectTextOnFocus, base.selectTextOnFocus),
    maxLength: Math.max(0, Math.round(num(raw.maxLength, base.maxLength))),
    keep: bool(raw.keep, base.keep),
    transition: {
      ...merge(base.transition, transitionRaw),
      enabled: bool(transitionRaw.enabled, bool(base.transition.enabled, true)),
      duration: Math.max(0, num(transitionRaw.duration, num(base.transition.duration, 500))),
      frames: Math.max(0, num(transitionRaw.frames, num(base.transition.frames, 0))),
      easing: str(transitionRaw.easing, str(base.transition.easing, '')),
    },
    handleEvent: str(wc.handleEvent, '') || str(raw.handleEvent, base.handleEvent),
  }
}

export interface FormInputLayout {
  config: FormInputConfig
  width: number
  height: number
  contentRect: { x: number; y: number; width: number; height: number }
  labelRect: { x: number; y: number; width: number; height: number } | null
  controlRect: { x: number; y: number; width: number; height: number }
  labelText: string
  requiredMark: boolean
  labelFontSize: number
  labelFontFamily: string
  errorText: string
}

export function parseFormInputFont(font: string): { fontSize: number; fontFamily: string } {
  const raw = (font || '14px arial, sans-serif').trim()
  const match = /(\d+(?:\.\d+)?)px\s+(.+)/.exec(raw)
  return {
    fontSize: match ? Math.max(6, Number(match[1]) || 14) : 14,
    fontFamily: match ? match[2]!.trim() : raw || 'arial, sans-serif',
  }
}

export function resolveFormInputLayout(node: Node2D, errorText = ''): FormInputLayout {
  const config = resolveFormInputConfig(node.widgetConfig ?? {})
  const [padTop, padRight, padBottom, padLeft] = config.itemPadding
  const contentRect = {
    x: padLeft,
    y: padTop,
    width: Math.max(0, node.width - padLeft - padRight),
    height: Math.max(0, node.height - padTop - padBottom),
  }
  const labelFont = parseFormInputFont(config.labelFont)
  const labelText = config.itemLabel || ''
  const requiredMark = Boolean(config.validationRules.required) && labelText.length > 0
  const labelWidth = config.labelWidth <= 1 ? config.labelWidth * contentRect.width : config.labelWidth
  const labelHeight = labelText ? labelFont.fontSize + 4 : 0
  const position = config.labelPosition
  let labelRect: FormInputLayout['labelRect'] = null
  let controlRect = { ...contentRect }
  if (labelText.trim()) {
    if (position === 'left' || position === 'right') {
      const lw = Math.max(0, Math.min(contentRect.width, labelWidth))
      if (position === 'left') {
        labelRect = { x: contentRect.x + config.labelOffsetX, y: contentRect.y, width: lw, height: contentRect.height }
        controlRect = { x: contentRect.x + lw, y: contentRect.y, width: Math.max(0, contentRect.width - lw), height: contentRect.height }
      } else {
        labelRect = { x: contentRect.x + contentRect.width - lw + config.labelOffsetX, y: contentRect.y, width: lw, height: contentRect.height }
        controlRect = { x: contentRect.x, y: contentRect.y, width: Math.max(0, contentRect.width - lw), height: contentRect.height }
      }
    } else {
      const lh = labelHeight + 10
      if (position === 'top') {
        labelRect = { x: contentRect.x + config.labelOffsetX, y: contentRect.y, width: contentRect.width, height: lh }
        controlRect = { x: contentRect.x, y: contentRect.y + lh, width: contentRect.width, height: Math.max(0, contentRect.height - lh) }
      } else {
        labelRect = { x: contentRect.x + config.labelOffsetX, y: contentRect.y + contentRect.height - lh, width: contentRect.width, height: lh }
        controlRect = { x: contentRect.x, y: contentRect.y, width: contentRect.width, height: Math.max(0, contentRect.height - lh) }
      }
    }
  }
  return {
    config,
    width: node.width,
    height: node.height,
    contentRect,
    labelRect,
    controlRect,
    labelText,
    requiredMark,
    labelFontSize: labelFont.fontSize,
    labelFontFamily: labelFont.fontFamily,
    errorText,
  }
}

export function validateFormInputValue(config: FormInputConfig, value: string): string {
  const rules = config.validationRules
  const text = String(value ?? '').trim()
  if (rules.required && text === '') return 'This field is required.'
  const minLength = Number(rules.minLength) || 0
  if (minLength > 0 && text.length < minLength) return `Must be at least ${minLength} characters`
  const maxLength = Number(rules.maxLength) || 0
  if (maxLength > 0 && text.length > maxLength) return `Must be no more than ${maxLength} characters`
  if (rules.type === 'Email' && text && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return 'Please enter a valid email address.'
  if (rules.type === 'URL' && text && !/^(?:(?:https?|ftp):\/\/)?(?:www\.)?(?:[a-zA-Z0-9-]+\.){1,}(?:[a-zA-Z]{2,}){1}(?:\/[^ "]+)?$/.test(text)) return 'Please enter a valid URL.'
  return ''
}

export function runFormInputHandleEvent(node: Node2D, event: Record<string, unknown>): void {
  const config = resolveFormInputConfig(node.widgetConfig ?? {})
  runNodeComponentEvent(
    node,
    { kind: 'valueChange', type: 'valueChange', value: config.value, ...event },
    { width: node.width, height: node.height, id: node.id, name: node.name, value: config.value, key: config.key },
  )
}
