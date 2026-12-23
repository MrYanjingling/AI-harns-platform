import * as THREE from 'three'

import { hashString, seededRandom } from '../../utils'
import { solidMaterial } from '../../materials'

import type { Node3D } from '@twin-studio/schema'
import type { BuiltContent } from '../types'

export function buildWater(node: Node3D): BuiltContent {
  const width = node.geometry?.width ?? 8
  const depth = node.geometry?.depth ?? 6
  const speed = node.water?.waveSpeed ?? 1.2
  const height = node.water?.waveHeight ?? 0.15
  const geometry = new THREE.PlaneGeometry(width, depth, 28, 28)
  geometry.rotateX(-Math.PI / 2)
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({
      color: new THREE.Color(node.water?.color ?? '#0284c7'),
      metalness: 0.55,
      roughness: 0.2,
      transparent: true,
      opacity: 0.82,
    }),
  )
  mesh.receiveShadow = node.receiveShadow
  return {
    object: mesh,
    update: (elapsed) => {
      const position = geometry.attributes.position as THREE.BufferAttribute | undefined
      if (!position) return
      const t = elapsed * speed
      for (let i = 0; i < position.count; i += 1) {
        const x = position.getX(i)
        const z = position.getZ(i)
        position.setY(i, (Math.sin(x * 0.9 + t) + Math.cos(z * 1.1 + t * 0.8)) * height * 0.5)
      }
      position.needsUpdate = true
      geometry.computeVertexNormals()
    },
  }
}

function buildParticle(node: Node3D): BuiltContent {
  const kind = node.particle?.kind ?? 'fire'
  const count = Math.max(10, Math.min(600, node.particle?.count ?? 120))
  const color = node.particle?.color ?? '#f97316'
  const speed = node.particle?.speed ?? 1.5
  const positions = new Float32Array(count * 3)
  const velocities = new Float32Array(count * 3)
  const rand = seededRandom(hashString(node.id))
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (rand() - 0.5) * 1.2
    positions[i * 3 + 1] = rand() * 2.4
    positions[i * 3 + 2] = (rand() - 0.5) * 1.2
    velocities[i * 3] = (rand() - 0.5) * (kind === 'spark' ? 1.6 : 0.4)
    velocities[i * 3 + 1] = 0.8 + rand() * 1.4
    velocities[i * 3 + 2] = (rand() - 0.5) * (kind === 'spark' ? 1.6 : 0.4)
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const material = new THREE.PointsMaterial({
    color: new THREE.Color(color),
    size: kind === 'smoke' ? 0.35 : kind === 'spark' ? 0.14 : 0.22,
    transparent: true,
    opacity: kind === 'smoke' ? 0.45 : 0.9,
    depthWrite: false,
    blending: kind === 'smoke' ? THREE.NormalBlending : THREE.AdditiveBlending,
  })
  const points = new THREE.Points(geometry, material)
  const maxY = kind === 'smoke' ? 4.2 : 2.6
  return {
    object: points,
    update: (_elapsed, delta) => {
      const dt = Math.min(delta, 0.05) * speed
      const position = geometry.attributes.position as THREE.BufferAttribute | undefined
      if (!position) return
      for (let i = 0; i < count; i += 1) {
        let x = position.getX(i) + (velocities[i * 3] ?? 0) * dt
        let y = position.getY(i) + (velocities[i * 3 + 1] ?? 1) * dt
        let z = position.getZ(i) + (velocities[i * 3 + 2] ?? 0) * dt
        if (y > maxY) {
          x = (rand() - 0.5) * 0.6
          y = 0
          z = (rand() - 0.5) * 0.6
        }
        position.setXYZ(i, x, y, z)
      }
      position.needsUpdate = true
    },
  }
}

function buildVegetation(node: Node3D): BuiltContent {
  const count = Math.max(1, Math.min(200, node.vegetation?.count ?? 10))
  const spread = Math.max(1, node.vegetation?.spread ?? 6)
  const kind = node.vegetation?.kind ?? 'tree'
  const group = new THREE.Group()
  const rand = seededRandom(hashString(node.id))
  const positions: Array<[number, number]> = []
  for (let i = 0; i < count; i += 1) {
    const angle = (i / Math.max(1, count)) * Math.PI * 2 + rand() * 0.5
    const radius = ((i % 4) + 1) * (spread / 4)
    positions.push([Math.cos(angle) * radius * 0.75, Math.sin(angle) * radius * 0.75])
  }
  const dummy = new THREE.Object3D()
  const crownGeometry = kind === 'tree' ? new THREE.ConeGeometry(1.05, 2.4, 8) : new THREE.SphereGeometry(0.75, 12, 10)
  const crownMaterial = solidMaterial(kind === 'tree' ? '#15803d' : '#4d7c0f', { roughness: 0.75, metalness: 0.05 })
  const crowns = new THREE.InstancedMesh(crownGeometry, crownMaterial, count)
  crowns.castShadow = node.castShadow
  crowns.receiveShadow = node.receiveShadow
  group.add(crowns)
  if (kind === 'tree') {
    const trunkGeometry = new THREE.CylinderGeometry(0.16, 0.22, 1.8, 8)
    const trunkMaterial = solidMaterial('#78350f', { roughness: 0.9, metalness: 0.02 })
    const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, count)
    trunks.castShadow = node.castShadow
    positions.forEach(([x, z], i) => {
      dummy.position.set(x, 0.9, z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(0.9 + rand() * 0.35)
      dummy.updateMatrix()
      trunks.setMatrixAt(i, dummy.matrix)
      dummy.position.set(x, 2.55, z)
      dummy.updateMatrix()
      crowns.setMatrixAt(i, dummy.matrix)
    })
    trunks.instanceMatrix.needsUpdate = true
    group.add(trunks)
  } else {
    positions.forEach(([x, z], i) => {
      dummy.position.set(x, 0.65, z)
      dummy.scale.setScalar(0.8 + rand() * 0.4)
      dummy.updateMatrix()
      crowns.setMatrixAt(i, dummy.matrix)
    })
  }
  crowns.instanceMatrix.needsUpdate = true
  return { object: group }
}

function buildLightning(node: Node3D): BuiltContent {
  const color = node.material?.color ?? '#7dd3fc'
  const height = node.geometry?.height ?? 6
  const segments = 16
  const positions = new Float32Array((segments + 1) * 3)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const line = new THREE.Line(
    geometry,
    new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.95 }),
  )
  let timer = 0
  const regenerate = () => {
    for (let i = 0; i <= segments; i += 1) {
      const t = i / segments
      const jitter = i === 0 || i === segments ? 0 : 0.85
      positions[i * 3] = (Math.random() - 0.5) * jitter
      positions[i * 3 + 1] = height * (1 - t)
      positions[i * 3 + 2] = (Math.random() - 0.5) * jitter
    }
    ;(geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true
  }
  regenerate()
  return {
    object: line,
    update: (_elapsed, delta) => {
      timer += delta
      if (timer < 0.09) return
      timer = 0
      regenerate()
    },
  }
}

function buildFlag(node: Node3D): BuiltContent {
  const color = node.material?.color ?? '#ef4444'
  const geometry = new THREE.PlaneGeometry(2.6, 1.5, 20, 10)
  const material = new THREE.MeshStandardMaterial({ color: new THREE.Color(color), roughness: 0.6, metalness: 0.05, side: THREE.DoubleSide })
  const flag = new THREE.Mesh(geometry, material)
  flag.position.set(0, 1.4, 0)
  flag.castShadow = node.castShadow
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 4.5, 12),
    solidMaterial('#cbd5e1', { metalness: 0.8, roughness: 0.25 }),
  )
  pole.position.set(-1.35, 0, 0)
  const group = new THREE.Group()
  group.add(pole, flag)
  return {
    object: group,
    update: (elapsed) => {
      const t = elapsed * 4.5
      const position = geometry.attributes.position as THREE.BufferAttribute | undefined
      if (!position) return
      for (let i = 0; i < position.count; i += 1) {
        const x = position.getX(i)
        const factor = (x + 1.3) / 2.6
        position.setZ(i, Math.sin(x * 2.4 - t) * 0.22 * factor)
      }
      position.needsUpdate = true
      geometry.computeVertexNormals()
    },
  }
}

function buildFloating(node: Node3D): BuiltContent {
  const color = node.material?.color ?? '#f59e0b'
  const inner = new THREE.Group()
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.6, 0.8, 1.0, 16),
    solidMaterial(color, { roughness: 0.35, metalness: 0.3 }),
  )
  body.castShadow = node.castShadow
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 12, 12),
    new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 2.5 }),
  )
  beacon.position.y = 0.8
  inner.add(body, beacon)
  return {
    object: inner,
    update: (elapsed) => {
      inner.position.y = Math.sin(elapsed * 2.1) * 0.28
      inner.rotation.z = Math.sin(elapsed * 1.6) * 0.14
      inner.rotation.x = Math.cos(elapsed * 1.3) * 0.1
    },
  }
}

function buildCloud(): BuiltContent {
  const group = new THREE.Group()
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 1.8],
    [-1.6, -0.2, 0.4, 1.35],
    [1.7, -0.1, -0.3, 1.45],
    [0.5, 0.5, 0.7, 1.2],
    [-0.8, 0.4, -0.6, 1.15],
  ]
  const material = new THREE.MeshStandardMaterial({ color: '#e2e8f0', transparent: true, opacity: 0.42, roughness: 1, depthWrite: false })
  puffs.forEach(([x, y, z, radius]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(radius, 16, 16), material)
    puff.position.set(x, y, z)
    group.add(puff)
  })
  return {
    object: group,
    update: (elapsed) => {
      group.position.x = Math.sin(elapsed * 0.25) * 1.5
    },
  }
}

export { buildCloud, buildFlag, buildFloating, buildLightning, buildParticle, buildVegetation }
