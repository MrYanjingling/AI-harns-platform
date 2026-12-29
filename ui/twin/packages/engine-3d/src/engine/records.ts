import * as THREE from 'three'

import type { Node3D, Transform3D } from '@twin-studio/schema'
import type { BuiltContent } from '../builders/types'

export interface NodeRecord {
  node: Node3D
  wrapper: THREE.Group
  offset: THREE.Group
  content: BuiltContent | null
  contentSig: string
  contentMode: 'edit' | 'preview'
  contentBase: {
    position: THREE.Vector3
    rotation: THREE.Euler
    scale: THREE.Vector3
    visible: boolean
  } | null
  hasAutoAnimations: boolean
}

export interface DragOverride {
  id: string
  transform: Transform3D
}

const CONTENT_FIELDS = [
  'material',
  'geometry',
  'light',
  'billboard',
  'model',
  'clipbox',
  'cad',
  'bim',
  'csg',
  'water',
  'particle',
  'vegetation',
  'gis',
  'splat',
  'video',
  'heatmap3d',
  'chart3d',
  'cloner',
  'webview',
  'dissolve',
  'device3d',
  'shape',
  'polyline',
  'media',
  'spriteSheet',
  'projection',
  'zone',
  'flow',
  'mirror',
  'textPanel',
  'carousel',
  'spaceOrbit',
  'architecture',
  'road',
  'fence',
] as const

export function contentSignature(node: Node3D): string {
  const signature: Record<string, unknown> = {
    type: node.type,
    castShadow: node.castShadow,
    receiveShadow: node.receiveShadow,
  }
  for (const field of CONTENT_FIELDS) signature[field] = node[field]
  return JSON.stringify(signature)
}

export function transformsEqual(a: Transform3D, b: Transform3D): boolean {
  for (let i = 0; i < 3; i += 1) {
    if (Math.abs((a.position[i] ?? 0) - (b.position[i] ?? 0)) > 0.001) return false
    if (Math.abs((a.rotation[i] ?? 0) - (b.rotation[i] ?? 0)) > 0.001) return false
    if (Math.abs((a.scale[i] ?? 0) - (b.scale[i] ?? 0)) > 0.001) return false
  }
  return true
}

export function isVisibleChain(object: THREE.Object3D): boolean {
  let current: THREE.Object3D | null = object
  while (current) {
    if (!current.visible) return false
    current = current.parent
  }
  return true
}

export function hasAutoAnimations(node: Node3D): boolean {
  return Boolean(node.animations && node.animations.some((a) => a.enabled !== false))
}
