import {
  DEFAULT_SELECT_DROPDOWN_PROPERTIES,
  parseSelectFont,
  resolveSelectConfig,
} from './selectStyle'

export type DropdownRecord = Record<string, any>

export type DropdownResolvedRow = {
  option: DropdownRecord
  index: number
  data: DropdownRecord
  info: DropdownRecord
  visible: boolean
  disabled: boolean
  selectable: boolean
  rowHeight: number
  background?: string
  labelColor?: string
  badges: Array<Record<string, any> | string>
}

function isRecord(value: unknown): value is DropdownRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

export function normalizeDropdownSpacing(value: unknown, fallback: [number, number, number, number] = [0, 20, 0, 20]): [number, number, number, number] {
  if (Array.isArray(value) && value.length > 0) {
    const n = value.map((v) => Number(v) || 0)
    return [n[0] ?? 0, n[1] ?? 0, n[2] ?? 0, n[3] ?? 0]
  }
  if (typeof value === 'number' && Number.isFinite(value)) return [value, value, value, value]
  return fallback
}

export function resolveDropdownProperties(raw: unknown, defaults?: DropdownRecord): DropdownRecord {
  const base = { ...DEFAULT_SELECT_DROPDOWN_PROPERTIES, ...(defaults ?? {}), ...(isRecord(raw) ? raw : {}) }
  return resolveSelectConfig({ selectConfig: { dropdownProperties: base } }).dropdownProperties as DropdownRecord
}

export function callDropdownFunction(
  code: unknown,
  argNames: string[],
  values: unknown[],
  tag = 'dropdown',
): any {
  const trimmed = typeof code === 'string' ? code.trim() : ''
  if (!trimmed) return undefined
  try {
    let fn: Function | null = null
    try {
      const expr = new Function(`return (${trimmed})`)()
      if (typeof expr === 'function') fn = expr
    } catch {
      // use body form below
    }
    if (!fn) fn = new Function(...argNames, trimmed)
    return fn(...values)
  } catch (error) {
    console.warn(`[${tag}] function failed:`, error)
    return undefined
  }
}

export function createDropdownDrawContext(): DropdownRecord {
  const target: DropdownRecord = {}
  return new Proxy(target, {
    get: (obj, key) => {
      if (key in obj) return obj[key as string]
      if (typeof key === 'symbol') return undefined
      return () => undefined
    },
    set: (obj, key, value) => {
      obj[key as string] = value
      return true
    },
  })
}

function createOptionData(option: DropdownRecord, index: number): DropdownRecord {
  const label = String(option.label ?? option.value ?? '')
  const value = String(option.value ?? option.label ?? '')
  return {
    ...option,
    id: option.id ?? value,
    _index: index,
    getDisplayName: () => label,
    getName: () => value,
    getTag: () => option.tag ?? value,
    s: (key: string) => option[key],
    a: (key?: string) => (key === undefined ? option : option[key]),
  }
}

export function getDropdownOptionData(option: DropdownRecord, index = 0): DropdownRecord {
  return createOptionData(option, index)
}

function resolveEasing(easing: string): string {
  const map: Record<string, string> = {
    '': 'linear',
    easeIn: 'ease-in',
    easeOut: 'ease-out',
    easeBoth: 'ease-in-out',
    easeInStrong: 'cubic-bezier(0.55, 0.085, 0.68, 0.53)',
    easeOutStrong: 'cubic-bezier(0.25, 0.46, 0.45, 0.94)',
    easeBothStrong: 'cubic-bezier(0.455, 0.03, 0.515, 0.955)',
    elasticIn: 'ease-in',
    elasticOut: 'ease-out',
    elasticBoth: 'ease-in-out',
    backIn: 'cubic-bezier(0.6, -0.28, 0.735, 0.045)',
    backOut: 'cubic-bezier(0.175, 0.885, 0.32, 1.275)',
    backBoth: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
    bounceIn: 'ease-in',
    bounceOut: 'ease-out',
    bounceBoth: 'ease-in-out',
  }
  return map[easing] ?? 'ease-out'
}

export function resolveDropdownTransitionCss(transition: unknown, scale = 1): string | undefined {
  if (!isRecord(transition) || transition.enabled !== true) return undefined
  const durationValue = Number(transition.duration)
  const framesValue = Number(transition.frames)
  const duration = Number.isFinite(durationValue) ? Math.max(0, durationValue) : 500
  const frames = Number.isFinite(framesValue) ? Math.max(0, Math.round(framesValue)) : 0
  const ms = Math.round((frames > 0 ? frames * 16 : duration) * (scale || 1))
  const easing = resolveEasing(typeof transition.easing === 'string' ? transition.easing : 'easeOut')
  return ['background-color', 'border-color', 'color', 'box-shadow', 'opacity', 'transform']
    .map((property) => `${property} ${ms}ms ${easing}`)
    .join(', ')
}

export function resolveDropdownRows({
  options,
  dd,
  view,
  selectedValue,
  isSelected,
  tag = 'dropdown',
}: {
  options: DropdownRecord[]
  dd: DropdownRecord
  view: DropdownRecord
  selectedValue?: string
  isSelected?: (option: DropdownRecord) => boolean
  tag?: string
}): DropdownResolvedRow[] {
  const baseRowHeight = Math.max(12, Number(dd.rowHeight) || 36)
  const items = options.map((option, index) => ({
    option,
    data: createOptionData(option, index),
    originalIndex: index,
  }))
  const sortCode = typeof dd.sortFunc === 'string' ? dd.sortFunc.trim() : ''
  if (sortCode) {
    items.sort((a, b) => {
      const res = callDropdownFunction(sortCode, ['data1', 'data2'], [a.data, b.data], tag)
      const n = Number(res)
      return Number.isFinite(n) && n !== 0 ? n : a.originalIndex - b.originalIndex
    })
  }

  return items.map(({ option, data }, displayIndex) => {
    const selected = isSelected
      ? Boolean(isSelected(option))
      : selectedValue !== undefined &&
        (String(option.value ?? option.label ?? '') === selectedValue || String(option.label ?? option.value ?? '') === selectedValue)
    const info: DropdownRecord = {
      rowData: data,
      data,
      index: displayIndex,
      label: String(option.label ?? option.value ?? ''),
      value: String(option.value ?? option.label ?? ''),
      selected,
    }
    const visibleResult = callDropdownFunction(dd.isVisible, ['info', 'data', 'view'], [info, data, view], tag)
    const visible = option.visible !== false && (visibleResult === undefined || visibleResult === null ? true : Boolean(visibleResult))
    const disabledResult = callDropdownFunction(dd.isDisabled, ['info', 'data', 'view'], [info, data, view], tag)
    const disabled = disabledResult === undefined || disabledResult === null ? Boolean(option.disabled) : Boolean(disabledResult)
    const selectableResult = callDropdownFunction(dd.isSelectable, ['info', 'data', 'view'], [info, data, view], tag)
    const selectable = selectableResult === undefined || selectableResult === null ? true : Boolean(selectableResult)
    const heightResult = callDropdownFunction(dd.getRowHeight, ['info', 'data', 'view'], [info, data, view], tag)
    const heightNumber = Number(heightResult)
    const rowHeight = Number.isFinite(heightNumber) && heightNumber > 0 ? heightNumber : baseRowHeight
    const bgResult = callDropdownFunction(
      dd.drawRowBackground,
      ['g', 'info', 'data', 'view'],
      [createDropdownDrawContext(), info, data, view],
      tag,
    )
    const drawResult = callDropdownFunction(
      dd.drawRow,
      ['g', 'info', 'data', 'view'],
      [createDropdownDrawContext(), info, data, view],
      tag,
    )
    let background: string | undefined
    if (typeof bgResult === 'string' && bgResult.trim()) background = bgResult
    else if (isRecord(bgResult) && typeof bgResult.background === 'string') background = bgResult.background
    let labelColor: string | undefined
    if (typeof drawResult === 'string' && drawResult.trim()) labelColor = drawResult
    else if (isRecord(drawResult) && typeof drawResult.color === 'string') labelColor = drawResult.color
    let badges: Array<Record<string, any> | string> = Array.isArray(option.badges)
      ? option.badges
      : option.badge !== undefined
        ? [option.badge]
        : []
    const badgeStyle = isRecord(dd.badgeStyle) ? dd.badgeStyle : {}
    if (typeof badgeStyle.getBadges === 'string' && badgeStyle.getBadges.trim()) {
      const result = callDropdownFunction(badgeStyle.getBadges, ['info', 'data', 'view'], [info, data, view], tag)
      if (Array.isArray(result)) badges = result
      else if (typeof result === 'string' && result.trim()) badges = [result]
    }
    return {
      option,
      index: displayIndex,
      data,
      info,
      visible,
      disabled,
      selectable,
      rowHeight,
      background,
      labelColor,
      badges,
    }
  })
}

export function emitDropdownEvent(
  dd: DropdownRecord,
  event: DropdownRecord,
  data: DropdownRecord,
  view: DropdownRecord,
  tag = 'dropdown',
): void {
  const code = typeof dd.handleEvent === 'string' ? dd.handleEvent.trim() : ''
  if (!code) return
  callDropdownFunction(code, ['event', 'data', 'view'], [event, data, view], tag)
}

export function getDropdownOptionFont(font: unknown, fallbackSize = 14) {
  return parseSelectFont(typeof font === 'string' ? font : undefined, fallbackSize)
}
