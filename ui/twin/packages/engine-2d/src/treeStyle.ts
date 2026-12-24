import type { Node2D } from '@twin-studio/schema'

import { runNodeComponentEvent } from './component-event'

import {
  callListFunction,
  createDefaultListItems,
  listItemKey,
  listItemMatchesToken,
  normalizeListItem,
  parseListFont,
  resolveListConfig,
  resolveVisualMapColor,
  type ListConfig,
  type ListItemBadge,
  type ListItemData,
  type ListRecord,
  type ListResolvedLayout,
  type ListResolvedRow,
} from './listStyle'

function asRecord(v: unknown): ListRecord { return v && typeof v === 'object' && !Array.isArray(v) ? (v as ListRecord) : {} }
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
function spacing(v: unknown, f: [number, number, number, number]): [number, number, number, number] {
  if (Array.isArray(v)) {
    const n = v.map((x) => num(x, 0))
    return [n[0] ?? f[0], n[1] ?? n[0] ?? f[1], n[2] ?? n[0] ?? f[2], n[3] ?? n[1] ?? n[0] ?? f[3]]
  }
  if (typeof v === 'number' && Number.isFinite(v)) return [v, v, v, v]
  return [...f] as [number, number, number, number]
}

export interface TreeItemData extends ListItemData {
  level: number
  parent?: string
  loading?: boolean
  [key: string]: unknown
}

export type TreeCheckState = 'checked' | 'unchecked' | 'indeterminate'

export interface TreeLinkLine {
  points: number[]
  stroke: string
  strokeWidth: number
  cap: 'butt' | 'round' | 'square'
  dash?: number[]
}

export type TreeResolvedRow = Omit<ListResolvedRow, 'item'> & {
  item: TreeItemData
  level: number
  hasChildren: boolean
  expanded: boolean
  expandRect: { x: number; y: number; width: number; height: number } | null
  expandKey: string
  editable: boolean
  checkState: TreeCheckState
  linkLines: TreeLinkLine[]
}

export type TreeResolvedLayout = Omit<ListResolvedLayout, 'rows' | 'items'> & {
  items: TreeItemData[]
  rows: TreeResolvedRow[]
}

interface TempTreeItem {
  item: TreeItemData
  index: number
  levelProvided: boolean
}

interface TreeNode {
  item: TreeItemData
  index: number
  depth: number
  children: TreeNode[]
  descendants: TreeNode[]
  parentKey: string
}

function normalizeTreeItem(entry: unknown, fallbackName: string, props?: ListRecord): TreeItemData {
  const base = normalizeListItem(entry, fallbackName, props)
  const rawEntry = entry && typeof entry === 'object' && !Array.isArray(entry) ? (entry as ListRecord) : {}
  const rawProps = asRecord(props)
  const merged = { ...rawEntry, ...rawProps }
  const rawLevel = merged.level
  const level = rawLevel === undefined || rawLevel === null || rawLevel === ''
    ? 0
    : Math.max(0, Math.floor(num(rawLevel, 0)))
  const parent = str(merged.parent, '')
  delete (base as ListRecord).children
  return {
    ...base,
    level,
    ...(parent ? { parent } : {}),
    loading: bool(merged.loading ?? merged.expandLoading, false),
  }
}

export function createDefaultTreeItems(locale: string = 'zh-CN'): TreeItemData[] {
  const en = locale === 'en-US'
  const entries = en
    ? [
        { displayName: 'Smart Park', level: 0, expand: true },
        { displayName: 'Power Station 1', level: 1, expand: true, parent: 'Smart Park' },
        { displayName: 'Chiller A', level: 2, parent: 'Power Station 1' },
        { displayName: 'Pump B', level: 2, parent: 'Power Station 1' },
        { displayName: 'Energy Station 2', level: 1, parent: 'Smart Park' },
      ]
    : [
        { displayName: '智慧园区', level: 0, expand: true },
        { displayName: '1# 动力站', level: 1, expand: true, parent: '智慧园区' },
        { displayName: '制冷机组 A', level: 2, parent: '1# 动力站' },
        { displayName: '循环水泵 B', level: 2, parent: '1# 动力站' },
        { displayName: '2# 能源站', level: 1, parent: '智慧园区' },
      ]
  return entries.map((entry) => {
    const item = normalizeTreeItem(entry, entry.displayName)
    return { ...item, level: entry.level, expand: entry.expand, ...(entry.parent ? { parent: entry.parent } : {}) }
  })
}

function flattenNestedTree(
  entries: unknown[],
  propsList: ListRecord[],
  locale: string,
  depth: number,
  parentKey: string,
  out: TempTreeItem[],
  propOffset: { value: number },
): TempTreeItem[] {
  for (const entry of entries) {
    const flatIndex = propOffset.value
    const props = asRecord(propsList[flatIndex])
    const rawEntry = entry && typeof entry === 'object' && !Array.isArray(entry) ? (entry as ListRecord) : {}
    const children = Array.isArray(rawEntry.children) ? (rawEntry.children as unknown[]) : null
    const fallback = locale === 'en-US' ? `Node ${flatIndex + 1}` : `节点${flatIndex + 1}`
    const label = str(rawEntry.displayName ?? rawEntry.label ?? rawEntry.name, fallback)
    const item = normalizeTreeItem(entry, label, props)
    item.level = depth
    if (parentKey) item.parent = parentKey
    if (children) item.expand = rawEntry.expand === undefined ? true : bool(rawEntry.expand, true)
    out.push({ item, index: flatIndex, levelProvided: true })
    propOffset.value += 1
    if (children && children.length > 0) {
      const key = item.tag || item.name || item.displayName
      flattenNestedTree(children, propsList, locale, depth + 1, key, out, propOffset)
    }
  }
  return out
}

export function normalizeTreeItems(
  rawItems: unknown,
  itemProps?: unknown,
  locale = 'zh-CN',
): TreeItemData[] {
  const propsList = Array.isArray(itemProps) ? (itemProps as ListRecord[]) : []
  if (!Array.isArray(rawItems)) return createDefaultTreeItems(locale)
  if (rawItems.length === 0) return []
  const defaultFlat = createDefaultListItems(locale, true)
  if (
    propsList.length === 0 &&
    rawItems.length === defaultFlat.length &&
    rawItems.every((entry, idx) => String(entry) === defaultFlat[idx])
  ) {
    return createDefaultTreeItems(locale)
  }
  const hasNested = rawItems.some((entry) => entry && typeof entry === 'object' && Array.isArray((entry as ListRecord).children))
  if (hasNested) {
    const out: TempTreeItem[] = []
    flattenNestedTree(rawItems, propsList, locale, 0, '', out, { value: 0 })
    return normalizeTreeLevels(out, locale)
  }
  const temp: TempTreeItem[] = rawItems.map((entry, idx) => {
    const props = asRecord(propsList[idx])
    const rawEntry = entry && typeof entry === 'object' && !Array.isArray(entry) ? (entry as ListRecord) : {}
    const fallback = locale === 'en-US' ? `Item ${idx + 1}` : `条目${idx + 1}`
    const item = normalizeTreeItem(entry, fallback, props)
    const levelProvided = rawEntry.level !== undefined && rawEntry.level !== null && rawEntry.level !== ''
      || props.level !== undefined && props.level !== null && props.level !== ''
    if (!levelProvided) item.level = 0
    return { item, index: idx, levelProvided }
  })
  return normalizeTreeLevels(temp, locale)
}

function normalizeTreeLevels(entries: TempTreeItem[], locale: string): TreeItemData[] {
  const keyMap = new Map<string, TempTreeItem>()
  for (const entry of entries) {
    const key = entry.item.tag || entry.item.name || entry.item.displayName
    if (key && !keyMap.has(key)) keyMap.set(key, entry)
  }
  const resolving = new Set<TempTreeItem>()
  const resolveLevel = (entry: TempTreeItem): number => {
    if (entry.levelProvided) return entry.item.level
    const parentKey = entry.item.parent
    if (!parentKey) return 0
    const parent = keyMap.get(parentKey)
      || entries.find((e) => e.index !== entry.index && [e.item.tag, e.item.name, e.item.displayName].includes(parentKey))
    if (!parent || parent === entry || resolving.has(parent)) return 0
    resolving.add(parent)
    const level = resolveLevel(parent) + 1
    resolving.delete(parent)
    entry.item.level = level
    return level
  }
  return entries.map((entry) => {
    const level = Math.max(0, resolveLevel(entry))
    void locale
    return { ...entry.item, level }
  })
}

export function getTreeItems(node: Node2D, locale = 'zh-CN'): TreeItemData[] {
  const wc = asRecord(node.widgetConfig)
  const config = resolveListConfig(wc, true)
  return normalizeTreeItems(wc.items, config.itemProps, locale)
}

export function treeItemKey(item: TreeItemData): string {
  return listItemKey(item)
}

function buildTreeNodes(items: TreeItemData[]): TreeNode[] {
  const roots: TreeNode[] = []
  const stack: TreeNode[] = []
  items.forEach((item, index) => {
    const depth = Math.max(0, Math.floor(item.level || 0))
    const node: TreeNode = {
      item: { ...item, level: depth },
      index,
      depth,
      children: [],
      descendants: [],
      parentKey: item.parent || '',
    }
    while (stack.length > 0 && stack[stack.length - 1]!.depth >= depth) stack.pop()
    if (stack.length > 0) {
      const parent = stack[stack.length - 1]!
      parent.children.push(node)
      node.parentKey = parent.item.tag || parent.item.name || parent.item.displayName
    } else {
      roots.push(node)
    }
    stack.push(node)
  })
  const fillDescendants = (node: TreeNode): TreeNode[] => {
    const list: TreeNode[] = []
    for (const child of node.children) {
      list.push(child, ...fillDescendants(child))
      child.descendants = fillDescendants(child)
    }
    node.descendants = list
    return list
  }
  for (const root of roots) fillDescendants(root)
  return roots
}

function sortTreeNodes(nodes: TreeNode[], config: ListConfig): void {
  if (config.sortFunc.trim()) {
    nodes.sort((a, b) => {
      const res = callListFunction(config.sortFunc, ['data1', 'data2'], [a.item, b.item])
      const n = Number(res)
      return Number.isFinite(n) ? n : 0
    })
  }
  for (const node of nodes) sortTreeNodes(node.children, config)
}

function flattenTreeNodes(nodes: TreeNode[], out: TreeItemData[] = []): TreeItemData[] {
  for (const node of nodes) {
    out.push(node.item)
    flattenTreeNodes(node.children, out)
  }
  return out
}

function parseSelectedTokens(node: Node2D): string[] {
  const raw = node.selectedOption
  if (typeof raw === 'string') return raw.split(',').map((v) => v.trim()).filter(Boolean)
  return []
}

function isItemSelected(item: TreeItemData, tokens: string[]): boolean {
  const key = listItemKey(item)
  return tokens.some((token) => token === key || listItemMatchesToken(item, token))
    || Boolean(item.selected)
    || Boolean(item.checked)
}

function checkStateFor(node: TreeNode, tokens: string[], checkMode: string | boolean): TreeCheckState {
  const self = isItemSelected(node.item, tokens)
  if (checkMode !== 'half') return self ? 'checked' : 'unchecked'
  if (node.descendants.length === 0) return self ? 'checked' : 'unchecked'
  const selectedDesc = node.descendants.filter((child) => isItemSelected(child.item, tokens))
  if (self && selectedDesc.length === node.descendants.length) return 'checked'
  if (self || selectedDesc.length > 0) return 'indeterminate'
  return 'unchecked'
}

function formatTreeText(
  raw: string,
  item: TreeItemData,
  config: ListConfig,
  node: Node2D,
  info: Record<string, unknown>,
): string {
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  if (config.labelStyle.getFormatter) {
    const custom = callListFunction(config.labelStyle.getFormatter, ['info', 'data', 'view'], [info, node, view])
    if (custom !== undefined && custom !== null) return String(custom)
  }
  const template = str(config.labelStyle.formatter, '').trim()
  if (!template) return raw
  return template.replace(/\{([a-zA-Z0-9_]+)(?:\|([^}]*))?\}/g, (_m, key: string, fallback?: string) => {
    if (key === 'a' || key === 'text' || key === 'label') return raw
    if (key === 'value' || key === 'name') return item.name
    if (key === 'tag') return item.tag
    const v = (item as ListRecord)[key]
    return v === undefined || v === null ? fallback ?? '' : String(v)
  })
}

function mergeRecord(base: ListRecord, raw: unknown): ListRecord {
  return { ...base, ...asRecord(raw) }
}

export function resolveTreeLayout(
  node: Node2D,
  options: { locale?: string; hoveredKey?: string | null; focusedKey?: string | null; expandedMap?: Record<string, boolean> } = {},
): TreeResolvedLayout {
  const wc = asRecord(node.widgetConfig)
  const config = resolveListConfig(wc, true)
  const items = getTreeItems(node, options.locale || 'zh-CN')
  const roots = buildTreeNodes(items)
  sortTreeNodes(roots, config)
  const sortedItems = flattenTreeNodes(roots)
  const tokens = parseSelectedTokens(node)
  const selectedKeys = tokens.length > 0
    ? tokens.map((token) => {
        const matched = sortedItems.find((item) => listItemMatchesToken(item, token))
        return matched ? listItemKey(matched) : token
      })
    : sortedItems.filter((item) => item.selected || item.checked).map((item) => listItemKey(item))
  const selected = new Set(selectedKeys)
  const view = { width: node.width, height: node.height, id: node.id, name: node.name }
  const scroll = config.scrollbarStyle
  const scrollbarWidth = Math.max(0, num(scroll.scrollbarWidth, 4))
  const scrollbarGap = Math.max(0, num(scroll.scrollbarGap, 0))
  const borderWidth = Math.max(0, num(config.borderStyle.width, 0))
  const rowLineWidth = Math.max(0, num(config.rowLineStyle.width, 0))
  const rowLineColor = str(config.rowLineStyle.color, '')
  const checkStyle = config.checkIconStyle
  const expandStyle = config.expandIconStyle
  const iconStyle = config.iconStyle
  const badgeStyle = config.badgeStyle
  const linkStyle = config.linkLineStyle
  const padding = config.rowPadding
  const [padTop, padRight, padBottom, padLeft] = padding
  const indent = Math.max(0, num(config.indent, 14))
  const expandW = Math.max(1, num(expandStyle.width, 12))
  const expandH = Math.max(1, num(expandStyle.height, 12))
  const expandRightGap = Math.max(0, num(expandStyle.rightGap, 6))
  const expandOffsetX = num(expandStyle.offsetX, 0)
  const expandOffsetY = num(expandStyle.offsetY, 0)
  const expandColW = expandW + expandRightGap
  const rows: TreeResolvedRow[] = []
  let y = 0
  let sortIndex = 0
  const visit = (nodes: TreeNode[], ancestorHidden: boolean): void => {
    for (const treeNode of nodes) {
      const item = treeNode.item
      const isTitle = item.renderType === 'title'
      const isSeparator = item.renderType === 'separator'
      const key = listItemKey(item) || `${item.displayName}-${treeNode.index}`
      const expandKey = `${key}-${treeNode.index}`
      const hasChildren = treeNode.children.length > 0
      const expanded = hasChildren && (options.expandedMap && Object.prototype.hasOwnProperty.call(options.expandedMap, expandKey)
        ? Boolean(options.expandedMap[expandKey])
        : Boolean(item.expand))
      const hovered = options.hoveredKey === key || options.hoveredKey === expandKey
      const focused = options.focusedKey === key || options.focusedKey === expandKey || Boolean((item as ListRecord).focused)
      const selfSelected = isItemSelected(item, tokens)
      const selectedRow = selected.has(key) || selfSelected
      const checkMode = config.checkMode
      const checkState = checkStateFor(treeNode, tokens, checkMode)
      const info: Record<string, unknown> = {
        rowData: item,
        data: item,
        index: treeNode.index,
        level: treeNode.depth,
        isHovering: hovered,
        isSelected: selectedRow,
        isFocused: focused,
        isDisabled: Boolean(node.disabled || item.disabled),
        isSeparator,
        isTitle,
        hasChildren,
        isLeaf: !hasChildren,
        expanded,
        isExpanded: expanded,
        checkState,
      }
      if (ancestorHidden || item.visible === false) {
        visit(treeNode.children, true)
        sortIndex += 1
        continue
      }
      if (config.isVisible.trim()) {
        const customVisible = callListFunction(config.isVisible, ['info', 'data', 'view'], [info, node, view])
        if (customVisible !== undefined && !customVisible) {
          visit(treeNode.children, true)
          sortIndex += 1
          continue
        }
      }
      let disabled = Boolean(node.disabled || item.disabled)
      if (!disabled && config.isDisabled.trim()) {
        const customDisabled = callListFunction(config.isDisabled, ['info', 'data', 'view'], [info, node, view])
        if (customDisabled !== undefined) disabled = Boolean(customDisabled)
      }
      let selectable = !isSeparator && !disabled
      if (config.isSelectable.trim()) {
        const customSelectable = callListFunction(config.isSelectable, ['info', 'data', 'view'], [info, node, view])
        if (customSelectable !== undefined) selectable = Boolean(customSelectable) && !isSeparator
      }
      let editable = !disabled && !isSeparator
      if (config.isEditable.trim()) {
        const customEditable = callListFunction(config.isEditable, ['info', 'data', 'view'], [info, node, view])
        if (customEditable !== undefined) editable = Boolean(customEditable) && !isSeparator
      }
      let height = isTitle ? Math.max(8, num(config.titleStyle.rowHeight, 40)) : Math.max(8, config.rowHeight)
      if (!isTitle && !isSeparator && config.getRowHeight.trim()) {
        const customHeight = callListFunction(config.getRowHeight, ['info', 'data', 'view'], [info, node, view])
        const n = Number(customHeight)
        if (Number.isFinite(n) && n > 0) height = n
      }
      const rawText = item.displayName || item.name
      const text = isSeparator ? '' : formatTreeText(rawText, item, config, node, info)
      const focusActive = focused && (Boolean(config.checkMode) || !selectedRow)
      const stateStyle = disabled ? config.disabledStyle : focusActive ? config.focusStyle : selectedRow ? config.selectStyle : hovered ? config.hoverStyle : {}
      const labelStyle = isTitle ? mergeRecord(config.labelStyle, config.titleStyle) : config.labelStyle
      let labelColor = str(stateStyle.labelColor, '') || str(labelStyle.color, 'rgb(255,255,255)')
      if (config.labelStyle.getColor.trim()) {
        const customColor = callListFunction(config.labelStyle.getColor, ['info', 'data', 'view'], [info, node, view])
        if (customColor !== undefined && customColor !== null && String(customColor).trim()) labelColor = String(customColor)
      }
      const labelFont = parseListFont(str(stateStyle.font, '') || str(labelStyle.font, '14px arial, sans-serif'))
      const labelAlignValue = str(labelStyle.align, 'left')
      const labelAlign = labelAlignValue === 'center' || labelAlignValue === 'right' ? labelAlignValue : 'left'
      const labelOverflow = str(labelStyle.overflow, 'clip')
      const lineHeightRaw = num(labelStyle.lineHeight, 0)
      const labelLineHeight = lineHeightRaw > 0 ? lineHeightRaw : Math.max(labelFont.fontSize, Math.round(labelFont.fontSize * 1.2))
      const labelShadow = {
        color: str(stateStyle.labelShadowColor, str(labelStyle.shadowColor, '')),
        blur: num(labelStyle.shadowBlur, 0),
        offsetX: num(labelStyle.shadowOffsetX, 0),
        offsetY: num(labelStyle.shadowOffsetY, 0),
      }
      let background = ''
      if (isTitle) background = str(config.titleStyle.background, '')
      else if (disabled) background = str(config.disabledStyle.background, '')
      else if (focusActive) background = str(config.focusStyle.background, '')
      else if (selectedRow) background = str(config.selectStyle.background, '')
      else if (hovered) background = str(config.hoverStyle.background, '')
      else if (item.rowBackground) background = item.rowBackground
      else if (config.rowBackgroundByLevel && config.rowBackgroundPattern.length > 0) {
        background = config.rowBackgroundPattern[treeNode.depth % config.rowBackgroundPattern.length] ?? ''
      } else {
        background = config.rowBackgroundPattern[sortIndex % config.rowBackgroundPattern.length] ?? ''
      }
      if (!background && config.rowBackgroundPattern.length > 0) background = config.rowBackgroundPattern[sortIndex % config.rowBackgroundPattern.length] ?? ''
      const visualMapped = !isTitle && !isSeparator && !disabled ? resolveVisualMapColor(config.visualMap, item) : null
      if (visualMapped) {
        if (visualMapped.target === 'labelColor') labelColor = visualMapped.color
        else if (!selectedRow && !focusActive && !hovered) background = visualMapped.color
      }
      const stateBackgroundImage = str(stateStyle.rowBackgroundImage, '')
      const alternateImage = bool(config.rowBackgroundStyle?.alternateEnabled, false) && sortIndex % 2 === 1
        ? str(config.rowBackgroundStyle?.alternateBackgroundImage, '')
        : ''
      const backgroundImage = stateBackgroundImage || item.rowBackgroundImage || alternateImage || str(config.rowBackgroundImage, '')
      let icon = item.icon || item.rowIcon || str(iconStyle.icon, '') || str(config.rowIcon, '')
      if (iconStyle.getIcon.trim()) {
        const customIcon = callListFunction(iconStyle.getIcon, ['info', 'data', 'view'], [info, node, view])
        if (customIcon !== undefined && customIcon !== null && String(customIcon).trim()) icon = String(customIcon)
      }
      let badges: ListItemBadge[] = item.badges.length > 0 ? item.badges : []
      if (badgeStyle.getBadges.trim()) {
        const customBadges = callListFunction(badgeStyle.getBadges, ['info', 'data', 'view'], [info, node, view])
        if (Array.isArray(customBadges)) badges = customBadges.map((entry) => (typeof entry === 'string' ? { icon: entry } : asRecord(entry) as ListItemBadge))
      }
      const width = Math.max(1, node.width - borderWidth * 2)
      const innerX = borderWidth + padLeft
      const innerY = y + padTop
      const level = treeNode.depth
      const levelStartX = innerX + (isTitle ? num(config.titleStyle.indent, 0) : level * indent)
      const checkVisible = Boolean(checkMode) && !isTitle && !isSeparator && !(bool(checkStyle.hideWhenUnselectable, false) && !selectable)
      const checkW = checkVisible ? num(checkStyle.width, 15) : 0
      const checkH = checkVisible ? num(checkStyle.height, 15) : 0
      const checkGap = checkVisible ? num(checkStyle.rightGap, 6) : 0
      const checkOffsetX = checkVisible ? num(checkStyle.offsetX, 0) : 0
      const checkOffsetY = checkVisible ? num(checkStyle.offsetY, 0) : 0
      const expandRect = hasChildren && !isTitle && !isSeparator
        ? {
            x: levelStartX + expandOffsetX,
            y: y + (height - expandH) / 2 + expandOffsetY,
            width: expandW,
            height: expandH,
          }
        : null
      const contentStartX = levelStartX + (isTitle || isSeparator ? 0 : expandColW)
      const checkRect = checkVisible
        ? {
            x: contentStartX + checkOffsetX,
            y: y + (height - checkH) / 2 + checkOffsetY,
            width: checkW,
            height: checkH,
          }
        : null
      const rowIcon = isTitle || isSeparator ? '' : icon
      const iconW = rowIcon ? Math.max(1, num(iconStyle.width, 12)) : 0
      const iconH = rowIcon ? Math.max(1, num(iconStyle.height, 12)) : 0
      const iconGap = rowIcon ? num(iconStyle.rightGap, 6) : 0
      const iconOffsetX = num(iconStyle.offsetX, 0)
      const iconOffsetY = num(iconStyle.offsetY, 0)
      const iconX = contentStartX + (checkVisible ? checkW + checkGap : 0) + iconOffsetX
      const iconRect = {
        x: iconX,
        y: y + (height - iconH) / 2 + iconOffsetY,
        width: iconW,
        height: iconH,
      }
      const labelX = iconX + (rowIcon ? iconW + iconGap : 0)
      const labelRect = {
        x: labelX,
        y: innerY,
        width: Math.max(1, width - labelX - padRight),
        height: Math.max(1, height - padTop - padBottom),
      }
      const badgeW = num(badgeStyle.width, 16)
      const badgeH = num(badgeStyle.height, 16)
      const badgeGap = num(badgeStyle.gap, 6)
      const badgeRightGap = num(badgeStyle.rightGap, 10)
      const badgeRects: TreeResolvedRow['badgeRects'] = []
      const totalBadges = badges.length
      if (totalBadges > 0 && !isSeparator) {
        let bx = width - padRight - badgeRightGap - badgeW
        for (let bi = totalBadges - 1; bi >= 0; bi -= 1) {
          badgeRects.unshift({
            x: bx,
            y: y + (height - badgeH) / 2,
            width: badgeW,
            height: badgeH,
            badge: badges[bi]!,
          })
          bx -= badgeW + badgeGap
        }
        labelRect.width = Math.max(1, labelRect.width - totalBadges * (badgeW + badgeGap))
      }
      let separatorLine: TreeResolvedRow['separatorLine'] = null
      if (isSeparator) {
        const [, spRight, , spLeft] = spacing(config.separatorStyle.padding, [8, 20, 8, 20])
        const lineY = y + height / 2
        separatorLine = {
          x: borderWidth + spLeft,
          y: lineY,
          width: Math.max(1, width - spLeft - spRight),
          color: str(config.separatorStyle.color, 'rgba(138,204,255,0.2)'),
          strokeWidth: Math.max(0, num(config.separatorStyle.width, 1)),
          pattern: Array.isArray(config.separatorStyle.pattern) ? config.separatorStyle.pattern.map((v) => Number(v) || 0) : [],
          cap: str(config.separatorStyle.cap, 'round'),
        }
      }
      const row: TreeResolvedRow = {
        item: { ...item, level },
        index: treeNode.index,
        sortIndex,
        key,
        y,
        height,
        width,
        innerX,
        innerY,
        isTitle,
        isSeparator,
        disabled,
        selectable,
        selected: selectedRow,
        hovered,
        focused,
        text,
        labelColor,
        labelFont,
        labelAlign,
        labelOverflow,
        labelLineHeight,
        labelShadow,
        background,
        backgroundImage,
        rowClipRadius: isTitle ? Math.max(0, num(config.rowClipRadius, 4)) : Math.max(0, num(config.rowClipRadius, 4)),
        icon: rowIcon,
        iconBlend: str(iconStyle.iconBlend, ''),
        iconRect,
        iconGap,
        checkRect,
        labelRect,
        badges,
        badgeRects,
        separatorLine,
        level,
        hasChildren,
        expanded,
        expandRect,
        expandKey,
        editable,
        checkState: checkVisible ? checkState : 'unchecked',
        linkLines: [],
      }
      rows.push(row)
      y += height + (rowLineColor && rowLineWidth > 0 ? rowLineWidth : 0)
      sortIndex += 1
      if (hasChildren && expanded) visit(treeNode.children, false)
    }
  }
  visit(roots, false)

  const linkEnabled = bool(linkStyle.visible, true)
  const linkWidth = Math.max(0, num(linkStyle.width, 0.8))
  const linkColor = str(linkStyle.color, 'rgba(145,175,255,0.30)')
  const linkCapRaw = str(linkStyle.cap, 'round')
  const linkCap = (linkCapRaw === 'butt' || linkCapRaw === 'square' ? linkCapRaw : 'round') as 'butt' | 'round' | 'square'
  const linkDashRaw = Array.isArray(linkStyle.pattern) ? linkStyle.pattern.map((v) => Number(v)).filter((v) => Number.isFinite(v) && v > 0) : []
  const linkDash = linkDashRaw.length ? linkDashRaw : undefined
  const innerBaseX = borderWidth + padLeft
  const linkX = (depth: number) => innerBaseX + depth * indent + expandOffsetX + expandW / 2
  if (linkEnabled && linkWidth > 0 && linkColor) {
    rows.forEach((row, rowIndex) => {
      if (row.isTitle || row.isSeparator || row.level <= 0) return
      const centerY = row.y + row.height / 2
      const parentX = linkX(row.level - 1)
      const childX = linkX(row.level)
      const lines: TreeLinkLine[] = []
      lines.push({
        points: [parentX, row.y, parentX, centerY],
        stroke: linkColor,
        strokeWidth: linkWidth,
        cap: linkCap,
        ...(linkDash ? { dash: linkDash } : {}),
      })
      lines.push({
        points: [parentX, centerY, childX, centerY],
        stroke: linkColor,
        strokeWidth: linkWidth,
        cap: linkCap,
        ...(linkDash ? { dash: linkDash } : {}),
      })
      if (!bool(linkStyle.simpleMode, false)) {
        for (let a = row.level - 2; a >= 0; a -= 1) {
          const next = rows[rowIndex + 1]
          const continues = Boolean(next && !next.isTitle && !next.isSeparator && next.level > a + 1)
          lines.push({
            points: [linkX(a), row.y, linkX(a), continues ? row.y + row.height + (rowLineColor && rowLineWidth > 0 ? rowLineWidth : 0) : centerY],
            stroke: linkColor,
            strokeWidth: linkWidth,
            cap: linkCap,
            ...(linkDash ? { dash: linkDash } : {}),
          })
        }
      }
      row.linkLines = lines
    })
  }

  const contentHeight = rows.length > 0 ? y - (rowLineColor && rowLineWidth > 0 ? rowLineWidth : 0) : 0
  const viewportHeight = Math.max(1, node.height - borderWidth * 2)
  const scrollable = bool(scroll.scrollable, true)
  const scrollbarVisible = scrollable && contentHeight > viewportHeight + 0.5
  return {
    config,
    items: sortedItems,
    rows,
    selectedKeys,
    width: node.width,
    height: node.height,
    contentHeight,
    contentWidth: Math.max(1, node.width - borderWidth * 2),
    scrollbarWidth: scrollbarVisible ? scrollbarWidth : 0,
    scrollbarGap,
    scrollbarVisible,
    rowLineWidth: rowLineColor ? rowLineWidth : 0,
  }
}

export function treeRowFunctionInfo(row: TreeResolvedRow, hovered?: boolean): Record<string, unknown> {
  return {
    rowData: row.item,
    data: row.item,
    index: row.index,
    level: row.level,
    isHovering: row.hovered || Boolean(hovered),
    isSelected: row.selected,
    isDisabled: row.disabled,
    isSeparator: row.isSeparator,
    isTitle: row.isTitle,
    hasChildren: row.hasChildren,
    isLeaf: !row.hasChildren,
    expanded: row.expanded,
    isExpanded: row.expanded,
    checkState: row.checkState,
    rect: { x: 0, y: 0, width: row.width, height: row.height },
    style: { labelColor: row.labelColor, background: row.background },
  }
}

export function runTreeHandleEvent(
  node: Node2D,
  event: { type: string; kind?: string; nativeEvent?: unknown; value?: string; item?: TreeItemData; index?: number },
): void {
  const items = getTreeItems(node)
  runNodeComponentEvent(
    node,
    {
      kind: event.kind ?? event.type,
      ...event,
      data: event.item,
      rowData: event.item,
      selectedValues: treeSelectedKeys(node, items),
    },
    { width: node.width, height: node.height, id: node.id, name: node.name },
  )
}

export function treeSelectedKeys(node: Node2D, items: TreeItemData[]): string[] {
  const tokens = parseSelectedTokens(node)
  if (tokens.length > 0) {
    return tokens.map((token) => {
      const matched = items.find((item) => listItemMatchesToken(item, token))
      return matched ? listItemKey(matched) : token
    })
  }
  return items.filter((item) => Boolean(item.selected) || Boolean(item.checked)).map((item) => listItemKey(item))
}

export function getTreeItemDescendants(items: TreeItemData[], index: number): number[] {
  const current = items[index]
  if (!current) return []
  const baseLevel = Math.max(0, Number(current.level) || 0)
  const out: number[] = []
  for (let i = index + 1; i < items.length; i += 1) {
    if (Math.max(0, Number(items[i]!.level) || 0) <= baseLevel) break
    out.push(i)
  }
  return out
}

function serializeTreeNodeBase(item: TreeItemData): Record<string, unknown> {
  const out: Record<string, unknown> = { displayName: item.displayName }
  if (item.name && item.name !== item.displayName) out.name = item.name
  if (item.icon) out.icon = item.icon
  if (item.rowIcon) out.rowIcon = item.rowIcon
  if (item.rowBackgroundImage) out.rowBackgroundImage = item.rowBackgroundImage
  if (item.renderType) out.renderType = item.renderType
  if (item.badges.length > 0) out.badges = item.badges
  return out
}

function buildSerializedTree(items: TreeItemData[]): Array<Record<string, unknown>> {
  const roots: Array<Record<string, unknown>> = []
  const stack: Array<{ level: number; node: Record<string, unknown> }> = []
  for (const item of items) {
    const level = Math.max(0, Number(item.level) || 0)
    const node = serializeTreeNodeBase(item)
    while (stack.length > 0 && stack[stack.length - 1]!.level >= level) stack.pop()
    if (stack.length === 0) {
      roots.push(node)
    } else {
      const parent = stack[stack.length - 1]!.node
      const children = Array.isArray(parent.children) ? (parent.children as Array<Record<string, unknown>>) : []
      children.push(node)
      parent.children = children
    }
    stack.push({ level, node })
  }
  return roots
}

export function serializeTreeItemsForBinding(items: TreeItemData[]): Array<Record<string, unknown>> {
  return buildSerializedTree(items)
}

export function serializeTreeItemForBinding(items: TreeItemData[], index: number): Record<string, unknown> {
  const current = items[index]
  if (!current) return {}
  const descendants = getTreeItemDescendants(items, index)
  const baseLevel = Math.max(0, Number(current.level) || 0)
  const block = items
    .slice(index, index + 1 + descendants.length)
    .map((item) => ({ ...item, level: Math.max(0, Number(item.level) - baseLevel) }))
  return buildSerializedTree(block)[0] ?? {}
}

export function parseTreeBindingPayload(raw: unknown): {
  items?: unknown
  selectedOption?: string
} | null {
  let value = raw
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return null
      }
    }
  }
  if (Array.isArray(value)) return { items: value }
  if (!value || typeof value !== 'object') return null
  const obj = value as Record<string, unknown>
  const itemsRaw = obj.items ?? obj.dataModel ?? obj.data ?? obj.datas
  const selectedRaw = obj.selectedOption ?? obj.selected ?? obj.value
  let selectedOption: string | undefined
  if (typeof selectedRaw === 'string') selectedOption = selectedRaw
  else if (Array.isArray(selectedRaw)) selectedOption = selectedRaw.map((v) => String(v ?? '')).filter(Boolean).join(',')
  if (itemsRaw === undefined && selectedOption === undefined) return null
  return {
    ...(itemsRaw !== undefined ? { items: itemsRaw } : {}),
    ...(selectedOption !== undefined ? { selectedOption } : {}),
  }
}

const TREE_BINDING_STYLE_KEYS = ['icon', 'iconBlend', 'rowIcon', 'rowBackgroundImage', 'rowBackground', 'badges', 'renderType', 'visible', 'disabled', 'expand'] as const

export function mergeTreeBindingItems(
  rawItems: unknown,
  staticItems: TreeItemData[] = [],
  locale = 'zh-CN',
): TreeItemData[] {
  let value = rawItems
  if (typeof value === 'string') {
    const trimmed = value.trim()
    if (!trimmed) return []
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        value = JSON.parse(trimmed) as unknown
      } catch {
        return []
      }
    } else {
      return []
    }
  }
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    const obj = value as Record<string, unknown>
    value = obj.items ?? obj.dataModel ?? obj.data ?? obj.datas
  }
  if (!Array.isArray(value)) return []
  const existing = Array.isArray(staticItems) ? staticItems : []
  const template = existing[0]
  const used = new Set<number>()
  let fallbackCursor = 0
  const identityKeys = ['id', 'tag', 'name', 'displayName', 'label', 'title'] as const
  const findStatic = (rec: Record<string, unknown> | null, text: string): number => {
    if (rec) {
      for (const key of identityKeys) {
        const candidate = rec[key]
        if (candidate === undefined || candidate === null || candidate === '') continue
        const found = existing.findIndex((item, idx) => {
          if (used.has(idx)) return false
          const raw = item as unknown as Record<string, unknown>
          return String(raw[key] ?? '') === String(candidate)
        })
        if (found >= 0) return found
      }
    } else if (text) {
      const found = existing.findIndex((item, idx) => !used.has(idx) && (item.displayName === text || item.name === text || item.tag === text))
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
  const buildNode = (entry: unknown): Record<string, unknown> => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry)
      ? (entry as Record<string, unknown>)
      : null
    const text = typeof entry === 'string' || typeof entry === 'number' ? String(entry) : ''
    const matchIndex = findStatic(rec, text)
    const matched = matchIndex >= 0 ? existing[matchIndex] : undefined
    if (matchIndex >= 0) used.add(matchIndex)
    const out: Record<string, unknown> = matched
      ? { ...(matched as unknown as Record<string, unknown>) }
      : {}
    if (!matched && template) {
      for (const key of TREE_BINDING_STYLE_KEYS) {
        const templateValue = (template as unknown as Record<string, unknown>)[key]
        if (templateValue === undefined) continue
        out[key] = key === 'badges' && Array.isArray(templateValue)
          ? templateValue.map((badge) => (badge && typeof badge === 'object' ? { ...(badge as Record<string, unknown>) } : badge))
          : templateValue
      }
    }
    if (rec) {
      if (Object.prototype.hasOwnProperty.call(rec, 'id')) out.id = rec.id === null || rec.id === undefined ? '' : String(rec.id)
      const hasDisplay = ['displayName', 'label', 'title', 'name'].some((key) => rec[key] !== undefined)
      const displayRaw = rec.displayName ?? rec.label ?? rec.title ?? rec.name
      if (hasDisplay) {
        const nextLabel = displayRaw === null || displayRaw === undefined ? '' : String(displayRaw)
        out.displayName = nextLabel
        if (!matched || matched.name === matched.displayName || !matched.name) out.name = nextLabel
        if (!matched || matched.tag === matched.name || !matched.tag) out.tag = nextLabel
      }
      if (rec.tag !== undefined) out.tag = rec.tag === null ? '' : String(rec.tag)
      if (rec.toolTip !== undefined) out.toolTip = rec.toolTip === null ? '' : String(rec.toolTip)
      if (rec.value !== undefined) out.value = rec.value
      if (rec.parent !== undefined) {
        const nextParent = rec.parent === null ? '' : String(rec.parent)
        if (nextParent) out.parent = nextParent
        else delete out.parent
      }
      if (rec.level !== undefined) {
        const level = Number(rec.level)
        if (Number.isFinite(level)) out.level = Math.max(0, Math.floor(level))
      }
      if (Array.isArray(rec.children)) {
        out.children = rec.children.map((child) => buildNode(child))
      } else {
        delete out.children
      }
    } else if (text) {
      out.displayName = text
      if (!matched || matched.name === matched.displayName || !matched.name) out.name = text
      if (!matched || matched.tag === matched.name || !matched.tag) out.tag = text
      delete out.children
    }
    return out
  }
  const merged = value.map((entry) => buildNode(entry))
  return normalizeTreeItems(merged, undefined, locale)
}

export function treeItemsToStorage(items: TreeItemData[]): { items: string[]; itemProps: ListRecord[] } {
  return {
    items: items.map((item) => item.displayName || item.name),
    itemProps: items.map((item) => {
      const props: ListRecord = {}
      for (const [key, value] of Object.entries(item)) {
        if (key === 'displayName' || key === 'children') continue
        if (key === 'checked' || key === 'selected') continue
        if (value === '' || value === undefined || value === null) continue
        if (key === 'name' && value === item.displayName) continue
        if (key === 'tag' && value === item.name) continue
        if (key === 'visible' && value === true) continue
        if (key === 'disabled' && value === false) continue
        if (key === 'renderType' && value === '') continue
        if (key === 'badges' && Array.isArray(value) && value.length === 0) continue
        if (key === 'level' && Number(value) === 0) continue
        if (key === 'expand' && value === false) continue
        if (key === 'loading' && value === false) continue
        if (key === 'toolTip' && value === '') continue
        if (key === 'parent' && !value) continue
        props[key] = value
      }
      return props
    }),
  }
}
