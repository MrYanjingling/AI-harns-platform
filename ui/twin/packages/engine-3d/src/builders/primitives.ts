import * as THREE from 'three'

import { createCanvasTexture, roundRectPath } from '../utils'
import { createStandardMesh, solidMaterial } from '../materials'
import { buildStandardGeometry } from './geometry'
import { buildPathWall } from './components/architecture'
import { resolveGeometryPath } from './components/paths'
import { buildDissolve, buildSplat, buildTrailPath, buildVideoPanel } from './primitives-media'

import type { Node3D } from '@twin-studio/schema'
import type { BuildContext, BuiltContent } from './types'

const STANDARD_TYPES = new Set([
  'box',
  'sphere',
  'cylinder',
  'cone',
  'torus',
  'capsule',
  'plane',
  'wall',
  'floor',
  'pipe',
  'cad-extrude',
  'bim-storey',
])

function buildClipbox(node: Node3D, ctx: BuildContext): BuiltContent {
  const group = new THREE.Group()
  const geometry = new THREE.BoxGeometry(
    node.geometry?.width ?? 6,
    node.geometry?.height ?? 4,
    node.geometry?.depth ?? 6,
  )
  const wireframe = new THREE.Mesh(
    geometry,
    new THREE.MeshBasicMaterial({ color: '#f59e0b', wireframe: true, transparent: true, opacity: 0.75, depthWrite: false }),
  )
  const faces = new THREE.Mesh(
    geometry.clone(),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.06, depthWrite: false }),
  )
  geometry.dispose()
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geometry),
    new THREE.LineBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.9 }),
  )
  const editOnly = ctx.mode === 'edit'
  wireframe.visible = editOnly
  edges.visible = editOnly
  group.add(wireframe, faces, edges)
  return { object: group }
}

function buildLight(node: Node3D, ctx: BuildContext): BuiltContent {
  const spec = node.light
  const kind = spec?.kind ?? 'point'
  const color = spec?.color ?? '#ffffff'
  const intensity = spec?.intensity ?? 2
  const distance = spec?.distance ?? 30
  const angle = spec?.angle ?? 0.6
  const mapSize = Math.max(256, Math.min(4096, ctx.shadowMapSize || 2048))

  const group = new THREE.Group()
  const light = createLight(kind, node, color, intensity, distance, angle, mapSize, spec?.groundColor)
  group.add(light)

  if (ctx.mode === 'edit') {
    const helperColor = kind === 'directional' ? '#fde047' : kind === 'spot' ? '#fb923c' : color
    const helper = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.38),
      new THREE.MeshBasicMaterial({ color: helperColor, wireframe: true }),
    )
    helper.name = 'light-helper'
    group.add(helper)
    if (kind === 'directional' || kind === 'spot') {
      const arrow = new THREE.ArrowHelper(
        new THREE.Vector3(0, -1, 0),
        new THREE.Vector3(0, 0, 0),
        1.6,
        new THREE.Color(helperColor).getHex(),
        0.35,
        0.2,
      )
      group.add(arrow)
    }
  }
  return { object: group }
}

function createLight(
  kind: string,
  node: Node3D,
  color: string,
  intensity: number,
  distance: number,
  angle: number,
  mapSize: number,
  groundColor: string | undefined,
): THREE.Light {
  const configureShadow = (light: THREE.DirectionalLight | THREE.SpotLight | THREE.PointLight) => {
    light.castShadow = node.castShadow
    light.shadow.mapSize.set(mapSize, mapSize)
    light.shadow.bias = -0.0005
  }
  if (kind === 'directional') {
    const directional = new THREE.DirectionalLight(color, intensity)
    configureShadow(directional)
    directional.shadow.camera.left = -30
    directional.shadow.camera.right = 30
    directional.shadow.camera.top = 30
    directional.shadow.camera.bottom = -30
    directional.shadow.camera.near = 0.5
    directional.shadow.camera.far = 200
    directional.shadow.camera.updateProjectionMatrix()
    return directional
  }
  if (kind === 'spot') {
    const spot = new THREE.SpotLight(color, intensity, distance || 0, angle, 0.35, 2)
    configureShadow(spot)
    return spot
  }
  if (kind === 'hemisphere') {
    return new THREE.HemisphereLight(color, groundColor ?? '#0f172a', intensity)
  }
  if (kind === 'ambient') {
    return new THREE.AmbientLight(color, intensity)
  }
  const point = new THREE.PointLight(color, intensity, distance || 0, 2)
  configureShadow(point)
  return point
}

function buildBillboard(node: Node3D): BuiltContent {
  const title = node.billboard?.title ?? node.name
  const subtitle = node.billboard?.subtitle ?? '状态正常'
  const accent = node.billboard?.accentColor ?? '#38bdf8'
  const { texture } = createCanvasTexture(640, 220, (ctx) => {
    ctx.clearRect(0, 0, 640, 220)
    roundRectPath(ctx, 8, 8, 624, 204, 32)
    ctx.fillStyle = 'rgba(2, 6, 23, 0.9)'
    ctx.fill()
    ctx.lineWidth = 6
    ctx.strokeStyle = accent
    ctx.stroke()
    ctx.fillStyle = accent
    ctx.beginPath()
    ctx.arc(56, 78, 14, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#f8fafc'
    ctx.font = "bold 46px 'Microsoft YaHei', 'PingFang SC', sans-serif"
    ctx.textBaseline = 'middle'
    ctx.fillText(title, 88, 80, 520)
    ctx.fillStyle = '#cbd5e1'
    ctx.font = "30px 'Microsoft YaHei', 'PingFang SC', sans-serif"
    ctx.fillText(subtitle, 40, 152, 560)
  })
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }))
  sprite.scale.set(3.2, 1.1, 1)
  return { object: sprite }
}

function buildText3D(node: Node3D): BuiltContent {
  const text = node.geometry?.text ?? node.billboard?.title ?? node.name
  const color = node.material?.color ?? '#38bdf8'
  const width = Math.max(2.6, Math.min(12, text.length * 0.62))
  const { texture } = createCanvasTexture(1024, 256, (ctx) => {
    ctx.clearRect(0, 0, 1024, 256)
    ctx.fillStyle = '#f8fafc'
    ctx.font = "bold 136px 'Microsoft YaHei', 'PingFang SC', sans-serif"
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.shadowColor = color
    ctx.shadowBlur = 24
    ctx.fillText(text, 512, 138, 980)
  })
  const group = new THREE.Group()
  const backing = new THREE.Mesh(
    new THREE.BoxGeometry(width, 1.15, 0.26),
    solidMaterial(color, { metalness: 0.55, roughness: 0.28, emissive: color, emissiveIntensity: 0.25 }),
  )
  backing.castShadow = node.castShadow
  backing.receiveShadow = node.receiveShadow
  const textMaterial = new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthWrite: false, side: THREE.DoubleSide })
  const front = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.92, width * 0.92 * 0.25), textMaterial)
  front.position.z = 0.135
  const back = new THREE.Mesh(front.geometry, textMaterial)
  back.position.z = -0.135
  back.rotation.y = Math.PI
  group.add(backing, front, back)
  return { object: group }
}

function buildStandard(node: Node3D, ctx: BuildContext): BuiltContent | null {
  const built = buildStandardGeometry(node)
  if (!built) return null
  const mesh = createStandardMesh(node, built.geometry, {
    clippingPlanes: ctx.clippingPlanes,
    doubleSided: built.doubleSided,
  })
  if (node.type !== 'bim-storey') return { object: mesh }
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(built.geometry),
    new THREE.LineBasicMaterial({ color: new THREE.Color(node.material?.color ?? '#38bdf8').offsetHSL(0, 0, 0.22) }),
  )
  const group = new THREE.Group()
  group.add(mesh, edges)
  return { object: group }
}

export function buildPrimitiveContent(node: Node3D, ctx: BuildContext): BuiltContent | null {
  if (node.type === 'wall') {
    const path = resolveGeometryPath(node)
    if (path) return buildPathWall(node, ctx, path)
  }
  if (STANDARD_TYPES.has(node.type)) return buildStandard(node, ctx)
  switch (node.type) {
    case 'group':
      return { object: new THREE.Group() }
    case 'clipbox':
      return buildClipbox(node, ctx)
    case 'light':
      return buildLight(node, ctx)
    case 'billboard':
      return buildBillboard(node)
    case 'text3d':
      return buildText3D(node)
    case 'video-panel':
      return buildVideoPanel(node)
    case 'trail-path':
      return buildTrailPath(node)
    case 'splat':
      return buildSplat(node)
    case 'dissolve':
      return buildDissolve(node)
    default:
      return null
  }
}
