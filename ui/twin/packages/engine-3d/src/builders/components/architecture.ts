import * as THREE from 'three'

import { solidMaterial } from '../../materials'
import { coloredMesh } from './helpers'
import { getPathSegments, resolveGeometryPath } from './paths'

import type { Node3D, Vec3 } from '@twin-studio/schema'
import type { BuildContext, BuiltContent } from '../types'

function archMaterial(node: Node3D, ctx: BuildContext, style: 'panel' | 'glass' | 'frame', fallback: string, glassColor: string): THREE.Material {
  if (node.material && style !== 'glass') {
    return coloredMesh(node, ctx, new THREE.BufferGeometry(), fallback).material as THREE.MeshStandardMaterial
  }
  if (style === 'glass') {
    return new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(glassColor),
      transparent: true,
      opacity: 0.38,
      roughness: 0.08,
      metalness: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  }
  return solidMaterial(node.material?.color ?? fallback, {
    metalness: style === 'frame' ? 0.65 : 0.4,
    roughness: style === 'frame' ? 0.28 : 0.55,
  })
}

function buildGeometryWallUnit(
  width: number,
  height: number,
  depth: number,
  baseMat: THREE.Material,
  trimMat: THREE.Material,
  cfg: NonNullable<Node3D['architecture']>,
  node: Node3D,
): THREE.Group {
  const group = new THREE.Group()
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), baseMat)
  base.castShadow = node.castShadow
  base.receiveShadow = node.receiveShadow
  group.add(base)
  const angle = (cfg.openAngle * Math.PI) / 180
  const wingWidth = width * 0.28
  for (const side of [-1, 1] as const) {
    const pivot = new THREE.Group()
    pivot.position.set((side * width) / 2, 0, 0)
    pivot.rotation.y = side * angle
    const wing = new THREE.Mesh(new THREE.BoxGeometry(wingWidth, height * 0.92, depth * 0.85), baseMat)
    wing.position.x = (side * wingWidth) / 2
    wing.castShadow = node.castShadow
    wing.receiveShadow = node.receiveShadow
    pivot.add(wing)
    if (cfg.style === 'frame') {
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.08, height * 0.96, depth * 1.05), trimMat)
      edge.position.x = side * 0.06
      pivot.add(edge)
    }
    group.add(pivot)
  }
  const columns = Math.max(2, Math.round(width / 1.4))
  for (let i = 0; i <= columns; i += 1) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, height * 0.94, depth + 0.05), trimMat)
    strip.position.x = -width / 2 + (width * i) / columns
    group.add(strip)
  }
  const band = new THREE.Mesh(new THREE.BoxGeometry(width * 0.98, 0.07, depth + 0.06), trimMat)
  band.position.y = height * 0.22
  group.add(band)
  return group
}

function buildGeometryWall(node: Node3D, ctx: BuildContext): BuiltContent {
  const width = node.geometry?.width ?? 5
  const height = node.geometry?.height ?? 3
  const depth = node.geometry?.depth ?? 0.3
  const cfg = node.architecture ?? { style: 'panel' as const, openAngle: 0, glassColor: '#7dd3fc' }
  const group = new THREE.Group()
  const baseMat = archMaterial(node, ctx, cfg.style, '#64748b', cfg.glassColor)
  const trimMat = solidMaterial(node.material?.color ? '#94a3b8' : '#cbd5e1', { metalness: 0.65, roughness: 0.3 })
  const path = resolveGeometryPath(node)
  if (path) {
    for (const seg of getPathSegments(path)) {
      if (seg.length < 0.05) continue
      const unit = buildGeometryWallUnit(seg.length, height, depth, baseMat, trimMat, cfg, node)
      unit.position.set(seg.mid[0], seg.mid[1], seg.mid[2])
      unit.rotation.y = seg.rotationY
      group.add(unit)
    }
    for (const point of path) {
      const joint = new THREE.Mesh(new THREE.BoxGeometry(depth, height, depth), baseMat)
      joint.position.set(point[0], point[1], point[2])
      joint.castShadow = node.castShadow
      joint.receiveShadow = node.receiveShadow
      group.add(joint)
    }
    return { object: group }
  }
  group.add(buildGeometryWallUnit(width, height, depth, baseMat, trimMat, cfg, node))
  return { object: group }
}

function snapShadows(node: Node3D, group: THREE.Group): void {
  group.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = node.castShadow
      child.receiveShadow = node.receiveShadow
    }
  })
}

function buildWindowUnit(
  width: number,
  height: number,
  depth: number,
  frameMat: THREE.Material,
  glassMat: THREE.Material,
  cfg: NonNullable<Node3D['architecture']>,
  node: Node3D,
): THREE.Group {
  const group = new THREE.Group()
  const frameDepth = Math.max(0.08, depth)
  const border = Math.max(0.07, width * 0.055)
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, border, frameDepth), frameMat)
  top.position.y = height / 2 - border / 2
  const bottom = new THREE.Mesh(new THREE.BoxGeometry(width, border, frameDepth), frameMat)
  bottom.position.y = -height / 2 + border / 2
  const left = new THREE.Mesh(new THREE.BoxGeometry(border, height - border * 2, frameDepth), frameMat)
  left.position.x = -width / 2 + border / 2
  const right = new THREE.Mesh(new THREE.BoxGeometry(border, height - border * 2, frameDepth), frameMat)
  right.position.x = width / 2 - border / 2
  group.add(top, bottom, left, right)
  const sashPivot = new THREE.Group()
  sashPivot.position.set(-width / 2 + border, 0, 0)
  sashPivot.rotation.y = -(cfg.openAngle * Math.PI) / 180
  const innerW = width - border * 2
  const innerH = height - border * 2
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(innerW, innerH), glassMat)
  pane.position.x = innerW / 2
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.04, innerH, frameDepth * 0.8), frameMat)
  mullionV.position.set(innerW / 2, 0, 0)
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(innerW, 0.04, frameDepth * 0.8), frameMat)
  mullionH.position.set(innerW / 2, 0, 0)
  sashPivot.add(pane, mullionV, mullionH)
  group.add(sashPivot)
  const sill = new THREE.Mesh(new THREE.BoxGeometry(width + 0.16, 0.06, depth + 0.16), frameMat)
  sill.position.y = -height / 2 - 0.03
  group.add(sill)
  snapShadows(node, group)
  return group
}

function buildWindow(node: Node3D, ctx: BuildContext): BuiltContent {
  const width = node.geometry?.width ?? 1.8
  const height = node.geometry?.height ?? 1.6
  const depth = node.geometry?.depth ?? 0.16
  const cfg = node.architecture ?? { style: 'frame' as const, openAngle: 0, glassColor: '#7dd3fc' }
  const group = new THREE.Group()
  const frameMat = archMaterial(node, ctx, cfg.style === 'frame' ? 'frame' : 'panel', '#94a3b8', cfg.glassColor)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(cfg.glassColor),
    transparent: true,
    opacity: cfg.style === 'frame' ? 0.42 : 0.62,
    roughness: 0.06,
    metalness: 0.08,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
  const path = resolveGeometryPath(node)
  if (path) {
    for (const seg of getPathSegments(path)) {
      if (seg.length < 0.05) continue
      const unit = buildWindowUnit(Math.max(0.3, seg.length), height, depth, frameMat, glassMat, cfg, node)
      unit.position.set(seg.mid[0], seg.mid[1], seg.mid[2])
      unit.rotation.y = seg.rotationY
      group.add(unit)
    }
    return { object: group }
  }
  group.add(buildWindowUnit(width, height, depth, frameMat, glassMat, cfg, node))
  return { object: group }
}

function buildDoorUnit(
  width: number,
  height: number,
  depth: number,
  frameMat: THREE.Material,
  doorMat: THREE.Material,
  cfg: NonNullable<Node3D['architecture']>,
  node: Node3D,
): THREE.Group {
  const group = new THREE.Group()
  const frameDepth = Math.max(0.1, depth)
  const border = cfg.style === 'frame' ? 0.15 : 0.09
  const jambL = new THREE.Mesh(new THREE.BoxGeometry(border, height + border, frameDepth + 0.05), frameMat)
  jambL.position.set(-width / 2 - border / 2, border / 2, 0)
  const jambR = new THREE.Mesh(new THREE.BoxGeometry(border, height + border, frameDepth + 0.05), frameMat)
  jambR.position.set(width / 2 + border / 2, border / 2, 0)
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(width + border * 2, border, frameDepth + 0.05), frameMat)
  lintel.position.set(0, height + border / 2, 0)
  group.add(jambL, jambR, lintel)
  const hinge = new THREE.Group()
  hinge.position.set(-width / 2, 0, 0)
  hinge.rotation.y = -(cfg.openAngle * Math.PI) / 180
  const slabDepth = Math.max(0.05, depth)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(width, height, slabDepth), doorMat)
  slab.position.set(width / 2, height / 2, 0)
  hinge.add(slab)
  const insetMat = solidMaterial(cfg.style === 'glass' ? '#e2e8f0' : '#78350f', {
    metalness: cfg.style === 'glass' ? 0.7 : 0.25,
    roughness: cfg.style === 'glass' ? 0.2 : 0.6,
  })
  for (const side of [-1, 1] as const) {
    const inset = new THREE.Mesh(new THREE.BoxGeometry(width * 0.34, height * 0.32, 0.02), insetMat)
    inset.position.set(width / 2 + side * width * 0.2, height * 0.3, slabDepth / 2 + 0.012)
    hinge.add(inset)
    const inset2 = new THREE.Mesh(new THREE.BoxGeometry(width * 0.34, height * 0.3, 0.02), insetMat)
    inset2.position.set(width / 2 + side * width * 0.2, height * 0.7, slabDepth / 2 + 0.012)
    hinge.add(inset2)
  }
  const handle = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 14, 12),
    solidMaterial('#fbbf24', { metalness: 0.85, roughness: 0.2 }),
  )
  handle.position.set(width - 0.14, height * 0.48, slabDepth / 2 + 0.06)
  hinge.add(handle)
  if (cfg.style === 'frame') {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(width, 0.06, slabDepth * 0.9), frameMat)
    mullion.position.set(width / 2, height / 2, 0)
    hinge.add(mullion)
  }
  group.add(hinge)
  snapShadows(node, group)
  return group
}

function buildDoor(node: Node3D, ctx: BuildContext): BuiltContent {
  const width = node.geometry?.width ?? 1.1
  const height = node.geometry?.height ?? 2.2
  const depth = node.geometry?.depth ?? 0.12
  const cfg = node.architecture ?? { style: 'panel' as const, openAngle: 0, glassColor: '#7dd3fc' }
  const group = new THREE.Group()
  const frameMat = solidMaterial(node.material?.color ?? '#94a3b8', {
    metalness: cfg.style === 'frame' ? 0.78 : 0.55,
    roughness: cfg.style === 'frame' ? 0.22 : 0.32,
  })
  const doorMat = archMaterial(node, ctx, cfg.style, '#b45309', cfg.glassColor)
  const path = resolveGeometryPath(node)
  if (path) {
    for (const seg of getPathSegments(path)) {
      if (seg.length < 0.05) continue
      const unit = buildDoorUnit(Math.max(0.3, seg.length), height, depth, frameMat, doorMat, cfg, node)
      unit.position.set(seg.mid[0], seg.mid[1], seg.mid[2])
      unit.rotation.y = seg.rotationY
      group.add(unit)
    }
    return { object: group }
  }
  group.add(buildDoorUnit(width, height, depth, frameMat, doorMat, cfg, node))
  return { object: group }
}

function buildStairs(node: Node3D): BuiltContent {
  const width = node.geometry?.width ?? 1.8
  const height = node.geometry?.height ?? 2.4
  const depth = node.geometry?.depth ?? 3.2
  const cfg = node.architecture ?? { style: 'panel' as const, openAngle: 0, glassColor: '#7dd3fc' }
  const stepCount = Math.max(3, Math.min(12, 6 + Math.round(cfg.openAngle / 25)))
  const group = new THREE.Group()
  const stepMat =
    cfg.style === 'glass'
      ? new THREE.MeshPhysicalMaterial({ color: new THREE.Color(cfg.glassColor), transparent: true, opacity: 0.5, roughness: 0.1, metalness: 0.1, depthWrite: false })
      : solidMaterial(node.material?.color ?? '#64748b', {
          metalness: cfg.style === 'frame' ? 0.65 : 0.3,
          roughness: cfg.style === 'frame' ? 0.3 : 0.6,
        })
  const rise = height / stepCount
  const run = depth / stepCount
  for (let i = 0; i < stepCount; i += 1) {
    const stepH = rise * (i + 1)
    const step = new THREE.Mesh(new THREE.BoxGeometry(width, stepH, run), stepMat)
    step.position.set(0, stepH / 2, -depth / 2 + run * (i + 0.5))
    step.castShadow = node.castShadow
    step.receiveShadow = node.receiveShadow
    group.add(step)
  }
  if (cfg.style === 'frame') {
    const railMat = solidMaterial('#cbd5e1', { metalness: 0.7, roughness: 0.25 })
    for (const side of [-1, 1] as const) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, Math.hypot(depth, height)), railMat)
      rail.position.set(side * (width / 2 + 0.03), height / 2 + 0.5, 0)
      rail.rotation.x = -Math.atan2(height, depth)
      group.add(rail)
      for (let i = 0; i <= stepCount; i += 2) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.6, 0.04), railMat)
        post.position.set(side * (width / 2 + 0.03), (rise * i) / 2 + 0.45, -depth / 2 + (run * i) / 2)
        group.add(post)
      }
    }
  }
  return { object: group }
}

function buildRoof(node: Node3D): BuiltContent {
  const width = node.geometry?.width ?? 5
  const height = node.geometry?.height ?? 1.6
  const depth = node.geometry?.depth ?? 4
  const cfg = node.architecture ?? { style: 'panel' as const, openAngle: 0, glassColor: '#7dd3fc' }
  const pitchBoost = (cfg.openAngle * Math.PI) / 180
  const ridgeRise = height * (0.85 + Math.sin(pitchBoost) * 0.55)
  const shape = new THREE.Shape()
  shape.moveTo(-width / 2, 0)
  shape.lineTo(width / 2, 0)
  shape.lineTo(0, ridgeRise)
  shape.closePath()
  const geometry = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  geometry.translate(0, 0, -depth / 2)
  const material =
    cfg.style === 'glass'
      ? new THREE.MeshPhysicalMaterial({
          color: new THREE.Color(cfg.glassColor),
          transparent: true,
          opacity: 0.42,
          roughness: 0.1,
          metalness: 0.1,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      : solidMaterial(node.material?.color ?? '#7c3aed', {
          metalness: cfg.style === 'frame' ? 0.7 : 0.35,
          roughness: cfg.style === 'frame' ? 0.25 : 0.55,
          side: THREE.DoubleSide,
        })
  const roof = new THREE.Mesh(geometry, material)
  roof.castShadow = node.castShadow
  roof.receiveShadow = node.receiveShadow
  const group = new THREE.Group()
  group.add(roof)
  if (cfg.style === 'frame') {
    const trimMat = solidMaterial('#e2e8f0', { metalness: 0.75, roughness: 0.22 })
    const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, depth + 0.12, 12), trimMat)
    ridge.rotation.x = Math.PI / 2
    ridge.position.y = ridgeRise
    group.add(ridge)
    for (const side of [-1, 1] as const) {
      const eave = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, depth + 0.12), trimMat)
      eave.position.set((side * width) / 2, 0.06, 0)
      group.add(eave)
    }
  } else if (cfg.style === 'panel') {
    const ridgeBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.12, depth + 0.1),
      solidMaterial(node.material?.color ?? '#6d28d9', { metalness: 0.5, roughness: 0.4 }),
    )
    ridgeBeam.position.y = ridgeRise
    group.add(ridgeBeam)
  }
  return { object: group }
}

export function buildPathWall(node: Node3D, ctx: BuildContext, points: Vec3[]): BuiltContent {
  const height = node.geometry?.height ?? 3.2
  const depth = node.geometry?.depth ?? 0.3
  const list = points
  const group = new THREE.Group()
  for (const seg of getPathSegments(list)) {
    if (seg.length < 0.05) continue
    const mesh = coloredMesh(node, ctx, new THREE.BoxGeometry(seg.length, height, depth), '#475569', { roughness: 0.8 })
    mesh.position.set(seg.mid[0], seg.mid[1], seg.mid[2])
    mesh.rotation.y = seg.rotationY
    group.add(mesh)
  }
  for (const point of list) {
    const joint = coloredMesh(node, ctx, new THREE.BoxGeometry(depth, height, depth), '#475569', { roughness: 0.8 })
    joint.position.set(point[0], point[1], point[2])
    group.add(joint)
  }
  return { object: group }
}

export { buildDoor, buildGeometryWall, buildRoof, buildStairs, buildWindow }
