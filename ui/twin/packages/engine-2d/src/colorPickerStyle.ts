import type { Node2D } from '@twin-studio/schema'

export type ColorPickerTemplate = 'darkBlue' | 'darkGreen' | 'lightBlue' | 'lightGreen'
export type ColorPickerSpacing = [number, number, number, number]

export interface ColorPickerPalette {
  name: string
  colors: Array<string | null>
}

export const DEFAULT_COLOR_PICKER_PALETTES: ColorPickerPalette[] = [
  {
    name: 'Basic Colors',
    colors: [null, '#EF0D0D', '#F8F90E', '#10F810', '#14FFFF', '#2712F6', '#F89017', '#FF00FF', '#F2F2F2', '#E6E6E6', '#CCCCCC', '#808080', '#666666', '#4D4D4D', '#333333', '#1A1A1A'],
  },
  {
    name: 'Eastern Colors',
    colors: [null, '#F6D897', '#F2BF40', '#F8AC19', '#986B22', '#215D54', '#25834C', '#24D098', '#F3C0C9', '#BB6765', '#B24A5B', '#8D384D', '#A83A39', '#205586', '#3DABDD', '#A4D9DF'],
  },
]

const COLOR_PICKER_THEMES = {
  darkBlue: {
    background: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
    borderColor: 'rgba(91,181,249,0.2)',
    borderHoverColor: 'rgba(91,181,249,0.6)',
    textColor: 'rgb(255,255,255)',
    accent: '#5bb5f9',
    disabledBorderColor: 'rgba(120,128,136,0.2)',
    disabledBackground: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
    disabledTextColor: 'rgba(120,128,136,0.6)',
    disabledIconColor: 'rgba(145,175,255,0.3)',
    boxBackground: 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)',
    boxBorderColor: 'rgba(91,181,249,0.2)',
    boxShadowColor: 'rgba(9,18,41,0.8)',
    panelLabelColor: '#ffffff',
    panelInputBackground: 'rgba(255,255,255,0.08)',
    panelInputBorderColor: 'rgba(145,175,255,0.30)',
    panelInputColor: '#ffffff',
    panelButtonBackground: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
    panelButtonColor: 'rgba(163,215,255,0.6)',
    panelOkBackground: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)',
    panelOkColor: 'rgb(255,255,255)',
    panelPaletteBorderColor: 'rgba(145,175,255,0.30)',
    panelSliderColor: '#5bb5f9',
  },
  darkGreen: {
    background: 'linear-gradient(180deg, rgba(85,212,197,0.2) 0%, rgba(28,144,176,0.10) 100%)',
    borderColor: 'rgba(61,206,196,0.2)',
    borderHoverColor: 'rgba(61,206,196,0.6)',
    textColor: 'rgb(255,255,255)',
    accent: '#3dcec4',
    disabledBorderColor: 'rgba(120,128,136,0.2)',
    disabledBackground: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
    disabledTextColor: 'rgba(120,128,136,0.6)',
    disabledIconColor: 'rgba(145,175,255,0.3)',
    boxBackground: 'linear-gradient(180deg, rgba(29,61,82,0.7) 0%, rgba(26,72,84,0.90) 100%)',
    boxBorderColor: 'rgba(61,206,196,0.2)',
    boxShadowColor: 'rgba(9,18,41,0.8)',
    panelLabelColor: '#ffffff',
    panelInputBackground: 'rgba(255,255,255,0.08)',
    panelInputBorderColor: 'rgba(163,255,240,0.30)',
    panelInputColor: '#ffffff',
    panelButtonBackground: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
    panelButtonColor: 'rgba(163,255,240,0.6)',
    panelOkBackground: 'linear-gradient(180deg, rgba(61,206,196,0.8) 0%, rgba(28,144,176,0.6) 100%)',
    panelOkColor: 'rgb(255,255,255)',
    panelPaletteBorderColor: 'rgba(163,255,240,0.30)',
    panelSliderColor: '#3dcec4',
  },
  lightBlue: {
    background: 'rgb(255,255,255)',
    borderColor: '#e4e7ed',
    borderHoverColor: '#7BC3FA',
    textColor: '#606266',
    accent: '#5bb5f9',
    disabledBorderColor: '#e4e7ed',
    disabledBackground: 'rgb(255,255,255)',
    disabledTextColor: '#c1c4cb',
    disabledIconColor: '#c1c4cb',
    boxBackground: 'rgba(0,0,0,0.4)',
    boxBorderColor: '#e4e7ed',
    boxShadowColor: 'rgba(0,40,70,0.12)',
    panelLabelColor: '#606266',
    panelInputBackground: '#ffffff',
    panelInputBorderColor: '#e4e7ed',
    panelInputColor: '#606266',
    panelButtonBackground: '#f5f7fa',
    panelButtonColor: '#606266',
    panelOkBackground: '#5bb5f9',
    panelOkColor: '#ffffff',
    panelPaletteBorderColor: '#e4e7ed',
    panelSliderColor: '#5bb5f9',
  },
  lightGreen: {
    background: 'rgb(255,255,255)',
    borderColor: '#e4e7ed',
    borderHoverColor: '#63D7CF',
    textColor: '#606266',
    accent: '#3DCEC4',
    disabledBorderColor: '#e4e7ed',
    disabledBackground: 'rgb(255,255,255)',
    disabledTextColor: '#c1c4cb',
    disabledIconColor: '#c1c4cb',
    boxBackground: 'rgba(0,0,0,0.4)',
    boxBorderColor: '#e4e7ed',
    boxShadowColor: 'rgba(0,40,70,0.12)',
    panelLabelColor: '#606266',
    panelInputBackground: '#ffffff',
    panelInputBorderColor: '#e4e7ed',
    panelInputColor: '#606266',
    panelButtonBackground: '#f5f7fa',
    panelButtonColor: '#606266',
    panelOkBackground: '#3DCEC4',
    panelOkColor: '#ffffff',
    panelPaletteBorderColor: '#e4e7ed',
    panelSliderColor: '#3DCEC4',
  },
}

export const DEFAULT_COLOR_PICKER_DROPDOWN_PROPERTIES = {
  'box.width': 0,
  'box.minHeight': 0,
  'box.maxHeight': 0,
  'box.popupGap': 4,
  'box.popupDirection': 'bottom',
  'box.align': 'left',
  'box.borderWidth': 1,
  'box.borderColor': 'rgba(91,181,249,0.2)',
  'box.cornerRadius': 0,
  'box.background': 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)',
  'box.shadow': true,
  'box.shadowColor': 'rgba(9,18,41,0.80)',
  'box.shadowBlur': 12,
  'box.shadowOffsetX': 0,
  'box.shadowOffsetY': 4,
  panelWidth: 223,
  panelHeight: 262,
  panelPadding: [8, 8, 8, 8] as ColorPickerSpacing,
  satValWidth: 128,
  satValHeight: 128,
  sliderWidth: 14,
  sliderHeight: 128,
  sliderGap: 6,
  previewWidth: 40,
  previewHeight: 20,
  previewBorderColor: '#000000',
  inputHeight: 20,
  inputWidth: 28,
  inputBackground: 'rgba(255,255,255,0.08)',
  inputBorderColor: 'rgba(145,175,255,0.30)',
  inputColor: '#ffffff',
  inputFont: '12px arial, sans-serif',
  labelColor: '#ffffff',
  labelFont: '12px arial, sans-serif',
  labelGap: 4,
  paletteVisible: true,
  paletteColorSize: 20,
  paletteGap: 5,
  paletteBorderColor: 'rgba(145,175,255,0.30)',
  paletteColors: DEFAULT_COLOR_PICKER_PALETTES,
  clearButtonVisible: true,
  okButtonVisible: true,
  buttonWidth: 52,
  buttonHeight: 24,
  buttonGap: 6,
  buttonBackground: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
  buttonColor: 'rgba(163,215,255,0.6)',
  okButtonBackground: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)',
  okButtonColor: 'rgb(255,255,255)',
  sliderColor: '#5bb5f9',
}

export interface ColorPickerConfig {
  [key: string]: unknown
  dropdownTemplate: ColorPickerTemplate
  background: string
  backgroundImage: string
  padding: ColorPickerSpacing
  disabled: boolean
  readonly: boolean
  warning: boolean
  clearable: boolean
  instant: boolean
  fullMode: boolean
  showAlpha: boolean
  iconLabelGap: number
  colorIconStyle: Record<string, any>
  labelStyle: Record<string, any>
  borderStyle: Record<string, any>
  hoverStyle: Record<string, any>
  selectStyle: Record<string, any>
  warnStyle: Record<string, any>
  disabledStyle: Record<string, any>
  dropdownIconStyle: Record<string, any>
  clearButtonStyle: Record<string, any>
  transition: Record<string, any>
  dropdownProperties: Record<string, any>
}

function clone<T>(value: T): T {
  if (value === null || value === undefined) return value
  if (typeof structuredClone === 'function') {
    try {
      return structuredClone(value)
    } catch {
      // JSON fallback
    }
  }
  return JSON.parse(JSON.stringify(value)) as T
}
function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : {}
}
function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}
function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}
function bool(value: unknown, fallback: boolean): boolean {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const lower = value.trim().toLowerCase()
    if (['false', '0', 'no', 'off', ''].includes(lower)) return false
    if (['true', '1', 'yes', 'on'].includes(lower)) return true
  }
  return fallback
}

export function normalizeColorPickerPadding(value: unknown, fallback: ColorPickerSpacing = [0, 0, 0, 8]): ColorPickerSpacing {
  if (Array.isArray(value) && value.length > 0) {
    const n = value.map((v) => num(v, 0))
    if (n.length === 1) return [n[0]!, n[0]!, n[0]!, n[0]!]
    if (n.length === 2) return [n[0]!, n[1]!, n[0]!, n[1]!]
    if (n.length === 3) return [n[0]!, n[1]!, n[2]!, n[1]!]
    return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 0]
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value, value, value, value]
  return fallback
}

export function createDefaultColorPickerConfig(template: ColorPickerTemplate = 'darkBlue'): ColorPickerConfig {
  const theme = COLOR_PICKER_THEMES[template]
  const base: ColorPickerConfig = {
    dropdownTemplate: template,
    background: theme.background,
    backgroundImage: '',
    padding: [0, 0, 0, 8],
    disabled: false,
    readonly: false,
    warning: false,
    clearable: true,
    instant: true,
    fullMode: false,
    showAlpha: true,
    iconLabelGap: 8,
    colorIconStyle: {
      width: 18,
      height: 18,
      cornerRadius: 4,
      offsetX: 0,
      offsetY: 0,
    },
    labelStyle: {
      color: theme.textColor,
      font: '14px arial, sans-serif',
      align: 'left',
      textOverflow: 'clip',
    },
    borderStyle: {
      color: theme.borderColor,
      width: 1,
      pattern: [],
      dashOffset: 0,
      cap: 'butt',
      join: 'round',
      cornerRadius: 3,
      simpleMode: false,
    },
    hoverStyle: {
      borderColor: theme.borderHoverColor,
      background: '',
      backgroundImage: '',
      cursor: 'text',
    },
    selectStyle: {
      borderColor: theme.borderHoverColor,
      background: '',
      backgroundImage: '',
      labelColor: '',
      cursor: 'text',
    },
    warnStyle: {
      borderColor: 'rgb(255,120,80)',
      background: 'rgba(255,190,184,0.08)',
      backgroundImage: '',
    },
    disabledStyle: {
      borderColor: theme.disabledBorderColor,
      background: theme.disabledBackground,
      backgroundImage: '',
      labelColor: theme.disabledTextColor,
      dropdownIconColor: theme.disabledIconColor,
      cursor: 'not-allowed',
    },
    dropdownIconStyle: {
      icon: 'drawing.palette',
      color: theme.accent,
      width: 12,
      height: 12,
      rightGap: 8,
      cursor: 'pointer',
    },
    clearButtonStyle: {
      icon: '',
      color: '#94a3b8',
      width: 16,
      height: 16,
      rightGap: 12,
      cursor: 'pointer',
      showWhenHover: true,
    },
    transition: {
      enabled: true,
      duration: 500,
      frames: 0,
      easing: 'easeOut',
    },
    dropdownProperties: {
      ...clone(DEFAULT_COLOR_PICKER_DROPDOWN_PROPERTIES),
      'box.borderColor': theme.boxBorderColor,
      'box.background': theme.boxBackground,
      'box.shadowColor': theme.boxShadowColor,
      labelColor: theme.panelLabelColor,
      inputBackground: theme.panelInputBackground,
      inputBorderColor: theme.panelInputBorderColor,
      inputColor: theme.panelInputColor,
      buttonBackground: theme.panelButtonBackground,
      buttonColor: theme.panelButtonColor,
      okButtonBackground: theme.panelOkBackground,
      okButtonColor: theme.panelOkColor,
      paletteBorderColor: theme.panelPaletteBorderColor,
      sliderColor: theme.panelSliderColor,
    },
  }
  return base
}

function mergeConfig(base: ColorPickerConfig, raw: Record<string, any>): ColorPickerConfig {
  const out: ColorPickerConfig = {
    ...base,
    dropdownTemplate: ['darkBlue', 'darkGreen', 'lightBlue', 'lightGreen'].includes(String(raw.dropdownTemplate))
      ? (String(raw.dropdownTemplate) as ColorPickerTemplate)
      : base.dropdownTemplate,
    background: str(raw.background, base.background),
    backgroundImage: str(raw.backgroundImage, base.backgroundImage),
    padding: normalizeColorPickerPadding(raw.padding, base.padding),
    disabled: bool(raw.disabled, base.disabled),
    readonly: bool(raw.readonly, base.readonly),
    warning: bool(raw.warning, base.warning),
    clearable: bool(raw.clearable, base.clearable),
    instant: bool(raw.instant, base.instant),
    fullMode: bool(raw.fullMode, base.fullMode),
    showAlpha: bool(raw.showAlpha, base.showAlpha),
    iconLabelGap: Math.max(0, num(raw.iconLabelGap, base.iconLabelGap)),
    colorIconStyle: { ...base.colorIconStyle, ...asRecord(raw.colorIconStyle) },
    labelStyle: { ...base.labelStyle, ...asRecord(raw.labelStyle) },
    borderStyle: { ...base.borderStyle, ...asRecord(raw.borderStyle) },
    hoverStyle: { ...base.hoverStyle, ...asRecord(raw.hoverStyle) },
    selectStyle: { ...base.selectStyle, ...asRecord(raw.selectStyle) },
    warnStyle: { ...base.warnStyle, ...asRecord(raw.warnStyle) },
    disabledStyle: { ...base.disabledStyle, ...asRecord(raw.disabledStyle) },
    dropdownIconStyle: { ...base.dropdownIconStyle, ...asRecord(raw.dropdownIconStyle) },
    clearButtonStyle: { ...base.clearButtonStyle, ...asRecord(raw.clearButtonStyle) },
    transition: { ...base.transition, ...asRecord(raw.transition) },
    dropdownProperties: { ...base.dropdownProperties, ...asRecord(raw.dropdownProperties) },
  }
  return out
}

export function resolveColorPickerConfig(widgetConfig: Record<string, any> | undefined): ColorPickerConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.colorPickerConfig)
  const template = ['darkBlue', 'darkGreen', 'lightBlue', 'lightGreen'].includes(String(wc.dropdownTemplate ?? raw.dropdownTemplate))
    ? (String(wc.dropdownTemplate ?? raw.dropdownTemplate) as ColorPickerTemplate)
    : 'darkBlue'
  const base = createDefaultColorPickerConfig(template)
  const legacy: Record<string, any> = {
    ...raw,
    backgroundImage: raw.backgroundImage ?? wc.imageUrl,
    readonly: raw.readonly ?? wc.readonly,
    warning: raw.warning ?? wc.warning,
    clearable: raw.clearable ?? wc.clearable,
    instant: raw.instant ?? raw.instantChange ?? wc.instantChange,
    fullMode: raw.fullMode ?? wc.fullMode,
    showAlpha: raw.showAlpha ?? wc.showAlpha,
    iconLabelGap: raw.iconLabelGap ?? wc.iconLabelGap,
    colorIconStyle: {
      width: raw.colorIconStyle?.width ?? wc.colorIconSize ?? 18,
      height: raw.colorIconStyle?.height ?? wc.colorIconSize ?? 18,
      ...asRecord(raw.colorIconStyle),
    },
  }
  return mergeConfig(base, legacy)
}

export function applyColorPickerTemplate(config: ColorPickerConfig, template: ColorPickerTemplate): ColorPickerConfig {
  const fresh = createDefaultColorPickerConfig(template)
  return mergeConfig(fresh, {
    ...config,
    dropdownTemplate: template,
    background: fresh.background,
    labelStyle: fresh.labelStyle,
    borderStyle: fresh.borderStyle,
    hoverStyle: fresh.hoverStyle,
    selectStyle: fresh.selectStyle,
    disabledStyle: fresh.disabledStyle,
    dropdownIconStyle: fresh.dropdownIconStyle,
    dropdownProperties: {
      ...asRecord(config.dropdownProperties),
      'box.background': fresh.dropdownProperties['box.background'],
      'box.borderColor': fresh.dropdownProperties['box.borderColor'],
      'box.shadowColor': fresh.dropdownProperties['box.shadowColor'],
      labelColor: fresh.dropdownProperties.labelColor,
      inputBackground: fresh.dropdownProperties.inputBackground,
      inputBorderColor: fresh.dropdownProperties.inputBorderColor,
      inputColor: fresh.dropdownProperties.inputColor,
      buttonBackground: fresh.dropdownProperties.buttonBackground,
      buttonColor: fresh.dropdownProperties.buttonColor,
      okButtonBackground: fresh.dropdownProperties.okButtonBackground,
      okButtonColor: fresh.dropdownProperties.okButtonColor,
      paletteBorderColor: fresh.dropdownProperties.paletteBorderColor,
      sliderColor: fresh.dropdownProperties.sliderColor,
    },
  })
}

export function colorPickerPadding(value: unknown, fallback: ColorPickerSpacing = [0, 0, 0, 8]): ColorPickerSpacing {
  return normalizeColorPickerPadding(value, fallback)
}

export function parseColorPickerFont(font: unknown, fallbackSize = 14): {
  fontSize: number
  fontFamily: string
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
} {
  const raw = str(font, '14px arial, sans-serif').trim()
  const match = /^(\d+(?:\.\d+)?)px\s+(.+)$/.exec(raw)
  return {
    fontSize: match ? Math.max(8, Number(match[1]) || fallbackSize) : fallbackSize,
    fontFamily: match ? match[2]!.trim() : raw || 'arial, sans-serif',
    fontWeight: /bold/i.test(raw) ? 'bold' : 'normal',
    fontStyle: /italic|oblique/i.test(raw) ? 'italic' : 'normal',
  }
}

export function colorPickerFontStyle(font: ReturnType<typeof parseColorPickerFont>): string {
  return [font.fontStyle === 'italic' ? 'italic' : '', font.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean).join(' ') || 'normal'
}

export function ensureColorPickerConfig(node: Node2D, config: ColorPickerConfig): Node2D {
  const wc = asRecord(node.widgetConfig)
  return {
    ...node,
    widgetConfig: {
      ...wc,
      dropdownTemplate: config.dropdownTemplate,
      colorPickerConfig: clone(config),
    } as unknown as Node2D['widgetConfig'],
  }
}

export function parseCssColor(raw: string | undefined, fallback = '#38bdf8'): { r: number; g: number; b: number; a: number } {
  const text = (raw ?? '').trim()
  if (!text) return parseCssColor(fallback, '#000000')
  const hex = /^#([0-9a-f]{3,8})$/i.exec(text)
  if (hex) {
    const h = hex[1]!
    if (h.length === 3 || h.length === 4) {
      const r = parseInt(h[0]! + h[0]!, 16)
      const g = parseInt(h[1]! + h[1]!, 16)
      const b = parseInt(h[2]! + h[2]!, 16)
      const a = h.length === 4 ? parseInt(h[3]! + h[3]!, 16) / 255 : 1
      return { r, g, b, a }
    }
    if (h.length === 6 || h.length === 8) {
      const r = parseInt(h.slice(0, 2), 16)
      const g = parseInt(h.slice(2, 4), 16)
      const b = parseInt(h.slice(4, 6), 16)
      const a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1
      return { r, g, b, a }
    }
  }
  const rgba = /^rgba?\(\s*([0-9.]+)\s*[, ]\s*([0-9.]+)\s*[, ]\s*([0-9.]+)(?:\s*[,/]\s*([0-9.]+))?\s*\)$/i.exec(text)
  if (rgba) {
    return {
      r: Math.max(0, Math.min(255, Math.round(Number(rgba[1])))),
      g: Math.max(0, Math.min(255, Math.round(Number(rgba[2])))),
      b: Math.max(0, Math.min(255, Math.round(Number(rgba[3])))),
      a: rgba[4] === undefined ? 1 : Math.max(0, Math.min(1, Number(rgba[4]))),
    }
  }
  return parseCssColor(fallback, '#000000')
}

export function colorPickerRgbaString(color: { r: number; g: number; b: number; a: number }): string {
  const a = Math.round(Math.max(0, Math.min(1, color.a)) * 1000) / 1000
  return a >= 1 ? `rgb(${color.r}, ${color.g}, ${color.b})` : `rgba(${color.r}, ${color.g}, ${color.b}, ${a})`
}

export function colorPickerHexString(color: { r: number; g: number; b: number; a: number }, showAlpha = true): string {
  const p = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0')
  const alpha = Math.round(Math.max(0, Math.min(1, color.a)) * 255)
  return `#${p(color.r)}${p(color.g)}${p(color.b)}${showAlpha && alpha < 255 ? p(alpha) : ''}`.toUpperCase()
}

export function hsvToRgb(h: number, s: number, v: number): { r: number; g: number; b: number } {
  const hh = (((h % 360) + 360) % 360) / 60
  const ss = Math.max(0, Math.min(100, s)) / 100
  const vv = Math.max(0, Math.min(100, v)) / 100
  const c = vv * ss
  const x = c * (1 - Math.abs((hh % 2) - 1))
  const m = vv - c
  let rp = 0
  let gp = 0
  let bp = 0
  if (hh < 1) [rp, gp, bp] = [c, x, 0]
  else if (hh < 2) [rp, gp, bp] = [x, c, 0]
  else if (hh < 3) [rp, gp, bp] = [0, c, x]
  else if (hh < 4) [rp, gp, bp] = [0, x, c]
  else if (hh < 5) [rp, gp, bp] = [x, 0, c]
  else [rp, gp, bp] = [c, 0, x]
  return { r: Math.round((rp + m) * 255), g: Math.round((gp + m) * 255), b: Math.round((bp + m) * 255) }
}

export function rgbToHsv(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const d = max - min
  let h = 0
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6
    else if (max === gn) h = (bn - rn) / d + 2
    else h = (rn - gn) / d + 4
    h *= 60
    if (h < 0) h += 360
  }
  return { h, s: max === 0 ? 0 : (d / max) * 100, v: max * 100 }
}
