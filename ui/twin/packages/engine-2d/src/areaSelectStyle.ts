import type { Node2D } from '@twin-studio/schema'

import { cssTransitionEasing } from './searchBoxStyle'

export interface AreaOption {
  label: string
  value: string
  icon?: string
}

export const DEFAULT_AREA_CLEAR_ICON =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Cpath d='M4 4l8 8M12 4l-8 8' stroke='%2363a4ff' stroke-width='1.6' stroke-linecap='round'/%3E%3C/svg%3E"

export function normalizeAreaOptions(raw: unknown): AreaOption[] {
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if ((trimmed.startsWith('[') && trimmed.endsWith(']')) || (trimmed.startsWith('{') && trimmed.endsWith('}'))) {
      try {
        const parsed = JSON.parse(trimmed) as unknown
        const list = Array.isArray(parsed)
          ? parsed
          : parsed && typeof parsed === 'object'
            ? ((parsed as { options?: unknown; dropdownData?: unknown }).options ??
              (parsed as { dropdownData?: unknown }).dropdownData)
            : undefined
        if (Array.isArray(list)) return normalizeAreaOptions(list)
      } catch {
        return []
      }
    }
    return []
  }
  if (!Array.isArray(raw)) return []
  const out: AreaOption[] = []
  const seen = new Set<string>()
  for (const item of raw) {
    if (typeof item === 'string') {
      const text = item.trim()
      if (!text) continue
      const opt = { label: text, value: text }
      if (seen.has(opt.value)) continue
      seen.add(opt.value)
      out.push(opt)
      continue
    }
    if (item && typeof item === 'object') {
      const rec = item as Record<string, unknown>
      const labelRaw = rec.label ?? rec.name ?? rec.title
      const valueRaw = rec.value ?? rec.id ?? labelRaw
      const label = labelRaw === undefined || labelRaw === null ? '' : String(labelRaw).trim()
      const value = valueRaw === undefined || valueRaw === null ? '' : String(valueRaw).trim()
      if (!label && !value) continue
      const opt: AreaOption = { label: label || value, value: value || label }
      if (typeof rec.icon === 'string' && rec.icon.trim()) opt.icon = rec.icon.trim()
      if (seen.has(opt.value)) continue
      seen.add(opt.value)
      out.push(opt)
    }
  }
  return out
}

export function mergeAreaBindingOptions(rawOptions: unknown, staticOptions: AreaOption[] = []): AreaOption[] {
  let rawList = rawOptions
  if (typeof rawList === 'string') {
    const trimmed = rawList.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try { rawList = JSON.parse(trimmed) as unknown } catch { rawList = rawOptions }
    }
  }
  if (rawList && typeof rawList === 'object' && !Array.isArray(rawList)) {
    const obj = rawList as Record<string, unknown>
    rawList = obj.options ?? obj.dropdownData ?? obj.dataModel ?? obj.data ?? obj.items
  }
  if (!Array.isArray(rawList)) return []
  const existing = Array.isArray(staticOptions) ? staticOptions : []
  const used = new Set<number>()
  let fallbackCursor = 0
  const findStatic = (entry: unknown, normalized: AreaOption): number => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry as Record<string, unknown> : null
    const candidates = rec
      ? [rec.value, rec.id, rec.label, rec.name, rec.title].filter((v) => v !== undefined && v !== null && String(v) !== '').map(String)
      : [normalized.value, normalized.label]
    for (const candidate of candidates) {
      const found = existing.findIndex((item, idx) => !used.has(idx) && (item.value === candidate || item.label === candidate))
      if (found >= 0) return found
    }
    for (let idx = fallbackCursor; idx < existing.length; idx += 1) {
      if (!used.has(idx)) {
        fallbackCursor = idx + 1
        return idx
      }
    }
    return -1
  }
  let staticCursor = 0
  return (rawList as unknown[]).map((entry) => {
    const normalized = normalizeAreaOptions([entry])[0]
    if (!normalized) return null
    let matchIndex = findStatic(entry, normalized)
    if (matchIndex < 0 && staticCursor < existing.length && !used.has(staticCursor)) matchIndex = staticCursor
    const matched = matchIndex >= 0 ? existing[matchIndex] : undefined
    if (matchIndex >= 0) used.add(matchIndex)
    staticCursor += 1
    const out: AreaOption = matched ? { ...matched } : { label: normalized.label, value: normalized.value }
    out.label = normalized.label
    out.value = normalized.value
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry as Record<string, unknown> : null
    if (rec && rec.icon !== undefined) {
      const icon = rec.icon === null ? '' : String(rec.icon).trim()
      if (icon) out.icon = icon
      else delete out.icon
    } else if (!matched) {
      delete out.icon
    }
    return out
  }).filter((entry): entry is AreaOption => Boolean(entry))
}

export function getAreaOptions(node: Node2D): AreaOption[] {
  const fromDropdown = normalizeAreaOptions(node.dropdownData)
  if (fromDropdown.length > 0) return fromDropdown
  const fromOptions = normalizeAreaOptions(node.options)
  if (fromOptions.length > 0) return fromOptions
  return [
    { label: '全部园区', value: '全部园区' },
    { label: 'A栋厂房', value: 'A栋厂房' },
    { label: 'B栋机房', value: 'B栋机房' },
  ]
}

export function getSelectedAreaValue(node: Node2D, options: AreaOption[]): string {
  if (node.selectedOption !== undefined) return node.selectedOption
  if (node.text && options.some((o) => o.value === node.text || o.label === node.text)) {
    return options.find((o) => o.value === node.text || o.label === node.text)?.value ?? node.text
  }
  return options[0]?.value ?? ''
}

export function getSelectedAreaOption(node: Node2D, options: AreaOption[]): AreaOption | undefined {
  const value = getSelectedAreaValue(node, options)
  return options.find((o) => o.value === value)
}

export function formatAreaValue(node: Node2D, raw: string): string {
  if (!raw) return raw
  const wc = node.widgetConfig ?? {}
  let out: unknown = raw
  const code = (wc.areaGetFormatterCode ?? '').trim()
  if (code) {
    try {
      const fn = /^function\b/.test(code) || /=>/.test(code)
        ? (new Function('value', 'info', `return (${code})(value, info)`) as (v: string, info: unknown) => unknown)
        : (new Function('value', 'info', code) as (v: string, info: unknown) => unknown)
      const next = fn(raw, { node, value: node.selectedOption ?? '', options: getAreaOptions(node) })
      if (next !== undefined && next !== null) out = next
    } catch {
      out = raw
    }
  }
  const formatter = wc.areaFormatter ?? ''
  if (formatter) {
    const text = String(out)
    out = formatter.replace(/\{a\}/g, text).replace(/\{value\}/g, text).replace(/\{label\}/g, raw)
  }
  return out === undefined || out === null ? '' : String(out)
}

export interface AreaSelectVisual {
  paddingTop: number
  paddingRight: number
  paddingBottom: number
  paddingLeft: number
  background: string
  backgroundImage: string
  borderColor: string
  borderWidth: number
  cornerRadius: number
  borderDash: number[] | undefined
  borderDashOffset: number
  borderCap: 'butt' | 'round' | 'square'
  borderJoin: 'miter' | 'round' | 'bevel'
  borderSimpleMode: boolean
  textColor: string
  placeholderColor: string
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
  textAlign: 'left' | 'center' | 'right'
  textOverflow: 'clip' | 'ellipsis'
  textShadowColor: string
  textShadowBlur: number
  textShadowOffsetX: number
  textShadowOffsetY: number
  value: string
  displayText: string
  placeholder: string
  showPlaceholder: boolean
  prefixText: string
  prefixFontFamily: string
  prefixFontSize: number
  prefixFontWeight: 'normal' | 'bold'
  prefixFontStyle: 'normal' | 'italic'
  prefixColor: string
  prefixTextLeftGap: number
  prefixTextRightGap: number
  prefixTextBgColor: string
  prefixIcon: string
  prefixIconWidth: number
  prefixIconHeight: number
  prefixIconLeftGap: number
  prefixIconRightGap: number
  prefixGap: number
  selectedIcon: string
  selectedIconWidth: number
  selectedIconHeight: number
  selectedIconOffsetX: number
  selectedIconOffsetY: number
  iconLabelGap: number
  dropdownIcon: string
  dropdownIconColor: string
  dropdownIconWidth: number
  dropdownIconHeight: number
  dropdownIconRightGap: number
  dropdownIconCursor: string
  clearable: boolean
  clearIcon: string
  clearColor: string
  clearWidth: number
  clearHeight: number
  clearRightGap: number
  clearCursor: string
  clearShowWhenHover: boolean
  transitionEnabled: boolean
  transitionDuration: number
  transitionFrames: number
  transitionEasing: string
  cursor: string
  disabled: boolean
  warning: boolean
  readonly: boolean
  selectable: boolean
  searchable: boolean
  invalidValueVisible: boolean
  focused: boolean
  hovered: boolean
  dropdownBgColor: string
  dropdownBorderColor: string
  dropdownBorderWidth: number
  dropdownCornerRadius: number
  dropdownShadowColor: string
  dropdownShadowBlur: number
  dropdownShadowOffsetX: number
  dropdownShadowOffsetY: number
  dropdownRowHeight: number
  dropdownRowPaddingLeft: number
  dropdownRowPaddingRight: number
  dropdownTextColor: string
  dropdownFontFamily: string
  dropdownFontSize: number
  dropdownTextBold: boolean
  dropdownTextItalic: boolean
  dropdownHoverBgColor: string
  dropdownHoverTextColor: string
  dropdownSelectBgColor: string
  dropdownSelectTextColor: string
  dropdownDisabledTextColor: string
  dropdownIconSize: number
  dropdownEmptyText: string
  dropdownSearchPlaceholder: string
  popoverTrigger: '' | 'hover' | 'focus' | 'click'
  popoverPlacement: string
  popoverImage: string
  popoverDistance: number
  popoverWidth: number
  popoverHeight: number
  popoverHideLater: boolean
}

function parseDashPattern(raw: string | undefined): number[] | undefined {
  if (!raw) return undefined
  const nums = raw
    .split(/[,\s]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n) && n >= 0)
  return nums.length > 0 ? nums : undefined
}

export function resolveAreaSelectVisual(
  node: Node2D,
  options: AreaOption[],
  state: { hovered?: boolean; focused?: boolean; open?: boolean } = {},
): AreaSelectVisual {
  const wc = node.widgetConfig ?? {}
  const disabled = Boolean(node.disabled)
  const readonly = Boolean(wc.readonly)
  const warning = Boolean(wc.warning) && !disabled
  const hovered = Boolean(state.hovered) && !disabled
  const focused = Boolean(state.focused) && !disabled
  const open = Boolean(state.open) && !disabled

  const baseBg = node.fill || '#ffffff'
  const baseBgImage = wc.searchBgImage ?? node.imageUrl ?? ''
  let background = baseBg
  let backgroundImage = baseBgImage
  if (disabled) {
    background = wc.disabledBgColor ?? '#ffffff'
    backgroundImage = wc.disabledBgImage ?? baseBgImage
  } else if (warning) {
    background = wc.warnBgColor ?? '#fef2f2'
    backgroundImage = wc.warnBgImage ?? baseBgImage
  } else if (focused) {
    background = wc.focusBgColor ?? baseBg
    backgroundImage = wc.focusBgImage ?? baseBgImage
  } else if (hovered) {
    background = wc.hoverBgColor ?? baseBg
    backgroundImage = wc.hoverBgImage ?? baseBgImage
  }

  const baseBorderColor = node.stroke || '#ffffff'
  let borderColor = baseBorderColor
  if (disabled) borderColor = wc.disabledBorderColor ?? '#ffffff'
  else if (warning) borderColor = wc.warnBorderColor ?? '#ffffff'
  else if (focused) borderColor = wc.focusBorderColor ?? baseBorderColor
  else if (hovered) borderColor = wc.hoverBorderColor ?? baseBorderColor

  const baseTextColor = node.textColor || '#606266'
  let textColor = baseTextColor
  if (disabled) textColor = wc.disabledTextColor ?? '#94a3b8'
  else if (focused) textColor = wc.focusTextColor ?? baseTextColor
  else if (warning) textColor = wc.warnTextColor ?? baseTextColor
  const placeholderColor = disabled ? (wc.disabledTextColor ?? '#94a3b8') : (wc.placeholderColor ?? '#a8abb2')

  const selectedValue = getSelectedAreaValue(node, options)
  const selectedOption = options.find((o) => o.value === selectedValue)
  const showInvalidValue = !selectedOption && selectedValue !== '' && wc.invalidValueVisible === true
  const rawDisplay = selectedOption ? selectedOption.label : showInvalidValue ? selectedValue : ''
  const displayText = formatAreaValue(node, rawDisplay)
  const showPlaceholder = selectedValue === '' || (!selectedOption && !showInvalidValue)

  const paddingTop = Math.max(0, wc.areaPaddingTop ?? wc.inputPadding ?? 0)
  const paddingRight = Math.max(0, wc.areaPaddingRight ?? wc.inputPadding ?? 0)
  const paddingBottom = Math.max(0, wc.areaPaddingBottom ?? wc.inputPadding ?? 0)
  const paddingLeft = Math.max(0, wc.areaPaddingLeft ?? wc.inputPadding ?? 10)

  const borderType = wc.borderType ?? 'solid'
  const borderDash =
    parseDashPattern(wc.areaBorderPattern) ??
    (borderType === 'dashed' ? [6, 4] : borderType === 'dotted' ? [2, 3] : undefined)

  const prefixText = wc.prefixText ?? ''
  const prefixIcon = wc.icon ?? ''
  const clearable = wc.clearable !== false
  const clearIcon = wc.clearBtnIcon === undefined ? DEFAULT_AREA_CLEAR_ICON : wc.clearBtnIcon
  const shellCursor = disabled
    ? (wc.disabledCursor ?? 'not-allowed')
    : readonly
      ? 'not-allowed'
      : hovered
        ? (wc.hoverCursor ?? 'pointer')
        : 'pointer'
  const prefixIconLeftGap = Math.max(0, wc.prefixIconLeftGap ?? 0)
  const prefixGap = Math.max(0, wc.prefixGap ?? 6)
  const dropdownIconWidth = Math.max(4, wc.dropdownIconWidth ?? wc.iconSize ?? 12)
  const dropdownIconHeight = Math.max(4, wc.dropdownIconHeight ?? wc.iconSize ?? 12)
  const dropdownIconRightGap = Math.max(0, wc.dropdownIconRightGap ?? wc.iconLabelGap ?? 8)
  const clearWidth = Math.max(4, wc.clearBtnWidth ?? wc.clearBtnSize ?? 12)
  const clearHeight = Math.max(4, wc.clearBtnHeight ?? wc.clearBtnSize ?? 12)
  const clearRightGap = Math.max(0, wc.clearBtnRightGap ?? wc.clearBtnGap ?? 6)

  return {
    paddingTop,
    paddingRight,
    paddingBottom,
    paddingLeft,
    background,
    backgroundImage,
    borderColor,
    borderWidth: Math.max(0, node.strokeWidth ?? 0),
    cornerRadius: Math.max(0, node.cornerRadius ?? 0),
    borderDash,
    borderDashOffset: wc.borderDashOffset ?? 0,
    borderCap: (wc.borderCapStyle ?? 'butt') as 'butt' | 'round' | 'square',
    borderJoin: (wc.borderJoinStyle ?? 'miter') as 'miter' | 'round' | 'bevel',
    borderSimpleMode: wc.areaBorderSimpleMode === true,
    textColor,
    placeholderColor,
    fontFamily: node.fontFamily || 'Arial',
    fontSize: node.fontSize ?? 14,
    fontWeight: node.fontWeight === 'bold' ? 'bold' : 'normal',
    fontStyle: node.fontStyle === 'italic' ? 'italic' : 'normal',
    textAlign: node.textAlign === 'center' ? 'center' : node.textAlign === 'right' ? 'right' : 'left',
    textOverflow: wc.areaTextOverflow === 'clip' ? 'clip' : 'ellipsis',
    textShadowColor: wc.textShadowColor ?? '#000000',
    textShadowBlur: Math.max(0, wc.textShadowBlur ?? 0),
    textShadowOffsetX: wc.textShadowOffsetX ?? 0,
    textShadowOffsetY: wc.textShadowOffsetY ?? 0,
    value: selectedValue,
    displayText,
    placeholder: node.placeholder || '请选择分区',
    showPlaceholder,
    prefixText,
    prefixFontFamily: wc.prefixFontFamily || node.fontFamily || 'Arial',
    prefixFontSize: wc.prefixFontSize ?? 12,
    prefixFontWeight: wc.prefixFontWeight === 'bold' ? 'bold' : 'normal',
    prefixFontStyle: wc.prefixFontStyle === 'italic' ? 'italic' : 'normal',
    prefixColor: wc.prefixColor ?? '#606266',
    prefixTextLeftGap: Math.max(0, wc.prefixTextLeftGap ?? 0),
    prefixTextRightGap: Math.max(0, wc.prefixTextRightGap ?? 0),
    prefixTextBgColor: wc.prefixTextBgColor ?? '',
    prefixIcon,
    prefixIconWidth: Math.max(0, wc.prefixIconWidth ?? 16),
    prefixIconHeight: Math.max(0, wc.prefixIconHeight ?? 16),
    prefixIconLeftGap,
    prefixIconRightGap: Math.max(0, wc.prefixIconRightGap ?? prefixGap),
    prefixGap,
    selectedIcon: selectedOption?.icon ?? '',
    selectedIconWidth: Math.max(0, wc.selectIconWidth ?? 14),
    selectedIconHeight: Math.max(0, wc.selectIconHeight ?? 14),
    selectedIconOffsetX: wc.selectIconOffsetX ?? 0,
    selectedIconOffsetY: wc.selectIconOffsetY ?? 0,
    iconLabelGap: Math.max(0, wc.iconLabelGap ?? 6),
    dropdownIcon: wc.dropdownIcon ?? '',
    dropdownIconColor: wc.dropdownIconColor ?? wc.activeColor ?? '#63a4ff',
    dropdownIconWidth,
    dropdownIconHeight,
    dropdownIconRightGap,
    dropdownIconCursor: wc.dropdownIconCursor ?? 'pointer',
    clearable,
    clearIcon,
    clearColor: wc.clearBtnColor ?? '#63a4ff',
    clearWidth,
    clearHeight,
    clearRightGap,
    clearCursor: wc.clearBtnCursor ?? 'pointer',
    clearShowWhenHover: wc.clearBtnShowWhenHover ?? false,
    transitionEnabled: wc.areaTransitionEnabled === true,
    transitionDuration: Math.max(0, wc.areaTransitionDuration ?? 0),
    transitionFrames: Math.max(0, wc.areaTransitionFrames ?? 0),
    transitionEasing: wc.areaTransitionEasing ?? 'linear',
    cursor: shellCursor,
    disabled,
    warning,
    readonly,
    selectable: node.selectable !== false,
    searchable: wc.searchable === true,
    invalidValueVisible: wc.invalidValueVisible === true,
    focused,
    hovered,
    dropdownBgColor: wc.areaDropdownBgColor ?? '#ffffff',
    dropdownBorderColor: wc.areaDropdownBorderColor ?? '#cbd5e1',
    dropdownBorderWidth: Math.max(0, wc.areaDropdownBorderWidth ?? 1),
    dropdownCornerRadius: Math.max(0, wc.areaDropdownCornerRadius ?? 4),
    dropdownShadowColor: wc.areaDropdownShadowColor ?? 'rgba(15,23,42,0.25)',
    dropdownShadowBlur: Math.max(0, wc.areaDropdownShadowBlur ?? 12),
    dropdownShadowOffsetX: wc.areaDropdownShadowOffsetX ?? 0,
    dropdownShadowOffsetY: wc.areaDropdownShadowOffsetY ?? 4,
    dropdownRowHeight: Math.max(16, wc.areaDropdownRowHeight ?? 36),
    dropdownRowPaddingLeft: Math.max(0, wc.areaDropdownRowPaddingLeft ?? 12),
    dropdownRowPaddingRight: Math.max(0, wc.areaDropdownRowPaddingRight ?? 12),
    dropdownTextColor: wc.areaDropdownTextColor ?? '#606266',
    dropdownFontFamily: wc.areaDropdownFontFamily || node.fontFamily || 'Arial',
    dropdownFontSize: wc.areaDropdownFontSize ?? 14,
    dropdownTextBold: wc.areaDropdownFontWeight === 'bold' || wc.areaDropdownTextBold === true,
    dropdownTextItalic: wc.areaDropdownFontStyle === 'italic' || wc.areaDropdownTextItalic === true,
    dropdownHoverBgColor: wc.areaDropdownHoverBgColor ?? '#eff6ff',
    dropdownHoverTextColor: wc.areaDropdownHoverTextColor ?? '#2563eb',
    dropdownSelectBgColor: wc.areaDropdownSelectBgColor ?? '#dbeafe',
    dropdownSelectTextColor: wc.areaDropdownSelectTextColor ?? '#1d4ed8',
    dropdownDisabledTextColor: wc.areaDropdownDisabledTextColor ?? '#94a3b8',
    dropdownIconSize: Math.max(4, wc.areaDropdownIconSize ?? 14),
    dropdownEmptyText: wc.areaDropdownEmptyText ?? '暂无选项',
    dropdownSearchPlaceholder: wc.areaDropdownSearchPlaceholder ?? '搜索选项…',
    popoverTrigger: (wc.areaPopoverTrigger ?? '') as '' | 'hover' | 'focus' | 'click',
    popoverPlacement: wc.areaPopoverPlacement ?? 'top',
    popoverImage: wc.areaPopoverImage ?? '',
    popoverDistance: Math.max(0, wc.areaPopoverDistance ?? 8),
    popoverWidth: Math.max(8, wc.areaPopoverWidth ?? 120),
    popoverHeight: Math.max(8, wc.areaPopoverHeight ?? 60),
    popoverHideLater: wc.areaPopoverHideLater !== false,
    ...(open ? {} : {}),
  }
}

export function areaTransitionCss(sv: AreaSelectVisual): string | undefined {
  const ms = sv.transitionDuration > 0 ? sv.transitionDuration : sv.transitionFrames > 0 ? sv.transitionFrames * 16 : 0
  if (!sv.transitionEnabled || ms <= 0) return undefined
  const ease = cssTransitionEasing(sv.transitionEasing)
  return `background-color ${ms}ms ${ease}, border-color ${ms}ms ${ease}, color ${ms}ms ${ease}, box-shadow ${ms}ms ${ease}`
}
