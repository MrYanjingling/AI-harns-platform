import * as THREE from 'three'

import { isPathDrawType } from './placement'

import type { Viewport3DProps } from '../types'
import type { Vec3 } from '@twin-studio/schema'
import type { NodeRecord } from './records'

export interface PathEditDeps {
  container: HTMLElement
  domElement: HTMLCanvasElement
  scene: THREE.Scene
  getProps: () => Viewport3DProps
  getCamera: () => THREE.Camera
  getRecords: () => Map<string, NodeRecord>
  setOrbitEnabled: (enabled: boolean) => void
}

const HANDLE_PICK_PX = 14

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

/**
 * 路径组件编辑控制器：选中路径类组件（墙 / 几何墙面 / 窗户 / 门 / 公路 / 电子围栏）时，
 * 在路径点位置显示控制点，按住控制点拖动即可实时调整路径形状。
 */
export class PathEditController {
  private readonly deps: PathEditDeps
  private readonly raycaster = new THREE.Raycaster()
  private readonly handleGroup = new THREE.Group()
  private readonly handleGeometry = new THREE.SphereGeometry(0.17, 14, 12)
  private readonly handleMaterial = new THREE.MeshBasicMaterial({
    color: '#facc15',
    transparent: true,
    opacity: 0.95,
    depthTest: false,
  })
  private readonly guideGeometry = new THREE.BufferGeometry()
  private readonly guideMaterial = new THREE.LineBasicMaterial({
    color: '#facc15',
    transparent: true,
    opacity: 0.85,
    depthTest: false,
  })
  private readonly guideLine = new THREE.Line(this.guideGeometry, this.guideMaterial)

  private nodeId: string | null = null
  private wrapper: THREE.Object3D | null = null
  private localPoints: Vec3[] = []
  private worldPoints: THREE.Vector3[] = []
  private dragging = false
  private draggingIndex = -1
  private pointerId: number | null = null
  private dragPlaneY = 0

  private readonly onPointerDownBound: (event: PointerEvent) => void
  private readonly onPointerMoveBound: (event: PointerEvent) => void
  private readonly onPointerUpBound: (event: PointerEvent) => void

  constructor(deps: PathEditDeps) {
    this.deps = deps
    this.handleGroup.name = 'twin-path-handles'
    this.handleGroup.visible = false
    this.guideLine.frustumCulled = false
    this.guideLine.renderOrder = 975
    this.handleGroup.add(this.guideLine)
    deps.scene.add(this.handleGroup)

    this.onPointerDownBound = (event) => this.handlePointerDown(event)
    this.onPointerMoveBound = (event) => this.handlePointerMove(event)
    this.onPointerUpBound = (event) => this.handlePointerUp(event)
    deps.container.addEventListener('pointerdown', this.onPointerDownBound, true)
    deps.container.addEventListener('pointermove', this.onPointerMoveBound, true)
    deps.container.addEventListener('pointerup', this.onPointerUpBound, true)
  }

  isDragging(): boolean {
    return this.dragging
  }

  sync(props: Viewport3DProps): void {
    const record =
      props.mode === 'edit' && !props.placementTemplate && props.selectedId
        ? this.deps.getRecords().get(props.selectedId)
        : undefined
    const points = record?.node.geometry?.points
    const editable = Boolean(
      record &&
        !record.node.locked &&
        isPathDrawType(record.node.type) &&
        points &&
        points.length >= 2,
    )
    if (!editable || !record || !points) {
      if (this.dragging) this.endDrag()
      this.hide()
      return
    }
    if (this.nodeId !== record.node.id) {
      this.endDrag()
    }
    this.nodeId = record.node.id
    this.wrapper = record.wrapper
    if (!this.dragging) {
      this.localPoints = points.map((point) => [point[0], point[1], point[2]] as Vec3)
    }
    this.refreshHandles()
  }

  private hide(): void {
    this.nodeId = null
    this.wrapper = null
    this.localPoints = []
    this.worldPoints = []
    this.handleGroup.visible = false
  }

  private refreshHandles(): void {
    const wrapper = this.wrapper
    if (!wrapper || this.localPoints.length < 2) {
      this.handleGroup.visible = false
      return
    }
    wrapper.updateWorldMatrix(true, false)
    this.worldPoints = this.localPoints.map((point) => {
      const vec = new THREE.Vector3(point[0], point[1], point[2])
      return wrapper.localToWorld(vec)
    })
    const handles = this.handleGroup.children.filter((child) => child !== this.guideLine)
    while (handles.length < this.worldPoints.length) {
      const mesh = new THREE.Mesh(this.handleGeometry, this.handleMaterial)
      mesh.renderOrder = 985
      this.handleGroup.add(mesh)
      handles.push(mesh)
    }
    for (let i = 0; i < handles.length; i += 1) {
      const mesh = handles[i]!
      const world = this.worldPoints[i]
      mesh.visible = Boolean(world)
      if (world) mesh.position.copy(world)
    }
    const positions = this.guideGeometry.getAttribute('position') as THREE.BufferAttribute | undefined
    if (!positions || positions.count !== this.worldPoints.length) {
      this.guideGeometry.setAttribute(
        'position',
        new THREE.BufferAttribute(new Float32Array(this.worldPoints.length * 3), 3),
      )
    }
    const attr = this.guideGeometry.getAttribute('position') as THREE.BufferAttribute
    for (let i = 0; i < this.worldPoints.length; i += 1) {
      const world = this.worldPoints[i]!
      attr.setXYZ(i, world.x, world.y + 0.04, world.z)
    }
    attr.needsUpdate = true
    this.guideGeometry.computeBoundingSphere()
    this.handleGroup.visible = true
  }

  private eventToClientNdc(event: PointerEvent): { x: number; y: number; rect: DOMRect } {
    const rect = this.deps.domElement.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      y: -((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
      rect,
    }
  }

  private pickHandle(event: PointerEvent): number {
    if (this.worldPoints.length === 0) return -1
    const { x, y, rect } = this.eventToClientNdc(event)
    const camera = this.deps.getCamera()
    let best = -1
    let bestDist = HANDLE_PICK_PX
    for (let i = 0; i < this.worldPoints.length; i += 1) {
      const projected = this.worldPoints[i]!.clone().project(camera)
      if (projected.z < -1 || projected.z > 1) continue
      const dx = ((projected.x - x) * rect.width) / 2
      const dy = ((projected.y - y) * rect.height) / 2
      const dist = Math.hypot(dx, dy)
      if (dist < bestDist) {
        bestDist = dist
        best = i
      }
    }
    return best
  }

  private handlePointerDown(event: PointerEvent): void {
    if (event.button !== 0 || this.dragging) return
    const props = this.deps.getProps()
    if (props.mode !== 'edit' || props.placementTemplate) return
    if (!this.nodeId || !this.wrapper) return
    const index = this.pickHandle(event)
    if (index < 0) return
    event.stopPropagation()
    event.preventDefault()
    this.dragging = true
    this.draggingIndex = index
    this.pointerId = event.pointerId
    this.dragPlaneY = this.worldPoints[index]!.y
    this.deps.setOrbitEnabled(false)
    try {
      this.deps.domElement.setPointerCapture(event.pointerId)
    } catch {
      // ignore capture failure
    }
    this.deps.domElement.style.cursor = 'grabbing'
  }

  private handlePointerMove(event: PointerEvent): void {
    if (!this.dragging) return
    if (this.pointerId !== null && event.pointerId !== this.pointerId) return
    event.stopPropagation()
    event.preventDefault()
    const wrapper = this.wrapper
    const nodeId = this.nodeId
    if (!wrapper || !nodeId || this.draggingIndex < 0) return
    const { x, y } = this.eventToClientNdc(event)
    this.raycaster.setFromCamera(new THREE.Vector2(x, y), this.deps.getCamera())
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -this.dragPlaneY)
    const hit = new THREE.Vector3()
    if (!this.raycaster.ray.intersectPlane(plane, hit)) return
    wrapper.updateWorldMatrix(true, false)
    const local = wrapper.worldToLocal(hit.clone())
    const current = this.localPoints[this.draggingIndex] ?? [0, 0, 0]
    const next: Vec3 = [round2(local.x), round2(local.y), round2(local.z)]
    if (
      Math.abs(next[0] - current[0]) < 0.001 &&
      Math.abs(next[1] - current[1]) < 0.001 &&
      Math.abs(next[2] - current[2]) < 0.001
    ) {
      return
    }
    this.localPoints[this.draggingIndex] = next
    this.refreshHandles()
    const snapshot = this.localPoints.map((point) => [point[0], point[1], point[2]] as Vec3)
    this.deps.getProps().onPathPointsChange?.(nodeId, snapshot)
  }

  private handlePointerUp(event: PointerEvent): void {
    if (!this.dragging) return
    if (this.pointerId !== null && event.pointerId !== this.pointerId) return
    event.stopPropagation()
    event.preventDefault()
    this.endDrag()
  }

  private endDrag(): void {
    if (this.dragging && this.pointerId !== null) {
      try {
        this.deps.domElement.releasePointerCapture(this.pointerId)
      } catch {
        // ignore
      }
    }
    this.dragging = false
    this.draggingIndex = -1
    this.pointerId = null
    this.deps.domElement.style.cursor = ''
    const props = this.deps.getProps()
    this.deps.setOrbitEnabled(!props.roamActive && !props.firstPerson && !props.placementTemplate)
  }

  dispose(): void {
    this.endDrag()
    this.deps.container.removeEventListener('pointerdown', this.onPointerDownBound, true)
    this.deps.container.removeEventListener('pointermove', this.onPointerMoveBound, true)
    this.deps.container.removeEventListener('pointerup', this.onPointerUpBound, true)
    this.handleGroup.removeFromParent()
    this.handleGeometry.dispose()
    this.handleMaterial.dispose()
    this.guideGeometry.dispose()
    this.guideMaterial.dispose()
  }
}
