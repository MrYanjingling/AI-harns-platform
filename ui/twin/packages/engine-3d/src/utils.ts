import * as THREE from 'three'

import type { Vec3 } from '@twin-studio/schema'

/** Deterministic pseudo random generator so procedural content stays stable across rebuilds. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0
    return state / 0xffffffff
  }
}

export function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function toVec3(value: Vec3): THREE.Vector3 {
  return new THREE.Vector3(value[0], value[1], value[2])
}

export function roundVec3(value: THREE.Vector3): Vec3 {
  return [Number(value.x.toFixed(3)), Number(value.y.toFixed(3)), Number(value.z.toFixed(3))]
}

export function disposeMaterial(material: THREE.Material): void {
  const record = material as unknown as Record<string, unknown>
  for (const key of Object.keys(record)) {
    const value = record[key]
    if (value instanceof THREE.Texture) value.dispose()
  }
  material.dispose()
}

/** Disposes every geometry, material and texture owned by an object subtree. */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((child) => {
    const renderable = child as THREE.Mesh & { geometry?: THREE.BufferGeometry; material?: THREE.Material | THREE.Material[] }
    if (renderable.geometry) renderable.geometry.dispose()
    const material = renderable.material
    if (Array.isArray(material)) {
      material.forEach((item) => disposeMaterial(item))
    } else if (material) {
      disposeMaterial(material)
    }
  })
}

/** Removes and disposes all direct children of a container object. */
export function disposeChildren(root: THREE.Object3D): void {
  for (const child of [...root.children]) {
    root.remove(child)
    disposeObject3D(child)
  }
}

/** Marks every object in the subtree as belonging to a scene node for raycast picking. */
export function markNodeId(root: THREE.Object3D, nodeId: string): void {
  root.traverse((child) => {
    child.userData.twinNodeId = nodeId
  })
}

export function findNodeId(object: THREE.Object3D | null): string | null {
  let current: THREE.Object3D | null = object
  while (current) {
    const id = current.userData.twinNodeId
    if (typeof id === 'string') return id
    current = current.parent
  }
  return null
}

export function setShadows(root: THREE.Object3D, castShadow: boolean, receiveShadow: boolean): void {
  root.traverse((child) => {
    const mesh = child as THREE.Mesh
    if (mesh.isMesh || (child as THREE.Points).isPoints) {
      child.castShadow = castShadow
      child.receiveShadow = receiveShadow
    }
  })
}

function createCanvas(width: number, height: number): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas context unavailable')
  return { canvas, ctx }
}

export function createCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
): { texture: THREE.CanvasTexture; canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const { canvas, ctx } = createCanvas(width, height)
  draw(ctx)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  return { texture, canvas, ctx }
}

/** Rounded rectangle path helper for canvas 2D drawing. */
export function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.lineTo(x + w - radius, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius)
  ctx.lineTo(x + w, y + h - radius)
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h)
  ctx.lineTo(x + radius, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius)
  ctx.lineTo(x, y + radius)
  ctx.quadraticCurveTo(x, y, x + radius, y)
  ctx.closePath()
}
