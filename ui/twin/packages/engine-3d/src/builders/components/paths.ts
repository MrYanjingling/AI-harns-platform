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

export interface PathSegmentInfo {
  start: Vec3
  end: Vec3
  mid: Vec3
  length: number
  /** 绕 Y 轴旋转角，使局部 +X 轴对齐线段方向 */
  rotationY: number
}

/** 读取节点几何路径点（geometry.points，至少 2 点）。 */
export function resolveGeometryPath(node: Node3D): Vec3[] | null {
  const points = node.geometry?.points
  return points && points.length >= 2 ? points : null
}

export function getPathSegments(points: Vec3[]): PathSegmentInfo[] {
  const segments: PathSegmentInfo[] = []
  for (let i = 0; i < points.length - 1; i += 1) {
    const start = points[i]!
    const end = points[i + 1]!
    const dx = end[0] - start[0]
    const dz = end[2] - start[2]
    const length = Math.hypot(dx, dz)
    segments.push({
      start,
      end,
      mid: [(start[0] + end[0]) / 2, (start[1] + end[1]) / 2, (start[2] + end[2]) / 2],
      length,
      rotationY: Math.atan2(-dz, dx),
    })
  }
  return segments
}

type RoadSample = { x: number; y: number; z: number; s: number }

/** 将折线路径在转角处用二次贝塞尔曲线平滑过渡，返回加密后的中心线采样点。 */
function buildRoadCenterline(points: Vec3[], trim: number): RoadSample[] {
  const out: RoadSample[] = []
  const push = (x: number, y: number, z: number) => {
    const last = out[out.length - 1]
    if (last && Math.hypot(last.x - x, last.z - z) < 1e-3) return
    out.push({ x, y, z, s: 0 })
  }
  const first = points[0]!
  push(first[0], first[1], first[2])
  for (let i = 1; i < points.length - 1; i += 1) {
    const prev = points[i - 1]!
    const cur = points[i]!
    const next = points[i + 1]!
    const d1x = cur[0] - prev[0]
    const d1z = cur[2] - prev[2]
    const d2x = next[0] - cur[0]
    const d2z = next[2] - cur[2]
    const l1 = Math.hypot(d1x, d1z)
    const l2 = Math.hypot(d2x, d2z)
    if (l1 < 1e-3 || l2 < 1e-3) {
      push(cur[0], cur[1], cur[2])
      continue
    }
    const u1x = d1x / l1
    const u1z = d1z / l1
    const u2x = d2x / l2
    const u2z = d2z / l2
    const cross = u1x * u2z - u1z * u2x
    const dot = u1x * u2x + u1z * u2z
    if (Math.abs(cross) < 0.03 && dot > 0) {
      push(cur[0], cur[1], cur[2])
      continue
    }
    const t = Math.min(trim, l1 * 0.45, l2 * 0.45)
    const sx = cur[0] - u1x * t
    const sz = cur[2] - u1z * t
    const ex = cur[0] + u2x * t
    const ez = cur[2] + u2z * t
    push(sx, cur[1], sz)
    const steps = 16
    for (let k = 1; k <= steps; k += 1) {
      const u = k / steps
      const a = (1 - u) * (1 - u)
      const b = 2 * u * (1 - u)
      const c = u * u
      push(a * sx + b * cur[0] + c * ex, cur[1], a * sz + b * cur[2] + c * ez)
    }
  }
  const last = points[points.length - 1]!
  push(last[0], last[1], last[2])
  let s = 0
  for (let i = 0; i < out.length; i += 1) {
    if (i > 0) {
      const prev = out[i - 1]!
      const cur = out[i]!
      s += Math.hypot(cur.x - prev.x, cur.z - prev.z)
    }
    out[i]!.s = s
  }
  return out
}

function roadSampleNormal(center: RoadSample[], index: number): { nx: number; nz: number } {
  const prev = center[Math.max(0, index - 1)]!
  const next = center[Math.min(center.length - 1, index + 1)]!
  const tx = next.x - prev.x
  const tz = next.z - prev.z
  const len = Math.hypot(tx, tz)
  if (len < 1e-5) return { nx: 0, nz: 1 }
  return { nx: -tz / len, nz: tx / len }
}

function roadRibbonPoints(
  center: RoadSample[],
  offsetCenter: number,
  halfWidth: number,
): { left: Array<[number, number]>; right: Array<[number, number]> } {
  const left: Array<[number, number]> = []
  const right: Array<[number, number]> = []
  for (let i = 0; i < center.length; i += 1) {
    const point = center[i]!
    const { nx, nz } = roadSampleNormal(center, i)
    const cx = point.x + nx * offsetCenter
    const cz = point.z + nz * offsetCenter
    left.push([cx + nx * halfWidth, cz + nz * halfWidth])
    right.push([cx - nx * halfWidth, cz - nz * halfWidth])
  }
  return { left, right }
}

/** 沿中心线生成平整的带状几何（用于道路边线与中心虚线）。 */
function buildFlatRibbonGeometry(
  center: RoadSample[],
  offsetCenter: number,
  halfWidth: number,
  yOffset: number,
): THREE.BufferGeometry {
  const { left, right } = roadRibbonPoints(center, offsetCenter, halfWidth)
  const positions: number[] = []
  const indices: number[] = []
  for (let i = 0; i < center.length; i += 1) {
    const l = left[i]!
    const r = right[i]!
    const y = center[i]!.y + yOffset
    positions.push(l[0], y, l[1], r[0], y, r[1])
    if (i < center.length - 1) {
      const nextBase = (i + 1) * 2
      const base = i * 2
      indices.push(base, nextBase, base + 1, base + 1, nextBase, nextBase + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function sampleRoadAt(center: RoadSample[], s: number): { x: number; y: number; z: number } | null {
  if (center.length === 0) return null
  if (s <= 0) return center[0]!
  const last = center[center.length - 1]!
  if (s >= last.s) return last
  for (let i = 1; i < center.length; i += 1) {
    const prev = center[i - 1]!
    const cur = center[i]!
    if (s <= cur.s) {
      const span = cur.s - prev.s
      const t = span > 1e-5 ? (s - prev.s) / span : 0
      return {
        x: prev.x + (cur.x - prev.x) * t,
        y: prev.y + (cur.y - prev.y) * t,
        z: prev.z + (cur.z - prev.z) * t,
      }
    }
  }
  return last
}

export function buildRoad(node: Node3D): BuiltContent {
  const cfg = node.road ?? { color: '#334155', laneColor: '#f8fafc', width: 4, thickness: 0.08 }
  const width = Math.max(0.5, node.geometry?.width ?? cfg.width)
  const thickness = Math.max(0.02, cfg.thickness)
  const points = resolveGeometryPath(node) ?? [
    [-6, 0, 0],
    [6, 0, 0],
  ]
  const trim = Math.max(width * 0.85, 1.5)
  const center = buildRoadCenterline(points, trim)
  const totalLength = center[center.length - 1]?.s ?? 0
  const group = new THREE.Group()
  const surfaceMat = solidMaterial(cfg.color, {
    roughness: node.material?.roughness ?? 0.9,
    metalness: node.material?.metalness ?? 0.05,
  })
  const edgeMat = solidMaterial(cfg.laneColor, {
    roughness: 0.55,
    metalness: 0.1,
    side: THREE.DoubleSide,
  })
  const dashMat = solidMaterial(cfg.laneColor, {
    roughness: 0.5,
    metalness: 0.1,
    emissive: cfg.laneColor,
    emissiveIntensity: 0.08,
    side: THREE.DoubleSide,
  })

  // 路面：沿平滑中心线生成连续带状面并拉伸厚度，转角平滑过渡
  if (center.length >= 2 && totalLength > 0.01) {
    const shape = new THREE.Shape()
    const road = roadRibbonPoints(center, 0, width / 2)
    const firstPositions = road.left[0]
    if (firstPositions) {
      shape.moveTo(firstPositions[0], firstPositions[1])
      for (let i = 1; i < road.left.length; i += 1) {
        const point = road.left[i]!
        shape.lineTo(point[0], point[1])
      }
      for (let i = road.right.length - 1; i >= 0; i -= 1) {
        const point = road.right[i]!
        shape.lineTo(point[0], point[1])
      }
      shape.closePath()
      const geometry = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false })
      geometry.rotateX(Math.PI / 2)
      const roadMesh = new THREE.Mesh(geometry, surfaceMat)
      roadMesh.castShadow = node.castShadow
      roadMesh.receiveShadow = node.receiveShadow
      group.add(roadMesh)
    }

    // 路缘线
    const edgeGap = Math.max(0.16, width * 0.07)
    for (const side of [-1, 1] as const) {
      const edgeGeometry = buildFlatRibbonGeometry(center, side * (width / 2 - edgeGap), 0.06, 0.008)
      const edge = new THREE.Mesh(edgeGeometry, edgeMat)
      edge.renderOrder = 1
      group.add(edge)
    }

    // 中心虚线
    const dashLength = 0.7
    const dashGap = 0.55
    const step = dashLength + dashGap
    const count = Math.max(1, Math.floor((totalLength + dashGap) / step))
    const used = count * step - dashGap
    const offsetStart = (totalLength - used) / 2
    for (let i = 0; i < count; i += 1) {
      const start = offsetStart + i * step
      const end = Math.min(totalLength, start + dashLength)
      if (end - start < 0.05) continue
      const a = sampleRoadAt(center, start)
      const b = sampleRoadAt(center, end)
      if (!a || !b) continue
      const dashCenter: RoadSample[] = [
        { x: a.x, y: a.y, z: a.z, s: 0 },
        { x: b.x, y: b.y, z: b.z, s: Math.hypot(b.x - a.x, b.z - a.z) },
      ]
      const dashGeometry = buildFlatRibbonGeometry(dashCenter, 0, 0.07, 0.01)
      const dash = new THREE.Mesh(dashGeometry, dashMat)
      dash.renderOrder = 2
      group.add(dash)
    }
  }
  return { object: group }
}

export function buildFence(node: Node3D): BuiltContent {
  const cfg = node.fence ?? { color: '#f59e0b', height: 1.8, spacing: 2.4, glow: 0.9 }
  const height = Math.max(0.4, node.geometry?.height ?? cfg.height)
  const spacing = Math.max(0.4, cfg.spacing)
  const points = resolveGeometryPath(node) ?? [
    [-6, 0, 0],
    [6, 0, 0],
  ]
  const segments = getPathSegments(points)
  const group = new THREE.Group()
  const postMat = solidMaterial('#94a3b8', { metalness: 0.7, roughness: 0.3 })
  const railMat = solidMaterial(cfg.color, {
    emissive: cfg.color,
    emissiveIntensity: Math.max(0.2, cfg.glow),
    metalness: 0.3,
    roughness: 0.35,
  })
  const fieldMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(cfg.color),
    transparent: true,
    opacity: 0.08 + 0.06 * cfg.glow,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const postRadius = 0.07
  const postGeometry = new THREE.CylinderGeometry(postRadius, postRadius, height, 10)
  const glowGeometry = new THREE.SphereGeometry(postRadius * 1.6, 10, 10)

  const addPost = (x: number, y: number, z: number) => {
    const post = new THREE.Mesh(postGeometry, postMat)
    post.position.set(x, y + height / 2, z)
    post.castShadow = node.castShadow
    post.receiveShadow = node.receiveShadow
    group.add(post)
    const glow = new THREE.Mesh(glowGeometry, railMat)
    glow.position.set(x, y + height, z)
    group.add(glow)
  }

  for (const point of points) addPost(point[0], point[1], point[2])

  for (const seg of segments) {
    if (seg.length < 0.05) continue
    const postCount = Math.max(0, Math.floor(seg.length / spacing))
    for (let i = 1; i <= postCount; i += 1) {
      const t = i / (postCount + 1)
      const x = seg.start[0] + (seg.end[0] - seg.start[0]) * t
      const y = seg.start[1] + (seg.end[1] - seg.start[1]) * t
      const z = seg.start[2] + (seg.end[2] - seg.start[2]) * t
      if (Math.hypot(seg.end[0] - x, seg.end[2] - z) < 0.3) continue
      addPost(x, y, z)
    }
    const railHeights = [0.32, 0.62, 0.92]
    for (const ratio of railHeights) {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, seg.length, 6), railMat)
      rail.position.set(seg.mid[0], seg.mid[1] + height * ratio, seg.mid[2])
      rail.rotation.z = Math.PI / 2
      rail.rotation.y = seg.rotationY
      group.add(rail)
    }
    const field = new THREE.Mesh(new THREE.PlaneGeometry(seg.length, height * 0.82), fieldMat)
    field.position.set(seg.mid[0], seg.mid[1] + height * 0.55, seg.mid[2])
    field.rotation.y = seg.rotationY
    group.add(field)
  }
  return { object: group }
}
