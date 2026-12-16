import polygonClipping, { type Polygon } from 'polygon-clipping'

import type { Node2D } from '@twin-studio/schema'

export type BooleanOp2D = 'union' | 'difference' | 'intersection' | 'xor'

const nodeToPolygon = (node: Node2D): Polygon => {
  const x = node.x
  const y = node.y
  const w = Math.max(10, node.width)
  const h = Math.max(10, node.height)
  if (node.type === 'circle' || node.type === 'ellipse') {
    const cx = x + w / 2
    const cy = y + h / 2
    const rx = w / 2
    const ry = h / 2
    const ring: [number, number][] = []
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      ring.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry])
    }
    ring.push(ring[0]!)
    return [ring]
  }
  return [
    [
      [x, y],
      [x + w, y],
      [x + w, y + h],
      [x, y + h],
      [x, y],
    ],
  ]
}

export const computeBoolean2D = (a: Node2D, b: Node2D, op: BooleanOp2D): string | null => {
  const polyA = nodeToPolygon(a)
  const polyB = nodeToPolygon(b)
  const result =
    op === 'union'
      ? polygonClipping.union(polyA, polyB)
      : op === 'difference'
        ? polygonClipping.difference(polyA, polyB)
        : op === 'intersection'
          ? polygonClipping.intersection(polyA, polyB)
          : polygonClipping.xor(polyA, polyB)

  if (!result.length) return null

  const parts: string[] = []
  for (const poly of result) {
    for (const ring of poly) {
      if (!ring.length) continue
      const [first, ...rest] = ring
      if (!first) continue
      parts.push(`M ${first[0]} ${first[1]}`)
      for (const pt of rest) {
        parts.push(`L ${pt[0]} ${pt[1]}`)
      }
      parts.push('Z')
    }
  }
  return parts.join(' ')
}
