import type { Node2D } from '@twin-studio/schema'

export type NodeSegment = [[number, number], [number, number]]

export const SPLITTABLE_NODE_TYPES = new Set<Node2D['type']>([
  'pipe2d',
  'line',
  'dash-line',
  'irregular',
  'bus-line',
])

export function getNodeSegments(node: Node2D): NodeSegment[] {
  if (!SPLITTABLE_NODE_TYPES.has(node.type)) return []
  const points = node.points
  if (!Array.isArray(points) || points.length < 2) return []
  const segments: NodeSegment[] = []
  for (let i = 0; i < points.length - 1; i += 1) {
    segments.push([points[i]!, points[i + 1]!])
  }
  const closed = node.type === 'irregular' ? (node.closePath ?? node.arcClose ?? true) : false
  if (closed && points.length >= 3) {
    segments.push([points[points.length - 1]!, points[0]!])
  }
  return segments
}

export function canSplitNode(node: Node2D | undefined): boolean {
  return Boolean(node && getNodeSegments(node).length >= 2)
}
