import * as THREE from 'three'

import { buildNodeContent } from '../builders/content'
import { disposeChildren, disposeObject3D } from '../utils'
import { applyWrapperTransform } from './animations'
import { contentSignature, isVisibleChain } from './records'

import type { Viewport3DProps } from '../types'
import type { Node3D, Node3DType, Vec3 } from '@twin-studio/schema'
import type { BuiltContent, BuildContext } from '../builders/types'

export interface PlacementDeps {
  domElement: HTMLCanvasElement
  scene: THREE.Scene
  nodeRoot: THREE.Object3D
  getProps: () => Viewport3DProps
  getCamera: () => THREE.Camera
  getClippingPlanes: () => THREE.Plane[]
}

type AdjustMode = 'footprint' | 'radial' | 'line' | 'scale' | 'spread' | 'spacing' | 'orbit' | 'light'

const FOOTPRINT_TYPES = new Set<Node3DType>([
  'box',
  'wall',
  'floor',
  'plane',
  'clipbox',
  'bim-storey',
  'water',
  'gis-flood',
  'heatmap3d',
  'zone-region',
  'geo-wall',
  'window',
  'door',
  'stairs',
  'roof',
  'rect',
  'rounded-rect',
  'star',
  'triangle',
  'right-triangle',
  'parallelogram',
  'trapezoid',
  'shape-polygon',
  'point-cloud',
])

const RADIAL_TYPES = new Set<Node3DType>(['sphere', 'cylinder', 'cone', 'torus', 'capsule'])
const LINE_TYPES = new Set<Node3DType>(['pipe', 'trail-path', 'flow-light', 'polyline', 'gis-flyline'])

/** 路径绘制类组件：多次点击绘制路径，双击结束 */
export const PATH_DRAW_TYPES = new Set<Node3DType>(['wall', 'geo-wall', 'window', 'door', 'road', 'fence'])

export function isPathDrawType(type: Node3DType): boolean {
  return PATH_DRAW_TYPES.has(type)
}

function resolveAdjustMode(type: Node3DType): AdjustMode {
  if (FOOTPRINT_TYPES.has(type)) return 'footprint'
  if (RADIAL_TYPES.has(type)) return 'radial'
  if (LINE_TYPES.has(type)) return 'line'
  if (type === 'vegetation') return 'spread'
  if (type === 'cloner') return 'spacing'
  if (type === 'space-orbit') return 'orbit'
  if (type === 'light') return 'light'
  return 'scale'
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

function cloneNode(node: Node3D): Node3D {
  return JSON.parse(JSON.stringify(node)) as Node3D
}

interface PlacementAnchor {
  /** 点击落点（世界坐标） */
  point: THREE.Vector3
  /** 拖动计算使用的水平面高度 */
  planeY: number
}

/**
 * 3D 组件放入模式控制器：
 * 鼠标在场景中移动时显示半透明预览，点击确定位置并按住拖动，
 * 按组件类型调整尺寸（包围盒 / 半径 / 线段端点 / 缩放 / 专属参数），松开后提交创建。
 */
export class PlacementController {
  private readonly deps: PlacementDeps
  private readonly raycaster = new THREE.Raycaster()
  private readonly ghostRoot = new THREE.Group()
  private readonly markerGroup = new THREE.Group()
  private readonly markerRing: THREE.Mesh
  private readonly markerLine: THREE.Line
  private readonly vertexGroup = new THREE.Group()
  private readonly vertexGeometry = new THREE.SphereGeometry(0.14, 12, 12)
  private readonly vertexMaterial = new THREE.MeshBasicMaterial({
    color: '#38bdf8',
    transparent: true,
    opacity: 0.95,
    depthTest: false,
  })

  private template: Node3D | null = null
  private ghostContent: BuiltContent | null = null
  private ghostSig = ''
  private fallbackSize = new THREE.Vector3(2, 2, 2)
  private fallbackMeasured = false
  private anchor: PlacementAnchor | null = null
  private dragging = false
  private pointerId: number | null = null
  private hoverPoint: THREE.Vector3 | null = null
  private activeNode: Node3D | null = null
  private active = false
  private pathPoints: THREE.Vector3[] = []
  private pathPointerDown: { x: number; y: number; id: number } | null = null
  private lastPathClick: { time: number; x: number; y: number } | null = null

  private readonly onPointerDownBound: (event: PointerEvent) => void
  private readonly onPointerMoveBound: (event: PointerEvent) => void
  private readonly onPointerUpBound: (event: PointerEvent) => void
  private readonly onPointerLeaveBound: (event: PointerEvent) => void
  private readonly onContextMenuBound: (event: MouseEvent) => void

  constructor(deps: PlacementDeps) {
    this.deps = deps

    this.ghostRoot.name = 'twin-placement-ghost'
    this.ghostRoot.visible = false
    deps.scene.add(this.ghostRoot)

    this.markerGroup.name = 'twin-placement-marker'
    this.markerGroup.visible = false
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.4, 32),
      new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthTest: false,
        depthWrite: false,
      }),
    )
    ring.rotation.x = -Math.PI / 2
    ring.renderOrder = 970
    this.markerRing = ring
    const lineGeometry = new THREE.BufferGeometry()
    lineGeometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3))
    const line = new THREE.Line(
      lineGeometry,
      new THREE.LineBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.9, depthTest: false }),
    )
    line.renderOrder = 960
    this.markerLine = line
    this.markerGroup.add(ring, line)
    deps.scene.add(this.markerGroup)
    this.vertexGroup.name = 'twin-placement-vertices'
    this.vertexGroup.visible = false
    deps.scene.add(this.vertexGroup)

    this.onPointerDownBound = (event) => this.handlePointerDown(event)
    this.onPointerMoveBound = (event) => this.handlePointerMove(event)
    this.onPointerUpBound = (event) => this.handlePointerUp(event)
    this.onPointerLeaveBound = (event) => this.handlePointerLeave(event)
    this.onContextMenuBound = (event) => this.handleContextMenu(event)
    const domElement = deps.domElement
    domElement.addEventListener('pointerdown', this.onPointerDownBound)
    domElement.addEventListener('pointermove', this.onPointerMoveBound)
    domElement.addEventListener('pointerup', this.onPointerUpBound)
    domElement.addEventListener('pointerleave', this.onPointerLeaveBound)
    domElement.addEventListener('contextmenu', this.onContextMenuBound)
  }

  isActive(): boolean {
    return this.active
  }

  /** 同步 React props 中的模板节点；模板变化时重置当前放入状态。 */
  sync(props: Viewport3DProps): void {
    const template = props.mode === 'edit' ? (props.placementTemplate ?? null) : null
    if (!template) {
      if (this.active) this.clear()
      return
    }
    if (!this.template || this.template.id !== template.id) {
      this.resetDrag()
      this.template = cloneNode(template)
      this.fallbackSize.set(2, 2, 2)
      this.fallbackMeasured = false
      this.hoverPoint = null
      this.activeNode = null
      this.pathPoints = []
      this.pathPointerDown = null
      this.lastPathClick = null
      this.vertexGroup.visible = false
      this.active = true
      this.deps.domElement.style.cursor = 'crosshair'
      this.ghostRoot.visible = false
      this.markerGroup.visible = false
      this.disposeGhost()
      return
    }
    // 保持模板内容最新（同一 id 时保留当前拖动锚点）
    const next = cloneNode(template)
    const prevSig = contentSignature(this.template)
    this.template = next
    if (contentSignature(next) !== prevSig && !this.dragging) {
      this.rebuildGhost(this.buildHoverNode(this.hoverPoint))
    }
  }

  private clear(): void {
    this.active = false
    this.resetDrag()
    this.template = null
    this.hoverPoint = null
    this.activeNode = null
    this.pathPoints = []
    this.pathPointerDown = null
    this.lastPathClick = null
    this.vertexGroup.visible = false
    this.ghostRoot.visible = false
    this.markerGroup.visible = false
    this.disposeGhost()
    this.deps.domElement.style.cursor = ''
  }

  private resetDrag(): void {
    if (this.dragging && this.pointerId !== null) {
      try {
        this.deps.domElement.releasePointerCapture(this.pointerId)
      } catch {
        // pointer capture may already be released
      }
    }
    this.dragging = false
    this.pointerId = null
    this.anchor = null
    this.pathPointerDown = null
  }

  private eventToNdc(event: MouseEvent): THREE.Vector2 {
    const rect = this.deps.domElement.getBoundingClientRect()
    return new THREE.Vector2(
      ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
    )
  }

  private raycastHorizontalPlane(event: MouseEvent, y: number): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.eventToNdc(event), this.deps.getCamera())
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -y)
    const out = new THREE.Vector3()
    return this.raycaster.ray.intersectPlane(plane, out) ? out : null
  }

  /** 优先落在已有节点表面，否则落到 y=0 地面。 */
  private raycastSurface(event: MouseEvent): THREE.Vector3 | null {
    this.raycaster.setFromCamera(this.eventToNdc(event), this.deps.getCamera())
    this.raycaster.params.Points = { threshold: 0.25 }
    this.raycaster.params.Line = { threshold: 0.15 }
    const hits = this.raycaster
      .intersectObjects(this.deps.nodeRoot.children, true)
      .filter((hit) => hit.point && isVisibleChain(hit.object))
    const first = hits[0]?.point?.clone()
    if (first) return first
    return this.raycastHorizontalPlane(event, 0)
  }

  private buildContext(): BuildContext {
    return {
      mode: 'edit',
      clippingPlanes: this.deps.getClippingPlanes(),
      shadowMapSize: 1024,
      getCamera: () => this.deps.getCamera(),
    }
  }

  private disposeGhost(): void {
    if (this.ghostContent) {
      this.ghostContent.dispose?.()
      this.ghostContent = null
    }
    disposeChildren(this.ghostRoot)
    this.ghostSig = ''
  }

  private rebuildGhost(node: Node3D | null): void {
    if (!node) {
      this.ghostRoot.visible = false
      return
    }
    this.activeNode = node
    applyWrapperTransform(this.ghostRoot, node.transform)
    const sig = contentSignature(node)
    if (sig !== this.ghostSig) {
      this.disposeGhost()
      const content = buildNodeContent(node, this.buildContext())
      this.ghostContent = content
      this.ghostSig = sig
      styleGhost(content.object)
      this.ghostRoot.add(content.object)
      if (!this.dragging) this.measureFallbackSize()
    }
    this.ghostRoot.visible = true
  }

  /** 用初始模板的包围盒估算尺寸，用于缺少 geometry 字段时的拖动基准。 */
  private measureFallbackSize(): void {
    if (!this.template || this.fallbackMeasured) return
    this.ghostRoot.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(this.ghostRoot)
    if (box.isEmpty()) return
    const size = box.getSize(new THREE.Vector3())
    this.fallbackSize.set(
      Math.max(0.4, size.x || 2),
      Math.max(0.4, size.y || 2),
      Math.max(0.4, size.z || 2),
    )
    this.fallbackMeasured = true
  }

  private snap(value: number): number {
    return this.deps.getProps().snapEnabled ? Math.round(value * 2) / 2 : Math.round(value * 100) / 100
  }

  private buildHoverNode(point: THREE.Vector3 | null): Node3D | null {
    const base = this.template
    if (!base) return null
    const node = cloneNode(base)
    const p = point ?? new THREE.Vector3(0, 0, 0)
    node.transform.position = [
      this.snap(p.x),
      round2(p.y + (base.transform.position[1] ?? 0)),
      this.snap(p.z),
    ]
    return node
  }

  private buildPlacedNode(dx: number, dz: number): Node3D | null {
    const base = this.template
    const anchor = this.anchor
    if (!base || !anchor) return null
    const node = cloneNode(base)
    const snappedDx = this.deps.getProps().snapEnabled ? Math.round(dx * 2) / 2 : dx
    const snappedDz = this.deps.getProps().snapEnabled ? Math.round(dz * 2) / 2 : dz
    node.transform.position = [
      this.snap(anchor.point.x),
      round2(anchor.point.y + (base.transform.position[1] ?? 0)),
      this.snap(anchor.point.z),
    ]
    this.applyAdjustment(base, node, snappedDx, snappedDz)
    return node
  }

  private applyAdjustment(base: Node3D, node: Node3D, dx: number, dz: number): void {
    const mode = resolveAdjustMode(base.type)
    const radius = Math.hypot(dx, dz)
    switch (mode) {
      case 'footprint': {
        const baseWidth = base.geometry?.width ?? this.fallbackSize.x
        const baseDepth = base.geometry?.depth ?? this.fallbackSize.z
        const width = Math.abs(dx) * 2 >= 0.2 ? clamp(Math.abs(dx) * 2, 0.2, 400) : baseWidth
        const depth = Math.abs(dz) * 2 >= 0.2 ? clamp(Math.abs(dz) * 2, 0.2, 400) : baseDepth
        node.geometry = {
          ...(base.geometry ?? {}),
          width: round2(width),
          depth: round2(depth),
        }
        return
      }
      case 'radial': {
        if (radius < 0.15) return
        const baseRadius = base.geometry?.radius ?? Math.max(0.1, this.fallbackSize.x / 2)
        const ratio = clamp(radius / Math.max(0.05, baseRadius), 0.05, 50)
        const next = { ...(base.geometry ?? {}) }
        next.radius = round2(baseRadius * ratio)
        if (base.geometry?.height !== undefined) next.height = round2(base.geometry.height * ratio)
        if (base.geometry?.tube !== undefined) next.tube = round2(base.geometry.tube * ratio)
        node.geometry = next
        return
      }
      case 'line': {
        if (radius < 0.3) return
        const ex = round2(dx)
        const ez = round2(dz)
        switch (base.type) {
          case 'pipe':
            node.geometry = { ...(base.geometry ?? {}), points: [[0, 0, 0], [ex, 0, ez]] }
            return
          case 'trail-path':
            node.geometry = { ...(base.geometry ?? {}), points: [[0, 0.3, 0], [ex, 0.3, ez]] }
            return
          case 'flow-light':
            node.flow = { ...(base.flow ?? { color: '#38bdf8', width: 0.12, speed: 1.2 }), points: [[0, 0.5, 0], [ex, 0.5, ez]] }
            return
          case 'polyline':
            node.polyline = {
              ...(base.polyline ?? { points: [], color: '#38bdf8', width: 0.07, dashed: false, closed: false }),
              points: [[0, 0, 0], [ex, 0, ez]],
            }
            return
          case 'gis-flyline':
            node.gis = {
              ...(base.gis ?? { floodLevel: 0, maxFloodLevel: 5, color: '#38bdf8' }),
              from: [0, 0.5, 0],
              to: [ex, 0.5, ez],
            }
            return
          default:
            return
        }
      }
      case 'spread': {
        if (radius < 0.2) return
        node.vegetation = {
          ...(base.vegetation ?? { kind: 'tree', count: 12, spread: 10 }),
          spread: round2(clamp(radius * 1.33, 1, 80)),
        }
        return
      }
      case 'spacing': {
        const cols = Math.max(1, base.cloner?.cols ?? 5)
        const rows = Math.max(1, base.cloner?.rows ?? 3)
        const spacingX =
          Math.abs(dx) * 2 >= 0.2
            ? clamp((Math.abs(dx) * 2) / Math.max(1, cols - 1), 0.2, 20)
            : (base.cloner?.spacingX ?? 1.8)
        const spacingZ =
          Math.abs(dz) * 2 >= 0.2
            ? clamp((Math.abs(dz) * 2) / Math.max(1, rows - 1), 0.2, 20)
            : (base.cloner?.spacingZ ?? 2.4)
        node.cloner = {
          ...(base.cloner ?? { shape: 'cabinet', rows: 3, cols: 5, color: '#334155' }),
          spacingX: round2(spacingX),
          spacingZ: round2(spacingZ),
        }
        return
      }
      case 'orbit': {
        if (radius < 0.2) return
        node.spaceOrbit = {
          ...(base.spaceOrbit ?? { planetCount: 5, radius: 5, speed: 0.6, color: '#38bdf8' }),
          radius: round2(clamp(radius, 1, 80)),
        }
        return
      }
      case 'light': {
        if (radius < 0.2) return
        node.light = {
          ...(base.light ?? { kind: 'point', color: '#ffffff', groundColor: '#1e293b', intensity: 2, angle: 0.6 }),
          distance: round2(clamp(radius * 2, 1, 120)),
        }
        return
      }
      case 'scale':
      default: {
        if (radius < 0.2) return
        const ref = Math.max(0.8, Math.max(this.fallbackSize.x, this.fallbackSize.z) / 2)
        const factor = clamp(radius / ref, 0.1, 20)
        node.transform.scale = base.transform.scale.map((value) => round2(value * factor)) as Vec3
        return
      }
    }
  }

  private updateMarker(point: THREE.Vector3 | null): void {
    if (!this.active || !point) {
      this.markerGroup.visible = false
      return
    }
    this.markerGroup.visible = true
    this.markerRing.position.set(point.x, point.y + 0.04, point.z)
    const positions = this.markerLine.geometry.getAttribute('position') as THREE.BufferAttribute
    if (this.anchor && this.dragging) {
      const from = this.anchor.point
      const planeY = this.anchor.planeY
      positions.setXYZ(0, from.x, planeY + 0.06, from.z)
      positions.setXYZ(1, point.x, planeY + 0.06, point.z)
    } else {
      positions.setXYZ(0, point.x, point.y + 0.06, point.z)
      positions.setXYZ(1, point.x, point.y + 0.06, point.z)
    }
    positions.needsUpdate = true
  }

  private updateDragPoint(event: PointerEvent): void {
    if (!this.anchor) return
    const hit = this.raycastHorizontalPlane(event, this.anchor.planeY)
    if (!hit) return
    const dx = hit.x - this.anchor.point.x
    const dz = hit.z - this.anchor.point.z
    const node = this.buildPlacedNode(dx, dz)
    if (!node) return
    this.rebuildGhost(node)
    this.updateMarker(hit)
  }

  private isPathMode(): boolean {
    return Boolean(this.template && isPathDrawType(this.template.type))
  }

  private buildPathNode(worldPoints: THREE.Vector3[]): Node3D | null {
    const base = this.template
    if (!base || worldPoints.length < 2) return null
    let cx = 0
    let cz = 0
    let avgY = 0
    for (const point of worldPoints) {
      cx += point.x
      cz += point.z
      avgY += point.y
    }
    cx /= worldPoints.length
    cz /= worldPoints.length
    avgY /= worldPoints.length
    const node = cloneNode(base)
    node.transform.position = [
      round2(cx),
      round2(avgY + (base.transform.position[1] ?? 0)),
      round2(cz),
    ]
    node.geometry = {
      ...(base.geometry ?? {}),
      points: worldPoints.map((point) => [round2(point.x - cx), round2(point.y - avgY), round2(point.z - cz)] as Vec3),
    }
    return node
  }

  private updateVertexMarkers(): void {
    const show = this.active && this.isPathMode() && this.pathPoints.length > 0
    this.vertexGroup.visible = show
    if (!show) return
    while (this.vertexGroup.children.length < this.pathPoints.length) {
      const mesh = new THREE.Mesh(this.vertexGeometry, this.vertexMaterial)
      mesh.renderOrder = 980
      this.vertexGroup.add(mesh)
    }
    for (let i = 0; i < this.vertexGroup.children.length; i += 1) {
      const mesh = this.vertexGroup.children[i]!
      const point = this.pathPoints[i]
      mesh.visible = Boolean(point)
      if (point) mesh.position.set(point.x, point.y + 0.05, point.z)
    }
  }

  private updatePathPreview(hover: THREE.Vector3 | null): void {
    this.updateVertexMarkers()
    if (!hover) {
      this.ghostRoot.visible = false
      this.updateMarker(null)
      return
    }
    if (this.pathPoints.length === 0) {
      const node = this.buildHoverNode(hover)
      if (node) this.rebuildGhost(node)
      this.updateMarker(hover)
      return
    }
    const node = this.buildPathNode([...this.pathPoints, hover])
    if (node) this.rebuildGhost(node)
    this.updateMarker(hover)
  }

  private finishPath(): void {
    if (this.pathPoints.length < 2) return
    const node = this.buildPathNode(this.pathPoints)
    if (!node) return
    const onPlace = this.deps.getProps().onPlace3D
    this.clear()
    onPlace?.(node)
  }

  private handlePathPointerUp(event: PointerEvent): void {
    const down = this.pathPointerDown
    this.pathPointerDown = null
    if (!down || down.id !== event.pointerId) return
    if (Math.hypot(event.clientX - down.x, event.clientY - down.y) > 4) return
    const hit = this.raycastSurface(event)
    if (!hit) return
    const now = performance.now()
    const last = this.lastPathClick
    const isDouble =
      last !== null && now - last.time < 350 && Math.hypot(event.clientX - last.x, event.clientY - last.y) < 8
    this.lastPathClick = { time: now, x: event.clientX, y: event.clientY }
    if (isDouble) {
      if (this.pathPoints.length >= 2) this.finishPath()
      return
    }
    const prev = this.pathPoints[this.pathPoints.length - 1]
    if (!prev || Math.hypot(prev.x - hit.x, prev.z - hit.z) > 0.05) {
      this.pathPoints.push(hit)
    }
    this.updatePathPreview(hit)
  }

  private handlePointerDown(event: PointerEvent): void {
    if (!this.active || event.button !== 0) return
    if (this.isPathMode()) {
      event.preventDefault()
      this.pathPointerDown = { x: event.clientX, y: event.clientY, id: event.pointerId }
      return
    }
    const hit = this.raycastSurface(event)
    if (!hit) return
    event.preventDefault()
    this.resetDrag()
    this.measureFallbackSize()
    this.dragging = true
    this.pointerId = event.pointerId
    this.anchor = { point: hit.clone(), planeY: hit.y }
    try {
      this.deps.domElement.setPointerCapture(event.pointerId)
    } catch {
      // ignore capture failure
    }
    const node = this.buildPlacedNode(0, 0)
    if (node) this.rebuildGhost(node)
    this.updateMarker(hit)
  }

  private handlePointerMove(event: PointerEvent): void {
    if (!this.active) return
    if (this.isPathMode()) {
      if (this.dragging) return
      const hit = this.raycastSurface(event)
      this.hoverPoint = hit
      this.updatePathPreview(hit)
      return
    }
    if (this.dragging) {
      this.updateDragPoint(event)
      return
    }
    const hit = this.raycastSurface(event)
    if (!hit) {
      this.hoverPoint = null
      this.ghostRoot.visible = false
      this.updateMarker(null)
      return
    }
    this.hoverPoint = hit
    const node = this.buildHoverNode(hit)
    if (!node) return
    this.rebuildGhost(node)
    this.updateMarker(hit)
  }

  private handlePointerUp(event: PointerEvent): void {
    if (!this.active) return
    if (this.isPathMode()) {
      this.handlePathPointerUp(event)
      return
    }
    if (!this.dragging) return
    if (this.pointerId !== null && event.pointerId !== this.pointerId) return
    this.updateDragPoint(event)
    const finalNode = this.activeNode
    const anchor = this.anchor
    this.resetDrag()
    this.ghostRoot.visible = false
    this.markerGroup.visible = false
    if (finalNode && anchor) {
      this.deps.getProps().onPlace3D?.(finalNode)
    }
  }

  private handlePointerLeave(event: PointerEvent): void {
    if (!this.active || this.dragging) return
    if (this.pointerId !== null && event.pointerId === this.pointerId) return
    this.hoverPoint = null
    this.ghostRoot.visible = false
    this.updateMarker(null)
  }

  private handleContextMenu(event: MouseEvent): void {
    if (!this.active) return
    event.preventDefault()
    this.resetDrag()
    this.deps.getProps().onCancelPlace3D?.()
  }

  dispose(): void {
    this.clear()
    const domElement = this.deps.domElement
    domElement.removeEventListener('pointerdown', this.onPointerDownBound)
    domElement.removeEventListener('pointermove', this.onPointerMoveBound)
    domElement.removeEventListener('pointerup', this.onPointerUpBound)
    domElement.removeEventListener('pointerleave', this.onPointerLeaveBound)
    domElement.removeEventListener('contextmenu', this.onContextMenuBound)
    this.ghostRoot.removeFromParent()
    this.markerGroup.removeFromParent()
    this.vertexGroup.removeFromParent()
    this.vertexGeometry.dispose()
    this.vertexMaterial.dispose()
    disposeObject3D(this.markerRing)
    disposeObject3D(this.markerLine)
  }
}

/** 将预览内容调整为半透明幽灵样式，避免影响场景光照与阴影。 */
function styleGhost(root: THREE.Object3D): void {
  root.traverse((child) => {
    if (child instanceof THREE.Light) {
      child.intensity = 0
      return
    }
    const renderable = child as THREE.Mesh & {
      material?: THREE.Material | THREE.Material[]
    }
    if (renderable.material) {
      if (Array.isArray(renderable.material)) {
        renderable.material = renderable.material.map((mat) => makeGhostMaterial(mat))
      } else {
        renderable.material = makeGhostMaterial(renderable.material)
      }
    }
    child.castShadow = false
    child.receiveShadow = false
  })
}

function makeGhostMaterial(material: THREE.Material): THREE.Material {
  const cloned = material.clone()
  cloned.transparent = true
  cloned.opacity = Math.min(cloned.opacity ?? 1, 0.55)
  cloned.depthWrite = false
  return cloned
}
