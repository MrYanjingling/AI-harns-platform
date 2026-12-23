import * as THREE from 'three'

import { disposeChildren, disposeObject3D } from '../utils'
import { isVisibleChain } from './records'

import type { Viewport3DProps } from '../types'
import type { NodeRecord } from './records'

/** Manages scene overlays: selection bounds, measure markers and the roam path visual. */
export class Overlays {
  private readonly selectionBox = new THREE.Box3()
  private readonly selectionHelper: THREE.Box3Helper
  private readonly measureGroup = new THREE.Group()
  private readonly roamGroup = new THREE.Group()
  private lastMeasureSig = ''
  private lastRoamSig = ''

  constructor(scene: THREE.Scene) {
    this.selectionHelper = new THREE.Box3Helper(this.selectionBox, new THREE.Color('#38bdf8'))
    this.selectionHelper.visible = false
    this.selectionHelper.renderOrder = 900
    const selectionMaterial = this.selectionHelper.material as THREE.LineBasicMaterial
    selectionMaterial.depthTest = false
    selectionMaterial.transparent = true
    selectionMaterial.opacity = 0.95
    scene.add(this.selectionHelper)

    this.measureGroup.name = 'twin-measure'
    this.roamGroup.name = 'twin-roam'
    scene.add(this.measureGroup, this.roamGroup)
  }

  /** Syncs measure and roam overlays; returns true when the roam path changed. */
  update(props: Viewport3DProps): boolean {
    const points = props.measurePoints ?? []
    const measureSig = JSON.stringify(points)
    if (measureSig !== this.lastMeasureSig) {
      this.lastMeasureSig = measureSig
      this.rebuildMeasureOverlay(points)
    }

    const path = props.roamPath ?? []
    const roamSig = JSON.stringify(path)
    let roamPathChanged = false
    if (roamSig !== this.lastRoamSig) {
      this.lastRoamSig = roamSig
      this.rebuildRoamOverlay(path)
      roamPathChanged = true
    }
    this.roamGroup.visible = props.mode === 'edit' && path.length >= 2 && !props.roamActive
    return roamPathChanged
  }

  private rebuildMeasureOverlay(points: [number, number, number][]): void {
    disposeChildren(this.measureGroup)
    if (points.length === 0) return
    const sphereGeometry = new THREE.SphereGeometry(0.09, 12, 12)
    const material = new THREE.MeshBasicMaterial({ color: '#f59e0b', depthTest: false })
    for (const point of points) {
      const marker = new THREE.Mesh(sphereGeometry, material)
      marker.position.fromArray(point)
      marker.renderOrder = 950
      this.measureGroup.add(marker)
    }
    if (points.length >= 2) {
      const geometry = new THREE.BufferGeometry().setFromPoints(
        points.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      )
      const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: '#fbbf24', depthTest: false }))
      line.renderOrder = 940
      this.measureGroup.add(line)
    }
  }

  private rebuildRoamOverlay(path: [number, number, number][]): void {
    disposeChildren(this.roamGroup)
    if (path.length < 2) return
    const curve = new THREE.CatmullRomCurve3(
      path.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
      path.length > 2,
    )
    const geometry = new THREE.BufferGeometry().setFromPoints(curve.getPoints(120))
    const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({ color: '#22d3ee', transparent: true, opacity: 0.85 }))
    this.roamGroup.add(line)
    const markerGeometry = new THREE.SphereGeometry(0.12, 10, 10)
    const markerMaterial = new THREE.MeshBasicMaterial({ color: '#22d3ee' })
    for (const point of path) {
      const marker = new THREE.Mesh(markerGeometry, markerMaterial)
      marker.position.fromArray(point)
      this.roamGroup.add(marker)
    }
  }

  updateSelection(props: Viewport3DProps, records: Map<string, NodeRecord>): void {
    const ids = new Set<string>()
    if (props.selectedId) ids.add(props.selectedId)
    for (const id of props.selectedIds ?? []) ids.add(id)
    const box = this.selectionBox
    box.makeEmpty()
    if (props.mode === 'edit' && ids.size > 0) {
      for (const id of ids) {
        const record = records.get(id)
        if (!record || !isVisibleChain(record.wrapper)) continue
        box.expandByObject(record.wrapper)
      }
    }
    this.selectionHelper.visible = props.mode === 'edit' && !box.isEmpty()
    if (this.selectionHelper.visible) {
      this.selectionHelper.updateMatrixWorld(true)
    }
  }

  dispose(): void {
    this.selectionHelper.geometry.dispose()
    disposeObject3D(this.measureGroup)
    disposeObject3D(this.roamGroup)
  }
}
