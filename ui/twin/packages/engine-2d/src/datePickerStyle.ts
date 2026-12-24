import type { Node2D } from '@twin-studio/schema'

export type DatePickerTemplate = 'darkBlue' | 'darkGreen' | 'lightBlue' | 'lightGreen'
export type DatePickerType =
  | 'date'
  | 'dateRange'
  | 'datetime'
  | 'datetimeRange'
  | 'year'
  | 'yearRange'
  | 'month'
  | 'yearMonth'
  | 'week'
  | 'quarter'
  | 'halfYear'
  | 'time'
  | 'timeRange'

export type DatePickerSpacing = [number, number, number, number]

export const DATE_PICKER_TYPE_OPTIONS: Array<{ value: DatePickerType; zh: string; en: string }> = [
  { value: 'date', zh: '日期', en: 'Date' },
  { value: 'dateRange', zh: '日期范围', en: 'Date Range' },
  { value: 'datetime', zh: '日期时间', en: 'Datetime' },
  { value: 'datetimeRange', zh: '日期时间范围', en: 'Datetime Range' },
  { value: 'year', zh: '年份', en: 'Year' },
  { value: 'yearRange', zh: '年份范围', en: 'Year Range' },
  { value: 'month', zh: '月份', en: 'Month' },
  { value: 'yearMonth', zh: '年月', en: 'Year Month' },
  { value: 'week', zh: '周', en: 'Week' },
  { value: 'quarter', zh: '季度', en: 'Quarter' },
  { value: 'halfYear', zh: '半年', en: 'Half Year' },
  { value: 'time', zh: '时间', en: 'Time' },
  { value: 'timeRange', zh: '时间范围', en: 'Time Range' },
]

const BASE_DATE_PICKER_DROPDOWN_ICON_ICON = 'drawing.calendar'

const DATE_PICKER_THEMES: Record<DatePickerTemplate, Record<string, unknown>> = {
  darkBlue: {
    placeholderLabelColor: 'rgba(255,255,255,0.5)',
    background: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
    borderColor: 'rgba(91,181,249,0.2)',
    borderHoverColor: 'rgba(91,181,249,0.6)',
    selectBorderColor: 'rgba(91,181,249,0.6)',
    labelColor: 'rgb(255,255,255)',
    accent: '#5bb5f9',
    todayMarkColor: '#7bc3fa',
    weekLabelColor: 'rgba(163,215,255,0.6)',
    dateOtherColor: 'rgba(255,255,255,0.5)',
    lineColor: 'rgba(138,204,255,0.2)',
    dropdownIconColor: '#5bb5f9',
    disabledBorderColor: 'rgba(120,128,136,0.2)',
    disabledBackground: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
    disabledTextColor: 'rgba(120,128,136,0.6)',
    disabledIconColor: 'rgba(145,175,255,0.30)',
    boxBackground: 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)',
    boxBorderColor: 'rgba(91,181,249,0.2)',
    boxShadowColor: 'rgba(9,18,41,0.80)',
    pickerBackground: 'linear-gradient(180deg, rgba(39,100,179,0.15) 0%, rgba(30,138,227,0.15) 100%)',
    headLabelColor: '#5bb5f9',
    headIconColor: 'rgba(91,181,249,0.2)',
    monthLabelColor: '#5bb5f9',
    yearLabelColor: '#5bb5f9',
    hoverCellBackground: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)',
    selectCellBackground: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)',
    rangeCellBackground: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(56,120,232,0.3) 100%)',
    rangeLabelColor: 'rgb(255,255,255)',
    rangeTextColor: 'rgb(255,255,255)',
    selectedLabelColor: 'rgb(255,255,255)',
    hoverLabelColor: 'rgb(255,255,255)',
    buttonBg: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
    buttonLabelColor: 'rgba(163,215,255,0.6)',
    okButtonBg: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)',
    okButtonLabelColor: 'rgb(255,255,255)',
    okBorderColor: 'rgba(91,181,249,0.2)',
    okBorderHoverColor: 'rgba(91,181,249,0.6)',
    quickOptionTextColor: '#5bb5f9',
    quickOptionHoverBg: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(90,162,250,0.2) 100%)',
    quickOptionSelectedBg: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(90,162,250,0.4) 100%)',
  },
  darkGreen: {
    placeholderLabelColor: 'rgba(255,255,255,0.5)',
    background: 'linear-gradient(180deg, rgba(85,212,197,0.2) 0%, rgba(28,144,176,0.10) 100%)',
    borderColor: 'rgba(61,206,196,0.2)',
    borderHoverColor: 'rgba(61,206,196,0.6)',
    selectBorderColor: 'rgba(61,206,196,0.6)',
    labelColor: 'rgb(255,255,255)',
    accent: '#3dcec4',
    todayMarkColor: '#63d7cf',
    weekLabelColor: 'rgba(163,255,240,0.6)',
    dateOtherColor: 'rgba(255,255,255,0.5)',
    lineColor: 'rgba(163,255,240,0.2)',
    dropdownIconColor: '#3dcec4',
    disabledBorderColor: 'rgba(120,128,136,0.2)',
    disabledBackground: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
    disabledTextColor: 'rgba(120,128,136,0.6)',
    disabledIconColor: 'rgba(145,175,255,0.30)',
    boxBackground: 'linear-gradient(180deg, rgba(29,61,82,0.70) 0%, rgba(26,72,84,0.90) 100%)',
    boxBorderColor: 'rgba(61,206,196,0.2)',
    boxShadowColor: 'rgba(9,18,41,0.80)',
    pickerBackground: 'linear-gradient(180deg, rgba(28,92,100,0.15) 0%, rgba(20,132,148,0.15) 100%)',
    headLabelColor: '#3dcec4',
    headIconColor: 'rgba(61,206,196,0.2)',
    monthLabelColor: '#3dcec4',
    yearLabelColor: '#3dcec4',
    hoverCellBackground: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)',
    selectCellBackground: 'linear-gradient(180deg, rgb(61,206,196) 0%, rgba(28,144,176,0.8) 100%)',
    rangeCellBackground: 'linear-gradient(180deg, rgba(61,206,196,0.4) 0%, rgba(28,144,176,0.3) 100%)',
    rangeLabelColor: 'rgb(255,255,255)',
    rangeTextColor: 'rgb(255,255,255)',
    selectedLabelColor: 'rgb(255,255,255)',
    hoverLabelColor: 'rgb(255,255,255)',
    buttonBg: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
    buttonLabelColor: 'rgba(163,255,240,0.6)',
    okButtonBg: 'linear-gradient(180deg, rgba(61,206,196,0.8) 0%, rgba(28,144,176,0.6) 100%)',
    okButtonLabelColor: 'rgb(255,255,255)',
    okBorderColor: 'rgba(61,206,196,0.2)',
    okBorderHoverColor: 'rgba(61,206,196,0.6)',
    quickOptionTextColor: '#3dcec4',
    quickOptionHoverBg: 'linear-gradient(180deg, rgba(61,206,196,0.4) 0%, rgba(28,144,176,0.2) 100%)',
    quickOptionSelectedBg: 'linear-gradient(180deg, rgba(61,206,196,0.8) 0%, rgba(28,144,176,0.4) 100%)',
  },
  lightBlue: {
    placeholderLabelColor: '#a8abb2',
    background: 'rgb(255,255,255)',
    borderColor: '#e4e7ed',
    borderHoverColor: '#5bb5f9',
    selectBorderColor: '#5bb5f9',
    labelColor: '#606266',
    accent: '#5bb5f9',
    todayMarkColor: '#ACD9FB',
    weekLabelColor: '#909399',
    dateOtherColor: '#a8abb2',
    lineColor: '#e4e7ed',
    dropdownIconColor: 'rgba(91,181,249,0.6)',
    disabledBorderColor: '#e4e7ed',
    disabledBackground: 'rgb(255,255,255)',
    disabledTextColor: '#c0c4cc',
    disabledIconColor: '#c0c4cc',
    boxBackground: 'rgb(255,255,255)',
    boxBorderColor: '#e4e7ed',
    boxShadowColor: 'rgba(0,40,70,0.12)',
    pickerBackground: 'rgb(255,255,255)',
    headLabelColor: '#303133',
    headIconColor: '#5bb5f9',
    monthLabelColor: '#606266',
    yearLabelColor: '#606266',
    hoverCellBackground: '#f5f7fa',
    selectCellBackground: 'rgb(91,181,249)',
    rangeCellBackground: '#eaf4ff',
    rangeLabelColor: '#ffffff',
    rangeTextColor: '#606266',
    selectedLabelColor: '#ffffff',
    hoverLabelColor: '#606266',
    buttonBg: '#f5f7fa',
    buttonLabelColor: '#606266',
    okButtonBg: '#5bb5f9',
    okButtonLabelColor: '#ffffff',
    okBorderColor: '#e4e7ed',
    okBorderHoverColor: '#5bb5f9',
    quickOptionTextColor: '#606266',
    quickOptionHoverBg: '#f5f7fa',
    quickOptionSelectedBg: '#eaf4ff',
  },
  lightGreen: {
    placeholderLabelColor: '#a8abb2',
    background: 'rgb(255,255,255)',
    borderColor: '#e4e7ed',
    borderHoverColor: '#3dcec4',
    selectBorderColor: '#3dcec4',
    labelColor: '#606266',
    accent: '#3dcec4',
    todayMarkColor: '#9DE6E1',
    weekLabelColor: '#909399',
    dateOtherColor: '#a8abb2',
    lineColor: '#e4e7ed',
    dropdownIconColor: 'rgba(61,206,196,0.6)',
    disabledBorderColor: '#e4e7ed',
    disabledBackground: 'rgb(255,255,255)',
    disabledTextColor: '#c0c4cc',
    disabledIconColor: '#c0c4cc',
    boxBackground: 'rgb(255,255,255)',
    boxBorderColor: '#e4e7ed',
    boxShadowColor: 'rgba(0,40,70,0.12)',
    pickerBackground: 'rgb(255,255,255)',
    headLabelColor: '#303133',
    headIconColor: '#3dcec4',
    monthLabelColor: '#606266',
    yearLabelColor: '#606266',
    hoverCellBackground: '#f2fbfa',
    selectCellBackground: '#3dcec4',
    rangeCellBackground: '#e8faf8',
    rangeLabelColor: '#ffffff',
    rangeTextColor: '#606266',
    selectedLabelColor: '#ffffff',
    hoverLabelColor: '#606266',
    buttonBg: '#f5f7fa',
    buttonLabelColor: '#606266',
    okButtonBg: '#3dcec4',
    okButtonLabelColor: '#ffffff',
    okBorderColor: '#e4e7ed',
    okBorderHoverColor: '#3dcec4',
    quickOptionTextColor: '#606266',
    quickOptionHoverBg: '#f2fbfa',
    quickOptionSelectedBg: '#e8faf8',
  },
}

export const DEFAULT_DATE_PICKER_DROPDOWN_PROPERTIES = {
  'box.width': 0,
  'box.minHeight': 0,
  'box.maxHeight': 0,
  'box.popupGap': 4,
  'box.popupDirection': 'bottom',
  'box.align': 'left',
  'box.borderWidth': 1,
  'box.borderColor': 'rgba(91,181,249,0.2)',
  'box.cornerRadius': 4,
  'box.background': 'linear-gradient(180deg, rgba(32,51,82,0.7) 0%, rgba(37,68,89,0.90) 100%)',
  'box.shadow': true,
  'box.shadowColor': 'rgba(9,18,41,0.80)',
  'box.shadowBlur': 12,
  'box.shadowOffsetX': 0,
  'box.shadowOffsetY': 4,
  pickerType: 'date' as DatePickerType,
  pickerWidth: 280,
  pickerBackground: 'linear-gradient(180deg, rgba(39,100,179,0.15) 0%, rgba(30,138,227,0.15) 100%)',
  pickerCornerRadius: 3,
  pickerPadding: [4, 12, 4, 12] as DatePickerSpacing,
  confirm: true,
  multiple: false,
  autoSetValue: false,
  cursorControl: false,
  locales: { language: 'zh' },
  rangeDateGap: 24,
  rangeDateSplitLineWidth: 0,
  rangeDateSplitLineColor: 'rgba(138,204,255,0.2)',
  rangeFormatSeparator: ' ~ ',
  rangeStartDateByNow: true,
  confirmableFunc: '',
  dateSelectableFunc: '',
  monthSelectableFunc: '',
  yearSelectableFunc: '',
  weekSelectableFunc: '',
  quarterSelectableFunc: '',
  halfYearSelectableFunc: '',
  headStyle: {
    height: 40,
    yearIconWidth: 14,
    yearIconHeight: 14,
    yearIconColor: 'rgba(91,181,249,0.2)',
    monthIconWidth: 14,
    monthIconHeight: 14,
    monthIconColor: 'rgba(91,181,249,0.2)',
    previousYearIconVisible: true,
    previousYearIconLeftGap: 0,
    nextYearIconVisible: true,
    nextYearIconRightGap: 0,
    previousMonthIconVisible: true,
    previousMonthIconLeftGap: 10,
    nextMonthIconVisible: true,
    nextMonthIconRightGap: 10,
    labelColor: '#5bb5f9',
    labelFont: '14px arial, sans-serif',
    yearLabelOffsetX: 0,
    monthLabelOffsetX: 0,
    bottomLineWidth: 1,
    bottomLineColor: 'rgba(138,204,255,0.2)',
  },
  bodyStyle: {
    height: 240,
    todayMarkColor: '#7bc3fa',
    cellWidth: 32,
    cellHeight: 32,
    weekHeight: 32,
    weekLabelColor: 'rgba(163,215,255,0.6)',
    weekLabelFont: '12px arial, sans-serif',
    weekBottomGap: 0,
    weekBottomLineWidth: 0,
    dateCellCornerRadius: 4,
    dateBorderWidth: 0,
    dateLabelColor: 'rgb(255,255,255)',
    dateLabelFont: '14px arial, sans-serif',
    otherDateLabelColor: 'rgba(255,255,255,0.5)',
    otherDateLabelFont: '14px arial, sans-serif',
    monthCellCornerRadius: 4,
    monthCellExtend: 8,
    monthBorderWidth: 0,
    monthLabelColor: '#5bb5f9',
    monthLabelFont: '14px arial, sans-serif',
    yearCellCornerRadius: 4,
    yearCellExtend: 10,
    yearBorderWidth: 0,
    yearLabelColor: '#5bb5f9',
    yearLabelFont: '14px arial, sans-serif',
    cellCornerRadius: 4,
    cellExtend: 10,
    borderWidth: 0,
    labelColor: '#5bb5f9',
    labelFont: '14px arial, sans-serif',
  },
  bottomStyle: {
    height: 40,
    topLineWidth: 0,
    topLineColor: 'rgba(138,204,255,0.2)',
    switchButtonWidth: 72,
    switchButtonHeight: 24,
    switchButtonOffsetX: 0,
    switchButtonProperties: {
      background: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
      labelStyle: {
        visible: true,
        color: 'rgba(163,215,255,0.6)',
        font: '12px arial, sans-serif',
        shadowBlur: 6,
        shadowOffsetX: 3,
        shadowOffsetY: 3,
      },
      borderStyle: {
        width: 0,
        dashOffset: 0,
        cap: 'butt',
        join: 'round',
        cornerRadius: [4],
      },
      hoverStyle: { background: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)' },
      activeStyle: { background: 'linear-gradient(180deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.3) 100%)' },
      disabledStyle: { labelColor: 'rgba(120,128,136,0.4)', background: 'linear-gradient(180deg, rgba(120,128,136,0.2) 0%, rgba(120,128,136,0.1) 100%)', cursor: 'not-allowed' },
    },
    okButtonVisible: true,
    okButtonWidth: 60,
    okButtonHeight: 24,
    okButtonOffsetX: 0,
    okButtonProperties: {
      background: 'linear-gradient(180deg, rgba(91,181,249,0.8) 0%, rgba(56,120,232,0.6) 100%)',
      labelStyle: { visible: true, color: 'rgb(255,255,255)', font: '12px arial, sans-serif', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 },
      borderStyle: { color: 'rgba(91,181,249,0.2)', width: 1, dashOffset: 0, cap: 'butt', join: 'round', cornerRadius: [3] },
      hoverStyle: { borderColor: 'rgba(91,181,249,0.6)', background: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)' },
      activeStyle: { borderColor: 'rgb(91,181,249)', background: 'linear-gradient(180deg, rgba(56,120,232,0.8) 0%, rgb(91,181,249) 100%)' },
      disabledStyle: { labelColor: 'rgba(120,128,136,0.6)', background: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)', cursor: 'not-allowed' },
    },
    clearButtonVisible: true,
    clearButtonWidth: 60,
    clearButtonHeight: 24,
    clearButtonOffsetX: -15,
    clearButtonProperties: {
      background: 'linear-gradient(180deg, rgba(255,255,255,0.15) 0%, rgba(255,255,255,0.05) 100%)',
      labelStyle: { visible: true, color: 'rgba(163,215,255,0.6)', font: '12px arial, sans-serif', shadowBlur: 6, shadowOffsetX: 3, shadowOffsetY: 3 },
      borderStyle: { color: 'rgba(255,255,255,0.2)', width: 1, dashOffset: 0, cap: 'butt', join: 'round', cornerRadius: [3] },
      hoverStyle: { borderColor: 'rgba(255,255,255,0.6)', background: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)' },
      activeStyle: { borderColor: 'rgb(255,255,255)', background: 'linear-gradient(180deg, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.3) 100%)' },
      disabledStyle: { labelColor: 'rgba(120,128,136,0.4)', background: 'linear-gradient(180deg, rgba(120,128,136,0.2) 0%, rgba(120,128,136,0.1) 100%)', cursor: 'not-allowed' },
    },
  },
  timeStyle: {
    hourVisible: true,
    minuteVisible: true,
    secondVisible: true,
    isDefaultNow: true,
    tbLineVisible: false,
    listGap: 5,
  },
  optionStyle: {
    visible: true,
    width: 96,
    splitLineWidth: 1,
    splitLineColor: 'rgba(138,204,255,0.2)',
    splitLineLeftGap: 0,
    splitLineRightGap: 12,
    list: [
      { label: '最近一周', onClick: '' },
      { label: '最近一月', onClick: '' },
      { label: '最近三月', onClick: '' },
    ],
  },
  hoverStyle: {
    cursor: 'pointer',
    headIconColor: '#5bb5f9',
    headLabelColor: '#5bb5f9',
    dateCellBackground: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)',
    dateLabelColor: 'rgb(255,255,255)',
    dateLabelFont: '14px arial, sans-serif',
    dateBorderWidth: 0,
    monthCellBackground: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)',
    monthLabelColor: 'rgb(255,255,255)',
    monthLabelFont: '14px arial, sans-serif',
    monthBorderWidth: 0,
    yearCellBackground: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)',
    yearLabelColor: 'rgb(255,255,255)',
    yearLabelFont: '14px arial, sans-serif',
    yearBorderWidth: 0,
    cellBackground: 'linear-gradient(180deg, rgba(255,255,255,0.3) 0%, rgba(255,255,255,0.1) 100%)',
    labelColor: 'rgb(255,255,255)',
    labelFont: '14px arial, sans-serif',
    borderWidth: 0,
  },
  selectStyle: {
    dateCellBackground: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)',
    dateLabelColor: 'rgb(255,255,255)',
    dateLabelFont: '14px arial, sans-serif',
    dateBorderWidth: 0,
    rangeDateBackground: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(56,120,232,0.3) 100%)',
    rangeDateLabelColor: 'rgb(255,255,255)',
    rangeDateLabelFont: '14px arial, sans-serif',
    inRangeDateBackground: 'linear-gradient(180deg, rgba(91,181,249,0.4) 0%, rgba(56,120,232,0.3) 100%)',
    monthCellBackground: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)',
    monthLabelColor: 'rgb(255,255,255)',
    monthLabelFont: '14px arial, sans-serif',
    monthBorderWidth: 0,
    yearCellBackground: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)',
    yearLabelColor: 'rgb(255,255,255)',
    yearLabelFont: '14px arial, sans-serif',
    yearBorderWidth: 0,
    cellBackground: 'linear-gradient(180deg, rgb(91,181,249) 0%, rgba(56,120,232,0.8) 100%)',
    labelColor: 'rgb(255,255,255)',
    labelFont: '14px arial, sans-serif',
    borderWidth: 0,
  },
  disabledStyle: {
    cursor: 'not-allowed',
    dateLabelColor: 'rgba(120,128,136,0.6)',
    dateBorderWidth: 0,
    dateLabelFont: '14px arial, sans-serif',
    monthLabelColor: 'rgba(120,128,136,0.6)',
    monthLabelFont: '14px arial, sans-serif',
    monthBorderWidth: 0,
    yearLabelColor: 'rgba(120,128,136,0.6)',
    yearLabelFont: '14px arial, sans-serif',
    yearBorderWidth: 0,
    labelColor: 'rgba(120,128,136,0.6)',
    labelFont: '14px arial, sans-serif',
    borderWidth: 0,
  },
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

export function normalizeDatePickerPadding(value: unknown, fallback: DatePickerSpacing = [0, 0, 0, 8]): DatePickerSpacing {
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

function mergeDatePickerTemplate(base: DatePickerConfig, template: DatePickerTemplate): DatePickerConfig {
  const t = DATE_PICKER_THEMES[template]
  const dd = asRecord(base.dropdownProperties)
  const head = asRecord(dd.headStyle)
  const body = asRecord(dd.bodyStyle)
  const bottom = asRecord(dd.bottomStyle)
  const hover = asRecord(dd.hoverStyle)
  const select = asRecord(dd.selectStyle)
  const disabled = asRecord(dd.disabledStyle)
  const option = asRecord(dd.optionStyle)
  return {
    ...base,
    dropdownTemplate: template,
    placeholderLabelColor: String(t.placeholderLabelColor),
    background: String(t.background),
    labelStyle: { ...base.labelStyle, color: String(t.labelColor) },
    borderStyle: { ...base.borderStyle, color: String(t.borderColor) },
    hoverStyle: { ...base.hoverStyle, borderColor: String(t.borderHoverColor) },
    selectStyle: { ...base.selectStyle, borderColor: String(t.selectBorderColor) },
    disabledStyle: {
      ...base.disabledStyle,
      borderColor: String(t.disabledBorderColor),
      background: String(t.disabledBackground),
      labelColor: String(t.disabledTextColor),
      dropdownIconColor: String(t.disabledIconColor),
    },
    dropdownIconStyle: { ...base.dropdownIconStyle, color: String(t.dropdownIconColor) },
    dropdownProperties: {
      ...dd,
      'box.background': String(t.boxBackground),
      'box.borderColor': String(t.boxBorderColor),
      'box.shadowColor': String(t.boxShadowColor),
      pickerBackground: String(t.pickerBackground),
      headStyle: {
        ...head,
        yearIconColor: String(t.headIconColor),
        monthIconColor: String(t.headIconColor),
        labelColor: String(t.headLabelColor),
        bottomLineColor: String(t.lineColor),
      },
      bodyStyle: {
        ...body,
        todayMarkColor: String(t.todayMarkColor),
        weekLabelColor: String(t.weekLabelColor),
        dateLabelColor: String(t.labelColor),
        otherDateLabelColor: String(t.dateOtherColor),
        monthLabelColor: String(t.monthLabelColor),
        yearLabelColor: String(t.yearLabelColor),
        labelColor: String(t.monthLabelColor),
      },
      bottomStyle: {
        ...bottom,
        topLineColor: String(t.lineColor),
        switchButtonProperties: {
          ...asRecord(bottom.switchButtonProperties),
          background: String(t.buttonBg),
          labelStyle: { ...asRecord(asRecord(bottom.switchButtonProperties).labelStyle), color: String(t.buttonLabelColor) },
        },
        okButtonProperties: {
          ...asRecord(bottom.okButtonProperties),
          background: String(t.okButtonBg),
          labelStyle: { ...asRecord(asRecord(bottom.okButtonProperties).labelStyle), color: String(t.okButtonLabelColor) },
          borderStyle: { ...asRecord(asRecord(bottom.okButtonProperties).borderStyle), color: String(t.okBorderColor) },
          hoverStyle: {
            ...asRecord(asRecord(bottom.okButtonProperties).hoverStyle),
            borderColor: String(t.okBorderHoverColor),
            background: String(t.okButtonBg),
          },
        },
        clearButtonProperties: {
          ...asRecord(bottom.clearButtonProperties),
          background: String(t.buttonBg),
          labelStyle: { ...asRecord(asRecord(bottom.clearButtonProperties).labelStyle), color: String(t.buttonLabelColor) },
        },
      },
      optionStyle: {
        ...option,
        splitLineColor: String(t.lineColor),
      },
      hoverStyle: {
        ...hover,
        headIconColor: String(t.accent),
        headLabelColor: String(t.headLabelColor),
        dateCellBackground: String(t.hoverCellBackground),
        dateLabelColor: String(t.hoverLabelColor),
        monthCellBackground: String(t.hoverCellBackground),
        monthLabelColor: String(t.hoverLabelColor),
        yearCellBackground: String(t.hoverCellBackground),
        yearLabelColor: String(t.hoverLabelColor),
        cellBackground: String(t.hoverCellBackground),
        labelColor: String(t.hoverLabelColor),
      },
      selectStyle: {
        ...select,
        dateCellBackground: String(t.selectCellBackground),
        dateLabelColor: String(t.selectedLabelColor),
        rangeDateBackground: String(t.rangeCellBackground),
        rangeDateLabelColor: String(t.rangeLabelColor),
        inRangeDateBackground: String(t.rangeCellBackground),
        monthCellBackground: String(t.selectCellBackground),
        monthLabelColor: String(t.selectedLabelColor),
        yearCellBackground: String(t.selectCellBackground),
        yearLabelColor: String(t.selectedLabelColor),
        cellBackground: String(t.selectCellBackground),
        labelColor: String(t.selectedLabelColor),
      },
      disabledStyle: {
        ...disabled,
        cursor: 'not-allowed',
        dateLabelColor: String(t.disabledTextColor),
        monthLabelColor: String(t.disabledTextColor),
        yearLabelColor: String(t.disabledTextColor),
        labelColor: String(t.disabledTextColor),
      },
    },
  }
}

export interface DatePickerConfig {
  [key: string]: unknown
  dropdownTemplate: DatePickerTemplate
  format: string
  placeholder: string
  placeholderLabelColor: string
  background: string
  backgroundImage: string
  padding: DatePickerSpacing
  disabled: boolean
  readonly: boolean
  warning: boolean
  clearable: boolean
  instantChange: boolean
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

export function createDefaultDatePickerConfig(template: DatePickerTemplate = 'darkBlue'): DatePickerConfig {
  const base: DatePickerConfig = {
    dropdownTemplate: 'darkBlue',
    format: 'YYYY-MM-DD',
    placeholder: '',
    placeholderLabelColor: 'rgba(255,255,255,0.5)',
    background: 'linear-gradient(180deg, rgba(91,181,249,0.2) 0%, rgba(56,120,232,0.10) 100%)',
    backgroundImage: '',
    padding: [0, 0, 0, 8],
    disabled: false,
    readonly: false,
    warning: false,
    clearable: true,
    instantChange: true,
    labelStyle: {
      color: 'rgb(255,255,255)',
      font: '14px arial, sans-serif',
      align: 'left',
      textOverflow: 'clip',
    },
    borderStyle: {
      color: 'rgba(91,181,249,0.2)',
      width: 1,
      pattern: [],
      dashOffset: 0,
      cap: 'butt',
      join: 'round',
      cornerRadius: 3,
      simpleMode: false,
    },
    hoverStyle: {
      borderColor: 'rgba(91,181,249,0.6)',
      background: '',
      backgroundImage: '',
      cursor: 'text',
    },
    selectStyle: {
      borderColor: 'rgba(91,181,249,0.6)',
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
      borderColor: 'rgba(120,128,136,0.2)',
      background: 'linear-gradient(180deg, rgba(120,128,136,0.3) 0%, rgba(120,128,136,0.15) 100%)',
      backgroundImage: '',
      labelColor: 'rgba(120,128,136,0.6)',
      dropdownIconColor: 'rgba(145,175,255,0.30)',
      cursor: 'not-allowed',
    },
    dropdownIconStyle: {
      icon: BASE_DATE_PICKER_DROPDOWN_ICON_ICON,
      color: '#5bb5f9',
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
      rightGap: 6,
      cursor: 'pointer',
      showWhenHover: true,
    },
    transition: {
      enabled: true,
      duration: 500,
      frames: 0,
      easing: 'easeOut',
    },
    dropdownProperties: clone(DEFAULT_DATE_PICKER_DROPDOWN_PROPERTIES),
  }
  return template === 'darkBlue' ? base : mergeDatePickerTemplate(base, template)
}

function mergeConfigValues(base: DatePickerConfig, raw: Record<string, any>): DatePickerConfig {
  const rawDropdown = asRecord(raw.dropdownProperties)
  const rawBody = asRecord(rawDropdown.bodyStyle)
  const mergedBody: Record<string, any> = { ...asRecord(base.dropdownProperties.bodyStyle), ...rawBody }
  if (rawBody.labelColor !== undefined) {
    if (rawBody.dateLabelColor === undefined) mergedBody.dateLabelColor = rawBody.labelColor
    if (rawBody.monthLabelColor === undefined) mergedBody.monthLabelColor = rawBody.labelColor
    if (rawBody.yearLabelColor === undefined) mergedBody.yearLabelColor = rawBody.labelColor
  }
  if (rawBody.labelFont !== undefined) {
    if (rawBody.dateLabelFont === undefined) mergedBody.dateLabelFont = rawBody.labelFont
    if (rawBody.monthLabelFont === undefined) mergedBody.monthLabelFont = rawBody.labelFont
    if (rawBody.yearLabelFont === undefined) mergedBody.yearLabelFont = rawBody.labelFont
  }
  if (rawBody.cellCornerRadius !== undefined) {
    if (rawBody.dateCellCornerRadius === undefined) mergedBody.dateCellCornerRadius = rawBody.cellCornerRadius
    if (rawBody.monthCellCornerRadius === undefined) mergedBody.monthCellCornerRadius = rawBody.cellCornerRadius
    if (rawBody.yearCellCornerRadius === undefined) mergedBody.yearCellCornerRadius = rawBody.cellCornerRadius
  }
  if (rawBody.cellExtend !== undefined) {
    if (rawBody.monthCellExtend === undefined) mergedBody.monthCellExtend = rawBody.cellExtend
    if (rawBody.yearCellExtend === undefined) mergedBody.yearCellExtend = rawBody.cellExtend
  }
  if (rawBody.borderWidth !== undefined) {
    if (rawBody.dateBorderWidth === undefined) mergedBody.dateBorderWidth = rawBody.borderWidth
    if (rawBody.monthBorderWidth === undefined) mergedBody.monthBorderWidth = rawBody.borderWidth
    if (rawBody.yearBorderWidth === undefined) mergedBody.yearBorderWidth = rawBody.borderWidth
  }
  const rawHover = asRecord(raw.hoverStyle)
  const mergedHover: Record<string, any> = { ...asRecord(base.hoverStyle), ...rawHover }
  if (rawHover.labelColor !== undefined) {
    if (rawHover.dateLabelColor === undefined) mergedHover.dateLabelColor = rawHover.labelColor
    if (rawHover.monthLabelColor === undefined) mergedHover.monthLabelColor = rawHover.labelColor
    if (rawHover.yearLabelColor === undefined) mergedHover.yearLabelColor = rawHover.labelColor
  }
  if (rawHover.labelFont !== undefined) {
    if (rawHover.dateLabelFont === undefined) mergedHover.dateLabelFont = rawHover.labelFont
    if (rawHover.monthLabelFont === undefined) mergedHover.monthLabelFont = rawHover.labelFont
    if (rawHover.yearLabelFont === undefined) mergedHover.yearLabelFont = rawHover.labelFont
  }
  if (rawHover.borderWidth !== undefined) {
    if (rawHover.dateBorderWidth === undefined) mergedHover.dateBorderWidth = rawHover.borderWidth
    if (rawHover.monthBorderWidth === undefined) mergedHover.monthBorderWidth = rawHover.borderWidth
    if (rawHover.yearBorderWidth === undefined) mergedHover.yearBorderWidth = rawHover.borderWidth
  }
  const rawSelect = asRecord(raw.selectStyle)
  const mergedSelect: Record<string, any> = { ...asRecord(base.selectStyle), ...rawSelect }
  if (rawSelect.labelColor !== undefined) {
    if (rawSelect.dateLabelColor === undefined) mergedSelect.dateLabelColor = rawSelect.labelColor
    if (rawSelect.monthLabelColor === undefined) mergedSelect.monthLabelColor = rawSelect.labelColor
    if (rawSelect.yearLabelColor === undefined) mergedSelect.yearLabelColor = rawSelect.labelColor
  }
  if (rawSelect.labelFont !== undefined) {
    if (rawSelect.dateLabelFont === undefined) mergedSelect.dateLabelFont = rawSelect.labelFont
    if (rawSelect.monthLabelFont === undefined) mergedSelect.monthLabelFont = rawSelect.labelFont
    if (rawSelect.yearLabelFont === undefined) mergedSelect.yearLabelFont = rawSelect.labelFont
  }
  if (rawSelect.borderWidth !== undefined) {
    if (rawSelect.dateBorderWidth === undefined) mergedSelect.dateBorderWidth = rawSelect.borderWidth
    if (rawSelect.monthBorderWidth === undefined) mergedSelect.monthBorderWidth = rawSelect.borderWidth
    if (rawSelect.yearBorderWidth === undefined) mergedSelect.yearBorderWidth = rawSelect.borderWidth
  }
  const rawDisabled = asRecord(raw.disabledStyle)
  const mergedDisabled: Record<string, any> = { ...asRecord(base.disabledStyle), ...rawDisabled }
  if (rawDisabled.labelColor !== undefined) {
    if (rawDisabled.dateLabelColor === undefined) mergedDisabled.dateLabelColor = rawDisabled.labelColor
    if (rawDisabled.monthLabelColor === undefined) mergedDisabled.monthLabelColor = rawDisabled.labelColor
    if (rawDisabled.yearLabelColor === undefined) mergedDisabled.yearLabelColor = rawDisabled.labelColor
  }
  if (rawDisabled.labelFont !== undefined) {
    if (rawDisabled.dateLabelFont === undefined) mergedDisabled.dateLabelFont = rawDisabled.labelFont
    if (rawDisabled.monthLabelFont === undefined) mergedDisabled.monthLabelFont = rawDisabled.labelFont
    if (rawDisabled.yearLabelFont === undefined) mergedDisabled.yearLabelFont = rawDisabled.labelFont
  }
  const out: DatePickerConfig = {
    ...base,
    dropdownTemplate: ['darkBlue', 'darkGreen', 'lightBlue', 'lightGreen'].includes(String(raw.dropdownTemplate))
      ? (String(raw.dropdownTemplate) as DatePickerTemplate)
      : base.dropdownTemplate,
    format: str(raw.format, base.format),
    placeholder: str(raw.placeholder, base.placeholder),
    placeholderLabelColor: str(raw.placeholderLabelColor, base.placeholderLabelColor),
    background: str(raw.background, base.background),
    backgroundImage: str(raw.backgroundImage, base.backgroundImage),
    padding: normalizeDatePickerPadding(raw.padding, base.padding),
    disabled: bool(raw.disabled, base.disabled),
    readonly: bool(raw.readonly, base.readonly),
    warning: bool(raw.warning, base.warning),
    clearable: bool(raw.clearable, base.clearable),
    instantChange: bool(raw.instantChange, base.instantChange),
    labelStyle: { ...base.labelStyle, ...asRecord(raw.labelStyle) },
    borderStyle: { ...base.borderStyle, ...asRecord(raw.borderStyle) },
    hoverStyle: mergedHover,
    selectStyle: mergedSelect,
    warnStyle: { ...base.warnStyle, ...asRecord(raw.warnStyle) },
    disabledStyle: mergedDisabled,
    dropdownIconStyle: { ...base.dropdownIconStyle, ...asRecord(raw.dropdownIconStyle) },
    clearButtonStyle: { ...base.clearButtonStyle, ...asRecord(raw.clearButtonStyle) },
    transition: { ...base.transition, ...asRecord(raw.transition) },
    dropdownProperties: {
      ...base.dropdownProperties,
      ...asRecord(raw.dropdownProperties),
      headStyle: { ...asRecord(base.dropdownProperties.headStyle), ...asRecord(asRecord(raw.dropdownProperties).headStyle) },
      bodyStyle: mergedBody,
      bottomStyle: { ...asRecord(base.dropdownProperties.bottomStyle), ...asRecord(asRecord(raw.dropdownProperties).bottomStyle) },
      timeStyle: { ...asRecord(base.dropdownProperties.timeStyle), ...asRecord(asRecord(raw.dropdownProperties).timeStyle) },
      optionStyle: { ...asRecord(base.dropdownProperties.optionStyle), ...asRecord(rawDropdown.optionStyle) },
      hoverStyle: { ...asRecord(base.dropdownProperties.hoverStyle), ...asRecord(rawDropdown.hoverStyle) },
      selectStyle: { ...asRecord(base.dropdownProperties.selectStyle), ...asRecord(rawDropdown.selectStyle) },
      disabledStyle: { ...asRecord(base.dropdownProperties.disabledStyle), ...asRecord(rawDropdown.disabledStyle) },
      locales: { ...asRecord(base.dropdownProperties.locales), ...asRecord(asRecord(raw.dropdownProperties).locales) },
    },
  }
  return out
}

export function resolveDatePickerConfig(widgetConfig: Record<string, any> | undefined): DatePickerConfig {
  const wc = asRecord(widgetConfig)
  const raw = asRecord(wc.datePickerConfig)
  const template = ['darkBlue', 'darkGreen', 'lightBlue', 'lightGreen'].includes(String(wc.dropdownTemplate ?? raw.dropdownTemplate))
    ? (String(wc.dropdownTemplate ?? raw.dropdownTemplate) as DatePickerTemplate)
    : 'darkBlue'
  const base = createDefaultDatePickerConfig(template)
  const legacy: Record<string, any> = {
    ...raw,
    format: raw.format ?? wc.dateFormat,
    placeholder: raw.placeholder ?? wc.placeholder,
    placeholderLabelColor: raw.placeholderLabelColor ?? wc.placeholderColor,
    backgroundImage: raw.backgroundImage ?? wc.imageUrl,
    readonly: raw.readonly ?? wc.readonly,
    warning: raw.warning ?? wc.warning,
    clearable: raw.clearable ?? wc.clearable,
    instantChange: raw.instantChange ?? wc.instantChange,
    disabled: raw.disabled ?? wc.disabled,
  }
  if (!raw.dropdownProperties && wc.pickerType) {
    legacy.dropdownProperties = { pickerType: wc.pickerType }
  }
  const resolved = mergeConfigValues(base, legacy)
  if (resolved.dropdownTemplate !== template) resolved.dropdownTemplate = template
  return resolved
}

export function applyDatePickerTemplate(config: DatePickerConfig, template: DatePickerTemplate): DatePickerConfig {
  const fresh = createDefaultDatePickerConfig(template)
  const dd = config.dropdownProperties
  return mergeConfigValues(fresh, {
    ...config,
    dropdownTemplate: template,
    // Keep non-theme functional settings and panel settings, reset theme-dependent styles from CDP theme.
    placeholderLabelColor: fresh.placeholderLabelColor,
    background: fresh.background,
    labelStyle: fresh.labelStyle,
    borderStyle: fresh.borderStyle,
    hoverStyle: fresh.hoverStyle,
    selectStyle: fresh.selectStyle,
    disabledStyle: fresh.disabledStyle,
    dropdownIconStyle: fresh.dropdownIconStyle,
    dropdownProperties: {
      ...dd,
      'box.background': fresh.dropdownProperties['box.background'],
      'box.borderColor': fresh.dropdownProperties['box.borderColor'],
      'box.shadowColor': fresh.dropdownProperties['box.shadowColor'],
      pickerBackground: fresh.dropdownProperties.pickerBackground,
      headStyle: { ...asRecord(dd.headStyle), ...fresh.dropdownProperties.headStyle },
      bodyStyle: { ...asRecord(dd.bodyStyle), ...fresh.dropdownProperties.bodyStyle },
      bottomStyle: { ...asRecord(dd.bottomStyle), ...fresh.dropdownProperties.bottomStyle },
      optionStyle: { ...asRecord(dd.optionStyle), splitLineColor: asRecord(fresh.dropdownProperties.optionStyle).splitLineColor },
      hoverStyle: fresh.dropdownProperties.hoverStyle,
      selectStyle: fresh.dropdownProperties.selectStyle,
      disabledStyle: fresh.dropdownProperties.disabledStyle,
    },
  })
}

export function datePickerPadding(value: unknown, fallback: DatePickerSpacing = [0, 0, 0, 8]): DatePickerSpacing {
  return normalizeDatePickerPadding(value, fallback)
}

export function parseDatePickerFont(font: unknown, fallbackSize = 14): {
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

export function datePickerFontStyle(font: ReturnType<typeof parseDatePickerFont>): string {
  const parts = [font.fontStyle === 'italic' ? 'italic' : '', font.fontWeight === 'bold' ? 'bold' : ''].filter(Boolean)
  return parts.join(' ') || 'normal'
}

export function parseDatePickerDate(text: string | undefined, fallback?: Date): Date | null {
  const raw = (text ?? '').trim()
  if (!raw) return fallback ? new Date(fallback) : null
  const m = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T](\d{1,2})(?::(\d{1,2}))?(?::(\d{1,2}))?)?/.exec(raw)
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4] ?? 0), Number(m[5] ?? 0), Number(m[6] ?? 0))
  const hm = /^(\d{1,2}):(\d{1,2})(?::(\d{1,2}))?/.exec(raw)
  if (hm) {
    const now = new Date()
    now.setHours(Number(hm[1]), Number(hm[2]), Number(hm[3] ?? 0), 0)
    return now
  }
  const d = new Date(raw)
  return Number.isNaN(d.getTime()) ? (fallback ? new Date(fallback) : null) : d
}

export function formatDatePickerDate(date: Date, format: string): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const fullYear = String(date.getFullYear())
  const month = date.getMonth() + 1
  const day = date.getDate()
  const hours = date.getHours()
  const minutes = date.getMinutes()
  const seconds = date.getSeconds()
  const dayOfYear = Math.floor((date.getTime() - new Date(date.getFullYear(), 0, 0).getTime()) / 86400000)
  const start = new Date(date.getFullYear(), 0, 1)
  const week = Math.min(53, Math.ceil((((date.getTime() - start.getTime()) / 86400000) + start.getDay() + 1) / 7))
  const quarter = Math.floor(month / 3) + 1
  const halfKey = month <= 6 ? 0 : 1
  const tokens: Array<[RegExp, string]> = [
    [/YYYY/g, fullYear],
    [/YY/g, fullYear.slice(-2)],
    [/MM/g, pad(month)],
    [/\bM\b/g, String(month)],
    [/DD/g, pad(day)],
    [/\bD\b/g, String(day)],
    [/HH/g, pad(hours)],
    [/\bH\b/g, String(hours)],
    [/mm/g, pad(minutes)],
    [/\bm\b/g, String(minutes)],
    [/ss/g, pad(seconds)],
    [/\bs\b/g, String(seconds)],
    [/SS/g, pad(date.getMilliseconds())],
    [/\bs\b/g, String(seconds)],
    [/\bd\b/g, String(dayOfYear)],
    [/\bW\b/g, String(week)],
    [/\bQ\b/g, String(quarter)],
    [/\bH2\b/g, halfKey === 0 ? '上半年' : '下半年'],
  ]
  let out = format || 'YYYY-MM-DD'
  for (const [re, value] of tokens) out = out.replace(re, value)
  return out
}

export function formatDatePickerValueByType(dates: Date[], type: DatePickerType, format: string, separator = ' ~ '): string {
  const fmt = format || defaultFmtForType(type)
  if (type === 'dateRange' || type === 'datetimeRange' || type === 'timeRange' || type === 'yearRange') {
    if (dates.length === 0) return ''
    if (dates.length === 1) return formatDatePickerDate(dates[0]!, fmt)
    return `${formatDatePickerDate(dates[0]!, fmt)}${separator}${formatDatePickerDate(dates[1]!, fmt)}`
  }
  if (type === 'time') {
    return dates[0] ? formatDatePickerDate(dates[0], fmt || 'HH:mm:ss') : ''
  }
  return dates[0] ? formatDatePickerDate(dates[0], fmt) : ''
}

export function defaultFmtForType(type: DatePickerType): string {
  switch (type) {
    case 'datetime':
    case 'datetimeRange':
      return 'YYYY-MM-DD HH:mm:ss'
    case 'time':
    case 'timeRange':
      return 'HH:mm:ss'
    case 'year':
    case 'yearRange':
      return 'YYYY 年'
    case 'month':
    case 'yearMonth':
      return 'YYYY-MM'
    case 'week':
      return 'YYYY 年 第 W 周'
    case 'quarter':
      return 'YYYY 年 Q 季度'
    case 'halfYear':
      return 'YYYY 年 H2'
    default:
      return 'YYYY-MM-DD'
  }
}

export function splitDatePickerRange(text: string | undefined, separator = ' ~ '): string[] {
  const raw = (text ?? '').trim()
  if (!raw) return []
  const bySep = raw.split(separator)
  if (bySep.length > 1) return bySep.map((v) => v.trim()).filter(Boolean)
  const byAlt = raw.split(/\s+~\s+|\s+-\s+/)
  return byAlt.map((v) => v.trim()).filter(Boolean)
}

export function ensureDatePickerConfig(node: Node2D, config: DatePickerConfig): Node2D {
  const wc = asRecord(node.widgetConfig)
  return {
    ...node,
    widgetConfig: {
      ...wc,
      dropdownTemplate: config.dropdownTemplate,
      datePickerConfig: clone(config),
    } as unknown as Node2D['widgetConfig'],
  }
}
