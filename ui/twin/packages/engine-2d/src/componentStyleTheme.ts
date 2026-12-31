import type { Canvas2DConfig, Node2D } from '@twin-studio/schema'

import { createDefaultButtonGroupConfig } from './buttonGroupStyle'
import {
  DEFAULT_COLLAPSE_BORDER_STYLE,
  DEFAULT_COLLAPSE_BODY_STYLE,
  DEFAULT_COLLAPSE_DISABLED_STYLE,
  DEFAULT_COLLAPSE_HEAD_STYLE,
  DEFAULT_COLLAPSE_HOVER_STYLE,
  DEFAULT_COLLAPSE_LABEL_STYLE,
  DEFAULT_COLLAPSE_SCROLLBAR_STYLE,
  DEFAULT_COLLAPSE_SELECT_STYLE,
} from './collapseStyle'
import { createDefaultListConfig } from './listStyle'
import { createDefaultPaginationConfig } from './paginationStyle'
import { createDefaultProgressConfig } from './progressStyle'
import { createDefaultSelectConfig } from './selectStyle'
import { createDefaultSliderConfig } from './sliderStyle'
import { createDefaultTableConfig } from './tableStyle'

type ComponentTemplateKey = 'darkBlue' | 'darkGreen' | 'lightBlue' | 'lightGreen'

export interface ComponentThemePalette {
  primary: string
  primaryHover: string
  primaryActive: string
  onPrimary: string
  text: string
  textSecondary: string
  placeholder: string
  border: string
  borderHover: string
  surface: string
  surfaceHover: string
  selected: string
  inputBackground: string
  track: string
  disabledBackground: string
  disabledBorder: string
  disabledText: string
  headerBackground: string
  bodyBackground: string
  scrollbar: string
  chartColors: string[]
}

export const COMPONENT_STYLE_PALETTES: Record<ComponentTemplateKey, ComponentThemePalette> = {
  darkBlue: {
    primary: '#5bb5f9',
    primaryHover: '#7bc3fa',
    primaryActive: '#4c94cb',
    onPrimary: '#ffffff',
    text: '#ffffff',
    textSecondary: 'rgba(163,215,255,0.82)',
    placeholder: 'rgba(255,255,255,0.5)',
    border: 'rgba(91,181,249,0.35)',
    borderHover: 'rgba(91,181,249,0.68)',
    surface: 'rgba(16,42,79,0.90)',
    surfaceHover: 'rgba(91,181,249,0.18)',
    selected: 'rgba(91,181,249,0.36)',
    inputBackground: 'linear-gradient(180deg, rgba(91,181,249,0.20) 0%, rgba(56,120,232,0.10) 100%)',
    track: 'rgba(91,181,249,0.22)',
    disabledBackground: 'rgba(120,128,136,0.18)',
    disabledBorder: 'rgba(120,128,136,0.2)',
    disabledText: 'rgba(120,128,136,0.6)',
    headerBackground: 'rgba(91,181,249,0.22)',
    bodyBackground: 'rgba(12,24,43,0.90)',
    scrollbar: 'rgba(91,181,249,0.35)',
    chartColors: ['#5bb5f9', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#22d3ee'],
  },
  darkGreen: {
    primary: '#42baab',
    primaryHover: '#55d4c5',
    primaryActive: '#2f9f93',
    onPrimary: '#ffffff',
    text: '#ffffff',
    textSecondary: 'rgba(209,250,229,0.82)',
    placeholder: 'rgba(255,255,255,0.5)',
    border: 'rgba(66,186,171,0.35)',
    borderHover: 'rgba(66,186,171,0.68)',
    surface: 'rgba(10,34,29,0.90)',
    surfaceHover: 'rgba(66,186,171,0.18)',
    selected: 'rgba(66,186,171,0.36)',
    inputBackground: 'linear-gradient(180deg, rgba(66,186,171,0.20) 0%, rgba(28,144,176,0.10) 100%)',
    track: 'rgba(66,186,171,0.22)',
    disabledBackground: 'rgba(120,128,136,0.18)',
    disabledBorder: 'rgba(120,128,136,0.2)',
    disabledText: 'rgba(120,128,136,0.6)',
    headerBackground: 'rgba(66,186,171,0.22)',
    bodyBackground: 'rgba(7,26,23,0.90)',
    scrollbar: 'rgba(66,186,171,0.35)',
    chartColors: ['#42baab', '#fbbf24', '#60a5fa', '#f472b6', '#a78bfa', '#34d399'],
  },
  lightBlue: {
    primary: '#2563eb',
    primaryHover: '#3b82f6',
    primaryActive: '#1d4ed8',
    onPrimary: '#ffffff',
    text: '#1e3a8a',
    textSecondary: '#475569',
    placeholder: '#64748b',
    border: '#93c5fd',
    borderHover: '#60a5fa',
    surface: '#f0f7ff',
    surfaceHover: '#dbeafe',
    selected: '#bfdbfe',
    inputBackground: '#ffffff',
    track: '#dbeafe',
    disabledBackground: '#e5e7eb',
    disabledBorder: '#cbd5e1',
    disabledText: '#94a3b8',
    headerBackground: '#dbeafe',
    bodyBackground: '#f8fbff',
    scrollbar: '#93c5fd',
    chartColors: ['#2563eb', '#0ea5e9', '#22c55e', '#f59e0b', '#8b5cf6', '#ec4899'],
  },
  lightGreen: {
    primary: '#16a34a',
    primaryHover: '#22c55e',
    primaryActive: '#15803d',
    onPrimary: '#ffffff',
    text: '#14532d',
    textSecondary: '#475569',
    placeholder: '#64748b',
    border: '#86efac',
    borderHover: '#4ade80',
    surface: '#f0fdf4',
    surfaceHover: '#dcfce7',
    selected: '#bbf7d0',
    inputBackground: '#ffffff',
    track: '#dcfce7',
    disabledBackground: '#e5e7eb',
    disabledBorder: '#cbd5e1',
    disabledText: '#94a3b8',
    headerBackground: '#dcfce7',
    bodyBackground: '#f7fef9',
    scrollbar: '#86efac',
    chartColors: ['#16a34a', '#0ea5e9', '#f59e0b', '#8b5cf6', '#ec4899', '#14b8a6'],
  },
}

const COMPONENT_STYLE_TO_TEMPLATE: Record<string, ComponentTemplateKey> = {
  深蓝: 'darkBlue',
  深绿: 'darkGreen',
  浅蓝: 'lightBlue',
  浅绿: 'lightGreen',
}

const DROPDOWN_TEMPLATE_TYPES = new Set<string>([
  'tpl-select',
  'tpl-multi-select',
  'date-picker',
  'date-range',
  'datetime-picker',
  'datetime-range',
  'year-picker',
  'month-picker',
  'time-picker',
  'time-range',
  'color-picker',
  'cascader',
])

const INPUT_TYPES = new Set<string>([
  'input',
  'input-number',
  'input-password',
  'textarea',
  'search-box',
  'input-email',
  'input-url',
  'input-percent',
  'form-input',
])

const SELECT_TYPES = new Set<string>(['select', 'multi-select', 'list-select', 'area-select'])

const SLIDER_TYPES = new Set<string>([
  'slider',
  'range-slider',
  'multi-slider',
  'arc-slider',
  'arc-range-slider',
])

const TABLE_TYPES = new Map<string, boolean>([
  ['table', false],
  ['tree-table', true],
])

const LIST_TYPES = new Map<string, boolean>([
  ['data-list', false],
  ['data-tree', true],
])

const CHART_TYPES = new Set<string>([
  'chart-pie',
  'chart-ring',
  'chart-pie3d',
  'chart-rose',
  'chart-radar',
  'chart-line',
  'chart-area',
  'chart-stacked-area',
  'chart-bar',
  'chart-stacked-column',
  'chart-hbar',
  'chart-stacked-hbar',
  'chart-percent-hbar',
  'chart-percent-column',
  'chart-histogram',
  'chart-candlestick',
  'chart-boxplot',
  'chart-butterfly',
  'chart-rank',
  'chart-dot',
  'chart-bubble',
  'chart-sankey',
  'chart-chord',
  'chart-funnel',
  'chart-treemap',
  'chart-tree',
  'chart-wordcloud',
  'chart-sunburst',
  'chart-circle-pack',
  'chart-axis',
  'chart-scatter',
  'liquid',
  'gauge',
])

const GENERIC_THEME_TYPES = new Set<string>([
  'toggle-button',
  'button-group',
  'switch',
  'checkbox-button',
  'rate',
  'transfer-box',
  'carousel',
  'tab-box',
  'collapse-panel',
  'top-menu',
  'side-menu',
  'category-nav',
  'timeline-box',
  'calendar-box',
  'rotate-panel',
  'progress',
  'ring-progress',
  'text-box',
  'button',
  ...CHART_TYPES,
  ...INPUT_TYPES,
  ...SELECT_TYPES,
  ...SLIDER_TYPES,
  ...TABLE_TYPES.keys(),
  ...LIST_TYPES.keys(),
])

const INPUT_WC_DEFAULTS: Record<string, unknown> = {
  placeholderColor: 'rgba(255,255,255,0.5)',
  hoverBorderColor: 'rgba(91,181,249,0.6)',
  focusBorderColor: 'rgba(91,181,249,0.6)',
  hoverBgColor: '',
  focusBgColor: '',
  disabledBgColor: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
  disabledBorderColor: 'rgba(120,128,136,0.2)',
  disabledTextColor: 'rgba(120,128,136,0.6)',
  clearBtnColor: '#5bb5f9',
}

const SWITCH_WC_DEFAULTS: Record<string, unknown> = {
  activeColor: '#10b981',
  inactiveColor: '#475569',
  switchDisabledBackColor: '#1e293b',
  disabledBgColor: '#1e293b',
  disabledBorderColor: '#ffffff',
  disabledTextColor: '#64748b',
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, index) => deepEqual(item, b[index]))
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const aKeys = Object.keys(a)
    const bKeys = Object.keys(b)
    return aKeys.length === bKeys.length && aKeys.every((key) => deepEqual(a[key], b[key]))
  }
  return false
}

function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => cloneValue(item)) as T
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value)) out[key] = cloneValue(item)
    return out as T
  }
  return value
}

/**
 * 将主题值作为默认层补入配置：只有当前值缺失或仍等于组件默认值时才覆盖。
 */
function applyThemePatch(target: unknown, defaults: unknown, patch: Record<string, unknown>): Record<string, unknown> {
  const source = isPlainObject(target) ? target : {}
  const defaultSource = isPlainObject(defaults) ? defaults : {}
  const out: Record<string, unknown> = cloneValue(source)
  for (const [key, patchValue] of Object.entries(patch)) {
    const currentValue = source[key]
    const defaultValue = defaultSource[key]
    if (isPlainObject(patchValue)) {
      const next = applyThemePatch(currentValue, defaultValue, patchValue)
      if (Object.keys(next).length > 0 || isPlainObject(currentValue)) out[key] = next
      continue
    }
    if (currentValue === undefined || deepEqual(currentValue, defaultValue)) {
      out[key] = cloneValue(patchValue)
    }
  }
  return out
}

function isDefaultColor(value: unknown, defaults: string[]): boolean {
  return value === undefined || typeof value !== 'string' || value === '' || defaults.includes(value)
}

function resolveComponentTemplateKey(style: Canvas2DConfig['componentStyle'] | undefined): ComponentTemplateKey | undefined {
  if (!style) return undefined
  return COMPONENT_STYLE_TO_TEMPLATE[style]
}

function resolveNestedDropdownTemplate(wc: Record<string, unknown>, nodeType: string): unknown {
  const key =
    nodeType === 'date-picker'
      ? 'datePickerConfig'
      : nodeType === 'color-picker'
        ? 'colorPickerConfig'
        : ''
  if (!key) return undefined
  const nested = wc[key]
  if (!isPlainObject(nested)) return undefined
  return nested.dropdownTemplate
}

function applyTemplateStyleToNode(node: Node2D, templateKey: ComponentTemplateKey): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>

  if (node.type === 'button') {
    const current = wc.buttonThemeClass
    if (current === undefined || current === '' || current === 'use_self') {
      return { ...node, widgetConfig: { ...wc, buttonThemeClass: templateKey } }
    }
    return node
  }

  if (DROPDOWN_TEMPLATE_TYPES.has(node.type)) {
    const current = wc.dropdownTemplate ?? resolveNestedDropdownTemplate(wc, node.type)
    if (current === undefined || current === '' || current === 'darkBlue') {
      return { ...node, widgetConfig: { ...wc, dropdownTemplate: templateKey } }
    }
  }

  return node
}

function withWidgetConfig(node: Node2D, nextWc: Record<string, unknown>): Node2D {
  return { ...node, widgetConfig: nextWc as Node2D['widgetConfig'] }
}

function applyNodeBaseTheme(node: Node2D, theme: ComponentThemePalette, inputLike: boolean): Node2D {
  if (!GENERIC_THEME_TYPES.has(node.type)) return node
  let next = node
  const fillDefaults = inputLike ? ['#1e293b', '#ffffff', '#0b1220'] : ['#1e293b', '#ffffff', '#0b1220']
  if (isDefaultColor(node.fill, fillDefaults)) {
    next = { ...next, fill: inputLike ? theme.inputBackground : theme.bodyBackground }
  }
  if (isDefaultColor(node.stroke, ['#ffffff', '#38bdf8', 'rgba(255,255,255,0.2)'])) {
    next = { ...next, stroke: theme.border }
  }
  if (isDefaultColor(node.textColor, ['#ffffff', '#e2e8f0', '#f8fafc'])) {
    next = { ...next, textColor: theme.text }
  }
  return next
}

function applyInputTheme(node: Node2D, theme: ComponentThemePalette): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const patch = {
    placeholderColor: theme.placeholder,
    hoverBorderColor: theme.borderHover,
    focusBorderColor: theme.borderHover,
    hoverBgColor: theme.surfaceHover,
    focusBgColor: theme.selected,
    disabledBgColor: theme.disabledBackground,
    disabledBorderColor: theme.disabledBorder,
    disabledTextColor: theme.disabledText,
    clearBtnColor: theme.primary,
  }
  return withWidgetConfig(node, applyThemePatch(wc, INPUT_WC_DEFAULTS, patch))
}

function applySelectTheme(node: Node2D, theme: ComponentThemePalette): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const defaults = createDefaultSelectConfig() as unknown as Record<string, unknown>
  const hasNested = isPlainObject(wc.selectConfig)
  const target = hasNested ? wc.selectConfig : wc
  const patch = {
    placeholderLabelColor: theme.placeholder,
    background: theme.inputBackground,
    labelStyle: { color: theme.text },
    borderStyle: { color: theme.border },
    hoverStyle: { borderColor: theme.borderHover },
    selectStyle: { borderColor: theme.borderHover, background: theme.selected },
    disabledStyle: {
      borderColor: theme.disabledBorder,
      background: theme.disabledBackground,
      labelColor: theme.disabledText,
    },
    dropdownIconStyle: { color: theme.primary },
    dropdownProperties: {
      'box.background': theme.surface,
      'box.borderColor': theme.border,
      'box.shadowColor': theme.surface,
    },
  }
  const next = applyThemePatch(target, defaults, patch)
  return withWidgetConfig(node, hasNested ? { ...wc, selectConfig: next } : next)
}

function applySliderTheme(node: Node2D, theme: ComponentThemePalette): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const defaults = createDefaultSliderConfig() as unknown as Record<string, unknown>
  const hasNested = isPlainObject(wc.sliderConfig)
  const target = hasNested ? wc.sliderConfig : wc
  const patch = {
    barStyle: { background: theme.inputBackground },
    valueBarStyle: { background: theme.primary },
    sliderStyle: { background: theme.primary, borderColor: theme.borderHover },
    valueTipStyle: { labelColor: theme.textSecondary },
    markStyle: { labelColor: theme.textSecondary },
    disabledStyle: {
      barBackground: theme.disabledBackground,
      sliderBackground: theme.disabledBorder,
      labelColor: theme.disabledText,
    },
  }
  const next = applyThemePatch(target, defaults, patch)
  return withWidgetConfig(node, hasNested ? { ...wc, sliderConfig: next } : next)
}

function applyListTheme(node: Node2D, theme: ComponentThemePalette, tree: boolean): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const key = tree ? 'treeConfig' : 'listConfig'
  const defaults = createDefaultListConfig(tree) as unknown as Record<string, unknown>
  const hasNested = isPlainObject(wc[key])
  const target = hasNested ? wc[key] : wc
  const patch = {
    rowBackgroundPattern: [theme.surface, theme.bodyBackground],
    scrollbarStyle: { scrollbarColor: theme.scrollbar },
    labelStyle: { color: theme.text },
    hoverStyle: { labelColor: theme.text, background: theme.surfaceHover },
    selectStyle: { labelColor: theme.text, background: theme.selected },
    disabledStyle: { labelColor: theme.disabledText },
    titleStyle: { color: theme.textSecondary },
    emptyStyle: { labelColor: theme.textSecondary },
    borderStyle: { color: theme.border },
    rowLineStyle: { color: theme.border },
    separatorStyle: { color: theme.border },
  }
  const next = applyThemePatch(target, defaults, patch)
  return withWidgetConfig(node, hasNested ? { ...wc, [key]: next } : next)
}

function applyTableTheme(node: Node2D, theme: ComponentThemePalette, tree: boolean): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const key = tree ? 'treeTableConfig' : 'tableConfig'
  const defaults = createDefaultTableConfig(tree) as unknown as Record<string, unknown>
  const hasNested = isPlainObject(wc[key])
  const target = hasNested ? wc[key] : wc
  const patch = {
    headBackground: theme.headerBackground,
    bodyBackground: theme.bodyBackground,
    labelStyle: { color: theme.text },
    hoverStyle: { labelColor: theme.text, background: theme.surfaceHover },
    selectStyle: { labelColor: theme.text, background: theme.selected },
    disabledStyle: { labelColor: theme.disabledText },
    rowBackgroundPattern: [theme.surface, theme.bodyBackground],
    columnLineStyle: { color: theme.border },
    rowLineStyle: { color: theme.border },
    borderStyle: { color: theme.border },
    scrollbarStyle: { scrollbarColor: theme.scrollbar },
  }
  const next = applyThemePatch(target, defaults, patch)
  return withWidgetConfig(node, hasNested ? { ...wc, [key]: next } : next)
}

function applyPaginationTheme(node: Node2D, theme: ComponentThemePalette): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const defaults = createDefaultPaginationConfig() as unknown as Record<string, unknown>
  const hasNested = isPlainObject(wc.paginationConfig)
  const target = hasNested ? wc.paginationConfig : wc
  const patch = {
    labelColor: theme.text,
    background: theme.surface,
    borderColor: theme.border,
    hoverStyle: { borderColor: theme.borderHover, background: theme.surfaceHover },
    selectStyle: { labelColor: theme.onPrimary, borderColor: theme.primary, background: theme.primary },
    disabledStyle: { labelColor: theme.disabledText, borderColor: theme.disabledBorder, background: theme.disabledBackground },
    disabledSelectStyle: { labelColor: theme.disabledText, borderColor: theme.disabledBorder, background: theme.disabledBackground },
  }
  const next = applyThemePatch(target, defaults, patch)
  return withWidgetConfig(node, hasNested ? { ...wc, paginationConfig: next } : next)
}

function applyProgressTheme(node: Node2D, theme: ComponentThemePalette): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const defaults = createDefaultProgressConfig() as unknown as Record<string, unknown>
  const hasNested = isPlainObject(wc.progressConfig)
  const target = hasNested ? wc.progressConfig : wc
  const patch = {
    backLineStyle: { color: theme.track },
    progressLineStyle: { color: theme.primary, successColor: theme.primaryHover },
    labelStyle: { color: theme.text },
  }
  const next = applyThemePatch(target, defaults, patch)
  return withWidgetConfig(node, hasNested ? { ...wc, progressConfig: next } : next)
}

function applyButtonGroupTheme(node: Node2D, theme: ComponentThemePalette): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const defaults = createDefaultButtonGroupConfig() as unknown as Record<string, unknown>
  const hasNested = isPlainObject(wc.buttonGroupConfig)
  const target = hasNested ? wc.buttonGroupConfig : wc
  const patch = {
    background: theme.inputBackground,
    labelStyle: { color: theme.text },
    borderStyle: { color: theme.border },
    hoverStyle: { background: theme.surfaceHover, borderColor: theme.borderHover, labelColor: theme.text },
    activeStyle: { background: theme.selected, borderColor: theme.primary, labelColor: theme.text },
    selectStyle: { background: theme.primary, borderColor: theme.primary, labelColor: theme.onPrimary },
    selectHoverStyle: { background: theme.primaryHover, borderColor: theme.primaryHover, labelColor: theme.onPrimary },
    selectActiveStyle: { background: theme.primaryActive, borderColor: theme.primaryActive, labelColor: theme.onPrimary },
    disabledStyle: { background: theme.disabledBackground, borderColor: theme.disabledBorder, labelColor: theme.disabledText },
  }
  const next = applyThemePatch(target, defaults, patch)
  return withWidgetConfig(node, hasNested ? { ...wc, buttonGroupConfig: next } : next)
}

function applyCollapseTheme(node: Node2D, theme: ComponentThemePalette): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const patch = {
    headStyle: { background: theme.headerBackground },
    labelStyle: { color: theme.text },
    bodyStyle: { background: theme.bodyBackground },
    hoverStyle: { background: theme.surfaceHover },
    selectStyle: { background: theme.selected, labelColor: theme.text },
    disabledStyle: { labelColor: theme.disabledText },
    borderStyle: { color: theme.border },
    scrollbarStyle: { scrollbarColor: theme.scrollbar },
  }
  const defaults = {
    headStyle: DEFAULT_COLLAPSE_HEAD_STYLE,
    labelStyle: DEFAULT_COLLAPSE_LABEL_STYLE,
    bodyStyle: DEFAULT_COLLAPSE_BODY_STYLE,
    hoverStyle: DEFAULT_COLLAPSE_HOVER_STYLE,
    selectStyle: DEFAULT_COLLAPSE_SELECT_STYLE,
    disabledStyle: DEFAULT_COLLAPSE_DISABLED_STYLE,
    borderStyle: DEFAULT_COLLAPSE_BORDER_STYLE,
    scrollbarStyle: DEFAULT_COLLAPSE_SCROLLBAR_STYLE,
  }
  return withWidgetConfig(node, applyThemePatch(wc, defaults, patch))
}

function applySwitchTheme(node: Node2D, theme: ComponentThemePalette): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const patch = {
    activeColor: theme.primary,
    inactiveColor: theme.track,
    switchBackActiveColor: theme.primary,
    switchBackInactiveColor: theme.track,
    switchBackActiveBorderColor: theme.borderHover,
    switchBackInactiveBorderColor: theme.border,
    disabledBgColor: theme.disabledBackground,
    disabledBorderColor: theme.disabledBorder,
    disabledTextColor: theme.disabledText,
    switchDisabledBackColor: theme.disabledBackground,
  }
  return withWidgetConfig(node, applyThemePatch(wc, SWITCH_WC_DEFAULTS, patch))
}

function applyChartTheme(node: Node2D, theme: ComponentThemePalette): Node2D {
  const wc = (node.widgetConfig ?? {}) as Record<string, unknown>
  const next: Record<string, unknown> = { ...wc }
  const chartConfig = isPlainObject(wc.chartConfig) ? wc.chartConfig : undefined
  if (!chartConfig || chartConfig.colors === undefined) {
    next.chartConfig = { ...(chartConfig ?? {}), colors: theme.chartColors }
  }
  for (const key of ['lineChartConfig', 'barChartConfig', 'areaChartConfig', 'pieConfig', 'radarConfig', 'sankeyConfig', 'funnelConfig', 'treeMapConfig', 'wordCloudConfig']) {
    const nested = wc[key]
    if (isPlainObject(nested) && nested.colors === undefined) {
      next[key] = { ...nested, colors: theme.chartColors }
    }
  }
  return withWidgetConfig(node, next)
}

function applyComponentThemeToNode(node: Node2D, templateKey: ComponentTemplateKey): Node2D {
  const theme = COMPONENT_STYLE_PALETTES[templateKey]
  let next = node

  if (next.type === 'button') {
    return applyTemplateStyleToNode(next, templateKey)
  }

  if (DROPDOWN_TEMPLATE_TYPES.has(next.type)) {
    next = applyTemplateStyleToNode(next, templateKey)
  }

  if (INPUT_TYPES.has(next.type)) {
    next = applyNodeBaseTheme(next, theme, true)
    next = applyInputTheme(next, theme)
    return next
  }

  if (SELECT_TYPES.has(next.type)) {
    next = applyNodeBaseTheme(next, theme, true)
    next = applySelectTheme(next, theme)
    return next
  }

  if (SLIDER_TYPES.has(next.type)) {
    next = applyNodeBaseTheme(next, theme, false)
    next = applySliderTheme(next, theme)
    return next
  }

  if (LIST_TYPES.has(next.type)) {
    next = applyNodeBaseTheme(next, theme, false)
    next = applyListTheme(next, theme, LIST_TYPES.get(next.type) === true)
    return next
  }

  if (TABLE_TYPES.has(next.type)) {
    next = applyNodeBaseTheme(next, theme, false)
    next = applyTableTheme(next, theme, TABLE_TYPES.get(next.type) === true)
    return next
  }

  if (next.type === 'pagination') {
    next = applyNodeBaseTheme(next, theme, false)
    next = applyPaginationTheme(next, theme)
    return next
  }

  if (next.type === 'progress' || next.type === 'ring-progress') {
    next = applyNodeBaseTheme(next, theme, false)
    next = applyProgressTheme(next, theme)
    return next
  }

  if (next.type === 'button-group') {
    next = applyNodeBaseTheme(next, theme, false)
    next = applyButtonGroupTheme(next, theme)
    return next
  }

  if (next.type === 'collapse-panel') {
    next = applyNodeBaseTheme(next, theme, false)
    next = applyCollapseTheme(next, theme)
    return next
  }

  if (next.type === 'switch') {
    next = applyNodeBaseTheme(next, theme, false)
    next = applySwitchTheme(next, theme)
    return next
  }

  if (CHART_TYPES.has(next.type)) {
    next = applyChartTheme(next, theme)
    return next
  }

  if (GENERIC_THEME_TYPES.has(next.type)) {
    return applyNodeBaseTheme(next, theme, false)
  }

  return next
}

/**
 * 将画布级配置（componentStyle / pixelPerfect）作为节点级默认值参与渲染。
 * 仅派生渲染节点，不写回持久化文档；节点显式配置优先。
 */
export function applyCanvas2DNodeDefaults(
  nodes: Node2D[],
  canvas2d?: Partial<Canvas2DConfig>,
): Node2D[] {
  const templateKey = resolveComponentTemplateKey(canvas2d?.componentStyle)
  const pixelPerfect = typeof canvas2d?.pixelPerfect === 'boolean' ? canvas2d.pixelPerfect : undefined
  if (!templateKey && pixelPerfect === undefined) return nodes

  let changed = false
  const nextNodes = nodes.map((node) => {
    let next = node
    if (pixelPerfect !== undefined && node.pixelPerfect === undefined) {
      next = { ...next, pixelPerfect }
      changed = true
    }
    if (templateKey) {
      const styled = applyComponentThemeToNode(next, templateKey)
      if (styled !== next) {
        next = styled
        changed = true
      }
    }
    return next
  })
  return changed ? nextNodes : nodes
}
