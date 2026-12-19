import type { Node2D } from '@twin-studio/schema'

export interface TabBoxFontParts {
  fontFamily: string
  fontSize: number
  fontWeight: 'normal' | 'bold'
  fontStyle: 'normal' | 'italic'
}

export interface TabBoxItemStyle {
  width: number
  height: number
  leftGap: number
  rightGap: number
  cornerRadius: number
  background: string
  backgroundImage: string
  draw: string
}

export interface TabBoxLabelStyle {
  visible: boolean
  font: string
  color: string
  lineHeight: number
}

export interface TabBoxIconStyle {
  icon: string
  width: number
  height: number
  blendColor: string
}

export interface TabBoxCloseIconStyle {
  visible: boolean
  onHoverShow: boolean
  topGap: number
  rightGap: number
  width: number
  height: number
  icon: string
}

export interface TabBoxBadgeStyle {
  icon: string
  width: number
  height: number
  topGap: number
  rightGap: number
}

export interface TabBoxDropDownIconStyle {
  visible: boolean
  icon: string
  blendColor: string
  width: number
  height: number
  leftGap: number
}

export interface TabBoxLineStyle {
  width: number
  height: number
  color: string
}

export interface TabBoxBottomLineStyle {
  width: number
  color: string
}

export interface TabBoxStateStyle {
  labelColor: string
  iconBlendColor: string
  itemBackground: string
  itemBackgroundImage: string
  itemStateLineWidth: number
  itemStateLineColor: string
  itemStateLineFull: boolean
  itemStateLineOverSize: number
  cursor: string
  drawItem: string
}

export interface TabBoxSwitchPageButtonStyle {
  visible: boolean
  prePageIcon: string
  nextPageIcon: string
  width: number
  height: number
  gap: number
}

export interface TabBoxScrollTrackStyle {
  color: string
  cornerRadius: number
  extendSize: number
}

export interface TabBoxAutoScrollStyle {
  direction: '' | 'h' | 'v'
  step: number
  pauseWhenHover: boolean
  animationType: 'loop' | 'pingpong' | 'walk-stop'
  walkDistance: number
  pauseDuration: number
}

export interface TabBoxScrollbarStyle {
  scrollable: boolean
  scrollbarColor: string
  scrollbarGap: number
  scrollbarWidth: number
  scrollbarWidthAbsolute: boolean
  scrollbarInteractiveSize: number
  autoHideScrollbar: boolean
  scrollSpeed: number
  momentumScroll: boolean
  stopPropagation: boolean
  padding: [number, number, number, number]
  trackStyle: TabBoxScrollTrackStyle
  autoScrollStyle: TabBoxAutoScrollStyle
}

export interface ResolvedTabBoxStyles {
  position: 'top' | 'bottom' | 'left' | 'right' | 'left-vertical' | 'right-vertical'
  gap: number
  headAndTailOccupyGap: boolean
  iconLabelGap: number
  badgeLabelGap: number
  background: string
  backgroundCornerRadius: number
  tabBackgroundCornerRadius: number
  tabBackgrounds: string[]
  layoutPadding: number
  widthAutoDivide: boolean
  autoClose: boolean
  popupByDOM: boolean
  align: 'left' | 'center' | 'right'
  vAlign: 'top' | 'middle' | 'bottom'
  autoSlide: boolean
  autoSlideTimeGap: number
  draggable: boolean
  dragLineWidth: number
  dragLineColor: string
  hSkewAngle: number
  vSkewAngle: number
  isContentSkew: boolean
  skewAutoFill: boolean
  itemStyle: TabBoxItemStyle
  labelStyle: TabBoxLabelStyle
  iconStyle: TabBoxIconStyle
  closeIconStyle: TabBoxCloseIconStyle
  badgeStyle: TabBoxBadgeStyle
  dropDownIconStyle: TabBoxDropDownIconStyle
  splitLineStyle: TabBoxLineStyle
  bottomLineStyle: TabBoxBottomLineStyle
  hoverStyle: TabBoxStateStyle
  selectStyle: TabBoxStateStyle
  disabledStyle: TabBoxStateStyle
  switchPageButtonStyle: TabBoxSwitchPageButtonStyle
  scrollbarStyle: TabBoxScrollbarStyle
}

export const DEFAULT_TAB_BOX_ITEM_STYLE: TabBoxItemStyle = {
  width: 0,
  height: 46,
  leftGap: 20,
  rightGap: 20,
  cornerRadius: 2,
  background: '#f0f2f5',
  backgroundImage: '',
  draw: '',
}

export const DEFAULT_TAB_BOX_LABEL_STYLE: TabBoxLabelStyle = {
  visible: true,
  font: '14px arial, sans-serif',
  color: '#606266',
  lineHeight: 0,
}

export const DEFAULT_TAB_BOX_ICON_STYLE: TabBoxIconStyle = {
  icon: '',
  width: 10,
  height: 10,
  blendColor: '',
}

export const DEFAULT_TAB_BOX_CLOSE_ICON_STYLE: TabBoxCloseIconStyle = {
  visible: false,
  onHoverShow: false,
  topGap: 3,
  rightGap: 3,
  width: 8,
  height: 8,
  icon: 'drawing.clear',
}

export const DEFAULT_TAB_BOX_BADGE_STYLE: TabBoxBadgeStyle = {
  icon: '',
  width: 10,
  height: 10,
  topGap: 0,
  rightGap: 0,
}

export const DEFAULT_TAB_BOX_DROPDOWN_ICON_STYLE: TabBoxDropDownIconStyle = {
  visible: true,
  icon: 'drawing.triangle',
  blendColor: '',
  width: 10,
  height: 10,
  leftGap: 6,
}

export const DEFAULT_TAB_BOX_SPLIT_LINE_STYLE: TabBoxLineStyle = {
  width: 1,
  height: 15,
  color: 'rgba(145,175,255,0.30)',
}

export const DEFAULT_TAB_BOX_BOTTOM_LINE_STYLE: TabBoxBottomLineStyle = {
  width: 1,
  color: '#e4e7ed',
}

export const DEFAULT_TAB_BOX_HOVER_STYLE: TabBoxStateStyle = {
  labelColor: '#606266',
  iconBlendColor: '',
  itemBackground: '#f5f7fa',
  itemBackgroundImage: '',
  itemStateLineWidth: 0,
  itemStateLineColor: '#ffffff',
  itemStateLineFull: false,
  itemStateLineOverSize: 0,
  cursor: 'pointer',
  drawItem: '',
}

export const DEFAULT_TAB_BOX_SELECT_STYLE: TabBoxStateStyle = {
  labelColor: '#ffffff',
  iconBlendColor: '',
  itemBackground: '#5bb5f9',
  itemBackgroundImage: '',
  itemStateLineWidth: 0,
  itemStateLineColor: '#ffffff',
  itemStateLineFull: false,
  itemStateLineOverSize: 0,
  cursor: 'pointer',
  drawItem: '',
}

export const DEFAULT_TAB_BOX_DISABLED_STYLE: TabBoxStateStyle = {
  labelColor: '#c0c4cc',
  iconBlendColor: '',
  itemBackground: '#f5f7fa',
  itemBackgroundImage: '',
  itemStateLineWidth: 0,
  itemStateLineColor: '#ffffff',
  itemStateLineFull: false,
  itemStateLineOverSize: 0,
  cursor: 'not-allowed',
  drawItem: '',
}

export const DEFAULT_TAB_BOX_SWITCH_PAGE_BUTTON_STYLE: TabBoxSwitchPageButtonStyle = {
  visible: false,
  prePageIcon: '',
  nextPageIcon: '',
  width: 12,
  height: 12,
  gap: 6,
}

export const DEFAULT_TAB_BOX_SCROLL_TRACK_STYLE: TabBoxScrollTrackStyle = {
  color: '',
  cornerRadius: 0,
  extendSize: 0,
}

export const DEFAULT_TAB_BOX_AUTO_SCROLL_STYLE: TabBoxAutoScrollStyle = {
  direction: '',
  step: 1,
  pauseWhenHover: true,
  animationType: 'loop',
  walkDistance: 20,
  pauseDuration: 1000,
}

export const DEFAULT_TAB_BOX_SCROLLBAR_STYLE: TabBoxScrollbarStyle = {
  scrollable: true,
  scrollbarColor: '#0097f7',
  scrollbarGap: 0,
  scrollbarWidth: 4,
  scrollbarWidthAbsolute: false,
  scrollbarInteractiveSize: 6,
  autoHideScrollbar: true,
  scrollSpeed: 1,
  momentumScroll: true,
  stopPropagation: false,
  padding: [0, 0, 0, 0],
  trackStyle: { ...DEFAULT_TAB_BOX_SCROLL_TRACK_STYLE },
  autoScrollStyle: { ...DEFAULT_TAB_BOX_AUTO_SCROLL_STYLE },
}

export const DEFAULT_TAB_BOX_STYLES: ResolvedTabBoxStyles = {
  position: 'top',
  gap: 2,
  headAndTailOccupyGap: false,
  iconLabelGap: 6,
  badgeLabelGap: 6,
  background: '#ffffff',
  backgroundCornerRadius: 4,
  tabBackgroundCornerRadius: 4,
  tabBackgrounds: ['rgba(255,255,255,1)'],
  layoutPadding: 0,
  widthAutoDivide: false,
  autoClose: true,
  popupByDOM: false,
  align: 'left',
  vAlign: 'top',
  autoSlide: false,
  autoSlideTimeGap: 1000,
  draggable: false,
  dragLineWidth: 2,
  dragLineColor: '#d40000',
  hSkewAngle: 0,
  vSkewAngle: 0,
  isContentSkew: false,
  skewAutoFill: false,
  itemStyle: { ...DEFAULT_TAB_BOX_ITEM_STYLE },
  labelStyle: { ...DEFAULT_TAB_BOX_LABEL_STYLE },
  iconStyle: { ...DEFAULT_TAB_BOX_ICON_STYLE },
  closeIconStyle: { ...DEFAULT_TAB_BOX_CLOSE_ICON_STYLE },
  badgeStyle: { ...DEFAULT_TAB_BOX_BADGE_STYLE },
  dropDownIconStyle: { ...DEFAULT_TAB_BOX_DROPDOWN_ICON_STYLE },
  splitLineStyle: { ...DEFAULT_TAB_BOX_SPLIT_LINE_STYLE },
  bottomLineStyle: { ...DEFAULT_TAB_BOX_BOTTOM_LINE_STYLE },
  hoverStyle: { ...DEFAULT_TAB_BOX_HOVER_STYLE },
  selectStyle: { ...DEFAULT_TAB_BOX_SELECT_STYLE },
  disabledStyle: { ...DEFAULT_TAB_BOX_DISABLED_STYLE },
  switchPageButtonStyle: { ...DEFAULT_TAB_BOX_SWITCH_PAGE_BUTTON_STYLE },
  scrollbarStyle: { ...DEFAULT_TAB_BOX_SCROLLBAR_STYLE },
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {}
}

function num(value: unknown, fallback: number): number {
  const n = Number(value)
  return Number.isFinite(n) ? n : fallback
}

function bool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function str(value: unknown, fallback: string): string {
  return typeof value === 'string' && value.length > 0 ? value : fallback
}

function mergeRecord<T extends object>(defaults: T, ...sources: unknown[]): T {
  const next: Record<string, unknown> = { ...(defaults as Record<string, unknown>) }
  for (const source of sources) {
    const rec = asRecord(source)
    for (const [key, value] of Object.entries(rec)) {
      if (value !== undefined) next[key] = value
    }
  }
  return next as T
}

export function normalizeTabBoxItems(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => {
        if (typeof item === 'string') return item.trim()
        if (item && typeof item === 'object') {
          const rec = item as { name?: unknown; label?: unknown; displayName?: unknown; title?: unknown }
          return String(rec.displayName ?? rec.label ?? rec.name ?? rec.title ?? '').trim()
        }
        return String(item ?? '').trim()
      })
      .filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/[,\n，]/)
      .map((s) => s.trim())
      .filter(Boolean)
  }
  return []
}

export function parseTabBoxFont(font: string | undefined): TabBoxFontParts {
  const raw = (font ?? '').trim() || '14px arial, sans-serif'
  const parts = raw.split(/\s+/)
  let fontSize = 14
  let fontWeight: 'normal' | 'bold' = 'normal'
  let fontStyle: 'normal' | 'italic' = 'normal'
  const familyParts: string[] = []
  for (const token of parts) {
    if (/^\d+(?:\.\d+)?px$/i.test(token)) {
      fontSize = num(parseFloat(token), 14)
    } else if (token.toLowerCase() === 'bold' || /^[6-9]00$/.test(token)) {
      fontWeight = 'bold'
    } else if (token.toLowerCase() === 'italic' || token.toLowerCase() === 'oblique') {
      fontStyle = 'italic'
    } else {
      familyParts.push(token)
    }
  }
  return {
    fontFamily: familyParts.join(' ') || 'arial, sans-serif',
    fontSize: Math.max(6, fontSize),
    fontWeight,
    fontStyle,
  }
}

export function serializeTabBoxFont(parts: TabBoxFontParts): string {
  return `${parts.fontStyle === 'italic' ? 'italic ' : ''}${parts.fontWeight === 'bold' ? 'bold ' : ''}${Math.max(6, Math.round(parts.fontSize))}px ${parts.fontFamily || 'arial, sans-serif'}`
}

export function resolveTabBoxStyles(node: Node2D): ResolvedTabBoxStyles {
  const wc = node.widgetConfig ?? {}
  const w = wc as Record<string, unknown>
  const tabBackgroundsRaw = Array.isArray(wc.tabBoxBackgrounds)
    ? (wc.tabBoxBackgrounds as unknown[])
    : Array.isArray(w.tabBackgrounds)
      ? (w.tabBackgrounds as unknown[])
      : []
  const tabBackgrounds = tabBackgroundsRaw.filter((v): v is string => typeof v === 'string' && v.trim().length > 0)

  const itemStyle = mergeRecord<TabBoxItemStyle>(
    DEFAULT_TAB_BOX_ITEM_STYLE,
    wc.tabBoxItemStyle,
    {
      ...(w.itemHeight !== undefined ? { height: num(w.itemHeight, DEFAULT_TAB_BOX_ITEM_STYLE.height) } : {}),
      ...(w.tabLeftGap !== undefined ? { leftGap: num(w.tabLeftGap, DEFAULT_TAB_BOX_ITEM_STYLE.leftGap) } : {}),
      ...(w.tabRightGap !== undefined ? { rightGap: num(w.tabRightGap, DEFAULT_TAB_BOX_ITEM_STYLE.rightGap) } : {}),
      ...(w.tabItemCornerRadius !== undefined
        ? { cornerRadius: num(w.tabItemCornerRadius, DEFAULT_TAB_BOX_ITEM_STYLE.cornerRadius) }
        : {}),
      ...(w.inactiveColor !== undefined ? { background: String(w.inactiveColor) } : {}),
    },
  )
  const labelStyle = mergeRecord<TabBoxLabelStyle>(
    DEFAULT_TAB_BOX_LABEL_STYLE,
    wc.tabBoxLabelStyle,
    {
      ...(w.labelVisible !== undefined ? { visible: bool(w.labelVisible, true) } : {}),
      ...(w.inactiveTextColor !== undefined ? { color: String(w.inactiveTextColor) } : {}),
    },
  )
  const hoverStyle = mergeRecord<TabBoxStateStyle>(
    DEFAULT_TAB_BOX_HOVER_STYLE,
    wc.tabBoxHoverStyle,
    {
      ...(w.hoverBgColor !== undefined ? { itemBackground: String(w.hoverBgColor) } : {}),
      ...(w.hoverTextColor !== undefined ? { labelColor: String(w.hoverTextColor) } : {}),
    },
  )
  const selectStyle = mergeRecord<TabBoxStateStyle>(
    DEFAULT_TAB_BOX_SELECT_STYLE,
    wc.tabBoxSelectStyle,
    {
      ...(w.focusBgColor !== undefined ? { itemBackground: String(w.focusBgColor) } : {}),
      ...(w.focusTextColor !== undefined ? { labelColor: String(w.focusTextColor) } : {}),
    },
  )
  const disabledStyle = mergeRecord<TabBoxStateStyle>(
    DEFAULT_TAB_BOX_DISABLED_STYLE,
    wc.tabBoxDisabledStyle,
    {
      ...(w.disabledTextColor !== undefined ? { labelColor: String(w.disabledTextColor) } : {}),
    },
  )
  const splitLineStyle = mergeRecord<TabBoxLineStyle>(
    DEFAULT_TAB_BOX_SPLIT_LINE_STYLE,
    wc.tabBoxSplitLineStyle,
    {
      ...(w.splitLineWidth !== undefined ? { width: num(w.splitLineWidth, 1) } : {}),
      ...(w.splitLineHeight !== undefined ? { height: num(w.splitLineHeight, 15) } : {}),
      ...(w.splitLineColor !== undefined ? { color: String(w.splitLineColor) } : {}),
    },
  )
  const bottomLineStyle = mergeRecord<TabBoxBottomLineStyle>(
    DEFAULT_TAB_BOX_BOTTOM_LINE_STYLE,
    wc.tabBoxBottomLineStyle,
    {
      ...(w.bottomLineWidth !== undefined ? { width: num(w.bottomLineWidth, 1) } : {}),
    },
  )
  const closeIconStyle = mergeRecord<TabBoxCloseIconStyle>(
    DEFAULT_TAB_BOX_CLOSE_ICON_STYLE,
    wc.tabBoxCloseIconStyle,
    {
      ...(w.closeIconVisible !== undefined ? { visible: bool(w.closeIconVisible, false) } : {}),
      ...(w.closeIconOnHoverShow !== undefined ? { onHoverShow: bool(w.closeIconOnHoverShow, false) } : {}),
      ...(w.closeIconWidth !== undefined ? { width: num(w.closeIconWidth, 8) } : {}),
      ...(w.closeIconHeight !== undefined ? { height: num(w.closeIconHeight, 8) } : {}),
    },
  )
  const iconStyle = mergeRecord<TabBoxIconStyle>(
    DEFAULT_TAB_BOX_ICON_STYLE,
    wc.tabBoxIconStyle,
    {
      ...(w.tabIconWidth !== undefined ? { width: num(w.tabIconWidth, 10) } : {}),
      ...(w.tabIconHeight !== undefined ? { height: num(w.tabIconHeight, 10) } : {}),
    },
  )
  const badgeStyle = mergeRecord<TabBoxBadgeStyle>(
    DEFAULT_TAB_BOX_BADGE_STYLE,
    wc.tabBoxBadgeStyle,
    {
      ...(w.badgeWidth !== undefined ? { width: num(w.badgeWidth, 10) } : {}),
      ...(w.badgeHeight !== undefined ? { height: num(w.badgeHeight, 10) } : {}),
    },
  )
  const dropDownIconStyle = mergeRecord<TabBoxDropDownIconStyle>(
    DEFAULT_TAB_BOX_DROPDOWN_ICON_STYLE,
    wc.tabBoxDropDownIconStyle,
  )
  const switchPageButtonStyle = mergeRecord<TabBoxSwitchPageButtonStyle>(
    DEFAULT_TAB_BOX_SWITCH_PAGE_BUTTON_STYLE,
    wc.tabBoxSwitchPageButtonStyle,
  )
  const rawScrollbar = asRecord(wc.tabBoxScrollbarStyle)
  const scrollbarStyle = {
    ...mergeRecord<TabBoxScrollbarStyle>(DEFAULT_TAB_BOX_SCROLLBAR_STYLE, rawScrollbar, {
      scrollbarColor: str(rawScrollbar.scrollbarColor, DEFAULT_TAB_BOX_SCROLLBAR_STYLE.scrollbarColor),
      scrollbarGap: num(rawScrollbar.scrollbarGap, DEFAULT_TAB_BOX_SCROLLBAR_STYLE.scrollbarGap),
      scrollbarWidth: num(rawScrollbar.scrollbarWidth, DEFAULT_TAB_BOX_SCROLLBAR_STYLE.scrollbarWidth),
      scrollbarInteractiveSize: num(rawScrollbar.scrollbarInteractiveSize, DEFAULT_TAB_BOX_SCROLLBAR_STYLE.scrollbarInteractiveSize),
      scrollSpeed: num(rawScrollbar.scrollSpeed, DEFAULT_TAB_BOX_SCROLLBAR_STYLE.scrollSpeed),
      scrollable: bool(rawScrollbar.scrollable, DEFAULT_TAB_BOX_SCROLLBAR_STYLE.scrollable),
      scrollbarWidthAbsolute: bool(rawScrollbar.scrollbarWidthAbsolute, DEFAULT_TAB_BOX_SCROLLBAR_STYLE.scrollbarWidthAbsolute),
      autoHideScrollbar: bool(rawScrollbar.autoHideScrollbar, DEFAULT_TAB_BOX_SCROLLBAR_STYLE.autoHideScrollbar),
      momentumScroll: bool(rawScrollbar.momentumScroll, DEFAULT_TAB_BOX_SCROLLBAR_STYLE.momentumScroll),
      stopPropagation: bool(rawScrollbar.stopPropagation, DEFAULT_TAB_BOX_SCROLLBAR_STYLE.stopPropagation),
      padding: Array.isArray(rawScrollbar.padding) && rawScrollbar.padding.length === 4
        ? (rawScrollbar.padding.map((v) => num(v, 0)) as [number, number, number, number])
        : DEFAULT_TAB_BOX_SCROLLBAR_STYLE.padding,
      trackStyle: mergeRecord<TabBoxScrollTrackStyle>(DEFAULT_TAB_BOX_SCROLL_TRACK_STYLE, rawScrollbar.trackStyle),
      autoScrollStyle: mergeRecord<TabBoxAutoScrollStyle>(DEFAULT_TAB_BOX_AUTO_SCROLL_STYLE, rawScrollbar.autoScrollStyle),
    }),
  }

  const rawPosition = typeof wc.layoutPosition === 'string' ? wc.layoutPosition : 'top'
  const position = ['top', 'bottom', 'left', 'right', 'left-vertical', 'right-vertical'].includes(rawPosition)
    ? (rawPosition as ResolvedTabBoxStyles['position'])
    : 'top'
  const rawAlign = wc.align ?? w.alignH
  const align = rawAlign === 'center' || rawAlign === 'right' ? rawAlign : 'left'
  const rawVAlign = wc.vAlign ?? w.vAlign
  const vAlign = rawVAlign === 'middle' || rawVAlign === 'bottom' ? rawVAlign : 'top'

  return {
    position,
    gap: num(wc.gap, DEFAULT_TAB_BOX_STYLES.gap),
    headAndTailOccupyGap: bool(wc.headAndTailOccupyGap, false),
    iconLabelGap: num(wc.iconLabelGap, 6),
    badgeLabelGap: num(wc.badgeLabelGap, 6),
    background: str(w.background, str(node.fill, DEFAULT_TAB_BOX_STYLES.background)),
    backgroundCornerRadius: num(wc.backgroundCornerRadius, num(node.cornerRadius, 4)),
    tabBackgroundCornerRadius: num(wc.tabBackgroundCornerRadius, 4),
    tabBackgrounds: tabBackgrounds.length > 0 ? tabBackgrounds : [...DEFAULT_TAB_BOX_STYLES.tabBackgrounds],
    layoutPadding: (() => {
      const raw = wc.layoutPadding ?? wc.padding
      return Array.isArray(raw) ? num(raw[0], 0) : num(raw, 0)
    })(),
    widthAutoDivide: bool(wc.widthAutoDivide, false),
    autoClose: bool(wc.autoClose, true),
    popupByDOM: bool(wc.popupByDOM, false),
    align,
    vAlign,
    autoSlide: bool(wc.autoSlide, false),
    autoSlideTimeGap: num(wc.autoSlideTimeGap, 1000),
    draggable: bool(wc.draggable, false),
    dragLineWidth: num(wc.dragLineWidth, 2),
    dragLineColor: str(wc.dragLineColor, '#d40000'),
    hSkewAngle: num(wc.hSkewAngle, 0),
    vSkewAngle: num(wc.vSkewAngle, 0),
    isContentSkew: bool(wc.isContentSkew, false),
    skewAutoFill: bool(wc.skewAutoFill, false),
    itemStyle,
    labelStyle,
    iconStyle,
    closeIconStyle,
    badgeStyle,
    dropDownIconStyle,
    splitLineStyle,
    bottomLineStyle,
    hoverStyle,
    selectStyle,
    disabledStyle,
    switchPageButtonStyle,
    scrollbarStyle,
  }
}
