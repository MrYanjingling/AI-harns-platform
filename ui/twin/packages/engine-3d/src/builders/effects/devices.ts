import * as THREE from 'three'

import { solidMaterial } from '../../materials'

import type { Node3D } from '@twin-studio/schema'
import type { BuiltContent } from '../types'

function buildCloner(node: Node3D): BuiltContent {
  const shape = node.cloner?.shape ?? 'cabinet'
  const rows = Math.max(1, Math.min(12, node.cloner?.rows ?? 3))
  const cols = Math.max(1, Math.min(12, node.cloner?.cols ?? 5))
  const spacingX = node.cloner?.spacingX ?? 1.8
  const spacingZ = node.cloner?.spacingZ ?? 2.4
  const color = node.cloner?.color ?? '#334155'
  const geometry =
    shape === 'cabinet'
      ? new THREE.BoxGeometry(0.85, 2.2, 1.05)
      : shape === 'solar'
        ? new THREE.BoxGeometry(1.45, 0.08, 1.0)
        : shape === 'cylinder'
          ? new THREE.CylinderGeometry(0.45, 0.45, 1.5, 16)
          : new THREE.BoxGeometry(1.0, 1.5, 1.0)
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color(shape === 'solar' ? '#1d4ed8' : color),
    metalness: shape === 'solar' ? 0.8 : 0.55,
    roughness: shape === 'solar' ? 0.2 : 0.35,
    emissive: new THREE.Color(shape === 'cabinet' ? '#0ea5e9' : '#000000'),
    emissiveIntensity: shape === 'cabinet' ? 0.12 : 0,
  })
  const mesh = new THREE.InstancedMesh(geometry, material, rows * cols)
  mesh.castShadow = node.castShadow
  mesh.receiveShadow = node.receiveShadow
  const dummy = new THREE.Object3D()
  const ox = ((cols - 1) * spacingX) / 2
  const oz = ((rows - 1) * spacingZ) / 2
  const y = shape === 'cabinet' ? 1.1 : shape === 'solar' ? 0.6 : 0.75
  let index = 0
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      dummy.position.set(c * spacingX - ox, y, r * spacingZ - oz)
      dummy.rotation.set(shape === 'solar' ? -0.45 : 0, 0, 0)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
      index += 1
    }
  }
  mesh.instanceMatrix.needsUpdate = true
  return { object: mesh }
}

function buildDevice3d(node: Node3D): BuiltContent {
  const kind = node.device3d?.kind ?? 'server-rack'
  const accent = node.device3d?.accentColor ?? '#38bdf8'
  const group = new THREE.Group()
  let spinning: THREE.Object3D | null = null
  const addMesh = (
    geometry: THREE.BufferGeometry,
    material: THREE.Material,
    position: [number, number, number] = [0, 0, 0],
    rotation: [number, number, number] = [0, 0, 0],
  ) => {
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(...position)
    mesh.rotation.set(...rotation)
    mesh.castShadow = node.castShadow
    mesh.receiveShadow = node.receiveShadow
    group.add(mesh)
    return mesh
  }
  const dark = () => solidMaterial('#1e293b', { metalness: 0.75, roughness: 0.3 })
  const steel = () => solidMaterial('#94a3b8', { metalness: 0.7, roughness: 0.3 })
  const accentMaterial = (intensity = 1.2) => solidMaterial(accent, { emissive: accent, emissiveIntensity: intensity })

  switch (kind) {
    case 'server-rack': {
      addMesh(new THREE.BoxGeometry(0.9, 2.3, 1.1), dark(), [0, 1.15, 0])
      ;[0.35, 0.75, 1.15, 1.55, 1.95].forEach((y, index) => {
        addMesh(new THREE.BoxGeometry(0.76, 0.24, 0.03), solidMaterial('#0f172a', { metalness: 0.6, roughness: 0.4 }), [0, y, 0.56])
        const ledColor = index === 0 ? '#22c55e' : accent
        addMesh(
          new THREE.BoxGeometry(0.08, 0.04, 0.02),
          solidMaterial(ledColor, { emissive: ledColor, emissiveIntensity: 2.2 }),
          [0.3, y, 0.58],
        )
      })
      break
    }
    case 'precision-ac': {
      addMesh(new THREE.BoxGeometry(1.3, 2.2, 0.95), solidMaterial('#cbd5e1', { metalness: 0.45, roughness: 0.35 }), [0, 1.1, 0])
      addMesh(new THREE.BoxGeometry(1.05, 0.55, 0.03), dark(), [0, 1.7, 0.49])
      addMesh(new THREE.BoxGeometry(0.55, 0.28, 0.03), accentMaterial(), [0, 0.95, 0.49])
      break
    }
    case 'cooling-tower': {
      addMesh(new THREE.CylinderGeometry(1.15, 1.45, 2.3, 24), solidMaterial('#475569', { metalness: 0.5, roughness: 0.42 }), [0, 1.15, 0])
      addMesh(new THREE.CylinderGeometry(1.1, 1.15, 0.25, 24), dark(), [0, 2.4, 0])
      spinning = new THREE.Group()
      spinning.position.set(0, 2.36, 0)
      for (let i = 0; i < 4; i += 1) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.05, 0.22), solidMaterial(accent, { metalness: 0.7, roughness: 0.25 }))
        blade.rotation.y = (i * Math.PI) / 2
        spinning.add(blade)
      }
      group.add(spinning)
      break
    }
    case 'transformer-3d': {
      addMesh(new THREE.BoxGeometry(1.9, 1.8, 1.3), solidMaterial('#334155', { metalness: 0.65, roughness: 0.35 }), [0, 0.9, 0])
      ;[-0.55, 0, 0.55].forEach((x) =>
        addMesh(new THREE.CylinderGeometry(0.1, 0.14, 0.7, 12), solidMaterial('#b45309', { metalness: 0.4, roughness: 0.3 }), [x, 2.15, 0]),
      )
      addMesh(new THREE.BoxGeometry(0.5, 0.3, 0.03), solidMaterial('#f59e0b', { emissive: '#f59e0b', emissiveIntensity: 1.1 }), [0, 1.1, 0.67])
      break
    }
    case 'battery-cab': {
      addMesh(new THREE.BoxGeometry(2.8, 2.5, 1.4), solidMaterial('#e2e8f0', { metalness: 0.35, roughness: 0.35 }), [0, 1.25, 0])
      addMesh(new THREE.BoxGeometry(2.5, 0.14, 0.04), solidMaterial('#22c55e', { emissive: '#22c55e', emissiveIntensity: 1.8 }), [0, 2.15, 0.72])
      ;[-0.85, 0, 0.85].forEach((x) => addMesh(new THREE.BoxGeometry(0.72, 1.75, 0.03), steel(), [x, 1.05, 0.71]))
      break
    }
    case 'robot-arm': {
      addMesh(new THREE.CylinderGeometry(0.65, 0.75, 0.44, 20), dark(), [0, 0.22, 0])
      spinning = new THREE.Group()
      spinning.position.set(0, 0.44, 0)
      const armMaterial = solidMaterial('#f59e0b', { metalness: 0.55, roughness: 0.3 })
      const upper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.4, 0.28), armMaterial)
      upper.position.set(0, 0.65, 0)
      upper.rotation.z = -0.2
      upper.castShadow = node.castShadow
      const fore = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.15, 0.22), armMaterial)
      fore.position.set(0.45, 1.45, 0)
      fore.rotation.z = -1.1
      fore.castShadow = node.castShadow
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 16), solidMaterial(accent, { emissive: accent, emissiveIntensity: 1.6 }))
      tip.position.set(1.0, 1.68, 0)
      spinning.add(upper, fore, tip)
      group.add(spinning)
      break
    }
    case 'agv-bot': {
      addMesh(new THREE.BoxGeometry(1.3, 0.36, 1.8), dark(), [0, 0.28, 0])
      addMesh(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 20), solidMaterial(accent, { emissive: accent, emissiveIntensity: 0.8 }), [0, 0.5, 0])
      addMesh(new THREE.BoxGeometry(0.9, 0.08, 0.04), solidMaterial('#22d3ee', { emissive: '#22d3ee', emissiveIntensity: 2.5 }), [0, 0.26, 0.91])
      break
    }
    case 'ptz-camera': {
      addMesh(new THREE.CylinderGeometry(0.07, 0.1, 3.0, 12), steel(), [0, 1.5, 0])
      addMesh(new THREE.CylinderGeometry(0.05, 0.05, 0.7, 10), steel(), [0.35, 2.85, 0], [0, 0, Math.PI / 2])
      addMesh(new THREE.SphereGeometry(0.24, 18, 18), solidMaterial('#0f172a', { metalness: 0.9, roughness: 0.15 }), [0.68, 2.6, 0])
      break
    }
    case 'smart-pole': {
      addMesh(new THREE.CylinderGeometry(0.08, 0.14, 4.8, 12), solidMaterial('#334155', { metalness: 0.75, roughness: 0.3 }), [0, 2.4, 0])
      addMesh(new THREE.BoxGeometry(1.1, 0.1, 0.28), solidMaterial('#fde68a', { emissive: '#fde68a', emissiveIntensity: 2.4 }), [0.55, 4.7, 0])
      addMesh(new THREE.BoxGeometry(0.42, 0.95, 0.06), accentMaterial(1.4), [0, 2.6, 0.14])
      break
    }
    case 'storage-tank': {
      addMesh(new THREE.CylinderGeometry(1.3, 1.3, 2.6, 24), steel(), [0, 1.5, 0])
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(1.3, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
        solidMaterial('#cbd5e1', { metalness: 0.7, roughness: 0.25 }),
      )
      dome.position.y = 2.8
      dome.castShadow = node.castShadow
      group.add(dome)
      addMesh(new THREE.BoxGeometry(0.16, 1.8, 0.04), accentMaterial(1.4), [0, 1.5, 1.31])
      break
    }
    case 'solar-unit': {
      addMesh(new THREE.CylinderGeometry(0.08, 0.12, 1.0, 10), steel(), [0, 0.5, 0])
      addMesh(new THREE.BoxGeometry(2.6, 0.08, 1.6), solidMaterial('#1d4ed8', { metalness: 0.85, roughness: 0.18 }), [0, 1.05, 0], [-0.45, 0, 0])
      break
    }
    case 'generator': {
      addMesh(new THREE.BoxGeometry(2.8, 1.7, 1.3), solidMaterial('#b45309', { metalness: 0.55, roughness: 0.4 }), [0, 0.85, 0])
      addMesh(new THREE.CylinderGeometry(0.12, 0.12, 0.9, 12), steel(), [-0.9, 2.0, 0])
      addMesh(new THREE.BoxGeometry(1.2, 0.7, 0.04), dark(), [0.4, 0.9, 0.67])
      break
    }
  }
  return {
    object: group,
    update: (elapsed) => {
      if (!spinning) return
      if (kind === 'cooling-tower') spinning.rotation.y = elapsed * 3.2
      else spinning.rotation.y = Math.sin(elapsed * 0.9) * 0.65
    },
  }
}

function buildLodNode(node: Node3D): BuiltContent {
  const color = node.material?.color ?? '#38bdf8'
  const lod = new THREE.LOD()
  const high = new THREE.Mesh(new THREE.TorusKnotGeometry(0.9, 0.28, 96, 20), solidMaterial(color, { metalness: 0.65, roughness: 0.2 }))
  high.castShadow = node.castShadow
  const mid = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 1), solidMaterial('#34d399', { metalness: 0.4, roughness: 0.4 }))
  mid.castShadow = node.castShadow
  const low = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.6, 1.6), solidMaterial('#f59e0b', { roughness: 0.7 }))
  low.castShadow = node.castShadow
  lod.addLevel(high, 0)
  lod.addLevel(mid, 18)
  lod.addLevel(low, 36)
  return { object: lod }
}

function buildOrbitTrack(node: Node3D): BuiltContent {
  const color = node.material?.color ?? '#38bdf8'
  const radius = 4.2
  const group = new THREE.Group()
  group.rotation.set(0.25, 0, 0.12)
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, 0.045, 12, 64),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.6 }),
  )
  ring.rotation.x = Math.PI / 2
  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.28, 16, 16),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#f59e0b', emissiveIntensity: 3 }),
  )
  group.add(ring, orb)
  return {
    object: group,
    update: (elapsed) => {
      const t = elapsed * 0.85
      orb.position.set(Math.cos(t) * radius, 0, Math.sin(t) * radius)
    },
  }
}

function buildHotspot3d(node: Node3D): BuiltContent {
  const color = node.material?.color ?? '#38bdf8'
  const group = new THREE.Group()
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.32, 0),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.4 }),
  )
  core.position.y = 0.45
  const ringMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide })
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 32), ringMaterial)
  ring.position.y = 0.05
  ring.rotation.x = -Math.PI / 2
  group.add(core, ring)
  return {
    object: group,
    update: (elapsed) => {
      const p = (elapsed * 0.9) % 1
      ring.scale.setScalar(0.6 + p * 1.6)
      ringMaterial.opacity = (1 - p) * 0.85
    },
  }
}

function buildAudio3d(node: Node3D): BuiltContent {
  const color = node.material?.color ?? '#34d399'
  const group = new THREE.Group()
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.25, 0.7, 16),
    solidMaterial('#1e293b', { metalness: 0.7, roughness: 0.3 }),
  )
  body.position.y = 0.6
  body.castShadow = node.castShadow
  group.add(body)
  const waves = [0, 1].map(() => {
    const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7 })
    const wave = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.03, 8, 32), material)
    wave.position.y = 0.8
    wave.rotation.x = Math.PI / 2
    group.add(wave)
    return wave
  })
  return {
    object: group,
    update: (elapsed) => {
      waves.forEach((wave, index) => {
        const p = (elapsed * 0.8 + index * 0.5) % 1
        wave.scale.setScalar(0.5 + p * 1.8)
        ;(wave.material as THREE.MeshBasicMaterial).opacity = (1 - p) * 0.75
      })
    },
  }
}

export { buildAudio3d, buildCloner, buildDevice3d, buildHotspot3d, buildLodNode, buildOrbitTrack }
