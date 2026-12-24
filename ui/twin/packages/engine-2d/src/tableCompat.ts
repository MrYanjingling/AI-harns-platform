import type { Node2D } from '@twin-studio/schema'

import { resolveTableConfig, type TableRecord } from './tableStyle'

function asRecord(v: unknown): TableRecord {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as TableRecord) : {}
}

export function tableDefaultColumns(locale = 'zh-CN'): string[] {
  return locale === 'en-US' ? ['Device Name', 'Status', 'Power'] : ['设备名称', '状态', '功率']
}

export function tableDefaultRows(locale = 'zh-CN', columnCount = 3): string[][] {
  const seed = locale === 'en-US'
    ? [
        ['Substation 1#', 'Normal', '342 kW', '78%'],
        ['Storage Cabin 2#', 'Charging', '88 kW', '52%'],
        ['Cooling Tower 3#', 'Standby', '12 kW', '15%'],
      ]
    : [
        ['1# 变电柜', '正常', '342 kW', '78%'],
        ['2# 储能舱', '充电', '88 kW', '52%'],
        ['3# 冷却塔', '待机', '12 kW', '15%'],
      ]
  return seed.map((cells) => Array.from({ length: Math.max(1, columnCount) }, (_, i) => cells[i] ?? '-'))
}

function defaultColumnObjects(labels: string[]): TableRecord[] {
  return labels.map((label, index) => {
    const slash = label.indexOf('/')
    const group = slash > 0 ? label.slice(0, slash) : ''
    const displayName = slash > 0 ? label.slice(slash + 1) : label
    return {
      name: index === 0 ? 'name' : `col_${index + 1}`,
      displayName,
      group,
      width: index === 0 ? 0.34 : 1,
    }
  })
}

/**
 * Build a tree-table compatible node for the flat data table renderer.
 * This keeps the flat table isolated while reusing the complete table layout engine.
 */
export function toTableCompatNode(node: Node2D, locale = 'zh-CN'): Node2D {
  const wc = (node.widgetConfig ?? {}) as TableRecord
  const tableConfig = resolveTableConfig(wc, false)
  const legacyLabels = Array.isArray(node.tableColumns) && node.tableColumns.length > 0
    ? node.tableColumns.map(String)
    : tableDefaultColumns(locale)
  const hasConfigColumns = Array.isArray(tableConfig.columns) && tableConfig.columns.length > 0
  const columns = hasConfigColumns ? tableConfig.columns as TableRecord[] : defaultColumnObjects(legacyLabels)
  const columnCount = Math.max(1, columns.length)
  const rows = Array.isArray(tableConfig.rows)
    ? tableConfig.rows
    : tableDefaultRows(locale, columnCount).map((cells) => ({ cells }))
  const treeTableConfig: TableRecord = {
    ...tableConfig,
    columns,
    rows,
  }
  return {
    ...node,
    type: 'tree-table',
    tableColumns: legacyLabels,
    widgetConfig: {
      ...wc,
      treeTableConfig,
      tableConfig: tableConfig as unknown as Record<string, unknown>,
    } as Node2D['widgetConfig'],
  }
}

export function translateTableCompatPatch(
  node: Node2D,
  patch: Partial<Node2D>,
): Partial<Node2D> {
  const next: Partial<Node2D> = {}
  if ('selectedOption' in patch) next.selectedOption = patch.selectedOption
  if ('tableColumns' in patch) next.tableColumns = patch.tableColumns
  if (patch.widgetConfig) {
    const pwc = patch.widgetConfig as TableRecord
    const nextTreeCfg = pwc.treeTableConfig && typeof pwc.treeTableConfig === 'object'
      ? { ...(pwc.treeTableConfig as TableRecord) }
      : null
    const baseWc = (node.widgetConfig ?? {}) as TableRecord
    const baseTableCfg = asRecord(baseWc.tableConfig)
    const mergedTableCfg = nextTreeCfg ? { ...baseTableCfg, ...nextTreeCfg } : baseTableCfg
    next.widgetConfig = {
      ...baseWc,
      tableConfig: mergedTableCfg,
    } as Node2D['widgetConfig']
  }
  return next
}


export function flattenTableColumns(rawColumns: unknown[], ancestors: string[] = []): Array<Record<string, unknown>> {
  const out: Array<Record<string, unknown>> = []
  const visit = (entries: unknown[], parentSegments: string[], parentVisible: boolean) => {
    entries.forEach((entry) => {
      if (entry === undefined || entry === null) return
      const rec: Record<string, unknown> = entry && typeof entry === 'object' && !Array.isArray(entry)
        ? { ...(entry as Record<string, unknown>) }
        : { displayName: String(entry) }
      const visible = parentVisible && rec.visible !== false
      const children = Array.isArray(rec.children) ? (rec.children as unknown[]) : []
      if (children.length > 0) {
        const groupName = String(rec.displayName ?? rec.label ?? rec.title ?? rec.name ?? rec.field ?? '').trim()
        const nextSegments = groupName ? [...parentSegments, groupName] : parentSegments
        delete rec.children
        visit(children, nextSegments, visible)
        return
      }
      delete rec.children
      const ownGroup = String(rec.group ?? '').trim()
      const group = parentSegments.length > 0 ? parentSegments.join('/') : ownGroup
      out.push({ ...rec, group, visible })
    })
  }
  visit(Array.isArray(rawColumns) ? rawColumns : [], ancestors, true)
  return out
}

export function buildNestedTableColumns(flatColumns: unknown[]): Array<Record<string, unknown>> {
  const roots: Array<Record<string, unknown>> = []
  const entries = Array.isArray(flatColumns) ? flatColumns : []
  entries.forEach((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      const label = String(entry ?? '').trim()
      if (label) roots.push({ name: label, displayName: label })
      return
    }
    const rec = { ...(entry as Record<string, unknown>) }
    const groupPath = String(rec.group ?? '').split('/').map((v) => v.trim()).filter(Boolean)
    delete rec.group
    let container = roots
    groupPath.forEach((segment, depth) => {
      let group = container.find((node) => node.__group === true && String(node.displayName) === segment && String(node.groupPath ?? '') === groupPath.slice(0, depth + 1).join('/'))
      if (!group) {
        group = {
          __group: true,
          name: segment,
          displayName: segment,
          groupPath: groupPath.slice(0, depth + 1).join('/'),
          children: [],
        }
        container.push(group)
      }
      if (!Array.isArray(group.children)) group.children = []
      container = group.children as Array<Record<string, unknown>>
    })
    container.push(rec)
  })
  const cleanup = (nodes: Array<Record<string, unknown>>): Array<Record<string, unknown>> => {
    return nodes.map((node) => {
      if (node.__group === true) {
        const next = { ...node } as Record<string, unknown>
        delete next.__group
        delete next.groupPath
        next.children = cleanup(Array.isArray(node.children) ? node.children as Array<Record<string, unknown>> : [])
        return next
      }
      return node
    })
  }
  return cleanup(roots)
}

const TABLE_BINDING_COLUMN_FIELDS = [
  'visible',
  'minWidth',
  'maxWidth',
  'fixed',
  'colSpan',
  'ignoreColumnLine',
  'ignoreRowLine',
  'valueType',
  'renderType',
  'renderImage',
  'imageStretch',
  'canSelectAll',
  'indexNumDigits',
  'padding',
  'iconBlend',
  'cellBackgroundImage',
  'align',
  'labelColor',
  'labelFont',
  'lineHeight',
  'textOverflow',
  'textDecoration',
  'labelShadowColor',
  'labelShadowBlur',
  'labelShadowOffsetX',
  'labelShadowOffsetY',
  'formatter',
  'getFormatter',
  'headAlign',
  'headLabelColor',
  'headLabelFont',
  'headLineHeight',
  'headTextOverflow',
  'headLabelShadowColor',
  'headCellBackgroundImage',
  'sortable',
  'sortByRawValue',
  'sortOrder',
  'sortFunc',
  'editable',
  'editorClass',
  'editorOption',
  'editorTrigger',
  'isEditable',
  'filter',
  'headFilterRowEnabled',
  'headFilterRowIcon',
  'filterFunc',
  'filterDropdownProperties',
  'visualMap',
  'getLabelColor',
  'getLabelFont',
  'drawCell',
  'drawHeadCell',
] as const

const TREE_TABLE_BINDING_COLUMN_FIELDS = [
  'footerText',
  'footerFormatter',
  'getFooterFormatter',
  'footerAlign',
  'footerLabelColor',
  'footerLabelFont',
  'buttonStyle',
] as const

const TABLE_BINDING_ROW_FIELDS = [
  'visible',
  'disabled',
  'toolTip',
  'icon',
  'iconBlend',
  'rowIcon',
  'rowBackgroundImage',
  'rowBackground',
  'checked',
  'selected',
  'checkState',
  'span',
  'badges',
] as const

const TREE_TABLE_BINDING_ROW_FIELDS = ['expand', 'lazy', 'loading'] as const

function bindingValueDeepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (a === null || b === null || a === undefined || b === undefined) return false
  if (typeof a !== typeof b) return false
  if (typeof a !== 'object') return false
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false
    return a.every((item, idx) => bindingValueDeepEqual(item, b[idx]))
  }
  const ar = a as Record<string, unknown>
  const br = b as Record<string, unknown>
  const ak = Object.keys(ar)
  const bk = Object.keys(br)
  if (ak.length !== bk.length) return false
  return ak.every((key) => bindingValueDeepEqual(ar[key], br[key]))
}

function isEmptyBindingValue(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value === ''
  if (Array.isArray(value)) return value.length === 0
  if (typeof value === 'object') return Object.keys(value as Record<string, unknown>).length === 0
  return false
}

function cloneBindingValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(cloneBindingValue)
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {}
    Object.entries(value as Record<string, unknown>).forEach(([key, item]) => { out[key] = cloneBindingValue(item) })
    return out
  }
  return value
}

export function serializeTableBindingColumns(
  rawColumns: unknown[],
  options: { tree?: boolean; defaultColumn?: Record<string, unknown> } = {},
): Array<Record<string, unknown>> {
  const entries = Array.isArray(rawColumns) ? rawColumns : []
  const hasNested = entries.some((entry) => entry && typeof entry === 'object' && Array.isArray((entry as Record<string, unknown>).children) && ((entry as Record<string, unknown>).children as unknown[]).length > 0)
  const hasGroupPath = entries.some((entry) => entry && typeof entry === 'object' && String((entry as Record<string, unknown>).group ?? '').trim().length > 0)
  const source = hasNested ? entries : hasGroupPath ? buildNestedTableColumns(entries) : entries
  const defaultColumn = options.defaultColumn ?? {}
  const allowedFields: readonly string[] = options.tree
    ? [...TABLE_BINDING_COLUMN_FIELDS, ...TREE_TABLE_BINDING_COLUMN_FIELDS]
    : TABLE_BINDING_COLUMN_FIELDS
  const serializeNodes = (nodes: unknown[], prefix = ''): Array<Record<string, unknown>> => {
    const result: Array<Record<string, unknown>> = []
    nodes.forEach((entry, idx) => {
      if (entry === undefined || entry === null) return
      const rec: Record<string, unknown> = entry && typeof entry === 'object' && !Array.isArray(entry)
        ? { ...(entry as Record<string, unknown>) }
        : { displayName: String(entry) }
      const rawChildren = Array.isArray(rec.children) ? rec.children as unknown[] : []
      const rawName = rec.name ?? rec.field ?? rec.key
      const rawDisplay = rec.displayName ?? rec.label ?? rec.title
      const fallbackName = rawName !== undefined && rawName !== null && String(rawName).trim() !== ''
        ? String(rawName)
        : `col_${idx + 1}`
      const fallbackDisplay = rawDisplay !== undefined && rawDisplay !== null && String(rawDisplay).trim() !== ''
        ? String(rawDisplay)
        : fallbackName
      const out: Record<string, unknown> = {
        name: fallbackName,
        displayName: fallbackDisplay,
      }
      allowedFields.forEach((field) => {
        const value = rec[field]
        if (isEmptyBindingValue(value)) return
        const defaultValue = defaultColumn[field]
        if (defaultValue !== undefined && bindingValueDeepEqual(value, defaultValue)) return
        out[field] = cloneBindingValue(value)
      })
      if (rawChildren.length > 0) {
        const children = serializeNodes(rawChildren, `${prefix}${idx}.`)
        if (children.length > 0) out.children = children
      }
      result.push(out)
    })
    return result
  }
  return serializeNodes(source)
}

function serializeRowsRecursive(
  rows: unknown[],
  leafColumns: Array<{ name?: unknown; key?: unknown }>,
  tree: boolean,
): Array<Record<string, unknown>> {
  const allowedRowFields: readonly string[] = tree
    ? [...TABLE_BINDING_ROW_FIELDS, ...TREE_TABLE_BINDING_ROW_FIELDS]
    : TABLE_BINDING_ROW_FIELDS
  return rows.map((entry, rowIndex) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry as Record<string, unknown> : {}
    const displayName = String(rec.displayName ?? rec.label ?? rec.title ?? rec.name ?? `data${rowIndex + 1}`)
    const out: Record<string, unknown> = { displayName }
    if (rec.name !== undefined && rec.name !== null && String(rec.name) !== '' && String(rec.name) !== displayName) out.name = String(rec.name)
    if (rec.tag !== undefined && rec.tag !== null && String(rec.tag) !== '' && String(rec.tag) !== displayName && String(rec.tag) !== String(rec.name ?? '')) out.tag = String(rec.tag)
    const children = Array.isArray(rec.children) ? rec.children as unknown[] : []
    allowedRowFields.forEach((field) => {
      const value = rec[field]
      if (isEmptyBindingValue(value)) return
      if (field === 'visible' && value !== false) return
      if ((field === 'disabled' || field === 'selected' || field === 'expand' || field === 'lazy' || field === 'loading' || field === 'checked') && value !== true) return
      out[field] = cloneBindingValue(value)
    })
    const cells = Array.isArray(rec.cells) ? rec.cells : []
    const values = rec.values && typeof rec.values === 'object' && !Array.isArray(rec.values) ? rec.values as Record<string, unknown> : {}
    leafColumns.forEach((col, idx) => {
      const key = String(col.name || col.key || `col_${idx + 1}`)
      if (!key || key === 'displayName' || key === 'children' || key === 'cells' || key === 'values') return
      const value = cells[idx] !== undefined ? cells[idx] : values[key]
      out[key] = value === undefined || value === null ? '' : cloneBindingValue(value)
    })
    if (tree && children.length > 0) {
      out.children = serializeRowsRecursive(children, leafColumns, tree)
    }
    return out
  })
}

export function serializeTableBindingRows(
  rows: unknown[],
  leafColumns: unknown[],
  options: { tree?: boolean } = {},
): Array<Record<string, unknown>> {
  const cols = (Array.isArray(leafColumns) ? leafColumns : []).map((entry, idx) => {
    const rec = entry && typeof entry === 'object' && !Array.isArray(entry) ? entry as Record<string, unknown> : {}
    return {
      name: String(rec.name ?? rec.key ?? `col_${idx + 1}`),
      key: String(rec.key ?? rec.name ?? `col_${idx + 1}`),
    }
  })
  return serializeRowsRecursive(Array.isArray(rows) ? rows : [], cols, Boolean(options.tree))
}
