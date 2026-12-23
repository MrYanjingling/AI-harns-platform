import * as THREE from 'three'

import { buildComponentContent } from './components'
import { buildEffectContent } from './effects'
import { buildGis } from './gis'
import { buildExternalModel } from './model'
import { buildPrimitiveContent } from './primitives'

import type { Node3D } from '@twin-studio/schema'
import type { BuildContext, BuiltContent } from './types'

/** Builds the Three.js content for any persisted 3D node type. */
export function buildNodeContent(node: Node3D, ctx: BuildContext): BuiltContent {
  if (node.type === 'model') return buildExternalModel(node)

  const primitive = buildPrimitiveContent(node, ctx)
  if (primitive) return primitive

  const component = buildComponentContent(node, ctx)
  if (component) return component

  const effect = buildEffectContent(node, ctx)
  if (effect) return effect

  const gis = buildGis(node, ctx)
  if (gis) return gis

  // Unknown node type fallback: visible placeholder so the node can still be selected.
  const fallback = new THREE.Mesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ color: '#64748b', wireframe: true }),
  )
  return { object: fallback }
}

export type { BuildContext, BuiltContent }
