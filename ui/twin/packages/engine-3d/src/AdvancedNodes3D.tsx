import { Html, Line } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'

import type { Vec3 } from '@twin-studio/schema'

/** 1. 3D 空间热力图（机房温度场 / 人流能耗高度场） */
export function Heatmap3DMesh({
  width = 10,
  depth = 8,
  intensity = 1.2,
  heightScale = 1.6,
}: {
  width?: number
  depth?: number
  intensity?: number
  heightScale?: number
}) {
  const { geometry, texture } = useMemo(() => {
    const seg = 40
    const geo = new THREE.PlaneGeometry(width, depth, seg, seg)
    geo.rotateX(-Math.PI / 2)
    const pos = geo.attributes.position as THREE.BufferAttribute
    const hotspots: [number, number, number][] = [
      [-width * 0.22, -depth * 0.15, 1.0],
      [width * 0.18, depth * 0.12, 0.85],
      [0, -depth * 0.25, 0.7],
      [-width * 0.1, depth * 0.28, 0.65],
    ]
    const colors = new Float32Array(pos.count * 3)
    const c = new THREE.Color()

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const z = pos.getZ(i)
      let heat = 0
      for (const [hx, hz, amp] of hotspots) {
        const d2 = (x - hx) ** 2 + (z - hz) ** 2
        heat += amp * Math.exp(-d2 / (Math.min(width, depth) * 0.8))
      }
      const norm = Math.min(1, heat * intensity * 0.65)
      pos.setY(i, norm * heightScale)
      // 蓝 -> 青 -> 绿 -> 黄 -> 红
      c.setHSL((1 - norm) * 0.66, 0.95, 0.45 + norm * 0.12)
      colors[i * 3] = c.r
      colors[i * 3 + 1] = c.g
      colors[i * 3 + 2] = c.b
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()
    return { geometry: geo, texture: null }
  }, [width, depth, intensity, heightScale])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry}>
      <meshStandardMaterial
        map={texture ?? undefined}
        vertexColors
        transparent
        opacity={0.86}
        roughness={0.35}
        metalness={0.15}
        side={THREE.DoubleSide}
      />
    </mesh>
  )
}

/** 2. 3D 立体图表（柱状图 / 气泡图） */
export function Chart3DMesh({
  kind = 'bar',
  values = [42, 78, 56, 92, 64, 85],
  labels = ['1#', '2#', '3#', '4#', '5#', '6#'],
  color = '#38bdf8',
}: {
  kind?: 'bar' | 'bubble'
  values?: number[]
  labels?: string[]
  color?: string
}) {
  const maxVal = Math.max(1, ...values)
  const gap = 1.15
  const startX = -((values.length - 1) * gap) / 2
  const palette = [color, '#34d399', '#f59e0b', '#a78bfa', '#22d3ee', '#fb7185']

  return (
    <group>
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <boxGeometry args={[values.length * gap + 1.2, 0.1, 2.2]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.4} />
      </mesh>
      {values.map((v, i) => {
        const h = (v / maxVal) * 4.2 + 0.3
        const x = startX + i * gap
        const c = palette[i % palette.length]!
        return (
          <group key={i} position={[x, 0.1, 0]}>
            {kind === 'bubble' ? (
              <mesh position={[0, h, 0]} castShadow>
                <sphereGeometry args={[0.25 + (v / maxVal) * 0.35, 20, 20]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.7} transparent opacity={0.88} roughness={0.2} metalness={0.4} />
              </mesh>
            ) : (
              <mesh position={[0, h / 2, 0]} castShadow>
                <boxGeometry args={[0.68, h, 0.68]} />
                <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.45} roughness={0.25} metalness={0.5} />
              </mesh>
            )}
            <Html position={[0, h + 0.45, 0]} center distanceFactor={18}>
              <div className="pointer-events-none rounded bg-slate-950/85 px-1.5 py-0.5 text-[10px] whitespace-nowrap text-slate-200">
                {labels[i] ?? `#${i + 1}`}: {v}
              </div>
            </Html>
          </group>
        )
      })}
    </group>
  )
}

/** 3. 3D 克隆阵列 (InstancedMesh 机柜/光伏/柱阵) */
export function ClonerArrayMesh({
  shape = 'cabinet',
  rows = 3,
  cols = 5,
  spacingX = 1.8,
  spacingZ = 2.4,
  color = '#334155',
}: {
  shape?: 'cabinet' | 'solar' | 'box' | 'cylinder'
  rows?: number
  cols?: number
  spacingX?: number
  spacingZ?: number
  color?: string
}) {
  const ref = useRef<THREE.InstancedMesh>(null)
  const count = rows * cols

  useEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    const ox = ((cols - 1) * spacingX) / 2
    const oz = ((rows - 1) * spacingZ) / 2
    let idx = 0
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        dummy.position.set(c * spacingX - ox, shape === 'cabinet' ? 1.1 : shape === 'solar' ? 0.6 : 0.75, r * spacingZ - oz)
        dummy.rotation.set(shape === 'solar' ? -0.45 : 0, 0, 0)
        dummy.scale.set(1, 1, 1)
        dummy.updateMatrix()
        mesh.setMatrixAt(idx++, dummy.matrix)
      }
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [rows, cols, spacingX, spacingZ, shape])

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow receiveShadow>
      {shape === 'cabinet' ? (
        <boxGeometry args={[0.85, 2.2, 1.05]} />
      ) : shape === 'solar' ? (
        <boxGeometry args={[1.45, 0.08, 1.0]} />
      ) : shape === 'cylinder' ? (
        <cylinderGeometry args={[0.45, 0.45, 1.5, 16]} />
      ) : (
        <boxGeometry args={[1.0, 1.5, 1.0]} />
      )}
      <meshStandardMaterial
        color={shape === 'solar' ? '#1d4ed8' : color}
        metalness={shape === 'solar' ? 0.8 : 0.55}
        roughness={shape === 'solar' ? 0.2 : 0.35}
        emissive={shape === 'cabinet' ? '#0ea5e9' : '#000000'}
        emissiveIntensity={shape === 'cabinet' ? 0.12 : 0}
      />
    </instancedMesh>
  )
}

/** 4. 3D 轨迹回放 & 路径流光粒子 */
export function TrailPathMesh({
  points = [[-6, 0.3, -4], [-2, 0.3, 3], [3, 0.3, -2], [6, 0.3, 4]],
  color = '#22d3ee',
}: {
  points?: Vec3[]
  color?: string
}) {
  const vehicleRef = useRef<THREE.Mesh>(null)
  const particlesRef = useRef<THREE.InstancedMesh>(null)
  const particleCount = 16

  const { curve, linePts } = useMemo(() => {
    const vecs = (points.length >= 2 ? points : [[-5, 0.3, 0], [0, 0.3, 3], [5, 0.3, 0]]).map(
      ([x, y, z]) => new THREE.Vector3(x, y, z),
    )
    const c = new THREE.CatmullRomCurve3(vecs, false)
    return { curve: c, linePts: c.getPoints(48).map((v): [number, number, number] => [v.x, v.y, v.z]) }
  }, [points])

  const dummy = useMemo(() => new THREE.Object3D(), [])

  useFrame(({ clock }) => {
    const t = (clock.getElapsedTime() * 0.2) % 1
    if (vehicleRef.current) {
      const p = curve.getPointAt(t)
      const tangent = curve.getTangentAt(t)
      vehicleRef.current.position.copy(p).add(new THREE.Vector3(0, 0.25, 0))
      vehicleRef.current.lookAt(p.clone().add(tangent))
    }
    if (particlesRef.current) {
      for (let i = 0; i < particleCount; i++) {
        const pt = (t - i * 0.035 + 1) % 1
        const pos = curve.getPointAt(pt)
        dummy.position.copy(pos)
        const s = 1 - (i / particleCount) * 0.7
        dummy.scale.setScalar(s)
        dummy.updateMatrix()
        particlesRef.current.setMatrixAt(i, dummy.matrix)
      }
      particlesRef.current.instanceMatrix.needsUpdate = true
    }
  })

  return (
    <group>
      <Line points={linePts} color={color} lineWidth={2.5} />
      <mesh ref={vehicleRef} castShadow>
        <boxGeometry args={[0.7, 0.4, 1.2]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={0.8} metalness={0.6} roughness={0.25} />
      </mesh>
      <instancedMesh ref={particlesRef} args={[undefined, undefined, particleCount]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.5} />
      </instancedMesh>
    </group>
  )
}

/** 5. WebView3D：3D 空间内嵌实时交互网页/监控大屏 */
export function WebView3DMesh({
  url,
  width = 480,
  height = 300,
}: {
  url?: string
  width?: number
  height?: number
}) {
  return (
    <group>
      <mesh>
        <boxGeometry args={[width / 100 + 0.2, height / 100 + 0.2, 0.14]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>
      <Html transform distanceFactor={5} position={[0, 0, 0.08]}>
        <div
          style={{ width, height }}
          className="overflow-hidden rounded-lg border-2 border-sky-500/80 bg-slate-950 shadow-2xl"
        >
          {url ? (
            <iframe src={url} title="WebView3D" className="h-full w-full border-0 bg-white" />
          ) : (
            <div className="flex h-full flex-col justify-between p-4 text-slate-100">
              <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                <span className="text-sm font-semibold text-sky-400">WebView3D · 3D 空间内嵌大屏</span>
                <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] text-emerald-300">ONLINE</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded bg-slate-900 p-3">
                  <div className="text-[10px] text-slate-400">总功率</div>
                  <div className="mt-1 text-lg font-bold text-sky-400">428 kW</div>
                </div>
                <div className="rounded bg-slate-900 p-3">
                  <div className="text-[10px] text-slate-400">PUE</div>
                  <div className="mt-1 text-lg font-bold text-emerald-400">1.24</div>
                </div>
                <div className="rounded bg-slate-900 p-3">
                  <div className="text-[10px] text-slate-400">告警</div>
                  <div className="mt-1 text-lg font-bold text-amber-400">0</div>
                </div>
              </div>
              <div className="text-[11px] text-slate-500">可在右侧属性面板填入任意网页 URL 嵌入 3D 空间</div>
            </div>
          )}
        </div>
      </Html>
    </group>
  )
}

/** 6. 立体 3D 文字标牌（离线高清 Canvas + 金属厚度边框，支持中英文） */
export function ExtrudedText3DMesh({
  text = '智慧园区 3D',
  color = '#38bdf8',
}: {
  text?: string
  color?: string
}) {
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 128
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(0, 0, 512, 128)
      ctx.strokeStyle = color
      ctx.lineWidth = 6
      ctx.strokeRect(4, 4, 504, 120)
      ctx.fillStyle = color
      ctx.font = 'bold 54px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(text, 256, 66)
    }
    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [text, color])

  useEffect(() => () => tex.dispose(), [tex])

  return (
    <mesh castShadow>
      <boxGeometry args={[4.4, 1.1, 0.26]} />
      <meshStandardMaterial map={tex} emissive={color} emissiveIntensity={0.35} roughness={0.3} metalness={0.5} />
    </mesh>
  )
}

/** 7. 闪电特效 (Lightning) */
export function LightningArcMesh({ color = '#7dd3fc' }: { color?: string }) {
  const [pts, setPts] = useState<[number, number, number][]>([
    [0, 6, 0],
    [0.5, 4, 0.3],
    [-0.4, 2, -0.2],
    [0, 0, 0],
  ])
  const timerRef = useRef(0)

  useFrame((_, delta) => {
    timerRef.current += delta
    if (timerRef.current < 0.09) return
    timerRef.current = 0
    const next: [number, number, number][] = []
    const steps = 8
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      const jitter = i === 0 || i === steps ? 0 : 0.75
      next.push([
        (Math.random() - 0.5) * jitter,
        6 * (1 - t),
        (Math.random() - 0.5) * jitter,
      ])
    }
    setPts(next)
  })

  return <Line points={pts} color={color} lineWidth={3} />
}

/** 8. 消融特效 (Dissolve) */
export function DissolveMesh({
  progress = 0.35,
  edgeColor = '#f97316',
  color = '#38bdf8',
}: {
  progress?: number
  edgeColor?: string
  color?: string
}) {
  const ringRef = useRef<THREE.Mesh>(null)
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), [])

  useFrame(({ clock }) => {
    const p = progress > 0 ? progress : (Math.sin(clock.getElapsedTime() * 1.1) + 1) / 2
    const y = -1.2 + (1 - p) * 2.4
    plane.constant = y
    if (ringRef.current) ringRef.current.position.y = y
  })

  return (
    <group>
      <mesh castShadow>
        <dodecahedronGeometry args={[1.2, 1]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} clippingPlanes={[plane]} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.15, 0.05, 12, 32]} />
        <meshStandardMaterial color={edgeColor} emissive={edgeColor} emissiveIntensity={3.5} />
      </mesh>
    </group>
  )
}

/** 9. 旗帜飘动特效 (Flag) */
export function FlagWaveMesh({ color = '#ef4444' }: { color?: string }) {
  const meshRef = useRef<THREE.Mesh>(null)
  const geo = useMemo(() => new THREE.PlaneGeometry(2.6, 1.5, 20, 10), [])
  useEffect(() => () => geo.dispose(), [geo])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime() * 4.5
    const pos = geo.attributes.position as THREE.BufferAttribute
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i)
      const factor = (x + 1.3) / 2.6
      pos.setZ(i, Math.sin(x * 2.4 - t) * 0.22 * factor)
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  })

  return (
    <group>
      <mesh position={[-1.35, 0, 0]} castShadow>
        <cylinderGeometry args={[0.06, 0.08, 4.5, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.25} />
      </mesh>
      <mesh ref={meshRef} geometry={geo} position={[0, 1.4, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

/** 10. 水面漂浮特效 (Floating) */
export function FloatingObjectMesh({ color = '#f59e0b' }: { color?: string }) {
  const ref = useRef<THREE.Group>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.getElapsedTime()
    ref.current.position.y = Math.sin(t * 2.1) * 0.28
    ref.current.rotation.z = Math.sin(t * 1.6) * 0.14
    ref.current.rotation.x = Math.cos(t * 1.3) * 0.1
  })
  return (
    <group ref={ref}>
      <mesh castShadow>
        <cylinderGeometry args={[0.6, 0.8, 1.0, 16]} />
        <meshStandardMaterial color={color} roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.8, 0]}>
        <sphereGeometry args={[0.22, 12, 12]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={2.5} />
      </mesh>
    </group>
  )
}

/** 11. 体积云特效 (Cloud) */
export function VolumetricCloudMesh() {
  const ref = useRef<THREE.Group>(null)
  const puffs: [number, number, number, number][] = [
    [0, 0, 0, 1.8],
    [-1.6, -0.2, 0.4, 1.35],
    [1.7, -0.1, -0.3, 1.45],
    [0.5, 0.5, 0.7, 1.2],
    [-0.8, 0.4, -0.6, 1.15],
  ]
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.position.x = Math.sin(clock.getElapsedTime() * 0.25) * 1.5
    }
  })
  return (
    <group ref={ref}>
      {puffs.map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]}>
          <sphereGeometry args={[r, 16, 16]} />
          <meshStandardMaterial color="#e2e8f0" transparent opacity={0.42} roughness={1} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

/** 12. LOD 多细节层次节点 (距离自动切换高/中/低模) */
export function LodDetailMesh({ color = '#38bdf8' }: { color?: string }) {
  const ref = useRef<THREE.Group>(null)
  const { camera } = useThree()
  const [level, setLevel] = useState<'HIGH' | 'MID' | 'LOW'>('HIGH')
  const worldPos = useMemo(() => new THREE.Vector3(), [])

  useFrame(() => {
    if (!ref.current) return
    ref.current.getWorldPosition(worldPos)
    const dist = camera.position.distanceTo(worldPos)
    const next = dist < 18 ? 'HIGH' : dist < 36 ? 'MID' : 'LOW'
    if (next !== level) setLevel(next)
  })

  return (
    <group ref={ref}>
      {level === 'HIGH' ? (
        <mesh castShadow>
          <torusKnotGeometry args={[0.9, 0.28, 96, 20]} />
          <meshStandardMaterial color={color} metalness={0.65} roughness={0.2} />
        </mesh>
      ) : level === 'MID' ? (
        <mesh castShadow>
          <octahedronGeometry args={[1.1, 1]} />
          <meshStandardMaterial color="#34d399" metalness={0.4} roughness={0.4} />
        </mesh>
      ) : (
        <mesh castShadow>
          <boxGeometry args={[1.6, 1.6, 1.6]} />
          <meshStandardMaterial color="#f59e0b" roughness={0.7} />
        </mesh>
      )}
      <Html position={[0, 1.8, 0]} center distanceFactor={18}>
        <div className="pointer-events-none rounded bg-slate-950/85 px-1.5 py-0.5 text-[10px] whitespace-nowrap text-sky-300">
          LOD: {level}
        </div>
      </Html>
    </group>
  )
}

/** 13. 多画面 3D 视频墙（指挥中心 2x2 四分屏监控墙） */
export function VideoWall3DMesh({ color = '#38bdf8' }: { color?: string }) {
  const tex = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 288
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.fillStyle = '#020617'
      ctx.fillRect(0, 0, 512, 288)
      const labels = ['CAM-01 大门道闸', 'CAM-02 机房通道', 'CAM-03 冷站主机', 'CAM-04 屋顶光伏']
      const accents = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa']
      for (let i = 0; i < 4; i++) {
        const x = (i % 2) * 252 + 8
        const y = Math.floor(i / 2) * 140 + 8
        ctx.fillStyle = '#0f172a'
        ctx.fillRect(x, y, 244, 132)
        ctx.strokeStyle = accents[i]!
        ctx.lineWidth = 2
        ctx.strokeRect(x, y, 244, 132)
        ctx.fillStyle = '#ef4444'
        ctx.beginPath()
        ctx.arc(x + 16, y + 18, 4, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = '#e2e8f0'
        ctx.font = 'bold 14px sans-serif'
        ctx.fillText(labels[i]!, x + 28, y + 23)
        ctx.fillStyle = '#64748b'
        ctx.font = '12px monospace'
        ctx.fillText('1080P · 30FPS · LIVE', x + 16, y + 112)
      }
    }
    const t = new THREE.CanvasTexture(canvas)
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [])
  useEffect(() => () => tex.dispose(), [tex])

  return (
    <group>
      <mesh position={[0, 1.8, 0]} castShadow>
        <boxGeometry args={[6.4, 3.6, 0.22]} />
        <meshStandardMaterial color="#1e293b" metalness={0.75} roughness={0.3} />
      </mesh>
      <mesh position={[0, 1.8, 0.12]}>
        <planeGeometry args={[6.1, 3.35]} />
        <meshBasicMaterial map={tex} />
      </mesh>
      <mesh position={[0, 0.08, 0]}>
        <boxGeometry args={[6.6, 0.16, 0.8]} />
        <meshStandardMaterial color={color} metalness={0.6} roughness={0.3} />
      </mesh>
    </group>
  )
}

/** 14. 空间轨道环（带动态运行卫星/节点） */
export function OrbitTrack3DMesh({ color = '#38bdf8' }: { color?: string }) {
  const orbRef = useRef<THREE.Mesh>(null)
  const r = 4.2
  useFrame(({ clock }) => {
    if (!orbRef.current) return
    const t = clock.getElapsedTime() * 0.85
    orbRef.current.position.set(Math.cos(t) * r, 0, Math.sin(t) * r)
  })
  return (
    <group rotation={[0.25, 0, 0.12]}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r, 0.045, 12, 64]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} />
      </mesh>
      <mesh ref={orbRef}>
        <sphereGeometry args={[0.28, 16, 16]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={3} />
      </mesh>
    </group>
  )
}

/** 15. 3D 脉冲热区（带扩散光圈的交互热区） */
export function Hotspot3DMesh({ color = '#38bdf8' }: { color?: string }) {
  const ringRef = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    if (!ringRef.current) return
    const p = (clock.getElapsedTime() * 0.9) % 1
    ringRef.current.scale.setScalar(0.6 + p * 1.6)
    const mat = ringRef.current.material as THREE.MeshBasicMaterial
    mat.opacity = (1 - p) * 0.85
  })
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <octahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2.4} />
      </mesh>
      <mesh ref={ringRef} position={[0, 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.62, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.8} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

/** 16. 3D 空间声源（告警广播扬声器 + 声波扩散环） */
export function AudioSource3DMesh({ color = '#34d399' }: { color?: string }) {
  const wave1 = useRef<THREE.Mesh>(null)
  const wave2 = useRef<THREE.Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    ;[wave1.current, wave2.current].forEach((m, idx) => {
      if (!m) return
      const p = ((t * 0.8 + idx * 0.5) % 1)
      m.scale.setScalar(0.5 + p * 1.8)
      const mat = m.material as THREE.MeshBasicMaterial
      mat.opacity = (1 - p) * 0.75
    })
  })
  return (
    <group>
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.38, 0.25, 0.7, 16]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh ref={wave1} position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.6, 0.03, 8, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.7} />
      </mesh>
      <mesh ref={wave2} position={[0, 0.8, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.6, 0.03, 8, 32]} />
        <meshBasicMaterial color={color} transparent opacity={0.7} />
      </mesh>
    </group>
  )
}
