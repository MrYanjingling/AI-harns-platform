import * as THREE from 'three'

import { buildNodeContent } from '../builders/content'
import { disposeObject3D, markNodeId } from '../utils'
import {
  applyAutoAnimations,
  applyExplodeOffset,
  applyKeyframeTracks,
  applyWrapperTransform,
  resolveBaseTransform,
} from './animations'
import { contentSignature, hasAutoAnimations, isVisibleChain } from './records'

import type { BuildContext } from '../builders/types'
import type { Viewport3DProps } from '../types'
import type { DragOverride, NodeRecord } from './records'

/** Owns the scene node groups, incremental content rebuilds and per-node animation state. */
export class NodeManager {
  readonly root = new THREE.Group()
  readonly records = new Map<string, NodeRecord>()
  readonly clippingPlanes: THREE.Plane[] = []
  private readonly getCamera: () => THREE.Camera

  constructor(scene: THREE.Scene, getCamera: () => THREE.Camera) {
    this.getCamera = getCamera
    this.root.name = 'twin-nodes'
    scene.add(this.root)
  }

  sync(props: Viewport3DProps): void {
    const { nodes, layers, mode } = props

    // Remove stale records first
    const validIds = new Set(nodes.map((n) => n.id))
    for (const [id, record] of [...this.records]) {
      if (!validIds.has(id)) {
        this.disposeRecordContent(record)
        record.wrapper.removeFromParent()
        this.records.delete(id)
      }
    }

    // Create / update records
    for (const node of nodes) {
      let record = this.records.get(node.id)
      if (!record) {
        const wrapper = new THREE.Group()
        wrapper.name = `node-${node.id}`
        const offset = new THREE.Group()
        offset.name = 'offset'
        wrapper.add(offset)
        record = {
          node,
          wrapper,
          offset,
          content: null,
          contentSig: '',
          contentMode: mode,
          contentBase: null,
          hasAutoAnimations: hasAutoAnimations(node),
        }
        this.records.set(node.id, record)
        this.root.add(wrapper)
      }

      const sig = contentSignature(node)
      if (record.contentSig !== sig || record.contentMode !== mode) {
        this.disposeRecordContent(record)
        const ctx: BuildContext = {
          mode,
          clippingPlanes: this.clippingPlanes,
          shadowMapSize: 2048,
          getCamera: () => this.getCamera(),
        }
        const content = buildNodeContent(node, ctx)
        markNodeId(content.object, node.id)
        record.offset.add(content.object)
        record.content = content
        record.contentSig = sig
        record.contentMode = mode
        record.contentBase = {
          position: content.object.position.clone(),
          rotation: content.object.rotation.clone(),
          scale: content.object.scale.clone(),
          visible: content.object.visible,
        }
      }

      record.node = node
      record.hasAutoAnimations = hasAutoAnimations(node)

      const layer = layers?.find((item) => item.id === node.layerId)
      const layerVisible = layer ? layer.visible : true
      record.wrapper.visible = node.visible && layerVisible
      applyWrapperTransform(record.wrapper, node.transform)
    }

    // Hierarchy pass (guarded against cycles)
    for (const node of nodes) {
      const record = this.records.get(node.id)
      if (!record) continue
      let targetHost: THREE.Object3D = this.root
      if (node.parentId) {
        const parent = this.records.get(node.parentId)
        if (parent && this.isValidParent(node.id, node.parentId)) {
          targetHost = parent.offset
        }
      }
      if (record.wrapper.parent !== targetHost) {
        targetHost.add(record.wrapper)
      }
    }
  }

  private isValidParent(nodeId: string, parentId: string): boolean {
    let cursor: string | null = parentId
    const seen = new Set<string>([nodeId])
    while (cursor) {
      if (seen.has(cursor)) return false
      seen.add(cursor)
      const record = this.records.get(cursor)
      if (!record) return true
      cursor = record.node.parentId
    }
    return true
  }

  private disposeRecordContent(record: NodeRecord): void {
    if (!record.content) return
    const content = record.content
    record.offset.remove(content.object)
    content.dispose?.()
    disposeObject3D(content.object)
    record.content = null
    record.contentBase = null
  }

  updateClipPlanes(): void {
    const next: THREE.Plane[] = []
    for (const record of this.records.values()) {
      const node = record.node
      if (node.type !== 'clipbox') continue
      if (node.clipbox?.enabled === false) continue
      if (!isVisibleChain(record.wrapper)) continue
      if ((node.clipbox?.mode ?? 'inner') !== 'inner') continue
      const w = node.geometry?.width ?? 6
      const h = node.geometry?.height ?? 4
      const d = node.geometry?.depth ?? 6
      const localPlanes = [
        new THREE.Plane(new THREE.Vector3(1, 0, 0), w / 2),
        new THREE.Plane(new THREE.Vector3(-1, 0, 0), w / 2),
        new THREE.Plane(new THREE.Vector3(0, 1, 0), h / 2),
        new THREE.Plane(new THREE.Vector3(0, -1, 0), h / 2),
        new THREE.Plane(new THREE.Vector3(0, 0, 1), d / 2),
        new THREE.Plane(new THREE.Vector3(0, 0, -1), d / 2),
      ]
      for (const plane of localPlanes) {
        plane.applyMatrix4(record.offset.matrixWorld)
        next.push(plane)
      }
    }
    this.clippingPlanes.length = 0
    this.clippingPlanes.push(...next)
  }

  updateWrapperTransforms(
    props: Viewport3DProps,
    dragging: boolean,
    dragOverride: DragOverride | null,
    playTime: number,
  ): void {
    const selectedId = props.selectedId
    const env = props.environment
    const explode = env.explodeFactor ?? 0
    const floorExpand = env.floorExpand ?? 0
    const tracks = props.animations ?? []

    for (const record of this.records.values()) {
      const node = record.node
      const baseTransform = resolveBaseTransform(node, dragOverride)
      if (!(dragging && node.id === selectedId)) {
        applyWrapperTransform(record.wrapper, baseTransform)
      }
      applyKeyframeTracks(record.wrapper, node, tracks, playTime, baseTransform)
      applyExplodeOffset(record, node, explode, floorExpand)
    }
  }

  updateContentAnimations(elapsed: number, delta: number): void {
    for (const record of this.records.values()) {
      const content = record.content
      if (!content || !record.contentBase) continue
      if (record.hasAutoAnimations && record.node.animations) {
        applyAutoAnimations(content.object, record.contentBase, record.node, elapsed)
      }
      content.update?.(elapsed, Math.min(0.05, delta))
    }
  }

  dispose(): void {
    for (const record of this.records.values()) {
      this.disposeRecordContent(record)
      record.wrapper.removeFromParent()
    }
    this.records.clear()
  }
}
