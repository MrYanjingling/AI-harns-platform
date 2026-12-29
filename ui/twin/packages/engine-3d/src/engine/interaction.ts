import * as THREE from 'three'

import { findNodeId, roundVec3 } from '../utils'
import { isVisibleChain } from './records'

import type { Viewport3DProps } from '../types'
import type { CameraController } from './camera'
import type { NodeRecord } from './records'

export interface InteractionDeps {
  domElement: HTMLCanvasElement
  nodeRoot: THREE.Object3D
  getProps: () => Viewport3DProps
  getCamera: () => THREE.PerspectiveCamera | THREE.OrthographicCamera
  getRecords: () => Map<string, NodeRecord>
  camera: CameraController
  isTransformDragging: () => boolean
  isPlacementActive?: () => boolean
}

/** Binds pointer interaction (selection, picking, measure points, node events) to the viewport canvas. */
export class InteractionController {
  private readonly deps: InteractionDeps
  private readonly raycaster = new THREE.Raycaster()
  private pointerDown: { x: number; y: number; id: number } | null = null

  private readonly onPointerDownBound: (event: PointerEvent) => void
  private readonly onPointerMoveBound: (event: PointerEvent) => void
  private readonly onPointerUpBound: (event: PointerEvent) => void
  private readonly onDoubleClickBound: (event: MouseEvent) => void
  private readonly onContextMenuBound: (event: MouseEvent) => void

  constructor(deps: InteractionDeps) {
    this.deps = deps
    this.onPointerDownBound = (event) => this.handlePointerDown(event)
    this.onPointerMoveBound = (event) => this.handlePointerMove(event)
    this.onPointerUpBound = (event) => this.handlePointerUp(event)
    this.onDoubleClickBound = (event) => this.handleDoubleClick(event)
    this.onContextMenuBound = (event) => this.handleContextMenu(event)
    const domElement = deps.domElement
    domElement.addEventListener('pointerdown', this.onPointerDownBound)
    domElement.addEventListener('pointermove', this.onPointerMoveBound)
    domElement.addEventListener('pointerup', this.onPointerUpBound)
    domElement.addEventListener('dblclick', this.onDoubleClickBound)
    domElement.addEventListener('contextmenu', this.onContextMenuBound)
  }

  private handlePointerDown(event: PointerEvent): void {
    if (this.deps.isPlacementActive?.()) return
    this.deps.camera.cancelTween()
    this.pointerDown = { x: event.clientX, y: event.clientY, id: event.pointerId }
    if (this.deps.getProps().firstPerson) {
      this.deps.camera.startLookDrag(event.clientX, event.clientY)
    }
  }

  private handlePointerMove(event: PointerEvent): void {
    if (this.deps.isPlacementActive?.()) return
    this.deps.camera.updateLookDrag(event.clientX, event.clientY)
  }

  private handlePointerUp(event: PointerEvent): void {
    if (this.deps.isPlacementActive?.()) {
      this.pointerDown = null
      return
    }
    const down = this.pointerDown
    this.pointerDown = null
    this.deps.camera.endLookDrag()
    if (!down || down.id !== event.pointerId) return
    const moved = Math.hypot(event.clientX - down.x, event.clientY - down.y) > 4
    if (moved) return
    const props = this.deps.getProps()
    if (props.firstPerson) return
    if (this.deps.camera.handleViewHelperClick(event)) return
    if (this.deps.isTransformDragging()) return

    if (props.measureActive) {
      const hit = this.raycastPoint(event)
      if (hit) {
        props.onMeasurePoint?.(roundVec3(hit))
        return
      }
      if (props.mode === 'edit') return
    }

    const nodeId = this.raycastNodeId(event)
    if (props.mode === 'preview') {
      if (nodeId) props.onNodeEvent?.(nodeId, 'click')
      return
    }
    if (nodeId) {
      const multi = event.shiftKey || event.metaKey || event.ctrlKey
      props.onSelect(nodeId, multi)
    } else {
      props.onSelect(null)
    }
  }

  private handleDoubleClick(event: MouseEvent): void {
    const props = this.deps.getProps()
    if (props.mode !== 'preview') return
    const nodeId = this.raycastNodeId(event)
    if (nodeId) props.onNodeEvent?.(nodeId, 'dblclick')
  }

  private handleContextMenu(event: MouseEvent): void {
    const props = this.deps.getProps()
    if (props.mode !== 'preview') return
    const nodeId = this.raycastNodeId(event)
    if (!nodeId) return
    event.preventDefault()
    props.onNodeEvent?.(nodeId, 'contextmenu')
  }

  private eventToNdc(event: MouseEvent): THREE.Vector2 {
    const rect = this.deps.domElement.getBoundingClientRect()
    return new THREE.Vector2(
      ((event.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((event.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
    )
  }

  private raycastAll(event: MouseEvent): THREE.Intersection[] {
    this.raycaster.setFromCamera(this.eventToNdc(event), this.deps.getCamera())
    this.raycaster.params.Points = { threshold: 0.25 }
    this.raycaster.params.Line = { threshold: 0.15 }
    const hits = this.raycaster.intersectObjects(this.deps.nodeRoot.children, true)
    return hits.filter((hit) => isVisibleChain(hit.object))
  }

  private raycastNodeId(event: MouseEvent): string | null {
    const hits = this.raycastAll(event)
    const records = this.deps.getRecords()
    for (const hit of hits) {
      const id = findNodeId(hit.object)
      if (id && records.has(id)) return id
    }
    return null
  }

  private raycastPoint(event: MouseEvent): THREE.Vector3 | null {
    const hits = this.raycastAll(event)
    for (const hit of hits) {
      if (!hit.point) continue
      if (hit.object instanceof THREE.Points || hit.object instanceof THREE.Line) continue
      return hit.point.clone()
    }
    return hits[0]?.point?.clone() ?? null
  }

  dispose(): void {
    const domElement = this.deps.domElement
    domElement.removeEventListener('pointerdown', this.onPointerDownBound)
    domElement.removeEventListener('pointermove', this.onPointerMoveBound)
    domElement.removeEventListener('pointerup', this.onPointerUpBound)
    domElement.removeEventListener('dblclick', this.onDoubleClickBound)
    domElement.removeEventListener('contextmenu', this.onContextMenuBound)
  }
}
