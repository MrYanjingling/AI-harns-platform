import * as THREE from 'three'

import { solidMaterial } from '../../materials'
import { coloredMesh, DEFAULT_ACCESSORY } from './helpers'

import type { Node3D, Vec3 } from '@twin-studio/schema'
import type { BuildContext, BuiltContent } from '../types'

export function resolvePoints(node: Node3D, source: Vec3[] | undefined, fallback: Vec3[]): Vec3[] {
  if (source && source.length >= 2) return source
  if (node.geometry?.points && node.geometry.points.length >= 2) return node.geometry.points
  return fallback
}

export function buildPolyline(node: Node3D, ctx: BuildContext): BuiltContent {
  const cfg = node.polyline ?? {
    points: [
      [-2.4, 1.2, 0],
      [-0.8, 1.8, 1.2],
      [0.8, 1.2, -0.6],
      [2.4, 1.6, 0.4],
    ] as Vec3[],
    color: DEFAULT_ACCESSORY,
    width: 0.07,
    dashed: false,
    closed: false,
  }
  const points = resolvePoints(node, cfg.points, [[-2, 0.5, 0], [0, 1.5, 1], [2, 0.5, 0]])
  const vecs = points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
  const curve = new THREE.CatmullRomCurve3(vecs, cfg.closed, 'catmullrom', 0.25)
  const material = coloredMesh(node, ctx, new THREE.BufferGeometry(), cfg.color, {
    emissive: cfg.color,
    emissiveIntensity: 0.35,
    forceColor: cfg.color,
  }).material as THREE.MeshStandardMaterial
  const group = new THREE.Group()
  if (cfg.dashed) {
    group.add(buildDashedPolyline(curve, points.length, cfg.width, material, node))
  } else {
    const geometry = new THREE.TubeGeometry(curve, Math.max(32, points.length * 24), Math.max(0.01, cfg.width * 0.5), 8, cfg.closed)
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = node.castShadow
    mesh.receiveShadow = node.receiveShadow
    group.add(mesh)
  }
  return { object: group }
}

function buildDashedPolyline(
  curve: THREE.CatmullRomCurve3,
  pointCount: number,
  width: number,
  material: THREE.Material,
  node: Node3D,
): THREE.InstancedMesh {
  const samples = curve.getSpacedPoints(Math.max(24, pointCount * 16))
  const radius = Math.max(0.01, width * 0.5)
  const dashCount = Math.ceil((samples.length - 1) / 2)
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(radius, radius, 1, 8), material, Math.max(1, dashCount))
  const dummy = new THREE.Object3D()
  const up = new THREE.Vector3(0, 1, 0)
  const dir = new THREE.Vector3()
  let index = 0
  for (let i = 0; i < samples.length - 1; i += 2) {
    const start = samples[i]
    const end = samples[i + 1]
    if (!start || !end) continue
    dir.subVectors(end, start)
    const length = dir.length()
    dummy.position.addVectors(start, end).multiplyScalar(0.5)
    dummy.quaternion.setFromUnitVectors(up, dir.normalize())
    dummy.scale.set(1, Math.max(length, 0.001), 1)
    dummy.updateMatrix()
    mesh.setMatrixAt(index, dummy.matrix)
    index += 1
  }
  mesh.instanceMatrix.needsUpdate = true
  mesh.castShadow = node.castShadow
  return mesh
}

export function buildFlowLight(node: Node3D, ctx: BuildContext): BuiltContent {
  void ctx
  const cfg = node.flow ?? { color: DEFAULT_ACCESSORY, width: 0.12, speed: 1.2, points: undefined }
  const color = cfg.color
  const points = resolvePoints(node, cfg.points, [
    [-4, 0.5, 0],
    [-1.5, 0.9, 1.6],
    [1.2, 0.6, -1.2],
    [4, 1.1, 0.4],
  ])
  const curve = new THREE.CatmullRomCurve3(
    points.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    false,
    'catmullrom',
    0.3,
  )
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 96, Math.max(0.01, cfg.width * 0.4), 8, false),
    solidMaterial(color, { emissive: color, emissiveIntensity: 0.9, transparent: true, opacity: 0.35, metalness: 0.2, roughness: 0.4 }),
  )
  const group = new THREE.Group()
  group.add(tube)
  const pulseCount = 8
  const pulses = new THREE.InstancedMesh(
    new THREE.SphereGeometry(Math.max(0.03, cfg.width), 10, 10),
    solidMaterial(color, { emissive: color, emissiveIntensity: 2.2, metalness: 0.2, roughness: 0.3 }),
    pulseCount,
  )
  group.add(pulses)
  const dummy = new THREE.Object3D()
  const update = (elapsed: number) => {
    for (let i = 0; i < pulseCount; i += 1) {
      const t = ((elapsed * cfg.speed * 0.22 + i / pulseCount) % 1 + 1) % 1
      const pos = curve.getPointAt(t)
      const scale = 0.75 + Math.sin(t * Math.PI) * 0.5
      dummy.position.copy(pos)
      dummy.scale.setScalar(scale)
      dummy.updateMatrix()
      pulses.setMatrixAt(i, dummy.matrix)
    }
    pulses.instanceMatrix.needsUpdate = true
  }
  update(0)
  return { object: group, update }
}
