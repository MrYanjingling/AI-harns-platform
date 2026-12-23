import * as THREE from 'three'

import { coloredMesh, DEFAULT_ACCESSORY } from './helpers'

import type { Node3D } from '@twin-studio/schema'
import type { BuildContext, BuiltContent } from '../types'

function shapeFromPoints(points: Array<[number, number]>): THREE.Shape {
  const shape = new THREE.Shape()
  const [first, ...rest] = points
  if (!first) return shape
  shape.moveTo(first[0], first[1])
  for (const [x, y] of rest) shape.lineTo(x, y)
  shape.closePath()
  return shape
}

function roundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const w = width / 2
  const h = height / 2
  const r = Math.max(0, Math.min(radius, w, h))
  const shape = new THREE.Shape()
  shape.moveTo(-w + r, -h)
  shape.lineTo(w - r, -h)
  shape.quadraticCurveTo(w, -h, w, -h + r)
  shape.lineTo(w, h - r)
  shape.quadraticCurveTo(w, h, w - r, h)
  shape.lineTo(-w + r, h)
  shape.quadraticCurveTo(-w, h, -w, h - r)
  shape.lineTo(-w, -h + r)
  shape.quadraticCurveTo(-w, -h, -w + r, -h)
  shape.closePath()
  return shape
}

function starShape(outer: number, inner: number, points: number): THREE.Shape {
  const shape = new THREE.Shape()
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner
    const angle = (Math.PI / points) * i - Math.PI / 2
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius
    if (i === 0) shape.moveTo(x, y)
    else shape.lineTo(x, y)
  }
  shape.closePath()
  return shape
}

function flatShapeGeometry(shape: THREE.Shape, thickness: number): THREE.BufferGeometry {
  const depth = Math.max(0.01, thickness)
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 16 })
  geometry.translate(0, 0, -depth / 2)
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

const DEFAULT_POLYGON: Array<[number, number]> = [
  [-1.2, -0.8],
  [-0.3, -1.1],
  [1.1, -0.5],
  [0.9, 0.8],
  [-0.4, 1.1],
  [-1.1, 0.4],
]

type ShapeConfig = NonNullable<Node3D['shape']>

function createShapeForType(node: Node3D, width: number, height: number, cfg: ShapeConfig): THREE.Shape {
  switch (node.type) {
    case 'shape-polygon': {
      const pts = cfg.points && cfg.points.length >= 3 ? cfg.points : DEFAULT_POLYGON
      return shapeFromPoints(pts.map(([x, y]) => [x * width * 0.5, y * height * 0.5]))
    }
    case 'rect':
      return roundedRectShape(width, height, 0.01)
    case 'rounded-rect':
      return roundedRectShape(width, height, cfg.cornerRadius)
    case 'star':
      return starShape(width * 0.5, width * 0.22, 5)
    case 'triangle':
      return shapeFromPoints([
        [0, height * 0.55],
        [width * 0.52, -height * 0.45],
        [-width * 0.52, -height * 0.45],
      ])
    case 'right-triangle':
      return shapeFromPoints([
        [-width * 0.5, height * 0.5],
        [-width * 0.5, -height * 0.5],
        [width * 0.5, -height * 0.5],
      ])
    case 'parallelogram': {
      const skew = width * 0.22
      return shapeFromPoints([
        [-width * 0.5 + skew, height * 0.5],
        [width * 0.5, height * 0.5],
        [width * 0.5 - skew, -height * 0.5],
        [-width * 0.5, -height * 0.5],
      ])
    }
    case 'trapezoid': {
      const top = width * 0.32
      return shapeFromPoints([
        [-top, height * 0.5],
        [top, height * 0.5],
        [width * 0.5, -height * 0.5],
        [-width * 0.5, -height * 0.5],
      ])
    }
    default:
      return roundedRectShape(width, height, 0.01)
  }
}

export function buildFlatShape(node: Node3D, ctx: BuildContext): BuiltContent {
  const width = node.geometry?.width ?? 2.4
  const height = node.geometry?.depth ?? node.geometry?.height ?? 2.4
  const cfg = node.shape ?? { cornerRadius: 0.45, thickness: 0.14 }
  const geometry = flatShapeGeometry(createShapeForType(node, width, height, cfg), cfg.thickness)
  const mesh = coloredMesh(node, ctx, geometry, DEFAULT_ACCESSORY, { roughness: 0.4, metalness: 0.35 })
  return { object: mesh }
}
