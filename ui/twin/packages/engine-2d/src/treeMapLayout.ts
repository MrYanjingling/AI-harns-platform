import type { TreeMapConfig, TreeMapItemData } from './treeMapStyle'

export interface TreeMapRect { x: number; y: number; width: number; height: number }
export interface TreeMapLayoutNode {
  item: TreeMapItemData
  rect: TreeMapRect
  rootRect: TreeMapRect
  children: TreeMapLayoutNode[]
  value: number
  isLeaf: boolean
  colorIndex: number
}

interface AreaItem { item: TreeMapItemData; value: number; area: number; rect?: TreeMapRect }

function totalValue(items: TreeMapItemData[]): number {
  return items.reduce((sum, item) => sum + Math.max(0, item.value), 0)
}

function worst(row: AreaItem[], side: number): number {
  if (row.length === 0 || side <= 0) return Number.POSITIVE_INFINITY
  const sum = row.reduce((s, it) => s + it.area, 0)
  if (sum <= 0) return Number.POSITIVE_INFINITY
  const max = row.reduce((m, it) => Math.max(m, it.area), 0)
  const min = row.reduce((m, it) => Math.min(m, it.area), Number.POSITIVE_INFINITY)
  if (min <= 0) return Number.POSITIVE_INFINITY
  const side2 = side * side
  return Math.max((side2 * max) / (sum * sum), (sum * sum) / (side2 * min))
}

function layoutRow(row: AreaItem[], rect: TreeMapRect, result: Map<TreeMapItemData, TreeMapRect>) {
  if (row.length === 0) return
  const rowArea = row.reduce((sum, it) => sum + it.area, 0)
  if (rowArea <= 0) return
  if (rect.width >= rect.height) {
    const rowH = rect.width > 0 ? rowArea / rect.width : 0
    let x = rect.x
    for (const it of row) {
      const w = rowH > 0 ? it.area / rowH : 0
      result.set(it.item, { x, y: rect.y, width: w, height: rowH })
      x += w
    }
    rect.y += rowH
    rect.height = Math.max(0, rect.height - rowH)
  } else {
    const colW = rect.height > 0 ? rowArea / rect.height : 0
    let y = rect.y
    for (const it of row) {
      const h = colW > 0 ? it.area / colW : 0
      result.set(it.item, { x: rect.x, y, width: colW, height: h })
      y += h
    }
    rect.x += colW
    rect.width = Math.max(0, rect.width - colW)
  }
}

export function squarify(items: TreeMapItemData[], rect: TreeMapRect): Map<TreeMapItemData, TreeMapRect> {
  const result = new Map<TreeMapItemData, TreeMapRect>()
  const visible = items.filter((it) => it.visible)
  if (visible.length === 0 || rect.width <= 0 || rect.height <= 0) return result
  const total = totalValue(visible)
  const safeTotal = total > 0 ? total : visible.length
  const scale = (rect.width * rect.height) / safeTotal
  const areas: AreaItem[] = visible
    .map((item) => ({ item, value: total > 0 ? Math.max(0, item.value) : 1, area: (total > 0 ? Math.max(0, item.value) : 1) * scale }))
    .sort((a, b) => b.value - a.value || a.item.index - b.item.index)
  const remainingRect = { ...rect }
  let row: AreaItem[] = []
  for (const entry of areas) {
    if (row.length === 0) { row.push(entry); continue }
    const side = remainingRect.width >= remainingRect.height ? remainingRect.width : remainingRect.height
    if (worst([...row, entry], side) < worst(row, side)) row.push(entry)
    else {
      layoutRow(row, remainingRect, result)
      row = [entry]
    }
  }
  layoutRow(row, remainingRect, result)
  return result
}

export function layoutTreeMapNormal(items: TreeMapItemData[], rect: TreeMapRect): TreeMapLayoutNode[] {
  const visible = items.filter((it) => it.visible)
  const rects = squarify(visible, rect)
  const nodes: TreeMapLayoutNode[] = []
  visible.forEach((item) => {
    const itemRect = rects.get(item) ?? { x: rect.x, y: rect.y, width: 0, height: 0 }
    const children = item.children.filter((c) => c.visible)
    const node: TreeMapLayoutNode = {
      item,
      rect: itemRect,
      rootRect: itemRect,
      children: [],
      value: item.value,
      isLeaf: children.length === 0,
      colorIndex: Math.max(0, item.siblingIndex),
    }
    if (children.length > 0) {
      node.children = layoutTreeMapNormal(children, itemRect)
      const fixRoot = (list: TreeMapLayoutNode[]) => list.forEach((n) => { n.rootRect = itemRect; if (n.children.length > 0) fixRoot(n.children) })
      fixRoot(node.children)
    }
    nodes.push(node)
  })
  return nodes
}

export function layoutTreeMapNested(items: TreeMapItemData[], rect: TreeMapRect, config: TreeMapConfig): TreeMapLayoutNode[] {
  const visible = items.filter((it) => it.visible)
  const rects = squarify(visible, rect)
  const nested = config.nestedStyle
  const padding = Array.isArray(nested.contentPadding) ? nested.contentPadding.map((v: unknown) => Math.max(0, Number(v) || 0)) : [2, 2, 2, 2]
  const top = padding[0] ?? 2
  const right = padding[1] ?? top
  const bottom = padding[2] ?? top
  const left = padding[3] ?? right
  const titleHeight = Math.max(0, Number(nested.titleHeight) || 0)
  const nodes: TreeMapLayoutNode[] = []
  visible.forEach((item) => {
    const itemRect = rects.get(item) ?? { x: rect.x, y: rect.y, width: 0, height: 0 }
    const children = item.children.filter((c) => c.visible)
    const node: TreeMapLayoutNode = {
      item,
      rect: itemRect,
      rootRect: itemRect,
      children: [],
      value: item.value,
      isLeaf: children.length === 0,
      colorIndex: Math.max(0, item.siblingIndex),
    }
    if (children.length > 0) {
      const contentRect = {
        x: itemRect.x + left,
        y: itemRect.y + titleHeight + top,
        width: Math.max(0, itemRect.width - left - right),
        height: Math.max(0, itemRect.height - titleHeight - top - bottom),
      }
      node.children = layoutTreeMapNested(children, contentRect, config)
    }
    nodes.push(node)
  })
  const fixRoot = (list: TreeMapLayoutNode[], rootRect: TreeMapRect) => {
    list.forEach((n) => {
      n.rootRect = rootRect
      if (n.children.length > 0) fixRoot(n.children, rootRect)
    })
  }
  fixRoot(nodes, rect)
  return nodes
}

export function flattenLayoutLeaves(nodes: TreeMapLayoutNode[]): TreeMapLayoutNode[] {
  const out: TreeMapLayoutNode[] = []
  const walk = (list: TreeMapLayoutNode[]) => {
    list.forEach((n) => {
      if (n.children.length > 0) walk(n.children)
      else out.push(n)
    })
  }
  walk(nodes)
  return out
}

export function findLayoutNodeAt(nodes: TreeMapLayoutNode[], x: number, y: number, leavesOnly = true): TreeMapLayoutNode | null {
  const visit = (list: TreeMapLayoutNode[]): TreeMapLayoutNode | null => {
    for (const n of list) {
      const r = n.rect
      const inside = x >= r.x && x <= r.x + r.width && y >= r.y && y <= r.y + r.height
      if (inside && leavesOnly && n.children.length > 0) {
        const child = visit(n.children)
        if (child) return child
      }
      if (inside && (!leavesOnly || n.children.length === 0)) return n
    }
    return null
  }
  return visit(nodes)
}
