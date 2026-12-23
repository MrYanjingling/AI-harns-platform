import * as THREE from 'three'
import { ADDITION, Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg'

import { createStandardMesh } from '../../materials'

import type { Node3D } from '@twin-studio/schema'
import type { BuildContext, BuiltContent } from '../types'

type CsgShapeKind = 'box' | 'sphere' | 'cylinder'

function csgGeometry(kind: CsgShapeKind): THREE.BufferGeometry {
  if (kind === 'sphere') return new THREE.SphereGeometry(1.05, 24, 20)
  if (kind === 'cylinder') return new THREE.CylinderGeometry(0.8, 0.8, 2.2, 24)
  return new THREE.BoxGeometry(1.8, 1.8, 1.8)
}

export function buildCsg(node: Node3D, ctx: BuildContext): BuiltContent {
  const op = node.csg?.operation ?? 'subtract'
  const offsetB = node.csg?.offsetB ?? [0.6, 0.4, 0.6]
  const geomA = csgGeometry(node.csg?.shapeA ?? 'box')
  const geomB = csgGeometry(node.csg?.shapeB ?? 'sphere')
  const brushA = new Brush(geomA)
  brushA.updateMatrixWorld()
  const brushB = new Brush(geomB)
  brushB.position.set(offsetB[0], offsetB[1], offsetB[2])
  brushB.updateMatrixWorld()
  const evaluator = new Evaluator()
  const operation = op === 'union' ? ADDITION : op === 'intersect' ? INTERSECTION : SUBTRACTION
  const result = evaluator.evaluate(brushA, brushB, operation)
  geomA.dispose()
  geomB.dispose()
  const mesh = createStandardMesh(node, result.geometry, { clippingPlanes: ctx.clippingPlanes })
  return { object: mesh }
}
