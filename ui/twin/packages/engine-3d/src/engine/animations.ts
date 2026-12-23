import * as THREE from 'three'

import type { KeyframeTrack, Node3D, Transform3D } from '@twin-studio/schema'
import type { DragOverride, NodeRecord } from './records'

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function easeValue(t: number, easing: string | undefined): number {
  switch (easing) {
    case 'easeIn':
      return t * t
    case 'easeOut':
      return 1 - (1 - t) * (1 - t)
    case 'easeInOut':
      return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2
    default:
      return t
  }
}

export function resolveBaseTransform(node: Node3D, dragOverride: DragOverride | null): Transform3D {
  return dragOverride && dragOverride.id === node.id ? dragOverride.transform : node.transform
}

export function applyWrapperTransform(wrapper: THREE.Object3D, transform: Transform3D): void {
  wrapper.position.fromArray(transform.position)
  wrapper.rotation.set(transform.rotation[0], transform.rotation[1], transform.rotation[2])
  wrapper.scale.fromArray(transform.scale)
}

/** Applies keyframe animation tracks additively on top of the base transform. */
export function applyKeyframeTracks(
  wrapper: THREE.Object3D,
  node: Node3D,
  tracks: KeyframeTrack[],
  playTime: number,
  baseTransform: Transform3D,
): void {
  for (const track of tracks) {
    if (track.nodeId !== node.id) continue
    const duration = Math.max(0.01, track.duration)
    let p = (playTime % duration) / duration
    if (!track.loop) p = Math.min(1, Math.max(0, playTime / duration))
    const value = track.from + (track.to - track.from) * p
    if (track.property === 'positionY') {
      wrapper.position.y = baseTransform.position[1] + value
    } else if (track.property === 'rotationY') {
      wrapper.rotation.y = baseTransform.rotation[1] + value
    } else if (track.property === 'scale') {
      const factor = value === 0 ? 1 : value
      wrapper.scale.set(
        baseTransform.scale[0] * factor,
        baseTransform.scale[1] * factor,
        baseTransform.scale[2] * factor,
      )
    }
  }
}

/** Applies the explode / floor-expand offsets to the intermediate offset group. */
export function applyExplodeOffset(record: NodeRecord, node: Node3D, explode: number, floorExpand: number): void {
  record.offset.position.set(0, 0, 0)
  if (explode > 0) {
    const base = new THREE.Vector3().fromArray(node.transform.position)
    if (base.lengthSq() < 1e-4) base.set(0, 1, 0)
    base.normalize().multiplyScalar(explode * 5.5)
    record.offset.position.add(base)
  }
  if (floorExpand > 0 && !node.parentId) {
    const base = new THREE.Vector3().fromArray(node.transform.position)
    if (Math.abs(base.x) > 0.01) record.offset.position.x += Math.sign(base.x) * floorExpand * 6
    if (Math.abs(base.z) > 0.01) record.offset.position.z += Math.sign(base.z) * floorExpand * 6
  }
}

type ContentBase = NonNullable<NodeRecord['contentBase']>

/** Applies node-level auto animations (rotation/scale/position/blink) relative to its built base state. */
export function applyAutoAnimations(
  object: THREE.Object3D,
  base: ContentBase,
  node: Node3D,
  elapsed: number,
): void {
  object.position.copy(base.position)
  object.rotation.copy(base.rotation)
  object.scale.copy(base.scale)
  object.visible = base.visible

  for (const anim of node.animations ?? []) {
    if (anim.enabled === false) continue
    if (anim.triggerMode !== 'auto') continue
    const duration = Math.max(0.01, anim.durationMs / 1000)
    let p = (elapsed % duration) / duration
    if (anim.loop === 'once') p = Math.min(1, elapsed / duration)
    if (anim.retrace) p = 1 - Math.abs(p * 2 - 1)
    const eased = easeValue(p, anim.easing)
    const start = anim.startValue ?? 0
    const end = anim.endValue ?? Math.PI * 2

    switch (anim.type) {
      case 'rotation':
        object.rotation.y = base.rotation.y + start + (end - start) * eased
        break
      case 'scale':
      case 'throb': {
        const factor = start + (end - start) * eased
        const safe = Math.abs(factor) < 0.001 ? 1 : factor
        object.scale.copy(base.scale).multiplyScalar(safe)
        break
      }
      case 'heartbeat': {
        const pulse = Math.pow(Math.sin(eased * Math.PI * 2), 2)
        const factor = 1 + pulse * 0.12 * (anim.endValue ?? 1)
        object.scale.copy(base.scale).multiplyScalar(factor)
        break
      }
      case 'position': {
        const dist = anim.distance ?? 0.8
        object.position.set(
          base.position.x,
          base.position.y + Math.sin(eased * Math.PI * 2) * dist,
          base.position.z,
        )
        break
      }
      case 'blink': {
        const on = Math.sin(eased * Math.PI * 2) > -0.2
        object.visible = base.visible && on
        break
      }
      default:
        break
    }
  }
}
