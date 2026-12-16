import { Html, Line, Splat } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef } from 'react'
import { TilesRenderer } from '3d-tiles-renderer'
import * as THREE from 'three'
import { ADDITION, Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg'

import type { CameraBookmark, Node3D, Vec3 } from '@twin-studio/schema'

const buildPrimitiveGeom = (kind: 'box' | 'sphere' | 'cylinder'): THREE.BufferGeometry => {
  if (kind === 'sphere') return new THREE.SphereGeometry(1.05, 24, 20)
  if (kind === 'cylinder') return new THREE.CylinderGeometry(0.8, 0.8, 2.2, 24)
  return new THREE.BoxGeometry(1.8, 1.8, 1.8)
}

export function CsgMesh({ node }: { node: Node3D }) {
  const op = node.csg?.operation ?? 'subtract'
  const shapeA = node.csg?.shapeA ?? 'box'
  const shapeB = node.csg?.shapeB ?? 'sphere'
  const offsetB = node.csg?.offsetB ?? [0.6, 0.4, 0.6]

  const geometry = useMemo(() => {
    const geomA = buildPrimitiveGeom(shapeA)
    const geomB = buildPrimitiveGeom(shapeB)
    const brushA = new Brush(geomA)
    brushA.updateMatrixWorld()
    const brushB = new Brush(geomB)
    brushB.position.set(offsetB[0], offsetB[1], offsetB[2])
    brushB.updateMatrixWorld()

    const evaluator = new Evaluator()
    const csgOp = op === 'union' ? ADDITION : op === 'intersect' ? INTERSECTION : SUBTRACTION
    const result = evaluator.evaluate(brushA, brushB, csgOp)
    geomA.dispose()
    geomB.dispose()
    return result.geometry
  }, [op, shapeA, shapeB, offsetB[0], offsetB[1], offsetB[2]])

  useEffect(() => () => geometry.dispose(), [geometry])
  return <primitive object={geometry} attach="geometry" />
}

export function WaterSurface({
  width,
  depth,
  color,
  waveSpeed,
  waveHeight,
}: {
  width: number
  depth: number
  color: string
  waveSpeed: number
  waveHeight: number
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const geom = useMemo(() => {
    const g = new THREE.PlaneGeometry(width, depth, 28, 28)
    g.rotateX(-Math.PI / 2)
    return g
  }, [width, depth])

  useEffect(() => () => geom.dispose(), [geom])

  useFrame(({ clock }) => {
    const pos = geom.attributes.position
    if (!pos) return
    const t = clock.getElapsedTime() * waveSpeed
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      const y = (Math.sin(x * 0.9 + t) + Math.cos(z * 1.1 + t * 0.8)) * waveHeight * 0.5
      pos.setY(i, y)
    }
    pos.needsUpdate = true
    geom.computeVertexNormals()
  })

  return (
    <mesh ref={meshRef} geometry={geom} receiveShadow>
      <meshStandardMaterial
        color={color}
        metalness={0.65}
        roughness={0.18}
        transparent
        opacity={0.82}
      />
    </mesh>
  )
}

export function ParticleEmitter({
  kind,
  count,
  color,
  speed,
}: {
  kind: 'fire' | 'smoke' | 'spark'
  count: number
  color: string
  speed: number
}) {
  const pointsRef = useRef<THREE.Points>(null)
  const { geom, velocities } = useMemo(() => {
    const positions = new Float32Array(count * 3)
    const vels = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 1.2
      positions[i * 3 + 1] = Math.random() * 2.4
      positions[i * 3 + 2] = (Math.random() - 0.5) * 1.2
      vels[i * 3] = (Math.random() - 0.5) * (kind === 'spark' ? 1.6 : 0.4)
      vels[i * 3 + 1] = 0.8 + Math.random() * 1.4
      vels[i * 3 + 2] = (Math.random() - 0.5) * (kind === 'spark' ? 1.6 : 0.4)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    return { geom: g, velocities: vels }
  }, [count, kind])

  useEffect(() => () => geom.dispose(), [geom])

  useFrame((_, delta) => {
    const pos = geom.attributes.position as THREE.BufferAttribute | undefined
    if (!pos) return
    const dt = Math.min(delta, 0.05) * speed
    for (let i = 0; i < count; i++) {
      let x = pos.getX(i) + (velocities[i * 3] ?? 0) * dt
      let y = pos.getY(i) + (velocities[i * 3 + 1] ?? 1) * dt
      let z = pos.getZ(i) + (velocities[i * 3 + 2] ?? 0) * dt
      if (y > (kind === 'smoke' ? 4.2 : 2.6)) {
        x = (Math.random() - 0.5) * 0.6
        y = 0
        z = (Math.random() - 0.5) * 0.6
      }
      pos.setXYZ(i, x, y, z)
    }
    pos.needsUpdate = true
  })

  return (
    <points ref={pointsRef} geometry={geom}>
      <pointsMaterial
        color={color}
        size={kind === 'smoke' ? 0.35 : 0.16}
        transparent
        opacity={kind === 'smoke' ? 0.45 : 0.9}
        depthWrite={false}
      />
    </points>
  )
}

export function WeatherSystem({ weather }: { weather: 'sunny' | 'rain' | 'snow' }) {
  const count = 420
  const geom = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 50
      arr[i * 3 + 1] = Math.random() * 26
      arr[i * 3 + 2] = (Math.random() - 0.5) * 50
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(arr, 3))
    return g
  }, [])

  useEffect(() => () => geom.dispose(), [geom])

  useFrame((_, delta) => {
    if (weather === 'sunny') return
    const pos = geom.attributes.position as THREE.BufferAttribute | undefined
    if (!pos) return
    const speed = weather === 'rain' ? 18 : 3.2
    const dt = Math.min(delta, 0.05)
    for (let i = 0; i < count; i++) {
      let y = pos.getY(i) - speed * dt
      if (y < 0) y = 26
      pos.setY(i, y)
    }
    pos.needsUpdate = true
  })

  if (weather === 'sunny') return null
  return (
    <points geometry={geom}>
      <pointsMaterial
        color={weather === 'rain' ? '#93c5fd' : '#f8fafc'}
        size={weather === 'rain' ? 0.12 : 0.24}
        transparent
        opacity={0.75}
      />
    </points>
  )
}

export function VegetationGroup({
  count,
  spread,
}: {
  count: number
  spread: number
}) {
  const trunks = useRef<THREE.InstancedMesh>(null)
  const crowns = useRef<THREE.InstancedMesh>(null)

  const positions = useMemo(() => {
    const list: [number, number, number][] = []
    for (let i = 0; i < count; i++) {
      const a = (i / Math.max(1, count)) * Math.PI * 2 + (i % 3) * 0.4
      const r = ((i % 4) + 1) * (spread / 4)
      list.push([Math.cos(a) * r, 0, Math.sin(a) * r])
    }
    return list
  }, [count, spread])

  useEffect(() => {
    const dummy = new THREE.Object3D()
    positions.forEach(([x, , z], i) => {
      dummy.position.set(x, 0.9, z)
      dummy.scale.set(1, 1, 1)
      dummy.updateMatrix()
      trunks.current?.setMatrixAt(i, dummy.matrix)

      dummy.position.set(x, 2.5, z)
      dummy.updateMatrix()
      crowns.current?.setMatrixAt(i, dummy.matrix)
    })
    if (trunks.current) trunks.current.instanceMatrix.needsUpdate = true
    if (crowns.current) crowns.current.instanceMatrix.needsUpdate = true
  }, [positions])

  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, count]} castShadow>
        <cylinderGeometry args={[0.16, 0.22, 1.8, 8]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, count]} castShadow>
        <coneGeometry args={[1.05, 2.4, 8]} />
        <meshStandardMaterial color="#15803d" roughness={0.75} />
      </instancedMesh>
    </group>
  )
}

export function GisGeoJsonBuildings({
  color,
  tileLayer = 'dark',
  centerLat = 31.2304,
  centerLon = 121.4737,
  zoom = 15,
}: {
  color: string
  tileLayer?: 'dark' | 'osm' | 'none'
  centerLat?: number
  centerLon?: number
  zoom?: number
}) {
  const tileUrl = useMemo(() => {
    if (tileLayer === 'none') return null
    const n = 2 ** zoom
    const x = Math.floor(((centerLon + 180) / 360) * n)
    const latRad = (centerLat * Math.PI) / 180
    const y = Math.floor(
      ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n,
    )
    return tileLayer === 'osm'
      ? `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`
      : `https://a.basemaps.cartocdn.com/dark_all/${zoom}/${x}/${y}.png`
  }, [tileLayer, centerLat, centerLon, zoom])

  const tileTex = useMemo(() => {
    if (!tileUrl) return null
    const loader = new THREE.TextureLoader()
    loader.setCrossOrigin('anonymous')
    return loader.load(tileUrl)
  }, [tileUrl])

  useEffect(() => () => tileTex?.dispose(), [tileTex])

  const blocks: [number, number, number, number, number][] = useMemo(
    () => [
      [0, 0, 3.6, 8.5, 3.6],
      [-5, -4, 3.2, 5.2, 2.8],
      [5.5, -3.5, 4.0, 6.4, 3.0],
      [-6.5, 4.5, 3.4, 4.1, 3.4],
      [6.2, 5.0, 3.8, 5.8, 2.8],
      [-10.5, 8.0, 2.6, 3.0, 2.6],
      [11.0, -7.0, 2.8, 3.8, 2.8],
      [-2.5, 8.5, 4.2, 3.4, 2.4],
      [1.5, -9.5, 3.5, 4.6, 3.2],
    ],
    [],
  )
  return (
    <group>
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[36, 36]} />
        <meshStandardMaterial
          map={tileTex ?? undefined}
          color={tileTex ? '#ffffff' : '#0f172a'}
          roughness={0.85}
          metalness={0.1}
        />
      </mesh>
      {blocks.map(([x, z, w, h, d], idx) => (
        <mesh key={idx} position={[x, h / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial
            color={idx === 0 ? '#2563eb' : color}
            metalness={0.55}
            roughness={0.3}
            emissive={idx === 0 ? '#1d4ed8' : '#0f172a'}
            emissiveIntensity={idx === 0 ? 0.8 : 0.2}
          />
        </mesh>
      ))}
    </group>
  )
}

export function GisFlyLine({
  from,
  to,
  color,
}: {
  from: Vec3
  to: Vec3
  color: string
}) {
  const beadRef = useRef<THREE.Mesh>(null)
  const { curve, points } = useMemo(() => {
    const start = new THREE.Vector3(...from)
    const end = new THREE.Vector3(...to)
    const mid = start.clone().lerp(end, 0.5)
    mid.y += Math.max(4, start.distanceTo(end) * 0.35)
    const c = new THREE.QuadraticBezierCurve3(start, mid, end)
    const pts = c.getPoints(36).map((v): [number, number, number] => [v.x, v.y, v.z])
    return { curve: c, points: pts }
  }, [from, to])

  useFrame(({ clock }) => {
    if (!beadRef.current) return
    const t = (clock.getElapsedTime() * 0.35) % 1
    const pt = curve.getPoint(t)
    beadRef.current.position.copy(pt)
  })

  return (
    <group>
      <Line points={points} color={color} lineWidth={2} />
      <mesh ref={beadRef}>
        <sphereGeometry args={[0.24, 12, 12]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={3} />
      </mesh>
    </group>
  )
}

export function GisFloodSurface({
  width,
  depth,
  floodLevel,
  maxFloodLevel,
  color,
}: {
  width: number
  depth: number
  floodLevel: number
  maxFloodLevel: number
  color: string
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const wave = (Math.sin(clock.getElapsedTime() * 0.7) * 0.5 + 0.5) * (maxFloodLevel - floodLevel)
    meshRef.current.position.y = floodLevel + wave * 0.4
  })

  return (
    <mesh ref={meshRef} position={[0, floodLevel, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[width, depth]} />
      <meshStandardMaterial color={color} transparent opacity={0.52} metalness={0.5} roughness={0.2} side={THREE.DoubleSide} />
    </mesh>
  )
}

/** OGC 3D Tiles 倾斜摄影 / 城市白模流式渲染器（基于 NASA-AMMOS 3d-tiles-renderer, Apache-2.0） */
export function Gis3DTilesRenderer({
  tilesetUrl,
  centerLat = 31.2304,
  centerLon = 121.4737,
}: {
  tilesetUrl?: string
  centerLat?: number
  centerLon?: number
}) {
  const { camera, gl } = useThree()
  const tilesRef = useRef<TilesRenderer | null>(null)
  const groupRef = useRef<THREE.Group>(null)

  useEffect(() => {
    if (!tilesetUrl || !groupRef.current) return
    const tiles = new TilesRenderer(tilesetUrl)
    tiles.setCamera(camera)
    tiles.setResolutionFromRenderer(camera, gl)
    groupRef.current.add(tiles.group)
    tilesRef.current = tiles
    return () => {
      groupRef.current?.remove(tiles.group)
      tiles.dispose()
      tilesRef.current = null
    }
  }, [tilesetUrl, camera, gl])

  useFrame(() => {
    if (tilesRef.current) {
      tilesRef.current.setCamera(camera)
      tilesRef.current.setResolutionFromRenderer(camera, gl)
      tilesRef.current.update()
    }
  })

  if (tilesetUrl) {
    return <group ref={groupRef} />
  }

  // 未指定外部 tileset.json 时展示程序化 3D Tiles 城市倾斜摄影白模簇预览
  const buildings: [number, number, number, number, number, string][] = [
    [-4.5, -3.5, 2.8, 7.5, 2.8, '#334155'],
    [0, -2.5, 3.4, 11.2, 3.4, '#1e40af'],
    [4.8, -3.0, 2.6, 6.2, 2.6, '#475569'],
    [-3.8, 3.2, 3.0, 5.4, 2.5, '#334155'],
    [2.6, 3.8, 3.8, 8.8, 3.0, '#0f766e'],
    [6.5, 2.0, 2.2, 4.5, 2.2, '#475569'],
  ]

  return (
    <group>
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 16]} />
        <meshStandardMaterial color="#0f172a" roughness={0.9} />
      </mesh>
      {buildings.map(([x, z, w, h, d, c], idx) => (
        <mesh key={idx} position={[x, h / 2, z]} castShadow receiveShadow>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color={c} roughness={0.45} metalness={0.35} />
        </mesh>
      ))}
      <Html position={[0, 12.2, -2.5]} center distanceFactor={20}>
        <div className="rounded border border-indigo-400/70 bg-slate-950/90 px-2.5 py-1 text-[11px] whitespace-nowrap text-indigo-200 shadow-lg">
          3D Tiles · WGS84 ({centerLat.toFixed(4)}°N, {centerLon.toFixed(4)}°E)
        </div>
      </Html>
    </group>
  )
}

/** 3D 高斯泼溅 (3DGS)：支持真实 .splat 文件渲染（drei Splat）与无文件时的程序化高斯点云预览 */
export function GaussianSplatNode({
  url,
  alphaTest = 0.1,
}: {
  url?: string
  alphaTest?: number
}) {
  const { positions, colors } = useMemo(() => {
    const count = 2400
    const pos = new Float32Array(count * 3)
    const col = new Float32Array(count * 3)
    const colorA = new THREE.Color('#38bdf8')
    const colorB = new THREE.Color('#a855f7')
    const colorC = new THREE.Color('#22d3ee')
    const tmp = new THREE.Color()
    for (let i = 0; i < count; i++) {
      const u = Math.random()
      const v = Math.random()
      const theta = u * 2.0 * Math.PI
      const phi = Math.acos(2.0 * v - 1.0)
      const r = 1.6 + Math.sin(theta * 3) * 0.45 + (Math.random() - 0.5) * 0.35
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.cos(phi) * 0.85 + 2.2
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta)
      tmp.copy(i % 3 === 0 ? colorA : i % 3 === 1 ? colorB : colorC)
      col[i * 3] = tmp.r
      col[i * 3 + 1] = tmp.g
      col[i * 3 + 2] = tmp.b
    }
    return { positions: pos, colors: col }
  }, [])

  const pointsRef = useRef<THREE.Points>(null)
  useFrame((_, delta) => {
    if (pointsRef.current && !url) {
      pointsRef.current.rotation.y += delta * 0.18
    }
  })

  if (url) {
    return (
      <Suspense fallback={null}>
        <Splat src={url} alphaTest={alphaTest} />
      </Suspense>
    )
  }

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.14} vertexColors transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
    </points>
  )
}

export function CameraRoamController({
  roamActive,
  roamPath,
  bookmark,
}: {
  roamActive: boolean
  roamPath: Vec3[]
  bookmark: CameraBookmark | null
}) {
  const { camera } = useThree()
  const curve = useMemo(() => {
    if (roamPath.length < 2) return null
    return new THREE.CatmullRomCurve3(
      roamPath.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      true,
    )
  }, [roamPath])

  useEffect(() => {
    if (!bookmark) return
    camera.position.set(...bookmark.position)
    camera.lookAt(...bookmark.target)
  }, [bookmark, camera])

  useFrame(({ clock }) => {
    if (!roamActive || !curve) return
    const t = (clock.getElapsedTime() * 0.06) % 1
    const pos = curve.getPointAt(t)
    camera.position.copy(pos)
    camera.lookAt(0, 2, 0)
  })

  return null
}

export function MeasureOverlay3D({ points }: { points: Vec3[] }) {
  if (points.length === 0) return null
  const totalDistance = points.reduce((sum, pt, i) => {
    if (i === 0) return 0
    const prev = points[i - 1]!
    return sum + Math.hypot(pt[0] - prev[0], pt[1] - prev[1], pt[2] - prev[2])
  }, 0)

  // 3D 多边形面积（在 XZ 投影平面使用 Shoelace 公式）
  let area = 0
  if (points.length >= 3) {
    for (let i = 0; i < points.length; i++) {
      const a = points[i]!
      const b = points[(i + 1) % points.length]!
      area += a[0] * b[2] - b[0] * a[2]
    }
    area = Math.abs(area) * 0.5
  }

  const last = points[points.length - 1]!
  const linePts = points.length >= 3 ? [...points, points[0]!] : points

  return (
    <group>
      {points.map((pt, i) => (
        <mesh key={i} position={pt}>
          <sphereGeometry args={[0.18, 12, 12]} />
          <meshBasicMaterial color="#f59e0b" />
        </mesh>
      ))}
      {points.length >= 2 ? <Line points={linePts} color="#f59e0b" lineWidth={2.5} /> : null}
      {points.length >= 2 ? (
        <Html position={[last[0], last[1] + 0.8, last[2]]} center>
          <div className="rounded bg-amber-500 px-2.5 py-1 text-xs font-semibold whitespace-nowrap text-slate-950 shadow">
            距离：{totalDistance.toFixed(2)} m
            {points.length >= 3 ? ` · 面积：${area.toFixed(2)} m²` : ''}
          </div>
        </Html>
      ) : null}
    </group>
  )
}
