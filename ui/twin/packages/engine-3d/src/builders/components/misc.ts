import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'

import { createCanvasTexture, hashString, roundRectPath, seededRandom } from '../../utils'
import { solidMaterial } from '../../materials'
import { DEFAULT_ACCESSORY } from './helpers'

import type { Node3D } from '@twin-studio/schema'
import type { BuildContext, BuiltContent } from '../types'

export function buildPointCloud(node: Node3D, ctx: BuildContext): BuiltContent {
  const count = 2600
  const width = node.geometry?.width ?? 3
  const height = node.geometry?.height ?? 2.4
  const depth = node.geometry?.depth ?? 3
  const rand = seededRandom(hashString(node.id))
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const base = new THREE.Color(node.material?.color ?? DEFAULT_ACCESSORY)
  const alt = base.clone().offsetHSL(0.12, 0.05, 0.12)
  for (let i = 0; i < count; i += 1) {
    const theta = rand() * Math.PI * 2
    const phi = Math.acos(2 * rand() - 1)
    const r = Math.pow(rand(), 0.45)
    positions[i * 3] = Math.sin(phi) * Math.cos(theta) * r * width * 0.5
    positions[i * 3 + 1] = Math.cos(phi) * r * height * 0.5
    positions[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r * depth * 0.5
    const c = rand() > 0.5 ? base : alt
    colors[i * 3] = c.r
    colors[i * 3 + 1] = c.g
    colors[i * 3 + 2] = c.b
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const material = new THREE.PointsMaterial({
    size: 0.07,
    vertexColors: true,
    transparent: true,
    opacity: 0.92,
    depthWrite: false,
    sizeAttenuation: true,
    clippingPlanes: ctx.clippingPlanes,
  })
  const points = new THREE.Points(geometry, material)
  points.name = 'point-cloud'
  return {
    object: points,
    update: (elapsed) => {
      points.rotation.y = elapsed * 0.12
    },
  }
}

export function buildZoneRegion(node: Node3D): BuiltContent {
  const cfg = node.zone ?? { color: DEFAULT_ACCESSORY, opacity: 0.18, dashed: true, label: '' }
  const width = node.geometry?.width ?? 6
  const depth = node.geometry?.depth ?? 4
  const color = cfg.color
  const group = new THREE.Group()
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: cfg.opacity, side: THREE.DoubleSide, depthWrite: false }),
  )
  fill.rotation.x = -Math.PI / 2
  fill.position.y = 0.01
  group.add(fill)
  const halfW = width / 2
  const halfD = depth / 2
  const points = [
    new THREE.Vector3(-halfW, 0.03, -halfD),
    new THREE.Vector3(halfW, 0.03, -halfD),
    new THREE.Vector3(halfW, 0.03, halfD),
    new THREE.Vector3(-halfW, 0.03, halfD),
    new THREE.Vector3(-halfW, 0.03, -halfD),
  ]
  const lineGeo = new THREE.BufferGeometry().setFromPoints(points)
  if (cfg.dashed) {
    const line = new THREE.Line(
      lineGeo,
      new THREE.LineDashedMaterial({ color, dashSize: 0.32, gapSize: 0.22, transparent: true, opacity: 0.95 }),
    )
    line.computeLineDistances()
    group.add(line)
  } else {
    group.add(new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color })))
  }
  if (cfg.label) {
    const { texture } = createCanvasTexture(512, 96, (c) => {
      c.clearRect(0, 0, 512, 96)
      c.fillStyle = 'rgba(2,6,23,0.78)'
      roundRectPath(c, 6, 8, 500, 80, 18)
      c.fill()
      c.strokeStyle = color
      c.lineWidth = 3
      c.stroke()
      c.fillStyle = '#f8fafc'
      c.font = "bold 34px 'Microsoft YaHei', sans-serif"
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.fillText(cfg.label, 256, 50, 460)
    })
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }))
    sprite.scale.set(2.4, 0.45, 1)
    sprite.position.set(0, 0.55, 0)
    group.add(sprite)
  }
  return { object: group }
}

export function buildMirror(node: Node3D): BuiltContent {
  const cfg = node.mirror ?? { color: '#94a3b8' }
  const width = node.geometry?.width ?? 3
  const height = node.geometry?.height ?? 2.4
  const reflector = new Reflector(new THREE.PlaneGeometry(width, height), {
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    color: new THREE.Color(cfg.color),
  })
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.14, height + 0.14, 0.1),
    solidMaterial('#1e293b', { metalness: 0.7, roughness: 0.28 }),
  )
  frame.position.z = -0.06
  reflector.position.z = 0.01
  const group = new THREE.Group()
  group.add(frame, reflector)
  return {
    object: group,
    dispose: () => {
      reflector.dispose()
    },
  }
}

export function buildSpaceOrbit(node: Node3D): BuiltContent {
  const cfg = node.spaceOrbit ?? { planetCount: 5, radius: 5, speed: 0.6, color: DEFAULT_ACCESSORY }
  const group = new THREE.Group()
  const color = cfg.color
  const central = new THREE.Mesh(
    new THREE.SphereGeometry(0.65, 28, 20),
    solidMaterial('#f59e0b', { emissive: '#f59e0b', emissiveIntensity: 1.5, metalness: 0.1, roughness: 0.4 }),
  )
  group.add(central)
  const count = Math.max(1, Math.min(8, Math.round(cfg.planetCount)))
  const maxRadius = Math.max(1.5, cfg.radius)
  const orbits: Array<{ pivot: THREE.Object3D; planet: THREE.Mesh; speed: number }> = []
  for (let i = 0; i < count; i += 1) {
    const orbitRadius = 1.2 + ((maxRadius - 1.2) * (i + 1)) / count
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(orbitRadius, 0.012, 6, 72),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28 }),
    )
    ring.rotation.x = Math.PI / 2
    group.add(ring)
    const pivot = new THREE.Object3D()
    pivot.rotation.x = ((i % 3) - 1) * 0.18
    pivot.rotation.z = ((i % 2) - 0.5) * 0.14
    const hue = (i * 47 + 200) % 360
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(0.16 + ((i * 7) % 5) * 0.045, 20, 16),
      solidMaterial(i === 0 ? '#60a5fa' : `hsl(${hue}, 68%, 58%)`, {
        metalness: 0.3,
        roughness: 0.5,
        emissive: i === 0 ? '#38bdf8' : color,
        emissiveIntensity: 0.25,
      }),
    )
    planet.position.x = orbitRadius
    pivot.add(planet)
    group.add(pivot)
    orbits.push({ pivot, planet, speed: (0.5 + i * 0.17) * (i % 2 === 0 ? 1 : -1) })
  }
  const groupWorld = new THREE.Group()
  groupWorld.add(group)
  return {
    object: groupWorld,
    update: (elapsed) => {
      central.rotation.y = elapsed * 0.25
      group.rotation.y = elapsed * cfg.speed * 0.12
      orbits.forEach(({ pivot, planet, speed }) => {
        pivot.rotation.y = elapsed * cfg.speed * speed * 0.75
        planet.rotation.y = elapsed * 1.4
      })
    },
  }
}
