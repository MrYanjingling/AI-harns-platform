import * as THREE from 'three'

import { createCanvasTexture } from '../../utils'
import { solidMaterial } from '../../materials'
import { createFallbackImageTexture, DEFAULT_ACCESSORY } from './helpers'

import type { Node3D } from '@twin-studio/schema'
import type { BuiltContent } from '../types'

const DEFAULT_PROJECTION_CONFIG = {
  url: '',
  color: DEFAULT_ACCESSORY,
  range: 8,
  spread: 0.55,
  opacity: 0.55,
  screenWidth: 4,
  screenHeight: 2.25,
}

function buildProjectionBeam(
  color: string,
  range: number,
  spread: number,
  radius: number,
  opacity: number,
  segments: number,
): THREE.Mesh {
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(range * Math.max(0.05, spread) * radius, range, segments, 1, true),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  )
  beam.rotation.x = Math.PI / 2
  return beam
}

export function buildCameraProjection(node: Node3D): BuiltContent {
  const cfg = node.projection ?? DEFAULT_PROJECTION_CONFIG
  const group = new THREE.Group()
  const range = Math.max(0.5, cfg.range)
  const spread = Math.max(0.05, cfg.spread)
  const color = cfg.color
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.34, 0.7),
    solidMaterial(color, { metalness: 0.6, roughness: 0.3 }),
  )
  body.position.z = 0.25
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.19, 0.28, 20),
    solidMaterial('#e2e8f0', { metalness: 0.8, roughness: 0.15 }),
  )
  lens.rotation.x = Math.PI / 2
  lens.position.z = -0.14
  const mount = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 0.5, 12),
    solidMaterial('#334155', { metalness: 0.6, roughness: 0.35 }),
  )
  mount.position.y = 0.42
  const endRadius = range * spread * 0.5
  const cone = buildProjectionBeam(color, range, spread, 0.5, 0.14, 28)
  cone.position.z = -range / 2
  // Projected image quad at projection end
  const tex = cfg.url ? new THREE.TextureLoader().load(cfg.url) : createFallbackImageTexture(node.id)
  tex.colorSpace = THREE.SRGBColorSpace
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.max(0.5, cfg.screenWidth), Math.max(0.5, cfg.screenHeight)),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: cfg.opacity, side: THREE.DoubleSide, depthWrite: false }),
  )
  screen.position.z = -range
  const beam = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.CylinderGeometry(endRadius, 0.16, range, 12, 1, true)),
    new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.35 }),
  )
  beam.rotation.x = -Math.PI / 2
  beam.position.z = -range / 2
  group.add(body, lens, mount, cone, beam, screen)
  return {
    object: group,
    dispose: () => {
      tex.dispose()
    },
  }
}

export function buildProjectionModel(node: Node3D): BuiltContent {
  const cfg = node.projection ?? DEFAULT_PROJECTION_CONFIG
  const group = new THREE.Group()
  const range = Math.max(1, cfg.range)
  const color = cfg.color
  const projector = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.32, 1.6),
    solidMaterial('#1e293b', { metalness: 0.6, roughness: 0.3 }),
  )
  projector.position.set(0, 0.18, 0.9)
  const beam = buildProjectionBeam(color, range, cfg.spread, 0.42, 0.1, 32)
  beam.position.set(0, 0.22, 0.1 - range / 2)
  const hologram = new THREE.Group()
  const wireMat = solidMaterial(color, { emissive: color, emissiveIntensity: 1.4, transparent: true, opacity: cfg.opacity, wireframe: true })
  const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 1), wireMat)
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.25, 0.035, 8, 48),
    solidMaterial(color, { emissive: color, emissiveIntensity: 1.1 }),
  )
  ring.rotation.x = Math.PI / 2.4
  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.025, 8, 40),
    solidMaterial('#e2e8f0', { emissive: '#e2e8f0', emissiveIntensity: 0.8 }),
  )
  ring2.rotation.y = Math.PI / 3
  hologram.add(core, ring, ring2)
  hologram.position.set(0, 0.5 + range * 0.25, 0.1 - range)
  const tex = cfg.url ? new THREE.TextureLoader().load(cfg.url) : null
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.max(0.5, cfg.screenWidth * 0.5), Math.max(0.5, cfg.screenHeight * 0.5)),
    new THREE.MeshBasicMaterial({ map: tex ?? undefined, transparent: true, opacity: cfg.opacity * 0.9, side: THREE.DoubleSide, depthWrite: false }),
  )
  screen.position.set(0, 0.05, -range + 0.4)
  screen.rotation.x = -Math.PI / 2
  group.add(projector, beam, hologram, screen)
  return {
    object: group,
    update: (elapsed) => {
      hologram.rotation.y = elapsed * 0.6
      core.position.y = Math.sin(elapsed * 1.6) * 0.12
      ring.rotation.z = elapsed * 0.35
    },
    dispose: () => {
      tex?.dispose()
    },
  }
}

export function buildVideoProjection(node: Node3D): BuiltContent {
  const cfg = node.projection ?? DEFAULT_PROJECTION_CONFIG
  const group = new THREE.Group()
  const range = Math.max(1, cfg.range)
  const color = cfg.color
  const projector = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.36, 0.9),
    solidMaterial(color, { metalness: 0.55, roughness: 0.32 }),
  )
  projector.position.set(0, 0.2, 0.35)
  const beam = buildProjectionBeam(color, range, cfg.spread, 0.5, 0.12, 24)
  beam.position.set(0, 0.2, 0.35 - range / 2)
  let texture: THREE.Texture
  let update: ((elapsed: number) => void) | undefined
  let disposeTex: () => void
  if (cfg.url) {
    const loaded = new THREE.TextureLoader().load(cfg.url)
    loaded.colorSpace = THREE.SRGBColorSpace
    texture = loaded
    disposeTex = () => loaded.dispose()
  } else {
    const { texture: canvasTexture, ctx } = createCanvasTexture(512, 288, (c) => {
      c.fillStyle = '#020617'
      c.fillRect(0, 0, 512, 288)
    })
    texture = canvasTexture
    const draw = (frame: number) => {
      const t = frame * 0.15
      ctx.fillStyle = '#020617'
      ctx.fillRect(0, 0, 512, 288)
      const g = ctx.createLinearGradient(0, 0, 512, 288)
      g.addColorStop(0, `hsla(${Math.round(200 + Math.sin(t) * 30)}, 85%, 42%, 0.85)`)
      g.addColorStop(1, '#0f172a')
      ctx.fillStyle = g
      ctx.fillRect(12, 12, 488, 232)
      ctx.strokeStyle = '#38bdf8'
      ctx.lineWidth = 3
      ctx.strokeRect(12, 12, 488, 232)
      ctx.fillStyle = '#e2e8f0'
      ctx.font = 'bold 26px sans-serif'
      ctx.fillText('VIDEO PROJECTION', 34, 60)
      ctx.font = '18px monospace'
      ctx.fillText(`FRAME ${String(frame % 1000).padStart(3, '0')}`, 34, 94)
      ctx.fillStyle = '#f472b6'
      ctx.beginPath()
      ctx.arc(256 + Math.cos(t) * 140, 160 + Math.sin(t * 1.3) * 42, 26, 0, Math.PI * 2)
      ctx.fill()
      canvasTexture.needsUpdate = true
    }
    draw(0)
    let last = -1
    update = (elapsed) => {
      const frame = Math.floor(elapsed * 12)
      if (frame !== last) {
        last = frame
        draw(frame)
      }
    }
    disposeTex = () => canvasTexture.dispose()
  }
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.max(0.5, cfg.screenWidth), Math.max(0.5, cfg.screenHeight)),
    new THREE.MeshBasicMaterial({ map: texture, transparent: cfg.opacity < 1, opacity: cfg.opacity, side: THREE.DoubleSide, depthWrite: cfg.opacity >= 1 }),
  )
  screen.position.set(0, 0.2, 0.35 - range)
  const stand = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.4, 10),
    solidMaterial('#475569', { metalness: 0.6, roughness: 0.35 }),
  )
  stand.position.set(0, -0.05, 0.35)
  group.add(projector, beam, screen, stand)
  return {
    object: group,
    update,
    dispose: () => {
      disposeTex()
    },
  }
}
