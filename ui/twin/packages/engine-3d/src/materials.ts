import * as THREE from 'three'

import { createDefaultMaterial, type PbrMaterialSpec } from '@twin-studio/schema'

import type { Node3D } from '@twin-studio/schema'

const textureLoader = new THREE.TextureLoader()

function loadConfiguredTexture(
  url: string | undefined,
  uvRepeat: [number, number],
  uvOffset: [number, number],
  srgb: boolean,
): THREE.Texture | null {
  if (!url) return null
  const texture = textureLoader.load(url)
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(Math.max(0.01, uvRepeat[0]), Math.max(0.01, uvRepeat[1]))
  texture.offset.set(uvOffset[0], uvOffset[1])
  texture.anisotropy = 8
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

export interface CreateMaterialOptions {
  /** Use MeshBasicMaterial (unlit) while keeping spec textures. */
  unlit?: boolean
  /** Force double sided geometry rendering. */
  doubleSided?: boolean
  /** Override the base color. */
  color?: string
  /** Override opacity. */
  opacity?: number
  clippingPlanes?: THREE.Plane[]
  emissiveBoost?: number
}

/** Builds a Three.js PBR material from the persisted node material spec. */
export function createPbrMaterial(specInput: PbrMaterialSpec | undefined, options: CreateMaterialOptions = {}): THREE.MeshStandardMaterial {
  const spec: PbrMaterialSpec = { ...createDefaultMaterial(), ...(specInput ?? {}) }
  const repeat = spec.uvRepeat
  const offset = spec.uvOffset
  const map = loadConfiguredTexture(spec.mapUrl, repeat, offset, true)
  const normalMap = loadConfiguredTexture(spec.normalMapUrl, repeat, offset, false)
  const roughnessMap = loadConfiguredTexture(spec.roughnessMapUrl, repeat, offset, false)
  const aoMap = loadConfiguredTexture(spec.aoMapUrl, repeat, offset, false)
  const opacity = options.opacity ?? spec.opacity

  const material = new THREE.MeshStandardMaterial({
    map: map ?? undefined,
    normalMap: normalMap ?? undefined,
    roughnessMap: roughnessMap ?? undefined,
    aoMap: aoMap ?? undefined,
    color: new THREE.Color(options.color ?? spec.color),
    metalness: spec.metalness,
    roughness: spec.roughness,
    emissive: new THREE.Color(spec.emissive),
    emissiveIntensity: spec.emissiveIntensity + (options.emissiveBoost ?? 0),
    opacity,
    transparent: spec.transparent || opacity < 1,
    wireframe: spec.wireframe,
    alphaTest: spec.alphaTest,
    side: options.doubleSided || spec.doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    depthWrite: opacity >= 1,
  })
  if (options.clippingPlanes && options.clippingPlanes.length > 0) {
    material.clippingPlanes = options.clippingPlanes
    material.clipShadows = true
  }
  return material
}

export function createStandardMesh(
  node: Node3D,
  geometry: THREE.BufferGeometry,
  options: CreateMaterialOptions = {},
): THREE.Mesh {
  const material = createPbrMaterial(node.material, options)
  const mesh = new THREE.Mesh(geometry, material)
  mesh.castShadow = node.castShadow
  mesh.receiveShadow = node.receiveShadow
  return mesh
}

export interface SolidMaterialOptions {
  metalness?: number
  roughness?: number
  emissive?: string
  emissiveIntensity?: number
  transparent?: boolean
  opacity?: number
  side?: THREE.Side
  wireframe?: boolean
}

/** Convenience helper creating a solid colored standard material for procedural sub-parts. */
export function solidMaterial(color: string, options: SolidMaterialOptions = {}): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    metalness: options.metalness ?? 0.35,
    roughness: options.roughness ?? 0.5,
    emissive: new THREE.Color(options.emissive ?? '#000000'),
    emissiveIntensity: options.emissiveIntensity ?? 0,
    transparent: options.transparent ?? false,
    opacity: options.opacity ?? 1,
    side: options.side ?? THREE.FrontSide,
    wireframe: options.wireframe ?? false,
  })
}
