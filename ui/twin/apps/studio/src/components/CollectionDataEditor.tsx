import { CollapseImageDropField } from '@/components/inspector/CollapseStyleTables'
import { InspectorSubLayer, type InspectorSubLayerSection } from '@/components/inspector/InspectorSubLayer'
import { SelectFields, type FieldDef } from '@/components/inspector/SelectStyleTables'
import { Plus, Trash2 } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { createDefaultTreeTableColumns, createDefaultTreeTableRows, getListItems, getTreeItemDescendants, getTreeItems, listItemsToStorage, normalizeListItem, normalizeTreeTableColumns, normalizeTreeTableRows, createDefaultIconGroupItems, resolveIconGroupConfig, resolveTableConfig, serializeTreeItemForBinding, tableDefaultRows, treeItemsToStorage, type ListItemData, type TreeTableColumn, type TreeTableRowData } from '@twin-studio/engine-2d'
import type { Node2D } from '@twin-studio/schema'

type BindType = 'number' | 'string' | 'boolean' | 'object'
type RenderBind = (property: string, label: string, valueType: BindType, defaultValue: string | number | boolean) => ReactNode
function record(v: unknown): Record<string, any> { return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {} }

function BadgesDraftField({
  value,
  onChange,
  locale,
}: {
  value: ListItemData['badges']
  onChange: (next: ListItemData['badges']) => void
  locale: string
}) {
  const en = locale === 'en-US'
  const serialized = JSON.stringify(value ?? [], null, 0)
  const [draft, setDraft] = useState(serialized)
  useEffect(() => setDraft(serialized), [serialized])
  return (
    <div className="space-y-0.5">
      <span className="text-[10px] text-slate-400">{en ? 'Badges (JSON array)' : '徽章（JSON 数组）'}</span>
      <textarea
        rows={2}
        value={draft}
        placeholder='[{"icon":"","bodyColor":"","toolTip":""}]'
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => {
          try {
            const parsed = JSON.parse(draft || '[]')
            const next = Array.isArray(parsed)
              ? parsed.map((entry) => (typeof entry === 'string' ? { icon: entry } : entry && typeof entry === 'object' ? entry : { icon: String(entry ?? '') }))
              : []
            onChange(next)
            setDraft(JSON.stringify(next))
          } catch {
            setDraft(serialized)
          }
        }}
        className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-slate-200"
      />
    </div>
  )
}

export function ListDataEditor({ node, onChange, locale = 'zh-CN', renderBind, tree = false }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string; renderBind: RenderBind; tree?: boolean }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = record(node.widgetConfig)
  const key = tree ? 'treeConfig' : 'listConfig'
  const treeItemList = tree ? getTreeItems(node, locale) : null
  const items: ListItemData[] = treeItemList ?? getListItems(node, tree, locale)
  const [open, setOpen] = useState<number | null>(null)
  const saveItems = (next: ListItemData[]) => {
    const stored = tree ? treeItemsToStorage(next as never) : listItemsToStorage(next)
    onChange({
      widgetConfig: {
        ...wc,
        items: stored.items,
        [key]: { ...record(wc[key]), itemProps: stored.itemProps },
      } as Node2D['widgetConfig'],
    })
  }
  const patchItem = (idx: number, patch: Partial<ListItemData>) => {
    const current = items[idx]
    if (!current) return
    const merged = { ...current, ...patch }
    const nextItem = normalizeListItem(merged, String(merged.displayName || current.displayName || L('条目', 'Item')))
    saveItems(items.map((item, i) => (i === idx ? nextItem : item)))
  }
  const patchLabel = (idx: number, label: string) => {
    const current = items[idx]
    if (!current) return
    const next = { ...current, displayName: label, name: current.name === current.displayName ? label : current.name, tag: current.tag === current.displayName ? label : current.tag }
    saveItems(items.map((item, i) => (i === idx ? normalizeListItem(next, label) : item)))
  }
  const addItem = () => {
    const n = items.length + 1
    const label = tree ? L(`节点${n}`, `Node ${n}`) : L(`条目${n}`, `Item ${n}`)
    if (tree) {
      const level = 0
      saveItems([...items, { ...normalizeListItem(label, label), level }])
      return
    }
    saveItems([...items, normalizeListItem(label, label)])
  }
  const addChildItem = (idx: number) => {
    if (!tree) return
    const parent = items[idx]
    if (!parent) return
    const parentLevel = Number((parent as { level?: number }).level) || 0
    const descendants = getTreeItemDescendants(items as any, idx)
    const insertAt = idx + 1 + descendants.length
    const n = items.length + 1
    const label = L(`子节点${n}`, `Child ${n}`)
    const parentKey = String(parent.tag || parent.name || parent.displayName || '')
    const nextParent = { ...parent, expand: true }
    const nextChild = {
      ...normalizeListItem(label, label),
      level: parentLevel + 1,
      ...(parentKey ? { parent: parentKey } : {}),
    }
    const next = items.map((item, i) => (i === idx ? nextParent : item))
    next.splice(insertAt, 0, nextChild)
    saveItems(next)
  }
  const removeItem = (idx: number) => {
    if (items.length <= 1) return
    if (tree) {
      const descendants = new Set(getTreeItemDescendants(items as any, idx))
      saveItems(items.filter((_, i) => i !== idx && !descendants.has(i)))
    } else {
      saveItems(items.filter((_, i) => i !== idx))
    }
    setOpen((prev) => (prev === idx ? null : prev !== null && prev > idx ? prev - 1 : prev))
  }
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{tree ? L(`树节点（共 ${items.length} 项）`, `Tree nodes (${items.length})`) : L(`列表项（共 ${items.length} 项）`, `List items (${items.length})`)}</span>
        <button type="button" onClick={addItem} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"><Plus className="size-3" /> {tree ? L('根节点', 'Root Node') : L('条目', 'Item')}</button>
      </div>
      {items.map((item, idx) => {
        const isOpen = open === idx
        const label = item.displayName || item.name
        const itemLevel = tree ? Math.max(0, Number((item as { level?: number }).level) || 0) : 0
        const bindPayload: Record<string, unknown> = tree
          ? serializeTreeItemForBinding(items as any, idx)
          : (() => {
              const payload: Record<string, unknown> = { displayName: item.displayName }
              if (item.name && item.name !== item.displayName) payload.name = item.name
              if (item.icon) payload.icon = item.icon
              if (item.rowIcon) payload.rowIcon = item.rowIcon
              if (item.rowBackgroundImage) payload.rowBackgroundImage = item.rowBackgroundImage
              if (item.renderType) payload.renderType = item.renderType
              if (item.badges.length) payload.badges = item.badges
              return payload
            })()
        return (
          <div key={idx} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5" style={tree ? { marginLeft: Math.min(48, itemLevel * 12) } : undefined}>
            <div className="flex items-center gap-1">
              {tree && itemLevel > 0 ? <span className="w-3 shrink-0 text-center text-[9px] text-slate-600">└</span> : null}
              <input value={item.displayName} onChange={(e) => patchLabel(idx, e.target.value)} className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200" />
              {renderBind(`items[${idx}]`, label || `${L('条目', 'Item')} ${idx + 1}`, 'object', JSON.stringify(bindPayload))}
              <button type="button" title={L('属性', 'Properties')} onClick={() => setOpen(isOpen ? null : idx)} className={`rounded border px-1 py-0.5 text-[9px] ${isOpen ? 'border-sky-500/60 bg-sky-500/15 text-sky-300' : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'}`}>{L('属性', 'Props')}</button>
              {tree ? <button type="button" title={L('添加子节点', 'Add Child Node')} onClick={() => addChildItem(idx)} className="rounded border border-slate-700 p-0.5 text-sky-400 hover:border-sky-500 hover:bg-slate-800"><Plus className="size-3" /></button> : null}
              {items.length > 1 ? <button type="button" title={L('删除', 'Delete')} onClick={() => removeItem(idx)} className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"><Trash2 className="size-3" /></button> : null}
            </div>
            {isOpen ? (
              <div className="ml-4 space-y-1.5 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400">
                  <label className="inline-flex items-center gap-1"><input type="checkbox" checked={item.visible !== false} onChange={(e) => patchItem(idx, { visible: e.target.checked })} className="accent-sky-500" />{L('可见', 'Visible')}</label>
                  <label className="inline-flex items-center gap-1"><input type="checkbox" checked={Boolean(item.disabled)} onChange={(e) => patchItem(idx, { disabled: e.target.checked })} className="accent-sky-500" />{L('禁用', 'Disabled')}</label>
                  {tree ? <label className="inline-flex items-center gap-1"><input type="checkbox" checked={Boolean(item.expand)} onChange={(e) => patchItem(idx, { expand: e.target.checked })} className="accent-sky-500" />{L('展开', 'Expanded')}</label> : null}
                  {tree ? (
                    <label className="inline-flex items-center gap-1">
                      {L('层级', 'Level')}
                      <input
                        type="number"
                        min={0}
                        max={20}
                        value={itemLevel}
                        onChange={(e) => patchItem(idx, { level: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
                        className="w-12 rounded border border-slate-700 bg-slate-950 px-1 py-0.5 text-[10px] text-slate-200"
                      />
                    </label>
                  ) : null}
                </div>
                <div className="space-y-1">
                  <span className="block text-[10px] text-slate-400">{L('标识', 'Tag')}</span>
                  <input value={item.tag} onChange={(e) => patchItem(idx, { tag: e.target.value })} className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200" />
                </div>
                <div className="space-y-1">
                  <span className="block text-[10px] text-slate-400">{L('提示', 'Tooltip')}</span>
                  <input value={item.toolTip} onChange={(e) => patchItem(idx, { toolTip: e.target.value })} className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200" />
                </div>
                <label className="block space-y-0.5">
                  <span className="text-[10px] text-slate-400">{L('行类型', 'Render Type')}</span>
                  <select value={item.renderType} onChange={(e) => patchItem(idx, { renderType: e.target.value as ListItemData['renderType'] })} className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1 text-[10px] text-slate-200">
                    <option value="">{L('普通行', 'Normal')}</option>
                    <option value="separator">{L('分隔符', 'Separator')}</option>
                    <option value="title">{L('标题', 'Title')}</option>
                  </select>
                </label>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400">{L('图标', 'Icon')}</span>
                  <CollapseImageDropField label="" value={item.icon} locale={locale} kind="icon" onChange={(next) => patchItem(idx, { icon: next || '' })} />
                </div>
                <div className="space-y-1">
                  <span className="block text-[10px] text-slate-400">{L('图标着色', 'Icon Blend')}</span>
                  <input value={item.iconBlend} placeholder="rgba(255,255,255,1)" onChange={(e) => patchItem(idx, { iconBlend: e.target.value })} className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400">{L('行图标', 'Row Icon')}</span>
                  <CollapseImageDropField label="" value={item.rowIcon} locale={locale} kind="icon" onChange={(next) => patchItem(idx, { rowIcon: next || '' })} />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400">{L('行背景图片', 'Row Background Image')}</span>
                  <CollapseImageDropField label="" value={item.rowBackgroundImage} locale={locale} onChange={(next) => patchItem(idx, { rowBackgroundImage: next || '' })} />
                </div>
                <div className="space-y-1">
                  <span className="block text-[10px] text-slate-400">{L('行背景', 'Row Background')}</span>
                  <input value={item.rowBackground} placeholder="rgba(0,0,0,0)" onChange={(e) => patchItem(idx, { rowBackground: e.target.value })} className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200" />
                </div>
                <BadgesDraftField value={item.badges} locale={locale} onChange={(next) => patchItem(idx, { badges: next })} />
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}

function cloneTreeRowsForStorage(rows: TreeTableRowData[]): Array<Record<string, unknown>> {
  return rows.map((row) => {
    const out: Record<string, unknown> = {
      displayName: row.displayName,
      name: row.name,
      tag: row.tag,
      cells: row.cells,
      values: row.values,
      ...(row.id && row.id !== row.key ? { id: row.id } : {}),
      ...(row.children.length > 0 ? { children: cloneTreeRowsForStorage(row.children) } : {}),
      ...(row.expand ? { expand: true } : {}),
      ...(row.lazy ? { lazy: true } : {}),
      ...(row.loading ? { loading: true } : {}),
      ...(row.disabled ? { disabled: true } : {}),
      ...(row.visible === false ? { visible: false } : {}),
      ...(row.checkState ? { checkState: row.checkState } : {}),
      ...(row.selected ? { selected: true } : {}),
      ...(row.span ? { span: row.span } : {}),
      ...(row.toolTip ? { toolTip: row.toolTip } : {}),
      ...(row.icon ? { icon: row.icon } : {}),
      ...(row.iconBlend ? { iconBlend: row.iconBlend } : {}),
      ...(row.rowIcon ? { rowIcon: row.rowIcon } : {}),
      ...(row.rowBackgroundImage ? { rowBackgroundImage: row.rowBackgroundImage } : {}),
      ...(row.rowBackground ? { rowBackground: row.rowBackground } : {}),
      ...(row.badges.length > 0 ? { badges: row.badges } : {}),
    }
    return out
  })
}

function updateTreeRowsAtPath(
  rows: TreeTableRowData[],
  path: number[],
  updater: (row: TreeTableRowData) => TreeTableRowData,
): TreeTableRowData[] {
  const [head, ...rest] = path
  if (head === undefined) return rows
  return rows.map((row, idx) => {
    if (idx !== head) return row
    if (rest.length === 0) return updater(row)
    return { ...row, children: updateTreeRowsAtPath(row.children, rest, updater) }
  })
}

function removeTreeRowAtPath(rows: TreeTableRowData[], path: number[]): TreeTableRowData[] {
  const [head, ...rest] = path
  if (head === undefined) return rows
  if (rest.length === 0) return rows.filter((_, i) => i !== head)
  return rows.map((row, idx) => (idx === head ? { ...row, children: removeTreeRowAtPath(row.children, rest) } : row))
}

function remapTreeRowsForColumnTree(
  rows: TreeTableRowData[],
  oldColumns: TreeTableColumn[],
  nextColumns: TreeTableColumn[],
): TreeTableRowData[] {
  const mapped = remapRowsForColumnTree(rows, oldColumns, nextColumns)
  return mapped.map((row, idx) => ({
    ...row,
    children: remapTreeRowsForColumnTree(rows[idx]?.children ?? [], oldColumns, nextColumns),
  }))
}

function alignTreeRowCells(rows: TreeTableRowData[], count: number): TreeTableRowData[] {
  return rows.map((row) => ({
    ...row,
    cells: Array.from({ length: count }, (_, i) => row.cells?.[i] ?? ''),
    children: alignTreeRowCells(row.children, count),
  }))
}

function TreeTableDataEditor({ node, onChange, locale = 'zh-CN', renderBind }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string; renderBind: RenderBind }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = record(node.widgetConfig)
  const config = resolveTableConfig(wc, true)
  const defaultColumns = createDefaultTreeTableColumns(locale)
  const fallbackLabels = defaultColumns.map((col) => col.group ? `${col.group}/${col.displayName}` : col.displayName)
  const legacyLabels = node.tableColumns && node.tableColumns.length > 0 ? node.tableColumns : fallbackLabels
  const tempNode = { ...node, tableColumns: legacyLabels, widgetConfig: { ...wc, treeTableConfig: config } } as Node2D
  const columnTree = buildColumnTreeFromConfig(node, config, tempNode, locale, fallbackLabels)
  const columns = collectColumnLeaves(columnTree)
  const rows = Array.isArray(config.rows)
    ? (config.rows.length > 0 ? normalizeTreeTableRows(config.rows, columns, locale) : [])
    : createDefaultTreeTableRows(locale)
  const [columnLayerPath, setColumnLayerPath] = useState<number[] | null>(null)
  const [rowLayerPath, setRowLayerPath] = useState<number[] | null>(null)

  const saveAll = (nextTree: TableColumnNode[], nextRows: TreeTableRowData[]) => {
    const nextColumns = collectColumnLeaves(nextTree)
    const alignedRows = alignTreeRowCells(nextRows, nextColumns.length)
    const legacyCols = nextColumns.map((col) => col.group ? `${col.group}/${col.displayName}` : col.displayName)
    onChange({
      tableColumns: legacyCols,
      widgetConfig: {
        ...wc,
        treeTableConfig: {
          ...record(wc.treeTableConfig),
          columns: cloneColumnNodesForStorage(nextTree),
          rows: cloneTreeRowsForStorage(alignedRows),
        },
      } as Node2D['widgetConfig'],
    })
  }
  const saveColumnTree = (nextTree: TableColumnNode[], explicitRows?: TreeTableRowData[]) => {
    const nextColumns = collectColumnLeaves(nextTree)
    const nextRows = explicitRows ?? remapTreeRowsForColumnTree(rows, columns, nextColumns)
    saveAll(nextTree, nextRows)
  }
  const saveRows = (nextRows: TreeTableRowData[]) => saveAll(columnTree, nextRows)
  const patchColumn = (path: number[], patch: Partial<TreeTableColumn>) => {
    const nextTree = updateColumnNodeAt(columnTree, path, (col) => ({ ...col, ...patch, children: col.children }))
    saveColumnTree(nextTree)
  }
  const makeNewColumn = (seed: Partial<TreeTableColumn>, overrides: Partial<TreeTableColumn>): TableColumnNode => {
    const requestedKey = typeof overrides.key === 'string' && overrides.key ? overrides.key : nextTableColumnKey('col')
    const raw = { ...seed, ...overrides, key: requestedKey, group: '', children: undefined }
    const normalized = normalizeSingleTableColumn(tempNode, config, raw, locale)
    return { ...normalized, key: requestedKey, group: '', children: [] }
  }
  const addColumn = () => {
    const n = columns.length + 1
    const col = makeNewColumn(columns[0] ?? (defaultColumns[0] as TreeTableColumn), {
      name: `col_${n}`,
      displayName: L(`列${n}`, `Column ${n}`),
      width: undefined,
      minWidth: undefined,
      maxWidth: undefined,
      isTreeColumn: false,
      visible: true,
      align: 'left',
      headAlign: 'left',
      renderType: '',
      editable: false,
      sortable: false,
      filter: '',
      fixed: '',
      colSpan: 1,
    })
    saveColumnTree([...columnTree, col])
  }
  const addChildColumn = (path: number[]) => {
    const target = getColumnNodeAt(columnTree, path)
    if (!target) return
    const childCount = target.children.length + 1
    const child = makeNewColumn(target, {
      key: nextTableColumnKey(`${target.name || 'col'}_child`),
      name: target.children.length === 0 ? target.name : `${target.name || 'col'}_${childCount}`,
      displayName: `${target.displayName || target.name || L('列', 'Column')} ${childCount}`,
      group: '',
    })
    const nextTree = updateColumnNodeAt(columnTree, path, (node) => ({
      ...node,
      children: [...node.children, child],
    }))
    saveColumnTree(nextTree)
  }
  const removeColumn = (path: number[]) => {
    if (columns.length <= 1) return
    const nextTree = removeColumnNodeAt(columnTree, path)
    if (collectColumnLeaves(nextTree).length === 0) return
    saveColumnTree(nextTree)
    if (columnLayerPath) {
      const activePath = columnLayerPath.join('.')
      const removedPath = path.join('.')
      if (activePath === removedPath || activePath.startsWith(`${removedPath}.`)) setColumnLayerPath(null)
      else setColumnLayerPath((prev) => (prev && getColumnNodeAt(nextTree, prev) ? prev : null))
    }
  }
  const addRootRow = () => {
    const label = L(`行 ${rows.length + 1}`, `Row ${rows.length + 1}`)
    const base = normalizeTreeTableRows([{ displayName: label, cells: [label, ...columns.slice(1).map(() => '-')] }], columns, locale)[0]
    if (!base) return
    saveRows([...rows, base])
  }
  const addChildRow = (path: number[]) => {
    const n = countTreeRows(rows) + 1
    const label = L(`子节点${n}`, `Child ${n}`)
    const child = normalizeTreeTableRows([{ displayName: label, cells: [label, ...columns.slice(1).map(() => '-')] }], columns, locale)[0]
    if (!child) return
    saveRows(updateTreeRowsAtPath(rows, path, (row) => ({ ...row, expand: true, children: [...row.children, child] })))
  }
  const patchRow = (path: number[], patch: Partial<TreeTableRowData>) => {
    saveRows(updateTreeRowsAtPath(rows, path, (row) => ({ ...row, ...patch })))
  }
  const removeRow = (path: number[]) => {
    saveRows(removeTreeRowAtPath(rows, path))
    setRowLayerPath((prev) => (prev && prev.join('.') === path.join('.') ? null : prev))
  }
  const pathBindProp = (path: number[]) => {
    const [head, ...rest] = path
    let prop = `dataModel[${head ?? 0}]`
    rest.forEach((idx) => { prop += `.children[${idx}]` })
    return prop
  }
  const activeColumn = columnLayerPath ? getColumnNodeAt(columnTree, columnLayerPath) : undefined
  const activeRowPath = rowLayerPath
  const activeRow = activeRowPath ? getTreeRowAtPath(rows, activeRowPath) : undefined

  const columnBaseFields: FieldDef[] = [
    { kind: 'text', key: 'displayName', label: L('列标题', 'Column Title') },
    { kind: 'text', key: 'name', label: L('字段名', 'Field Name') },
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible') },
    { kind: 'bool', key: 'isTreeColumn', label: L('树形列', 'Tree Column') },
    { kind: 'text', key: 'width', label: L('列宽', 'Width'), placeholder: '0.3 / 120 / 20%' },
    { kind: 'number', key: 'minWidth', label: L('最小宽度', 'Min Width'), min: 0, fallback: 0 },
    { kind: 'number', key: 'maxWidth', label: L('最大宽度', 'Max Width'), min: 0, fallback: 0 },
    { kind: 'select', key: 'fixed', label: L('固定列', 'Fixed'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }] },
    { kind: 'number', key: 'colSpan', label: L('列合并数', 'Column Span'), min: 1, max: 20, fallback: 1 },
    { kind: 'bool', key: 'ignoreColumnLine', label: L('忽略列线', 'Ignore Column Line') },
    { kind: 'bool', key: 'ignoreRowLine', label: L('忽略行线', 'Ignore Row Line') },
    { kind: 'select', key: 'valueType', label: L('值类型', 'Value Type'), fallback: 'string', options: [{ value: 'string', label: L('字符串', 'String') }, { value: 'number', label: L('数值', 'Number') }, { value: 'date', label: L('日期', 'Date') }] },
    { kind: 'select', key: 'renderType', label: L('渲染类型', 'Render Type'), fallback: '', options: [{ value: '', label: L('普通', 'None') }, { value: 'index', label: L('序号', 'Index') }, { value: 'check', label: L('勾选', 'Check') }, { value: 'image', label: L('图片', 'Image') }, { value: 'dragger', label: L('拖拽', 'Dragger') }, { value: 'tag', label: L('标签', 'Tag') }, { value: 'button', label: L('按钮', 'Button') }] },
    { kind: 'image', key: 'renderImage', label: L('渲染图片', 'Render Image') },
    { kind: 'select', key: 'imageStretch', label: L('图片拉伸', 'Image Stretch'), fallback: 'fill', options: [{ value: 'fill', label: L('填充', 'Fill') }, { value: 'uniform', label: L('等比', 'Uniform') }, { value: 'centerUniform', label: L('居中等比', 'Center Uniform') }] },
    { kind: 'bool', key: 'canSelectAll', label: L('可全选', 'Select All') },
    { kind: 'number', key: 'indexNumDigits', label: L('序号位数', 'Index Digits'), min: 0, max: 10, fallback: 0 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'color', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'cellBackgroundImage', label: L('单元格背景图片', 'Cell Background Image') },
  ]
  const columnTextFields: FieldDef[] = [
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(99,164,255)' },
    { kind: 'font', key: 'labelFont', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'lineHeight', label: L('文本行高', 'Text Line Height'), min: 0, max: 200, fallback: 20 },
    { kind: 'select', key: 'textOverflow', label: L('文本溢出', 'Text Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('断词换行', 'Break Word') }] },
    { kind: 'text', key: 'textDecoration', label: L('文本装饰', 'Text Decoration') },
    { kind: 'color', key: 'labelShadowColor', label: L('文本阴影颜色', 'Text Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'labelShadowBlur', label: L('文本阴影模糊', 'Text Shadow Blur'), min: 0, max: 50, fallback: 0 },
    { kind: 'number', key: 'labelShadowOffsetX', label: L('文本阴影横偏移', 'Text Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'labelShadowOffsetY', label: L('文本阴影纵偏移', 'Text Shadow Offset Y'), fallback: 0 },
    { kind: 'text', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{value}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Format Function'), args: 'info, data, view' },
  ]
  const columnHeadFields: FieldDef[] = [
    { kind: 'select', key: 'headAlign', label: L('表头对齐', 'Header Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'color', key: 'headLabelColor', label: L('表头文本颜色', 'Header Text Color'), fallback: 'rgb(164,190,222)' },
    { kind: 'font', key: 'headLabelFont', label: L('表头字体', 'Header Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'headLineHeight', label: L('表头文本行高', 'Header Line Height'), min: 0, max: 200, fallback: 20 },
    { kind: 'select', key: 'headTextOverflow', label: L('表头文本溢出', 'Header Text Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('断词换行', 'Break Word') }] },
    { kind: 'color', key: 'headLabelShadowColor', label: L('表头阴影颜色', 'Header Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'headCellBackgroundImage', label: L('表头单元格背景图片', 'Header Cell Background Image') },
  ]
  const columnFooterFields: FieldDef[] = [
    { kind: 'text', key: 'footerText', label: L('表尾文本', 'Footer Text') },
    { kind: 'text', key: 'footerFormatter', label: L('表尾格式化文本', 'Footer Formatter'), placeholder: '{value}' },
    { kind: 'function', key: 'getFooterFormatter', label: L('表尾格式化函数', 'Footer Format Function'), args: 'info, data, view' },
    { kind: 'select', key: 'footerAlign', label: L('表尾对齐', 'Footer Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'color', key: 'footerLabelColor', label: L('表尾文本颜色', 'Footer Text Color'), fallback: 'rgb(255,255,255)' },
    { kind: 'font', key: 'footerLabelFont', label: L('表尾字体', 'Footer Font'), fallback: '14px arial, sans-serif' },
  ]
  const columnSortFields: FieldDef[] = [
    { kind: 'bool', key: 'sortable', label: L('可排序', 'Sortable') },
    { kind: 'bool', key: 'sortByRawValue', label: L('按原始值排序', 'Sort By Raw Value') },
    { kind: 'select', key: 'sortOrder', label: L('排序方向', 'Sort Order'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'asc', label: L('升序', 'Ascending') }, { value: 'desc', label: L('降序', 'Descending') }] },
    { kind: 'function', key: 'sortFunc', label: L('排序函数', 'Sort Function'), args: 'data1, data2, order' },
  ]
  const columnEditFields: FieldDef[] = [
    { kind: 'bool', key: 'editable', label: L('可编辑', 'Editable') },
    { kind: 'text', key: 'editorClass', label: L('编辑器类型', 'Editor Class') },
    { kind: 'multiline', key: 'editorOption', label: L('编辑器配置', 'Editor Option') },
    { kind: 'select', key: 'editorTrigger', label: L('触发类型', 'Trigger Type'), fallback: 'doubleClick', options: [{ value: 'doubleClick', label: L('双击', 'Double Click') }, { value: 'click', label: L('单击', 'Click') }, { value: 'none', label: L('无', 'None') }] },
    { kind: 'function', key: 'isEditable', label: L('可编辑函数', 'Editable Function'), args: 'info, data, view' },
  ]
  const columnFilterFields: FieldDef[] = [
    { kind: 'select', key: 'filter', label: L('过滤类型', 'Filter Type'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'category', label: L('分类', 'Category') }, { value: 'custom', label: L('自定义', 'Custom') }] },
    { kind: 'bool', key: 'headFilterRowEnabled', label: L('表头过滤行可用', 'Header Filter Row Enabled') },
    { kind: 'image', key: 'headFilterRowIcon', label: L('表头过滤行图标', 'Header Filter Row Icon') },
    { kind: 'function', key: 'filterFunc', label: L('过滤函数', 'Filter Function'), args: 'rowData, columnData' },
  ]
  const columnFunctionFields: FieldDef[] = [
    { kind: 'function', key: 'getLabelColor', label: L('文本颜色函数', 'Label Color Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getLabelFont', label: L('文本字体函数', 'Label Font Function'), args: 'info, data, view' },
    { kind: 'function', key: 'drawCell', label: L('单元格绘制', 'Draw Cell'), args: 'g, info, data, view' },
    { kind: 'function', key: 'drawHeadCell', label: L('表头绘制', 'Draw Header Cell'), args: 'g, info, data, view' },
  ]
  const columnSections: InspectorSubLayerSection[] = activeColumn && columnLayerPath ? [
    { id: 'base', label: L('基础', 'Basic'), defaultOpen: true, content: (
      <div className="space-y-2">
        <SelectFields value={activeColumn} fields={columnBaseFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} />
        {activeColumn.renderType === 'button' ? (
          <div className="space-y-1">
            <span className="block text-[10px] text-slate-400">{L('按钮模型（JSON）', 'Button Model (JSON)')}</span>
            <JsonField value={activeColumn.buttonStyle} onChange={(next) => patchColumn(columnLayerPath, { buttonStyle: record(next) })} />
          </div>
        ) : null}
      </div>
    ) },
    { id: 'text', label: L('文本', 'Text'), content: <SelectFields value={activeColumn} fields={columnTextFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
    { id: 'head', label: L('表头', 'Header'), content: <SelectFields value={activeColumn} fields={columnHeadFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
    { id: 'footer', label: L('表尾', 'Footer'), content: <SelectFields value={activeColumn} fields={columnFooterFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
    { id: 'sort', label: L('排序', 'Sort'), content: <SelectFields value={activeColumn} fields={columnSortFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
    { id: 'edit', label: L('编辑', 'Edit'), content: <SelectFields value={activeColumn} fields={columnEditFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
    { id: 'filter', label: L('过滤', 'Filter'), content: (
      <div className="space-y-2">
        <SelectFields value={activeColumn} fields={columnFilterFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} />
        <div className="space-y-1">
          <span className="block text-[10px] text-slate-400">{L('过滤下拉配置', 'Filter Dropdown Properties')}</span>
          <JsonField value={(activeColumn as Record<string, unknown>).filterDropdownProperties ?? {}} onChange={(next) => patchColumn(columnLayerPath, { filterDropdownProperties: next } as Partial<TreeTableColumn>)} />
        </div>
      </div>
    ) },
    { id: 'visualMap', label: L('视觉映射', 'Visual Map'), content: (
      <div className="space-y-1">
        <span className="block text-[10px] text-slate-400">{L('视觉映射配置', 'Visual Map')}</span>
        <JsonField value={(activeColumn as Record<string, unknown>).visualMap ?? {}} onChange={(next) => patchColumn(columnLayerPath, { visualMap: next } as Partial<TreeTableColumn>)} />
      </div>
    ) },
    { id: 'function', label: L('函数', 'Function'), content: <SelectFields value={activeColumn} fields={columnFunctionFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
  ] : []

  const rowBaseFields: FieldDef[] = [
    { kind: 'text', key: 'displayName', label: L('名称', 'Display Name') },
    { kind: 'text', key: 'name', label: L('标识名', 'Name') },
    { kind: 'text', key: 'tag', label: L('标签', 'Tag') },
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible') },
    { kind: 'bool', key: 'expand', label: L('展开', 'Expanded') },
    { kind: 'bool', key: 'disabled', label: L('禁用', 'Disabled') },
    { kind: 'bool', key: 'lazy', label: L('懒加载', 'Lazy') },
    { kind: 'bool', key: 'checked', label: L('勾选', 'Checked') },
    { kind: 'select', key: 'checkState', label: L('勾选状态', 'Check State'), fallback: '', options: [{ value: '', label: L('默认', 'Default') }, { value: 'checked', label: L('选中', 'Checked') }, { value: 'unchecked', label: L('未选', 'Unchecked') }, { value: 'indeterminate', label: L('半选', 'Indeterminate') }] },
    { kind: 'text', key: 'toolTip', label: L('提示', 'Tooltip') },
  ]
  const rowStyleFields: FieldDef[] = [
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'icon', key: 'rowIcon', label: L('行图标', 'Row Icon') },
    { kind: 'image', key: 'rowBackgroundImage', label: L('行背景图片', 'Row Background Image') },
    { kind: 'color', key: 'rowBackground', label: L('行背景', 'Row Background'), fallback: 'rgba(0,0,0,0)' },
  ]
  const rowSections: InspectorSubLayerSection[] = activeRow && activeRowPath ? [
    { id: 'base', label: L('基础', 'Basic'), defaultOpen: true, content: <SelectFields value={activeRow} fields={rowBaseFields} locale={locale} onChange={(p) => patchRow(activeRowPath, p as Partial<TreeTableRowData>)} /> },
    { id: 'style', label: L('样式', 'Style'), content: (
      <div className="space-y-2">
        <SelectFields value={activeRow} fields={rowStyleFields} locale={locale} onChange={(p) => patchRow(activeRowPath, p as Partial<TreeTableRowData>)} />
        <div className="space-y-1">
          <span className="block text-[10px] text-slate-400">{L('徽章配置', 'Badges')}</span>
          <JsonField value={activeRow.badges} onChange={(next) => patchRow(activeRowPath, { badges: Array.isArray(next) ? next : [] })} />
        </div>
      </div>
    ) },
    { id: 'data', label: L('数据', 'Data'), content: (
      <div className="space-y-2">
        {columns.map((col, ci) => (
          <label key={`${col.key}-${ci}`} className="block space-y-0.5">
            <span className="block whitespace-normal break-words text-[9px] leading-3 text-slate-500" title={col.displayName || col.name}>{col.displayName || col.name || `${L('列', 'Column')} ${ci + 1}`}</span>
            <input
              value={String(activeRow.cells?.[ci] ?? '')}
              onChange={(e) => {
                const value = e.target.value
                const nextCells = [...activeRow.cells]
                nextCells[ci] = value
                patchRow(activeRowPath, { cells: nextCells, values: { ...activeRow.values, [col.name]: value } })
              }}
              className="h-7 w-full rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-200 outline-none focus:border-sky-500"
            />
          </label>
        ))}
      </div>
    ) },
  ] : []

  const renderColumnNodes = (nodes: TableColumnNode[], parentPath: number[] = [], depth = 0): ReactNode[] => {
    return nodes.flatMap((col, idx) => {
      const path = [...parentPath, idx]
      const pathKey = path.join('.')
      const isParent = col.children.length > 0
      const bindPath = tableColumnBindPath(path)
      const nodePayload = cloneColumnNodesForStorage([col])[0]
      return [
        <div
          key={`${col.key}-${pathKey}`}
          className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5"
          style={{ marginLeft: Math.min(48, depth * 12) }}
        >
          <div className="flex items-center gap-1">
            <span className="w-3 shrink-0 text-center text-[9px] text-slate-500">{isParent ? '▾' : depth > 0 ? '└' : ''}</span>
            <input
              value={col.displayName}
              placeholder={L('列标题', 'Column Title')}
              onChange={(e) => patchColumn(path, { displayName: e.target.value })}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            {renderBind(bindPath, col.displayName || `${L('列', 'Column')} ${idx + 1}`, 'object', JSON.stringify(nodePayload))}
            <button type="button" title={L('属性', 'Properties')} onClick={() => setColumnLayerPath(path)} className={`rounded border px-1 py-0.5 text-[9px] ${columnLayerPath && columnLayerPath.join('.') === pathKey ? 'border-sky-500/60 bg-sky-500/15 text-sky-300' : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'}`}>{L('属性', 'Props')}</button>
            <button type="button" title={L('添加子节点', 'Add Child Node')} onClick={() => addChildColumn(path)} className="rounded border border-slate-700 p-0.5 text-sky-400 hover:border-sky-500 hover:bg-slate-800"><Plus className="size-3" /></button>
            {columns.length > 1 ? <button type="button" title={L('删除', 'Delete')} onClick={() => removeColumn(path)} className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"><Trash2 className="size-3" /></button> : null}
          </div>
        </div>,
        ...renderColumnNodes(col.children, path, depth + 1),
      ]
    })
  }

  const renderRows = (list: TreeTableRowData[], prefix: number[] = [], depth = 0): ReactNode[] => {
    return list.flatMap((row, idx) => {
      const path = [...prefix, idx]
      const pathKey = path.join('.')
      const rowBind = pathBindProp(path)
      const rowBindLabel = `${row.displayName || row.name || L('行', 'Row')}`
      return [
        <div key={pathKey} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5" style={{ marginLeft: Math.min(36, depth * 12) }}>
          <div className="flex items-center gap-1">
            {depth > 0 ? <span className="shrink-0 text-[9px] text-slate-600">└</span> : null}
            <input
              value={row.displayName}
              placeholder={L('行名称', 'Row Name')}
              onChange={(e) => {
                const value = e.target.value
                const nextCells = [...row.cells]
                if (nextCells.length === 0) nextCells.push(value)
                else if (String(nextCells[0] ?? '') === row.displayName) nextCells[0] = value
                patchRow(path, { displayName: value, name: row.name === row.displayName ? value : row.name, cells: nextCells })
              }}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            {renderBind(rowBind, rowBindLabel, 'object', JSON.stringify(cloneTreeRowsForStorage([row])[0]))}
            <button type="button" title={L('属性', 'Properties')} onClick={() => setRowLayerPath(path)} className={`rounded border px-1 py-0.5 text-[9px] ${rowLayerPath && rowLayerPath.join('.') === pathKey ? 'border-sky-500/60 bg-sky-500/15 text-sky-300' : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'}`}>{L('属性', 'Props')}</button>
            <button type="button" title={L('添加子节点', 'Add Child')} onClick={() => addChildRow(path)} className="rounded border border-slate-700 p-0.5 text-sky-400 hover:border-sky-500 hover:bg-slate-800"><Plus className="size-3" /></button>
            <button type="button" title={L('删除', 'Delete')} onClick={() => removeRow(path)} className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"><Trash2 className="size-3" /></button>
          </div>
        </div>,
        ...renderRows(row.children, path, depth + 1),
      ]
    })
  }

  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-1 rounded border border-dashed border-slate-700/70 px-1.5 py-1 text-[10px] text-slate-400">
          <span>{L(`列模型（共 ${columns.length} 列）`, `Column Model (${columns.length} columns)`)}</span>
          <button type="button" onClick={addColumn} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"><Plus className="size-3" /> {L('列', 'Column')}</button>
        </div>
        {renderColumnNodes(columnTree)}
        <div className="flex items-center justify-between border-t border-slate-800/80 pt-1 text-[10px] text-slate-400">
          <span>{L(`数据模型（共 ${countTreeRows(rows)} 行）`, `Data Model (${countTreeRows(rows)} rows)`)}</span>
          <button type="button" onClick={addRootRow} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"><Plus className="size-3" /> {L('行', 'Row')}</button>
        </div>
        {renderRows(rows)}
      </div>
      <InspectorSubLayer
        open={columnLayerPath !== null && Boolean(activeColumn)}
        onClose={() => setColumnLayerPath(null)}
        locale={locale}
        sections={columnSections}
        preview={activeColumn ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{activeColumn.displayName || activeColumn.name}</div> : undefined}
      />
      <InspectorSubLayer
        open={Boolean(activeRowPath && activeRow)}
        onClose={() => setRowLayerPath(null)}
        locale={locale}
        sections={rowSections}
        preview={activeRow ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{activeRow.displayName || activeRow.name}</div> : undefined}
      />
    </>
  )
}

function getTreeRowAtPath(rows: TreeTableRowData[], path: number[]): TreeTableRowData | undefined {
  const [head, ...rest] = path
  if (head === undefined) return undefined
  const row = rows[head]
  if (!row) return undefined
  if (rest.length === 0) return row
  return getTreeRowAtPath(row.children, rest)
}

function JsonField({ value, onChange }: { value: unknown; onChange: (next: unknown) => void }) {
  const text = JSON.stringify(value ?? {}, null, 0)
  return (
    <textarea
      key={text}
      rows={3}
      defaultValue={text}
      onBlur={(e) => {
        try {
          const parsed = JSON.parse(e.target.value || '{}')
          onChange(parsed)
        } catch {
          e.target.value = text
        }
      }}
      className="w-full resize-y rounded border border-slate-700 bg-slate-950 px-1.5 py-1 font-mono text-[10px] text-slate-200"
    />
  )
}

function countTreeRows(rows: TreeTableRowData[]): number {
  return rows.reduce((sum, row) => sum + 1 + countTreeRows(row.children), 0)
}

export function TableDataEditor({ node, onChange, locale = 'zh-CN', renderBind, tree = false }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string; renderBind: RenderBind; tree?: boolean }) {
  if (tree) return <TreeTableDataEditor node={node} onChange={onChange} locale={locale} renderBind={renderBind} />
  return <FlatTableDataEditor node={node} onChange={onChange} locale={locale} renderBind={renderBind} />
}

type TableColumnNode = TreeTableColumn & { children: TableColumnNode[] }

let tableColumnNodeSeq = 0
function nextTableColumnKey(prefix = 'col'): string {
  tableColumnNodeSeq += 1
  return `${prefix}_${Date.now().toString(36)}_${tableColumnNodeSeq}`
}

function normalizeSingleTableColumn(
  node: Node2D,
  config: ReturnType<typeof resolveTableConfig>,
  raw: unknown,
  locale: string,
): TreeTableColumn {
  const rec: Record<string, unknown> = raw && typeof raw === 'object' && !Array.isArray(raw)
    ? { ...(raw as Record<string, unknown>) }
    : { displayName: String(raw ?? '') }
  const rawKey = typeof rec.key === 'string' && rec.key ? rec.key : ''
  delete rec.group
  delete rec.children
  const normalized = normalizeTreeTableColumns(node, { ...config, columns: [rec] } as ReturnType<typeof resolveTableConfig>, locale)[0]
  if (!normalized) {
    return normalizeTreeTableColumns(node, { ...config, columns: [{ name: rawKey || 'col', displayName: rawKey || 'Column' }] } as ReturnType<typeof resolveTableConfig>, locale)[0]!
  }
  normalized.key = rawKey || nextTableColumnKey(normalized.name)
  return normalized
}

function buildColumnTreeFromConfig(
  node: Node2D,
  config: ReturnType<typeof resolveTableConfig>,
  tempNode: Node2D,
  locale: string,
  fallbackLabels: string[],
): TableColumnNode[] {
  const rawConfigCols = Array.isArray(config.columns) ? config.columns as unknown[] : []
  const hasNested = rawConfigCols.some((entry) => {
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return false
    const children = (entry as Record<string, unknown>).children
    return Array.isArray(children) && children.length > 0
  })
  const normalizeRawTree = (entries: unknown[], prefix = ''): TableColumnNode[] => {
    const result: TableColumnNode[] = []
    entries.forEach((entry, idx) => {
      if (entry === undefined || entry === null) return
      const raw: Record<string, unknown> = entry && typeof entry === 'object' && !Array.isArray(entry)
        ? { ...(entry as Record<string, unknown>) }
        : { displayName: String(entry) }
      const rawChildren = Array.isArray(raw.children) ? raw.children as unknown[] : []
      const base = normalizeSingleTableColumn(node, config, raw, locale)
      if (!raw.key) base.key = base.key || `${base.name || 'col'}-${prefix}${idx}`
      if (rawChildren.length > 0) {
        result.push({ ...base, group: '', children: normalizeRawTree(rawChildren, `${prefix}${idx}.`) })
      } else {
        result.push({ ...base, group: '', children: [] })
      }
    })
    return result
  }
  if (hasNested) return normalizeRawTree(rawConfigCols)

  let flat = normalizeTreeTableColumns(tempNode, config, locale)
  if (flat.length === 0) {
    flat = normalizeTreeTableColumns({ ...tempNode, tableColumns: fallbackLabels }, config, locale)
  }
  const roots: TableColumnNode[] = []
  const groups = new Map<string, TableColumnNode>()
  flat.forEach((col, idx) => {
    const segments = String(col.group ?? '').split('/').map((v) => v.trim()).filter(Boolean)
    let container = roots
    let prefix = ''
    segments.forEach((segment, depth) => {
      prefix = prefix ? `${prefix}/${segment}` : segment
      let group = groups.get(prefix)
      if (!group) {
        const base = normalizeSingleTableColumn(node, config, {
          key: `group-${prefix}-${idx}`,
          name: `group_${depth + 1}_${idx + 1}`,
          displayName: segment,
        }, locale)
        group = { ...base, group: '', children: [] }
        groups.set(prefix, group)
        container.push(group)
      }
      container = group.children
    })
    container.push({ ...col, group: '', children: [] })
  })
  return roots
}

function collectColumnLeaves(nodes: TableColumnNode[], ancestors: string[] = [], parentVisible = true): TreeTableColumn[] {
  const leaves: TreeTableColumn[] = []
  nodes.forEach((node) => {
    const visible = parentVisible && node.visible !== false
    if (node.children.length > 0) {
      const label = String(node.displayName || node.name || '').trim()
      leaves.push(...collectColumnLeaves(node.children, label ? [...ancestors, label] : ancestors, visible))
    } else {
      leaves.push({ ...node, group: ancestors.join('/'), visible })
    }
  })
  return leaves
}

function cloneColumnNodesForStorage(nodes: TableColumnNode[]): Array<Record<string, unknown>> {
  return nodes.map((node) => {
    const out: Record<string, unknown> = { ...node }
    delete out.group
    delete out.children
    if (node.children.length > 0) out.children = cloneColumnNodesForStorage(node.children)
    return out
  })
}

function getColumnNodeAt(nodes: TableColumnNode[], path: number[]): TableColumnNode | undefined {
  const [head, ...rest] = path
  if (head === undefined) return undefined
  const node = nodes[head]
  if (!node) return undefined
  if (rest.length === 0) return node
  return getColumnNodeAt(node.children, rest)
}

function updateColumnNodeAt(
  nodes: TableColumnNode[],
  path: number[],
  updater: (node: TableColumnNode) => TableColumnNode,
): TableColumnNode[] {
  const [head, ...rest] = path
  if (head === undefined) return nodes
  return nodes.map((node, idx) => {
    if (idx !== head) return node
    if (rest.length === 0) return updater(node)
    return { ...node, children: updateColumnNodeAt(node.children, rest, updater) }
  })
}

function removeColumnNodeAt(nodes: TableColumnNode[], path: number[]): TableColumnNode[] {
  const [head, ...rest] = path
  if (head === undefined) return nodes
  if (rest.length === 0) return nodes.filter((_, idx) => idx !== head)
  return nodes.map((node, idx) => (idx === head ? { ...node, children: removeColumnNodeAt(node.children, rest) } : node))
}

function tableColumnBindPath(path: number[]): string {
  if (path.length === 0) return 'columnModel'
  let out = `columnModel[${path[0]}]`
  path.slice(1).forEach((idx) => { out += `.children[${idx}]` })
  return out
}

function remapRowsForColumnTree(
  rows: TreeTableRowData[],
  oldColumns: TreeTableColumn[],
  nextColumns: TreeTableColumn[],
): TreeTableRowData[] {
  const oldByKey = new Map(oldColumns.map((col, idx) => [col.key, idx]))
  const oldByName = new Map<string, number>()
  oldColumns.forEach((col, idx) => {
    if (col.name && !oldByName.has(col.name)) oldByName.set(col.name, idx)
  })
  return rows.map((row) => {
    const oldCells = Array.isArray(row.cells) ? row.cells : []
    const nextCells = nextColumns.map((col) => {
      const oldIdx = oldByKey.get(col.key) ?? (col.name ? oldByName.get(col.name) : undefined) ?? -1
      return oldIdx >= 0 ? oldCells[oldIdx] ?? '' : ''
    })
    const nextValues: Record<string, unknown> = { ...row.values }
    nextColumns.forEach((col, idx) => { if (col.name) nextValues[col.name] = nextCells[idx] })
    return { ...row, cells: nextCells, values: nextValues }
  })
}

function FlatTableDataEditor({ node, onChange, locale = 'zh-CN', renderBind, tree = false }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string; renderBind: RenderBind; tree?: boolean }) {
  const en = locale === 'en-US'
  const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = record(node.widgetConfig)
  const config = resolveTableConfig(wc, tree)
  const fallbackLabels = en ? ['Device Name', 'Status', 'Power'] : ['设备名称', '状态', '功率']
  const legacyLabels = node.tableColumns && node.tableColumns.length > 0 ? node.tableColumns : fallbackLabels
  const tempNode = { ...node, tableColumns: legacyLabels, widgetConfig: { ...wc, tableConfig: config } } as Node2D
  const columnTree = buildColumnTreeFromConfig(node, config, tempNode, locale, fallbackLabels)
  const columns = collectColumnLeaves(columnTree)
  const rows = Array.isArray(config.rows)
    ? normalizeTreeTableRows(config.rows, columns, locale)
    : normalizeTreeTableRows(tableDefaultRows(locale, Math.max(1, columns.length)).map((cells) => ({ cells })), columns, locale)
  const [dragRow, setDragRow] = useState<number | null>(null)
  const [dragRowOver, setDragRowOver] = useState<number | null>(null)
  const [columnLayerPath, setColumnLayerPath] = useState<number[] | null>(null)
  const [rowLayerIndex, setRowLayerIndex] = useState<number | null>(null)

  const saveAll = (nextTree: TableColumnNode[], nextRows: TreeTableRowData[]) => {
    const nextLeaves = collectColumnLeaves(nextTree)
    const alignedRows = nextRows.map((row) => ({
      ...row,
      cells: Array.from({ length: nextLeaves.length }, (_, i) => row.cells?.[i] ?? ''),
    }))
    const labels = nextLeaves.map((col) => (col.group ? `${col.group}/${col.displayName}` : col.displayName))
    onChange({
      tableColumns: labels,
      widgetConfig: {
        ...wc,
        tableConfig: {
          ...record(wc.tableConfig),
          columns: cloneColumnNodesForStorage(nextTree),
          rows: cloneTreeRowsForStorage(alignedRows),
        },
      } as Node2D['widgetConfig'],
    })
  }
  const saveColumnTree = (nextTree: TableColumnNode[], explicitRows?: TreeTableRowData[]) => {
    const nextColumns = collectColumnLeaves(nextTree)
    const nextRows = explicitRows ?? remapRowsForColumnTree(rows, columns, nextColumns)
    saveAll(nextTree, nextRows)
  }
  const saveRows = (nextRows: TreeTableRowData[]) => saveAll(columnTree, nextRows)
  const patchColumn = (path: number[], patch: Partial<TreeTableColumn>) => {
    const nextTree = updateColumnNodeAt(columnTree, path, (col) => ({ ...col, ...patch, children: col.children }))
    saveColumnTree(nextTree)
  }
  const patchRow = (index: number, patch: Partial<TreeTableRowData>) => {
    saveRows(rows.map((row, i) => (i === index ? { ...row, ...patch } : row)))
  }
  const makeNewColumn = (seed: Partial<TreeTableColumn>, overrides: Partial<TreeTableColumn>): TableColumnNode => {
    const requestedKey = typeof overrides.key === 'string' && overrides.key ? overrides.key : nextTableColumnKey('col')
    const raw = { ...seed, ...overrides, key: requestedKey, group: '', children: undefined }
    const normalized = normalizeSingleTableColumn(tempNode, config, raw, locale)
    return { ...normalized, key: requestedKey, group: '', children: [] }
  }
  const addColumn = () => {
    const n = columns.length + 1
    const col = makeNewColumn(columns[0] ?? ({} as TreeTableColumn), {
      name: `col_${n}`,
      displayName: L(`列${n}`, `Column ${n}`),
      width: undefined,
      minWidth: undefined,
      maxWidth: undefined,
      visible: true,
      isTreeColumn: false,
      align: 'left',
      headAlign: 'left',
      renderType: '',
      editable: false,
      sortable: false,
      filter: '',
      fixed: '',
      colSpan: 1,
    })
    const nextTree = [...columnTree, col]
    saveColumnTree(nextTree)
  }
  const addChildColumn = (path: number[]) => {
    const target = getColumnNodeAt(columnTree, path)
    if (!target) return
    const childCount = target.children.length + 1
    const child = makeNewColumn(target, {
      key: nextTableColumnKey(`${target.name || 'col'}_child`),
      name: target.children.length === 0 ? target.name : `${target.name || 'col'}_${childCount}`,
      displayName: `${target.displayName || target.name || L('列', 'Column')} ${childCount}`,
      group: '',
    })
    const nextTree = updateColumnNodeAt(columnTree, path, (node) => ({
      ...node,
      children: [...node.children, child],
    }))
    saveColumnTree(nextTree)
  }
  const removeColumn = (path: number[]) => {
    if (collectColumnLeaves(columnTree).length <= 1) return
    const nextTree = removeColumnNodeAt(columnTree, path)
    if (collectColumnLeaves(nextTree).length === 0) return
    saveColumnTree(nextTree)
    if (columnLayerPath) {
      const activePath = columnLayerPath.join('.')
      const removedPath = path.join('.')
      if (activePath === removedPath || activePath.startsWith(`${removedPath}.`)) setColumnLayerPath(null)
      else setColumnLayerPath((prev) => (prev && getColumnNodeAt(nextTree, prev) ? prev : null))
    }
  }
  const addRow = () => {
    const n = rows.length + 1
    const label = L(`数据${n}`, `data${n}`)
    const cells = columns.map((_col, i) => (i === 0 ? label : ''))
    const values: Record<string, unknown> = {}
    columns.forEach((col, i) => { if (col.name) values[col.name] = cells[i] })
    const row = normalizeTreeTableRows([{ displayName: label, name: label, tag: label, cells, values }], columns, locale)[0]
    if (row) saveRows([...rows, row])
  }
  const removeRow = (index: number) => {
    if (rows.length <= 1) return
    saveRows(rows.filter((_, i) => i !== index))
    setRowLayerIndex((prev) => (prev === index ? null : prev !== null && prev > index ? prev - 1 : prev))
  }
  const reorderRow = (from: number, target: number) => {
    if (from === target) return
    const next = [...rows]
    const [moved] = next.splice(from, 1)
    if (!moved) return
    const insertAt = from < target ? target - 1 : target
    next.splice(Math.max(0, Math.min(next.length, insertAt)), 0, moved)
    saveRows(next)
  }

  const activeColumn = columnLayerPath ? getColumnNodeAt(columnTree, columnLayerPath) : undefined
  const activeRow = rowLayerIndex !== null ? rows[rowLayerIndex] : undefined

  const columnBaseFields: FieldDef[] = [
    { kind: 'text', key: 'displayName', label: L('列标题', 'Column Title') },
    { kind: 'text', key: 'name', label: L('字段名', 'Field Name') },
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible') },
    { kind: 'text', key: 'width', label: L('列宽', 'Width'), placeholder: '0.3 / 120 / 20%' },
    { kind: 'number', key: 'minWidth', label: L('最小宽度', 'Min Width'), min: 0, fallback: 0 },
    { kind: 'number', key: 'maxWidth', label: L('最大宽度', 'Max Width'), min: 0, fallback: 0 },
    { kind: 'select', key: 'fixed', label: L('固定列', 'Fixed'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'left', label: L('左侧', 'Left') }, { value: 'right', label: L('右侧', 'Right') }] },
    { kind: 'number', key: 'colSpan', label: L('列合并数', 'Column Span'), min: 1, max: 20, fallback: 1 },
    { kind: 'bool', key: 'ignoreColumnLine', label: L('忽略列线', 'Ignore Column Line') },
    { kind: 'bool', key: 'ignoreRowLine', label: L('忽略行线', 'Ignore Row Line') },
    { kind: 'select', key: 'valueType', label: L('值类型', 'Value Type'), fallback: 'string', options: [{ value: 'string', label: L('字符串', 'String') }, { value: 'number', label: L('数值', 'Number') }, { value: 'date', label: L('日期', 'Date') }] },
    { kind: 'select', key: 'renderType', label: L('渲染类型', 'Render Type'), fallback: '', options: [{ value: '', label: L('普通', 'None') }, { value: 'index', label: L('序号', 'Index') }, { value: 'check', label: L('勾选', 'Check') }, { value: 'image', label: L('图片', 'Image') }, { value: 'dragger', label: L('拖拽', 'Dragger') }, { value: 'tag', label: L('标签', 'Tag') }, { value: 'button', label: L('按钮', 'Button') }] },
    { kind: 'image', key: 'renderImage', label: L('渲染图片', 'Render Image') },
    { kind: 'select', key: 'imageStretch', label: L('图片拉伸', 'Image Stretch'), fallback: 'fill', options: [{ value: 'fill', label: L('填充', 'Fill') }, { value: 'uniform', label: L('等比', 'Uniform') }, { value: 'centerUniform', label: L('居中等比', 'Center Uniform') }] },
    { kind: 'bool', key: 'canSelectAll', label: L('可全选', 'Select All') },
    { kind: 'number', key: 'indexNumDigits', label: L('序号位数', 'Index Digits'), min: 0, max: 10, fallback: 0 },
    { kind: 'spacing', key: 'padding', label: L('内边距', 'Padding'), fallback: [0, 0, 0, 0] },
    { kind: 'color', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'cellBackgroundImage', label: L('单元格背景图片', 'Cell Background Image') },
  ]
  const columnTextFields: FieldDef[] = [
    { kind: 'select', key: 'align', label: L('水平对齐', 'Horizontal Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'color', key: 'labelColor', label: L('文本颜色', 'Text Color'), fallback: 'rgb(99,164,255)' },
    { kind: 'font', key: 'labelFont', label: L('字体', 'Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'lineHeight', label: L('文本行高', 'Text Line Height'), min: 0, max: 200, fallback: 20 },
    { kind: 'select', key: 'textOverflow', label: L('文本溢出', 'Text Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('断词换行', 'Break Word') }] },
    { kind: 'text', key: 'textDecoration', label: L('文本装饰', 'Text Decoration') },
    { kind: 'color', key: 'labelShadowColor', label: L('文本阴影颜色', 'Text Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'number', key: 'labelShadowBlur', label: L('文本阴影模糊', 'Text Shadow Blur'), min: 0, max: 50, fallback: 0 },
    { kind: 'number', key: 'labelShadowOffsetX', label: L('文本阴影横偏移', 'Text Shadow Offset X'), fallback: 0 },
    { kind: 'number', key: 'labelShadowOffsetY', label: L('文本阴影纵偏移', 'Text Shadow Offset Y'), fallback: 0 },
    { kind: 'text', key: 'formatter', label: L('格式化文本', 'Formatter'), placeholder: '{value}' },
    { kind: 'function', key: 'getFormatter', label: L('格式化函数', 'Format Function'), args: 'info, data, view' },
  ]
  const columnHeadFields: FieldDef[] = [
    { kind: 'select', key: 'headAlign', label: L('表头对齐', 'Header Align'), fallback: 'left', options: [{ value: 'left', label: L('左对齐', 'Left') }, { value: 'center', label: L('居中', 'Center') }, { value: 'right', label: L('右对齐', 'Right') }] },
    { kind: 'color', key: 'headLabelColor', label: L('表头文本颜色', 'Header Text Color'), fallback: 'rgb(164,190,222)' },
    { kind: 'font', key: 'headLabelFont', label: L('表头字体', 'Header Font'), fallback: '14px arial, sans-serif' },
    { kind: 'number', key: 'headLineHeight', label: L('表头文本行高', 'Header Line Height'), min: 0, max: 200, fallback: 20 },
    { kind: 'select', key: 'headTextOverflow', label: L('表头文本溢出', 'Header Text Overflow'), fallback: 'clip', options: [{ value: 'clip', label: L('裁剪', 'Clip') }, { value: 'ellipsis', label: L('省略号', 'Ellipsis') }, { value: 'break', label: L('换行', 'Break') }, { value: 'breakWord', label: L('断词换行', 'Break Word') }] },
    { kind: 'color', key: 'headLabelShadowColor', label: L('表头阴影颜色', 'Header Shadow Color'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'image', key: 'headCellBackgroundImage', label: L('表头单元格背景图片', 'Header Cell Background Image') },
  ]
  const columnSortFields: FieldDef[] = [
    { kind: 'bool', key: 'sortable', label: L('可排序', 'Sortable') },
    { kind: 'bool', key: 'sortByRawValue', label: L('按原始值排序', 'Sort By Raw Value') },
    { kind: 'select', key: 'sortOrder', label: L('排序方向', 'Sort Order'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'asc', label: L('升序', 'Ascending') }, { value: 'desc', label: L('降序', 'Descending') }] },
    { kind: 'function', key: 'sortFunc', label: L('排序函数', 'Sort Function'), args: 'data1, data2, order' },
  ]
  const columnEditFields: FieldDef[] = [
    { kind: 'bool', key: 'editable', label: L('可编辑', 'Editable') },
    { kind: 'text', key: 'editorClass', label: L('编辑器类型', 'Editor Class') },
    { kind: 'multiline', key: 'editorOption', label: L('编辑器配置', 'Editor Option') },
    { kind: 'select', key: 'editorTrigger', label: L('触发类型', 'Trigger Type'), fallback: 'doubleClick', options: [{ value: 'doubleClick', label: L('双击', 'Double Click') }, { value: 'click', label: L('单击', 'Click') }, { value: 'none', label: L('无', 'None') }] },
    { kind: 'function', key: 'isEditable', label: L('可编辑函数', 'Editable Function'), args: 'info, data, view' },
  ]
  const columnFilterFields: FieldDef[] = [
    { kind: 'select', key: 'filter', label: L('过滤类型', 'Filter Type'), fallback: '', options: [{ value: '', label: L('无', 'None') }, { value: 'category', label: L('分类', 'Category') }, { value: 'custom', label: L('自定义', 'Custom') }] },
    { kind: 'bool', key: 'headFilterRowEnabled', label: L('表头过滤行可用', 'Header Filter Row Enabled') },
    { kind: 'image', key: 'headFilterRowIcon', label: L('表头过滤行图标', 'Header Filter Row Icon') },
    { kind: 'function', key: 'filterFunc', label: L('过滤函数', 'Filter Function'), args: 'rowData, columnData' },
  ]
  const columnFunctionFields: FieldDef[] = [
    { kind: 'function', key: 'getLabelColor', label: L('文本颜色函数', 'Label Color Function'), args: 'info, data, view' },
    { kind: 'function', key: 'getLabelFont', label: L('文本字体函数', 'Label Font Function'), args: 'info, data, view' },
    { kind: 'function', key: 'drawCell', label: L('单元格绘制', 'Draw Cell'), args: 'g, info, data, view' },
    { kind: 'function', key: 'drawHeadCell', label: L('表头绘制', 'Draw Header Cell'), args: 'g, info, data, view' },
  ]
  const columnSections: InspectorSubLayerSection[] = activeColumn && columnLayerPath ? [
    { id: 'base', label: L('基础', 'Basic'), defaultOpen: true, content: <SelectFields value={activeColumn} fields={columnBaseFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
    { id: 'text', label: L('文本', 'Text'), content: <SelectFields value={activeColumn} fields={columnTextFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
    { id: 'head', label: L('表头', 'Header'), content: <SelectFields value={activeColumn} fields={columnHeadFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
    { id: 'sort', label: L('排序', 'Sort'), content: <SelectFields value={activeColumn} fields={columnSortFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
    { id: 'edit', label: L('编辑', 'Edit'), content: <SelectFields value={activeColumn} fields={columnEditFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
    { id: 'filter', label: L('过滤', 'Filter'), content: (
      <div className="space-y-2">
        <SelectFields value={activeColumn} fields={columnFilterFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} />
        <div className="space-y-1">
          <span className="block text-[10px] text-slate-400">{L('过滤下拉配置', 'Filter Dropdown Properties')}</span>
          <JsonField value={(activeColumn as Record<string, unknown>).filterDropdownProperties ?? {}} onChange={(next) => patchColumn(columnLayerPath, { filterDropdownProperties: next } as Partial<TreeTableColumn>)} />
        </div>
      </div>
    ) },
    { id: 'visualMap', label: L('视觉映射', 'Visual Map'), content: (
      <div className="space-y-1">
        <span className="block text-[10px] text-slate-400">{L('视觉映射配置', 'Visual Map')}</span>
        <JsonField value={(activeColumn as Record<string, unknown>).visualMap ?? {}} onChange={(next) => patchColumn(columnLayerPath, { visualMap: next } as Partial<TreeTableColumn>)} />
      </div>
    ) },
    { id: 'function', label: L('函数', 'Function'), content: <SelectFields value={activeColumn} fields={columnFunctionFields} locale={locale} onChange={(p) => patchColumn(columnLayerPath, p)} /> },
  ] : []

  const rowBaseFields: FieldDef[] = [
    { kind: 'text', key: 'displayName', label: L('名称', 'Display Name') },
    { kind: 'text', key: 'name', label: L('标识名', 'Name') },
    { kind: 'text', key: 'tag', label: L('标签', 'Tag') },
    { kind: 'bool', key: 'visible', label: L('可见', 'Visible') },
    { kind: 'bool', key: 'disabled', label: L('禁用', 'Disabled') },
    { kind: 'text', key: 'toolTip', label: L('提示', 'Tooltip') },
  ]
  const rowIconFields: FieldDef[] = [
    { kind: 'icon', key: 'icon', label: L('图标', 'Icon') },
    { kind: 'color', key: 'iconBlend', label: L('图标着色', 'Icon Blend'), fallback: 'rgba(0,0,0,0)' },
    { kind: 'icon', key: 'rowIcon', label: L('行图标', 'Row Icon') },
    { kind: 'image', key: 'rowBackgroundImage', label: L('行背景图片', 'Row Background Image') },
    { kind: 'color', key: 'rowBackground', label: L('行背景', 'Row Background'), fallback: 'rgba(0,0,0,0)' },
  ]
  const rowStateFields: FieldDef[] = [
    { kind: 'bool', key: 'checked', label: L('勾选', 'Checked') },
    { kind: 'bool', key: 'selected', label: L('选中', 'Selected') },
    { kind: 'select', key: 'checkState', label: L('勾选状态', 'Check State'), fallback: '', options: [{ value: '', label: L('默认', 'Default') }, { value: 'checked', label: L('选中', 'Checked') }, { value: 'unchecked', label: L('未选', 'Unchecked') }, { value: 'indeterminate', label: L('半选', 'Indeterminate') }] },
  ]
  const rowDataFields = activeRow && rowLayerIndex !== null ? (
    <div className="space-y-1">
      <span className="block text-[10px] text-slate-400">{L('数据', 'Data')}</span>
      <div className="grid grid-cols-[minmax(0,110px)_minmax(0,1fr)] items-center gap-x-1.5 gap-y-1">
        {columns.map((col, ci) => (
          <label key={`${col.key}-${ci}`} className="contents">
            <span className="truncate text-[10px] text-slate-400" title={col.displayName || col.name}>{col.displayName || col.name || `${L('列', 'Column')} ${ci + 1}`}</span>
            <input
              value={String(activeRow.cells?.[ci] ?? '')}
              onChange={(e) => {
                const value = e.target.value
                const nextCells = Array.from({ length: columns.length }, (_, idx) => idx === ci ? value : String(activeRow.cells?.[idx] ?? ''))
                patchRow(rowLayerIndex, { cells: nextCells, values: { ...activeRow.values, ...(col.name ? { [col.name]: value } : {}) } })
              }}
              className="h-7 min-w-0 rounded border border-slate-700 bg-slate-950 px-1.5 text-[10px] text-slate-200 outline-none focus:border-sky-500"
            />
          </label>
        ))}
      </div>
    </div>
  ) : null
  const rowSections: InspectorSubLayerSection[] = activeRow && rowLayerIndex !== null ? [
    { id: 'base', label: L('基础', 'Basic'), defaultOpen: true, content: (
      <div className="space-y-2">
        <SelectFields value={activeRow} fields={rowBaseFields} locale={locale} onChange={(p) => patchRow(rowLayerIndex, p as Partial<TreeTableRowData>)} />
        {rowDataFields}
      </div>
    ) },
    { id: 'icon', label: L('图标与背景', 'Icon & Background'), content: <SelectFields value={activeRow} fields={rowIconFields} locale={locale} onChange={(p) => patchRow(rowLayerIndex, p as Partial<TreeTableRowData>)} /> },
    { id: 'state', label: L('状态', 'State'), content: (
      <div className="space-y-2">
        <SelectFields value={activeRow} fields={rowStateFields} locale={locale} onChange={(p) => patchRow(rowLayerIndex, p as Partial<TreeTableRowData>)} />
        <div className="space-y-1">
          <span className="block text-[10px] text-slate-400">{L('徽章配置', 'Badges')}</span>
          <JsonField value={activeRow.badges} onChange={(next) => patchRow(rowLayerIndex, { badges: Array.isArray(next) ? next : [] })} />
        </div>
      </div>
    ) },
  ] : []

  const renderColumnNodes = (nodes: TableColumnNode[], parentPath: number[] = [], depth = 0): ReactNode[] => {
    return nodes.flatMap((col, idx) => {
      const path = [...parentPath, idx]
      const pathKey = path.join('.')
      const isParent = col.children.length > 0
      const bindPath = tableColumnBindPath(path)
      const nodePayload = cloneColumnNodesForStorage([col])[0]
      return [
        <div
          key={`${col.key}-${pathKey}`}
          className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5"
          style={{ marginLeft: Math.min(48, depth * 12) }}
        >
          <div className="flex items-center gap-1">
            <span className="w-3 shrink-0 text-center text-[9px] text-slate-500">{isParent ? '▾' : depth > 0 ? '└' : ''}</span>
            <input
              value={col.displayName}
              placeholder={L('列标题', 'Column Title')}
              onChange={(e) => patchColumn(path, { displayName: e.target.value })}
              className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
            />
            {renderBind(bindPath, col.displayName || `${L('列', 'Column')} ${idx + 1}`, 'object', JSON.stringify(nodePayload))}
            <button type="button" title={L('属性', 'Properties')} onClick={() => setColumnLayerPath(path)} className={`rounded border px-1 py-0.5 text-[9px] ${columnLayerPath && columnLayerPath.join('.') === pathKey ? 'border-sky-500/60 bg-sky-500/15 text-sky-300' : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'}`}>{L('属性', 'Props')}</button>
            <button type="button" title={L('添加子节点', 'Add Child Node')} onClick={() => addChildColumn(path)} className="rounded border border-slate-700 p-0.5 text-sky-400 hover:border-sky-500 hover:bg-slate-800"><Plus className="size-3" /></button>
            {columns.length > 1 ? <button type="button" title={L('删除', 'Delete')} onClick={() => removeColumn(path)} className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"><Trash2 className="size-3" /></button> : null}
          </div>
        </div>,
        ...renderColumnNodes(col.children, path, depth + 1),
      ]
    })
  }

  return (
    <>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-1 rounded border border-dashed border-slate-700/70 px-1.5 py-1 text-[10px] text-slate-400">
          <span>{L(`列模型（共 ${columns.length} 列）`, `Column Model (${columns.length} columns)`)}</span>
          <span className="flex items-center gap-1">
            <button type="button" onClick={addColumn} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"><Plus className="size-3" /> {L('列', 'Column')}</button>
          </span>
        </div>
        {renderColumnNodes(columnTree)}
        <div className="flex items-center justify-between gap-1 border-t border-slate-800/80 pt-1 text-[10px] text-slate-400">
          <span>{L(`数据模型（共 ${rows.length} 行）`, `Data Model (${rows.length} rows)`)}</span>
          <button type="button" onClick={addRow} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"><Plus className="size-3" /> {L('行', 'Row')}</button>
        </div>
        {rows.map((row, rIdx) => (
          <div
            key={`${row.key}-${rIdx}`}
            draggable
            onDragStart={(e) => { setDragRow(rIdx); e.dataTransfer.effectAllowed = 'move' }}
            onDragEnd={() => { setDragRow(null); setDragRowOver(null) }}
            onDragOver={(e) => { e.preventDefault(); if (dragRow !== null && dragRow !== rIdx) setDragRowOver(rIdx) }}
            onDragLeave={() => setDragRowOver((prev) => (prev === rIdx ? null : prev))}
            onDrop={(e) => {
              e.preventDefault()
              if (dragRow !== null) reorderRow(dragRow, rIdx)
              setDragRow(null)
              setDragRowOver(null)
            }}
            className={`space-y-1 rounded border p-1.5 ${dragRowOver === rIdx ? 'border-sky-500 bg-sky-500/10' : 'border-slate-800/80 bg-slate-900/40'}`}
          >
            <div className="flex items-center gap-1">
              <span className="cursor-grab text-[9px] text-slate-600">⋮⋮</span>
              <input
                value={row.displayName}
                placeholder={L('对象名称', 'Object Name')}
                onChange={(e) => {
                  const value = e.target.value
                  patchRow(rIdx, { displayName: value, name: row.name === row.displayName ? value : row.name })
                }}
                className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200"
              />
              {renderBind(`dataModel[${rIdx}]`, String(row.displayName || row.name || `${L('行', 'Row')} ${rIdx + 1}`), 'object', JSON.stringify(cloneTreeRowsForStorage([row])[0]))}
              <button type="button" title={L('属性', 'Properties')} onClick={() => setRowLayerIndex(rIdx)} className={`rounded border px-1 py-0.5 text-[9px] ${rowLayerIndex === rIdx ? 'border-sky-500/60 bg-sky-500/15 text-sky-300' : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'}`}>{L('属性', 'Props')}</button>
              {rows.length > 1 ? <button type="button" title={L('删除', 'Delete')} onClick={() => removeRow(rIdx)} className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"><Trash2 className="size-3" /></button> : null}
            </div>
          </div>
        ))}
      </div>
      <InspectorSubLayer
        open={columnLayerPath !== null && Boolean(activeColumn)}
        onClose={() => setColumnLayerPath(null)}
        locale={locale}
        sections={columnSections}
        preview={activeColumn ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{activeColumn.displayName || activeColumn.name}</div> : undefined}
      />
      <InspectorSubLayer
        open={rowLayerIndex !== null && Boolean(activeRow)}
        onClose={() => setRowLayerIndex(null)}
        locale={locale}
        sections={rowSections}
        preview={activeRow ? <div className="w-full truncate rounded border border-slate-800 bg-slate-950 px-2 py-1 text-center text-[10px] text-sky-300">{activeRow.displayName || activeRow.name}</div> : undefined}
      />
    </>
  )
}

export function IconGroupDataEditor({ node, onChange, locale = 'zh-CN', renderBind }: { node: Node2D; onChange: (patch: Partial<Node2D>) => void; locale?: string; renderBind: RenderBind }) {
  const en = locale === 'en-US'; const L = (zh: string, enText: string) => (en ? enText : zh)
  const wc = record(node.widgetConfig)
  const config = resolveIconGroupConfig(wc)
  const items = wc.items && wc.items.length ? wc.items as string[] : createDefaultIconGroupItems()
  const props = Array.isArray(config.itemProps) ? config.itemProps as Record<string, any>[] : []
  const [open, setOpen] = useState<number | null>(null)
  const save = (nextItems: string[], nextProps = props) => onChange({ widgetConfig: { ...wc, items: nextItems, iconGroupConfig: { ...record(wc.iconGroupConfig), itemProps: nextProps } } as Node2D['widgetConfig'] })
  const patchProp = (idx: number, patch: Record<string, unknown>) => {
    const next = props.slice()
    while (next.length <= idx) next.push({})
    next[idx] = { ...record(next[idx]), ...patch }
    save(items, next)
  }
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[10px] text-slate-400">
        <span>{L(`图标项（共 ${items.length} 项）`, `Icons (${items.length})`)}</span>
        <button type="button" onClick={() => save([...items, `icon${items.length + 1}`])} className="flex items-center gap-0.5 rounded border border-slate-700 px-1.5 py-0.5 text-sky-400 hover:bg-slate-800"><Plus className="size-3" /> {L('图标', 'Icon')}</button>
      </div>
      {items.map((it, idx) => {
        const prop = record(props[idx])
        const isOpen = open === idx
        return (
          <div key={idx} className="space-y-1 rounded border border-slate-800/80 bg-slate-900/40 p-1.5">
            <div className="flex items-center gap-1">
              <input value={it} onChange={(e) => save(items.map((v, i) => (i === idx ? e.target.value : v)))} className="min-w-0 flex-1 rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200" />
              {renderBind(`items[${idx}]`, it || `${L('图标', 'Icon')} ${idx + 1}`, 'string', it)}
              <button type="button" title={L('属性', 'Properties')} onClick={() => setOpen(isOpen ? null : idx)} className={`rounded border px-1 py-0.5 text-[9px] ${isOpen ? 'border-sky-500/60 bg-sky-500/15 text-sky-300' : 'border-slate-700 text-slate-400 hover:border-sky-500 hover:text-sky-300'}`}>{L('属性', 'Props')}</button>
              {items.length > 1 ? <button type="button" title={L('删除', 'Delete')} onClick={() => { save(items.filter((_, i) => i !== idx), props.filter((_, i) => i !== idx)); setOpen(null) }} className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"><Trash2 className="size-3" /></button> : null}
            </div>
            {isOpen ? (
              <div className="ml-4 space-y-1.5 rounded border border-slate-800/80 bg-slate-900/35 p-1.5">
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-400">
                  <label className="inline-flex items-center gap-1"><input type="checkbox" checked={prop.visible !== false} onChange={(e) => patchProp(idx, { visible: e.target.checked })} className="accent-sky-500" />{L('可见', 'Visible')}</label>
                  <label className="inline-flex items-center gap-1"><input type="checkbox" checked={Boolean(prop.disabled)} onChange={(e) => patchProp(idx, { disabled: e.target.checked })} className="accent-sky-500" />{L('禁用', 'Disabled')}</label>
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400">{L('标签', 'Tag')}</span>
                  <input value={String(prop.tag ?? '')} onChange={(e) => patchProp(idx, { tag: e.target.value })} className="w-full rounded border border-slate-700 bg-slate-950 px-1.5 py-0.5 text-[11px] text-slate-200" />
                </div>
                <div className="space-y-1">
                  <span className="text-[10px] text-slate-400">{L('图标', 'Icon')}</span>
                  <CollapseImageDropField label="" value={String(prop.icon ?? '')} locale={locale} kind="icon" onChange={(next) => patchProp(idx, { icon: next || undefined })} />
                </div>
              </div>
            ) : null}
          </div>
        )
      })}
    </div>
  )
}
