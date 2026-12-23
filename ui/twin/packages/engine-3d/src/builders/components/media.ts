import * as THREE from 'three'

import { createCanvasTexture, roundRectPath } from '../../utils'
import {
  createFallbackImageTexture,
  createFramedScreen,
  createScreenMaterial,
  DEFAULT_ACCESSORY,
  DEFAULT_MEDIA_CONFIG,
} from './helpers'

import type { Node3D } from '@twin-studio/schema'
import type { BuiltContent } from '../types'

export function buildGifPanel(node: Node3D): BuiltContent {
  const cfg = node.media ?? DEFAULT_MEDIA_CONFIG
  const { width, height } = cfg
  let texture: THREE.Texture
  let disposeExtra: (() => void) | undefined
  let update: ((elapsed: number) => void) | undefined

  if (cfg.url) {
    const loaded = new THREE.TextureLoader().load(cfg.url)
    loaded.colorSpace = THREE.SRGBColorSpace
    texture = loaded
    disposeExtra = () => loaded.dispose()
  } else {
    const { texture: canvasTexture, ctx: draw } = createCanvasTexture(512, 288, (c) => {
      c.fillStyle = '#0f172a'
      c.fillRect(0, 0, 512, 288)
    })
    texture = canvasTexture
    const drawFrame = (index: number) => {
      const ratio = cfg.frames > 1 ? (index % cfg.frames) / cfg.frames : 0
      const gradient = draw.createLinearGradient(0, 0, 512, 288)
      gradient.addColorStop(0, `hsl(${Math.round(ratio * 360)}, 75%, 52%)`)
      gradient.addColorStop(1, '#0f172a')
      draw.fillStyle = gradient
      draw.fillRect(0, 0, 512, 288)
      draw.fillStyle = 'rgba(255,255,255,0.85)'
      for (let i = 0; i < 5; i += 1) {
        const x = 60 + i * 96 + Math.cos(ratio * Math.PI * 2 + i) * 28
        const y = 144 + Math.sin(ratio * Math.PI * 2 + i * 1.4) * 62
        draw.beginPath()
        draw.arc(x, y, 18 + (i % 3) * 8, 0, Math.PI * 2)
        draw.fill()
      }
      draw.fillStyle = 'rgba(2,6,23,0.72)'
      roundRectPath(draw, 14, 236, 150, 36, 10)
      draw.fill()
      draw.fillStyle = '#e2e8f0'
      draw.font = 'bold 18px sans-serif'
      draw.fillText(`GIF ${String(index % cfg.frames + 1).padStart(2, '0')}/${cfg.frames}`, 28, 261)
      canvasTexture.needsUpdate = true
    }
    drawFrame(0)
    let lastFrame = -1
    update = (elapsed) => {
      if (!cfg.autoplay) return
      const raw = Math.floor(elapsed * cfg.fps)
      const frame = cfg.loop ? raw % cfg.frames : Math.min(cfg.frames - 1, raw)
      if (frame !== lastFrame) {
        lastFrame = frame
        drawFrame(frame)
      }
    }
  }
  const group = new THREE.Group()
  group.add(
    ...createFramedScreen(width, height, createScreenMaterial(texture, { opacity: cfg.opacity }), {
      frameGap: 0.16,
      frameDepth: 0.08,
      frameZ: -0.06,
      frameColor: node.material?.color ?? '#1e293b',
      frameMetalness: 0.65,
      frameRoughness: 0.3,
    }),
  )
  return { object: group, update, dispose: () => disposeExtra?.() }
}

export function buildFrameSequence(node: Node3D): BuiltContent {
  const cfg = node.media ?? DEFAULT_MEDIA_CONFIG
  const group = new THREE.Group()
  const width = cfg.width
  const height = cfg.height
  let texture: THREE.Texture
  let screenMaterial: THREE.MeshBasicMaterial
  let disposeTexture: () => void
  let update: (elapsed: number) => void

  if (cfg.url) {
    const loader = new THREE.TextureLoader()
    const urls = cfg.url
      .split(/[\n,]/)
      .map((part) => part.trim())
      .filter((part) => part.length > 0)
    const textures: THREE.Texture[] = urls.map((url) => {
      const tex = loader.load(url)
      tex.colorSpace = THREE.SRGBColorSpace
      return tex
    })
    const first = textures[0] ?? createFallbackImageTexture(node.id)
    if (textures.length === 0) textures.push(first)
    texture = first
    screenMaterial = createScreenMaterial(texture, { opacity: cfg.opacity })
    let last = -1
    update = (elapsed) => {
      if (!cfg.autoplay) return
      const total = Math.max(1, cfg.frames)
      const raw = Math.floor(elapsed * cfg.fps)
      const index = cfg.loop ? raw % total : Math.min(total - 1, raw)
      if (index !== last) {
        last = index
        const next = textures[index % textures.length]
        if (next) screenMaterial.map = next
        screenMaterial.needsUpdate = true
      }
    }
    disposeTexture = () => textures.forEach((tex) => tex.dispose())
  } else {
    const { texture: canvasTexture, ctx: draw } = createCanvasTexture(512, 288, (c) => {
      c.fillStyle = '#0f172a'
      c.fillRect(0, 0, 512, 288)
    })
    texture = canvasTexture
    screenMaterial = createScreenMaterial(texture, { opacity: cfg.opacity })
    const drawFrame = (index: number) => {
      const ratio = cfg.frames > 1 ? (index % cfg.frames) / cfg.frames : 0
      draw.fillStyle = '#0b1220'
      draw.fillRect(0, 0, 512, 288)
      draw.strokeStyle = '#38bdf8'
      draw.lineWidth = 3
      draw.strokeRect(10, 10, 492, 268)
      draw.save()
      draw.translate(256, 144)
      draw.rotate(ratio * Math.PI * 2)
      draw.fillStyle = `hsl(${Math.round(190 + ratio * 140)}, 80%, 60%)`
      draw.beginPath()
      draw.moveTo(0, -72)
      draw.lineTo(58, 48)
      draw.lineTo(-58, 48)
      draw.closePath()
      draw.fill()
      draw.restore()
      draw.fillStyle = '#e2e8f0'
      draw.font = 'bold 20px monospace'
      draw.fillText(`FRAME ${String(index % cfg.frames + 1).padStart(2, '0')}/${cfg.frames}`, 26, 40)
      canvasTexture.needsUpdate = true
    }
    drawFrame(0)
    let last = -1
    update = (elapsed) => {
      if (!cfg.autoplay) return
      const raw = Math.floor(elapsed * cfg.fps)
      const index = cfg.loop ? raw % cfg.frames : Math.min(cfg.frames - 1, raw)
      if (index !== last) {
        last = index
        drawFrame(index)
      }
    }
    disposeTexture = () => canvasTexture.dispose()
  }
  group.add(
    ...createFramedScreen(width, height, screenMaterial, {
      frameGap: 0.12,
      frameDepth: 0.07,
      frameZ: -0.055,
      frameColor: node.material?.color ?? '#1e293b',
      frameMetalness: 0.6,
      frameRoughness: 0.32,
    }),
  )
  return { object: group, update, dispose: disposeTexture }
}

function drawSpriteCell(draw: CanvasRenderingContext2D, x: number, y: number, size: number, index: number, total: number, color: string): void {
  const ratio = total > 0 ? index / total : 0
  draw.clearRect(x, y, size, size)
  draw.save()
  draw.translate(x + size / 2, y + size / 2)
  draw.rotate(ratio * Math.PI * 2)
  draw.fillStyle = color
  draw.beginPath()
  const spikes = 6
  for (let i = 0; i < spikes * 2; i += 1) {
    const r = i % 2 === 0 ? size * 0.38 : size * 0.17
    const angle = (Math.PI / spikes) * i
    const px = Math.cos(angle) * r
    const py = Math.sin(angle) * r
    if (i === 0) draw.moveTo(px, py)
    else draw.lineTo(px, py)
  }
  draw.closePath()
  draw.fill()
  draw.restore()
}

export function buildSpriteSheet(node: Node3D): BuiltContent {
  const cfg = node.spriteSheet ?? { url: '', cols: 4, rows: 4, frames: 16, fps: 12 }
  const group = new THREE.Group()
  const cols = Math.max(1, cfg.cols)
  const rows = Math.max(1, cfg.rows)
  const total = Math.max(1, Math.min(cfg.frames, cols * rows))
  const size = 2.4
  let texture: THREE.Texture
  let disposeTexture: () => void
  if (cfg.url) {
    const loaded = new THREE.TextureLoader().load(cfg.url)
    loaded.colorSpace = THREE.SRGBColorSpace
    loaded.wrapS = THREE.ClampToEdgeWrapping
    loaded.wrapT = THREE.ClampToEdgeWrapping
    loaded.repeat.set(1 / cols, 1 / rows)
    texture = loaded
    disposeTexture = () => loaded.dispose()
  } else {
    const color = node.material?.color ?? DEFAULT_ACCESSORY
    const cellSize = 128
    const { texture: canvasTexture } = createCanvasTexture(cellSize * cols, cellSize * rows, (c) => {
      c.clearRect(0, 0, cellSize * cols, cellSize * rows)
      for (let i = 0; i < cols * rows; i += 1) {
        const col = i % cols
        const row = Math.floor(i / cols)
        drawSpriteCell(c, col * cellSize, row * cellSize, cellSize, i, cols * rows, color)
      }
    })
    canvasTexture.wrapS = THREE.ClampToEdgeWrapping
    canvasTexture.wrapT = THREE.ClampToEdgeWrapping
    canvasTexture.repeat.set(1 / cols, 1 / rows)
    texture = canvasTexture
    disposeTexture = () => canvasTexture.dispose()
  }
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, depthWrite: false })
  const sprite = new THREE.Mesh(new THREE.PlaneGeometry(size, size), material)
  group.add(sprite)
  const update = (elapsed: number) => {
    const raw = Math.floor(elapsed * cfg.fps)
    const frame = raw % total
    const col = frame % cols
    const row = Math.floor(frame / cols)
    texture.offset.set(col / cols, 1 - (row + 1) / rows)
  }
  update(0)
  return { object: group, update, dispose: disposeTexture }
}
