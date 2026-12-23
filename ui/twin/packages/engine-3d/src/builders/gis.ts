import * as THREE from 'three'
import { TilesRenderer } from '3d-tiles-renderer'

import { createCanvasTexture, hashString, seededRandom } from '../utils'
import { solidMaterial } from '../materials'

import type { Node3D } from '@twin-studio/schema'
import type { BuildContext, BuiltContent } from './types'

function buildGisEarth(node: Node3D): BuiltContent {
  const color = node.gis?.color ?? '#38bdf8'
  const radius = node.geometry?.radius ?? 5
  const { texture } = createCanvasTexture(1024, 512, (ctx) => {
    ctx.fillStyle = '#0b1e3a'
    ctx.fillRect(0, 0, 1024, 512)
    const graticule = () => {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.18)'
      ctx.lineWidth = 1
      for (let x = 0; x <= 1024; x += 64) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, 512)
        ctx.stroke()
      }
      for (let y = 0; y <= 512; y += 64) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(1024, y)
        ctx.stroke()
      }
    }
    graticule()
    const landmasses: Array<[number, number, number, number, number]> = [
      [170, 190, 150, 90, 0.3],
      [250, 320, 90, 80, 0.2],
      [520, 170, 170, 100, 0.25],
      [560, 300, 95, 110, 0.22],
      [760, 190, 230, 120, 0.28],
      [840, 380, 90, 55, 0.2],
    ]
    landmasses.forEach(([cx, cy, rx, ry, rot]) => {
      const rand = seededRandom(hashString(`${node.id}-${cx}-${cy}`))
      for (let i = 0; i < 14; i += 1) {
        ctx.save()
        ctx.translate(cx + (rand() - 0.5) * rx * 1.2, cy + (rand() - 0.5) * ry * 1.1)
        ctx.rotate(rot + (rand() - 0.5) * 0.8)
        ctx.fillStyle = 'rgba(45, 212, 191, 0.55)'
        ctx.beginPath()
        ctx.ellipse(0, 0, rx * (0.2 + rand() * 0.3), ry * (0.18 + rand() * 0.25), 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }
    })
    // glowing city nodes
    const rand = seededRandom(hashString(node.id))
    for (let i = 0; i < 46; i += 1) {
      const x = rand() * 1024
      const y = 120 + rand() * 280
      ctx.fillStyle = i % 5 === 0 ? '#f59e0b' : '#38bdf8'
      ctx.beginPath()
      ctx.arc(x, y, 2.4 + rand() * 2, 0, Math.PI * 2)
      ctx.fill()
    }
  })
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 64, 48),
    new THREE.MeshStandardMaterial({ map: texture, roughness: 0.75, metalness: 0.1, emissive: new THREE.Color('#0b1220'), emissiveIntensity: 0.6 }),
  )
  globe.castShadow = node.castShadow
  const atmosphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 1.035, 48, 32),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.12, side: THREE.BackSide, depthWrite: false }),
  )
  const group = new THREE.Group()
  group.add(globe, atmosphere)
  return {
    object: group,
    update: (_elapsed, delta) => {
      globe.rotation.y += delta * 0.08
    },
  }
}

function buildGisGeoJson(node: Node3D): BuiltContent {
  const color = node.gis?.color ?? '#34d399'
  const group = new THREE.Group()
  const rand = seededRandom(hashString(node.id))
  const gridSize = 12
  const cell = 1.4
  const buildings: Array<{ x: number; z: number; h: number; w: number; d: number; c: THREE.Color }> = []
  for (let gx = 0; gx < gridSize; gx += 1) {
    for (let gz = 0; gz < gridSize; gz += 1) {
      const x = (gx - (gridSize - 1) / 2) * cell
      const z = (gz - (gridSize - 1) / 2) * cell
      const dist = Math.hypot(x, z)
      if (dist > 7.6 || Math.abs(x) < 0.7 || Math.abs(z) < 0.7) continue
      if (rand() < 0.28) continue
      const h = 0.5 + rand() * (dist > 4.5 ? 2.6 : 5.2)
      const c = new THREE.Color().setHSL(0.5 + (h / 6) * 0.16, 0.4, 0.32 + h * 0.04)
      buildings.push({ x, z, h, w: 0.7 + rand() * 0.35, d: 0.7 + rand() * 0.35, c })
    }
  }
  const geometry = new THREE.BoxGeometry(1, 1, 1)
  const material = new THREE.MeshStandardMaterial({ vertexColors: false, color: '#ffffff', metalness: 0.35, roughness: 0.55 })
  geometry.translate(0, 0.5, 0)
  // color via instanceColor on a white material
  const instanced = new THREE.InstancedMesh(geometry, material, buildings.length)
  const dummy = new THREE.Object3D()
  buildings.forEach((b, index) => {
    dummy.position.set(b.x, 0, b.z)
    dummy.scale.set(b.w, b.h, b.d)
    dummy.updateMatrix()
    instanced.setMatrixAt(index, dummy.matrix)
    instanced.setColorAt(index, b.c)
  })
  instanced.castShadow = node.castShadow
  instanced.receiveShadow = node.receiveShadow
  group.add(instanced)

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(8.6, 64),
    solidMaterial('#0f172a', { roughness: 0.9, metalness: 0.05 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -0.02
  ground.receiveShadow = node.receiveShadow
  group.add(ground)

  // boundary contour
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(8.15, 8.55, 96),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.5, side: THREE.DoubleSide }),
  )
  ring.rotation.x = -Math.PI / 2
  ring.position.y = 0.02
  group.add(ring)

  // road grid
  const roadMaterial = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: THREE.DoubleSide })
  const road = new THREE.Group()
  for (const offset of [-0.35, 0.35]) {
    const main = new THREE.Mesh(new THREE.PlaneGeometry(16.4, 0.32), roadMaterial)
    main.rotation.x = -Math.PI / 2
    main.position.set(0, 0.01, offset)
    const cross = main.clone()
    cross.rotation.z = Math.PI / 2
    cross.position.set(offset, 0.01, 0)
    road.add(main, cross)
  }
  group.add(road)
  return { object: group }
}

function buildGis3DTiles(node: Node3D, ctx: BuildContext): BuiltContent {
  const url = node.gis?.tilesetUrl
  const group = new THREE.Group()
  if (!url) {
    // Procedural fallback city block when no tileset URL is configured.
    const color = node.gis?.color ?? '#38bdf8'
    const rand = seededRandom(hashString(node.id))
    const geometry = new THREE.BoxGeometry(1, 1, 1)
    geometry.translate(0, 0.5, 0)
    const count = 90
    const instanced = new THREE.InstancedMesh(geometry, solidMaterial('#334155', { roughness: 0.7, metalness: 0.25 }), count)
    const dummy = new THREE.Object3D()
    for (let i = 0; i < count; i += 1) {
      const x = (rand() - 0.5) * 22
      const z = (rand() - 0.5) * 22
      const h = 1.2 + rand() * rand() * 9
      dummy.position.set(x, 0, z)
      dummy.scale.set(1.4 + rand() * 1.2, h, 1.4 + rand() * 1.2)
      dummy.updateMatrix()
      instanced.setMatrixAt(i, dummy.matrix)
    }
    instanced.castShadow = node.castShadow
    instanced.receiveShadow = node.receiveShadow
    group.add(instanced)
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(28, 28), solidMaterial('#0b1220', { roughness: 1, metalness: 0 }))
    ground.rotation.x = -Math.PI / 2
    ground.position.y = -0.03
    group.add(ground)
    const outline = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(24, 1, 24)),
      new THREE.LineBasicMaterial({ color }),
    )
    outline.position.y = 0.5
    group.add(outline)
    return { object: group }
  }

  const tiles = new TilesRenderer(url)
  let disposed = false
  if (ctx.getCamera) tiles.setCamera(ctx.getCamera())
  // Limit error target to keep editor responsive.
  if (tiles.lruCache && typeof tiles.lruCache.maxSize === 'number') {
    tiles.lruCache.maxSize = 400
  }
  group.add(tiles.group)
  return {
    object: group,
    update: () => {
      if (disposed) return
      if (ctx.getCamera) tiles.setCamera(ctx.getCamera())
      tiles.update()
    },
    dispose: () => {
      disposed = true
      tiles.dispose()
    },
  }
}

function buildGisFlyLine(node: Node3D): BuiltContent {
  const color = node.gis?.color ?? '#38bdf8'
  const from = new THREE.Vector3(...(node.gis?.from ?? [-6, 1, 0]))
  const to = new THREE.Vector3(...(node.gis?.to ?? [6, 4, 2]))
  const mid = from.clone().add(to).multiplyScalar(0.5)
  const distance = from.distanceTo(to)
  mid.y += Math.max(2, distance * 0.35)
  const curve = new THREE.QuadraticBezierCurve3(from, mid, to)
  const group = new THREE.Group()
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 64, 0.06, 8, false),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.8,
      transparent: true,
      opacity: 0.55,
      roughness: 0.3,
      metalness: 0.4,
    }),
  )
  group.add(tube)
  const pulseCount = 3
  const pulses = Array.from({ length: pulseCount }, () => {
    const pulse = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 12),
      new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 0.95 }),
    )
    group.add(pulse)
    return pulse
  })
  const markerMaterial = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2 })
  const startMarker = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 16), markerMaterial)
  startMarker.position.copy(from)
  const endMarker = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.8, 16), markerMaterial)
  endMarker.position.copy(to).add(new THREE.Vector3(0, 0.4, 0))
  endMarker.rotation.x = Math.PI
  group.add(startMarker, endMarker)
  return {
    object: group,
    update: (elapsed) => {
      pulses.forEach((pulse, index) => {
        const t = (elapsed * 0.35 + index / pulseCount) % 1
        pulse.position.copy(curve.getPointAt(t))
        const s = 0.6 + Math.sin(t * Math.PI) * 0.9
        pulse.scale.setScalar(s)
      })
      endMarker.rotation.y += 0.03
    },
  }
}

function buildGis(
  node: Node3D,
  ctx: BuildContext,
): BuiltContent | null {
  switch (node.type) {
    case 'gis-earth':
      return buildGisEarth(node)
    case 'gis-geojson':
      return buildGisGeoJson(node)
    case 'gis-3dtiles':
      return buildGis3DTiles(node, ctx)
    case 'gis-flyline':
      return buildGisFlyLine(node)
    default:
      return null
  }
}

export { buildGis }
