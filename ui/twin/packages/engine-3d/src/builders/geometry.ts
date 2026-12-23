import * as THREE from 'three'

import type { Node3D } from '@twin-studio/schema'

export interface BuiltGeometry {
  geometry: THREE.BufferGeometry
  doubleSided: boolean
}

export function buildPipeGeometry(points: [number, number, number][] | undefined, radius: number): THREE.BufferGeometry {
  const vectors =
    points && points.length >= 2
      ? points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
      : [new THREE.Vector3(-2, 0.5, 0), new THREE.Vector3(2, 0.5, 0)]
  const curve = new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.12)
  return new THREE.TubeGeometry(curve, Math.max(24, vectors.length * 16), Math.max(0.01, radius), 16, false)
}

export function buildExtrudeGeometry(contour: [number, number][] | undefined, depth: number): THREE.BufferGeometry {
  const shape = new THREE.Shape()
  const pts = contour && contour.length >= 3 ? contour : ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as [number, number][])
  shape.moveTo(pts[0]![0], pts[0]![1])
  for (let i = 1; i < pts.length; i += 1) shape.lineTo(pts[i]![0], pts[i]![1])
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: Math.max(0.05, depth), bevelEnabled: false })
  geometry.rotateX(-Math.PI / 2)
  geometry.center()
  return geometry
}

/** Builds the base geometry for standard primitive node types. */
export function buildStandardGeometry(node: Node3D): BuiltGeometry | null {
  const g = node.geometry
  const box = (x: number, y: number, z: number): BuiltGeometry => ({
    geometry: new THREE.BoxGeometry(x, y, z),
    doubleSided: false,
  })
  switch (node.type) {
    case 'box':
    case 'wall':
    case 'floor':
      return box(g?.width ?? 2, g?.height ?? 2, g?.depth ?? 2)
    case 'bim-storey':
      return box(g?.width ?? 7, g?.height ?? 2.8, g?.depth ?? 6)
    case 'cad-extrude':
      return { geometry: buildExtrudeGeometry(g?.contour, g?.extrudeDepth ?? 1), doubleSided: false }
    case 'sphere':
      return { geometry: new THREE.SphereGeometry(g?.radius ?? 1, 32, 24), doubleSided: false }
    case 'cylinder':
      return { geometry: new THREE.CylinderGeometry(g?.radius ?? 1, g?.radius ?? 1, g?.height ?? 2.5, 32), doubleSided: false }
    case 'cone':
      return { geometry: new THREE.ConeGeometry(g?.radius ?? 1.2, g?.height ?? 2.4, 32), doubleSided: false }
    case 'torus':
      return { geometry: new THREE.TorusGeometry(g?.radius ?? 1.2, g?.tube ?? 0.35, 20, 48), doubleSided: false }
    case 'capsule':
      return { geometry: new THREE.CapsuleGeometry(g?.radius ?? 0.6, g?.height ?? 1.4, 12, 24), doubleSided: false }
    case 'plane': {
      const geometry = new THREE.PlaneGeometry(g?.width ?? 6, g?.depth ?? 6)
      geometry.rotateX(-Math.PI / 2)
      return { geometry, doubleSided: true }
    }
    case 'pipe':
      return { geometry: buildPipeGeometry(g?.points, g?.radius ?? 0.2), doubleSided: false }
    case 'clipbox':
      return box(g?.width ?? 6, g?.height ?? 4, g?.depth ?? 6)
    default:
      return null
  }
}
