import * as THREE from 'three'

import { createCanvasTexture, hashString, seededRandom } from '../utils'
import { solidMaterial } from '../materials'

import type { Node3D } from '@twin-studio/schema'
import type { BuiltContent } from './types'

export function buildVideoPanel(node: Node3D): BuiltContent {
  const url = node.video?.url
  const width = node.geometry?.width ?? 4.8
  const height = node.geometry?.height ?? 2.7
  const group = new THREE.Group()
  let texture: THREE.Texture
  let cleanup: () => void

  if (url) {
    const video = document.createElement('video')
    video.src = url
    video.crossOrigin = 'anonymous'
    video.loop = true
    video.muted = true
    video.playsInline = true
    void video.play().catch(() => undefined)
    const videoTexture = new THREE.VideoTexture(video)
    videoTexture.colorSpace = THREE.SRGBColorSpace
    texture = videoTexture
    cleanup = () => {
      video.pause()
      videoTexture.dispose()
    }
  } else {
    const { texture: canvasTexture, ctx } = createCanvasTexture(512, 288, (c) => {
      c.fillStyle = '#020617'
      c.fillRect(0, 0, 512, 288)
    })
    texture = canvasTexture
    let frame = 0
    const timer = window.setInterval(() => {
      frame += 1
      ctx.fillStyle = '#020617'
      ctx.fillRect(0, 0, 512, 288)
      ctx.strokeStyle = '#0ea5e9'
      ctx.lineWidth = 2
      ctx.strokeRect(8, 8, 496, 272)
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.arc(32, 32, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e2e8f0'
      ctx.font = 'bold 18px sans-serif'
      ctx.fillText('CAM-01 · 实时视频融合通道', 48, 38)
      ctx.fillStyle = '#38bdf8'
      ctx.font = '14px monospace'
      ctx.fillText(`REC  ${new Date().toLocaleTimeString()}  FRAME #${frame}`, 48, 66)
      ctx.strokeStyle = '#22d3ee'
      ctx.beginPath()
      for (let x = 24; x < 488; x += 8) {
        const y = 175 + Math.sin(x * 0.04 + frame * 0.2) * 32
        if (x === 24) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      canvasTexture.needsUpdate = true
    }, 120)
    cleanup = () => {
      window.clearInterval(timer)
      canvasTexture.dispose()
    }
  }

  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }),
  )
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.18, height + 0.18, 0.08),
    solidMaterial(node.material?.color ?? '#1e293b', { metalness: 0.7, roughness: 0.3 }),
  )
  frame.position.z = -0.06
  group.add(screen, frame)
  return { object: group, dispose: cleanup }
}

export function buildTrailPath(node: Node3D): BuiltContent {
  const color = node.material?.color ?? '#22d3ee'
  const pts = node.geometry?.points
  const vecs = (pts && pts.length >= 2 ? pts : [[-5, 0.3, 0], [0, 0.3, 3], [5, 0.3, 0]]).map(
    ([x, y, z]) => new THREE.Vector3(x, y, z),
  )
  const curve = new THREE.CatmullRomCurve3(vecs, false)
  const tube = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 96, 0.05, 8, false),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.8,
      roughness: 0.3,
      metalness: 0.3,
      transparent: true,
      opacity: 0.9,
    }),
  )
  const group = new THREE.Group()
  group.add(tube)
  const vehicle = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.4, 1.2),
    solidMaterial('#f59e0b', { metalness: 0.6, roughness: 0.25, emissive: '#f59e0b', emissiveIntensity: 0.8 }),
  )
  group.add(vehicle)
  const particleCount = 16
  const particles = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.13, 10, 10),
    new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.4 }),
    particleCount,
  )
  group.add(particles)
  const dummy = new THREE.Object3D()
  const tangent = new THREE.Vector3()
  const update = (elapsed: number) => {
    const t = (elapsed * 0.18) % 1
    const p = curve.getPointAt(t)
    curve.getTangentAt(t, tangent)
    vehicle.position.copy(p).add(new THREE.Vector3(0, 0.25, 0))
    vehicle.lookAt(p.clone().add(tangent))
    for (let i = 0; i < particleCount; i += 1) {
      const pt = (t - i * 0.035 + 1) % 1
      dummy.position.copy(curve.getPointAt(pt))
      dummy.scale.setScalar(1 - (i / particleCount) * 0.7)
      dummy.updateMatrix()
      particles.setMatrixAt(i, dummy.matrix)
    }
    particles.instanceMatrix.needsUpdate = true
  }
  return { object: group, update }
}

function buildProceduralSplat(node: Node3D, material: THREE.PointsMaterial, group: THREE.Group): BuiltContent {
  const count = 2400
  const rand = seededRandom(hashString(node.id))
  const positions = new Float32Array(count * 3)
  const colors = new Float32Array(count * 3)
  const palette = [new THREE.Color('#38bdf8'), new THREE.Color('#a855f7'), new THREE.Color('#22d3ee')]
  for (let i = 0; i < count; i += 1) {
    const theta = rand() * Math.PI * 2
    const phi = Math.acos(2 * rand() - 1)
    const radius = 1.6 + Math.sin(theta * 3) * 0.45 + (rand() - 0.5) * 0.35
    positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
    positions[i * 3 + 1] = radius * Math.cos(phi) * 0.85 + 2.2
    positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta)
    const color = palette[i % palette.length]!
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  const points = new THREE.Points(geometry, material)
  group.add(points)
  return {
    object: group,
    update: (elapsed) => {
      points.rotation.y = elapsed * 0.18
    },
  }
}

/** Parses a compact 32-byte splat record stream into a colored point cloud. */
function loadSplatFile(url: string, material: THREE.PointsMaterial, group: THREE.Group): BuiltContent {
  let disposed = false
  const abort = new AbortController()
  void fetch(url, { signal: abort.signal })
    .then((response) => response.arrayBuffer())
    .then((buffer) => {
      if (disposed) return
      const stride = 32
      const count = Math.floor(buffer.byteLength / stride)
      if (count <= 0) return
      const view = new DataView(buffer)
      const positions = new Float32Array(count * 3)
      const colors = new Float32Array(count * 3)
      for (let i = 0; i < count; i += 1) {
        const offset = i * stride
        positions[i * 3] = view.getFloat32(offset, true)
        positions[i * 3 + 1] = view.getFloat32(offset + 4, true)
        positions[i * 3 + 2] = view.getFloat32(offset + 8, true)
        const r = view.getUint8(offset + 24) / 255
        const g = view.getUint8(offset + 25) / 255
        const b = view.getUint8(offset + 26) / 255
        colors[i * 3] = r * r
        colors[i * 3 + 1] = g * g
        colors[i * 3 + 2] = b * b
      }
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      group.add(new THREE.Points(geometry, material))
    })
    .catch(() => undefined)

  return {
    object: group,
    dispose: () => {
      disposed = true
      abort.abort()
    },
  }
}

export function buildSplat(node: Node3D): BuiltContent {
  const url = node.splat?.url
  const alphaTest = node.splat?.alphaTest ?? 0.1
  const group = new THREE.Group()
  const material = new THREE.PointsMaterial({
    size: 0.08,
    vertexColors: true,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
    alphaTest,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
  })
  return url ? loadSplatFile(url, material, group) : buildProceduralSplat(node, material, group)
}

const DISSOLVE_VERTEX_SHADER = `
  varying vec3 vLocal;
  void main() {
    vLocal = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const DISSOLVE_FRAGMENT_SHADER = `
  uniform float uProgress;
  uniform float uTime;
  uniform vec3 uEdgeColor;
  uniform vec3 uColor;
  varying vec3 vLocal;
  float hash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float noise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y),
      f.z
    );
  }
  void main() {
    float n = noise(vLocal * 1.8 + vec3(0.0, uTime * 0.05, 0.0));
    float threshold = uProgress * 1.1 - 0.05;
    if (n < threshold) discard;
    float edge = smoothstep(threshold + 0.09, threshold, n);
    vec3 finalColor = mix(uColor, uEdgeColor, edge);
    gl_FragColor = vec4(finalColor, 1.0);
  }
`

export function buildDissolve(node: Node3D): BuiltContent {
  const progress = node.dissolve?.progress ?? 0.35
  const edgeColor = node.dissolve?.edgeColor ?? '#f97316'
  const color = node.material?.color ?? '#38bdf8'
  const uniforms = {
    uProgress: { value: progress > 0 ? progress : 0.35 },
    uEdgeColor: { value: new THREE.Color(edgeColor) },
    uColor: { value: new THREE.Color(color) },
    uTime: { value: 0 },
  }
  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    side: THREE.DoubleSide,
    vertexShader: DISSOLVE_VERTEX_SHADER,
    fragmentShader: DISSOLVE_FRAGMENT_SHADER,
  })
  const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1.3, 1), material)
  mesh.castShadow = node.castShadow
  return {
    object: mesh,
    update: (elapsed, delta) => {
      uniforms.uTime.value += delta
      if (progress <= 0) {
        uniforms.uProgress.value = (Math.sin(elapsed * 1.1) + 1) / 2
      }
    },
  }
}
