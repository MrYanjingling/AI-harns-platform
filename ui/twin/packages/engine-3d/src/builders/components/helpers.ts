import * as THREE from 'three'

import { createCanvasTexture, hashString, seededRandom } from '../../utils'
import { createStandardMesh, solidMaterial } from '../../materials'

import type { Node3D } from '@twin-studio/schema'
import type { BuildContext } from '../types'

export const DEFAULT_ACCESSORY = '#38bdf8'

export interface ColoredMeshOptions {
  doubleSided?: boolean
  opacity?: number
  emissive?: string
  emissiveIntensity?: number
  roughness?: number
  metalness?: number
  forceColor?: string
}

/** Creates a standard mesh whose default color/surface comes from the node material when present. */
export function coloredMesh(
  node: Node3D,
  ctx: BuildContext,
  geometry: THREE.BufferGeometry,
  fallbackColor: string,
  options: ColoredMeshOptions = {},
): THREE.Mesh {
  const mesh = createStandardMesh(node, geometry, {
    clippingPlanes: ctx.clippingPlanes,
    color: options.forceColor ?? (node.material ? undefined : fallbackColor),
    doubleSided: options.doubleSided,
    opacity: options.opacity,
  })
  const material = mesh.material as THREE.MeshStandardMaterial
  if (!node.material) {
    material.roughness = options.roughness ?? material.roughness
    material.metalness = options.metalness ?? material.metalness
    if (options.emissive) {
      material.emissive = new THREE.Color(options.emissive)
      material.emissiveIntensity = options.emissiveIntensity ?? 0.5
    }
  }
  if (options.doubleSided) material.side = THREE.DoubleSide
  mesh.castShadow = node.castShadow
  mesh.receiveShadow = node.receiveShadow
  return mesh
}

export const DEFAULT_MEDIA_CONFIG = {
  url: '',
  width: 3.2,
  height: 2,
  fps: 12,
  frames: 8,
  loop: true,
  autoplay: true,
  opacity: 1,
}

export interface ScreenMaterialOptions {
  opacity?: number
  side?: THREE.Side
  transparent?: boolean
  depthWrite?: boolean
}

export interface FramedScreenOptions {
  /** Extra width/height added to the backing frame. */
  frameGap?: number
  frameDepth: number
  frameZ: number
  frameColor?: string
  frameMetalness?: number
  frameRoughness?: number
}

export function createScreenMaterial(
  texture: THREE.Texture,
  options: ScreenMaterialOptions = {},
): THREE.MeshBasicMaterial {
  const opacity = options.opacity ?? 1
  return new THREE.MeshBasicMaterial({
    map: texture,
    transparent: options.transparent ?? opacity < 1,
    opacity,
    side: options.side ?? THREE.DoubleSide,
    depthWrite: options.depthWrite ?? opacity >= 1,
  })
}

/** Builds a textured screen plane with a matching solid backing frame. */
export function createFramedScreen(
  width: number,
  height: number,
  screenMaterial: THREE.MeshBasicMaterial,
  options: FramedScreenOptions,
): THREE.Mesh[] {
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(width, height), screenMaterial)
  const gap = options.frameGap ?? 0
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width + gap, height + gap, options.frameDepth),
    solidMaterial(options.frameColor ?? '#1e293b', {
      metalness: options.frameMetalness ?? 0.6,
      roughness: options.frameRoughness ?? 0.3,
    }),
  )
  frame.position.z = options.frameZ
  return [screen, frame]
}

export function createFallbackImageTexture(seed: string, width = 512, height = 288): THREE.CanvasTexture {
  const rand = seededRandom(hashString(seed))
  return createCanvasTexture(width, height, (c) => {
    const gradient = c.createLinearGradient(0, 0, width, height)
    gradient.addColorStop(0, '#0ea5e9')
    gradient.addColorStop(0.5, '#6366f1')
    gradient.addColorStop(1, '#0f172a')
    c.fillStyle = gradient
    c.fillRect(0, 0, width, height)
    for (let i = 0; i < 18; i += 1) {
      c.strokeStyle = 'rgba(255,255,255,0.18)'
      c.beginPath()
      const x = rand() * width
      const y = rand() * height
      c.arc(x, y, 12 + rand() * 70, 0, Math.PI * 2)
      c.stroke()
    }
  }).texture
}
