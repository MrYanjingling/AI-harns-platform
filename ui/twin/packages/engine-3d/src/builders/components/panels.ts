import * as THREE from 'three'

import { createCanvasTexture, roundRectPath } from '../../utils'
import { solidMaterial } from '../../materials'
import { createFramedScreen, createScreenMaterial, DEFAULT_ACCESSORY } from './helpers'

import type { Node3D } from '@twin-studio/schema'
import type { BuiltContent } from '../types'

export function buildVideoFusion(node: Node3D): BuiltContent {
  const media = node.media ?? { url: '', width: 3.6, height: 2.1, fps: 12, frames: 8, loop: true, autoplay: true, opacity: 1 }
  const width = Math.max(0.5, node.geometry?.width ?? media.width)
  const height = Math.max(0.5, node.geometry?.height ?? media.height)
  const accent = node.material?.color ?? '#38bdf8'
  const group = new THREE.Group()
  const { texture, ctx } = createCanvasTexture(512, 288, (c) => {
    c.fillStyle = '#020617'
    c.fillRect(0, 0, 512, 288)
  })
  let lastFrame = -1
  const draw = (frame: number) => {
    const t = frame * 0.08
    ctx.fillStyle = '#020617'
    ctx.fillRect(0, 0, 512, 288)
    // Left: visible camera feed
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(12, 32, 238, 220)
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 2
    ctx.strokeRect(12, 32, 238, 220)
    ctx.strokeStyle = 'rgba(56,189,248,0.55)'
    ctx.beginPath()
    for (let x = 12; x <= 250; x += 6) {
      const y = 142 + Math.sin(x * 0.05 + t) * 34 + Math.cos(x * 0.02 + t * 0.6) * 12
      if (x === 12) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    // Right: thermal / fused overlay
    const gradient = ctx.createLinearGradient(262, 32, 500, 252)
    gradient.addColorStop(0, '#7c3aed')
    gradient.addColorStop(0.5, '#ef4444')
    gradient.addColorStop(1, '#f59e0b')
    ctx.fillStyle = gradient
    ctx.fillRect(262, 32, 238, 220)
    for (let i = 0; i < 5; i += 1) {
      const x = 300 + i * 42 + Math.sin(t + i) * 14
      const y = 100 + Math.cos(t * 0.8 + i) * 40
      const heat = ctx.createRadialGradient(x, y, 2, x, y, 34)
      heat.addColorStop(0, 'rgba(254,240,138,0.95)')
      heat.addColorStop(0.5, 'rgba(249,115,22,0.55)')
      heat.addColorStop(1, 'rgba(249,115,22,0)')
      ctx.fillStyle = heat
      ctx.fillRect(x - 36, y - 36, 72, 72)
    }
    ctx.strokeStyle = '#22d3ee'
    ctx.lineWidth = 2
    ctx.strokeRect(262 + Math.sin(t) * 12, 70, 96, 72)
    ctx.fillStyle = '#e2e8f0'
    ctx.font = 'bold 15px sans-serif'
    ctx.fillText('视频融合 · RGB / THERMAL', 16, 22)
    ctx.fillStyle = '#f87171'
    ctx.beginPath()
    ctx.arc(490, 18, 5, 0, Math.PI * 2)
    ctx.fill()
    texture.needsUpdate = true
  }
  draw(0)
  group.add(
    ...createFramedScreen(width, height, createScreenMaterial(texture, { opacity: media.opacity }), {
      frameGap: 0.16,
      frameDepth: 0.08,
      frameZ: -0.06,
      frameColor: accent,
      frameMetalness: 0.55,
      frameRoughness: 0.35,
    }),
  )
  return {
    object: group,
    update: (elapsed) => {
      if (!media.autoplay) return
      const frame = Math.floor(elapsed * Math.max(1, media.fps))
      if (frame !== lastFrame) {
        lastFrame = frame
        draw(frame)
      }
    },
    dispose: () => texture.dispose(),
  }
}

export function buildCarousel(node: Node3D): BuiltContent {
  const cfg = node.carousel ?? { slides: [], intervalMs: 3000, width: 3.6, height: 2.1 }
  const width = Math.max(0.5, cfg.width)
  const height = Math.max(0.5, cfg.height)
  const slides =
    cfg.slides.length > 0
      ? cfg.slides
      : [
          { url: '', title: '轮播 1 / 3' },
          { url: '', title: '轮播 2 / 3' },
          { url: '', title: '轮播 3 / 3' },
        ]
  const images = slides.map((slide) => {
    if (!slide.url) return null
    const img = new window.Image()
    img.crossOrigin = 'anonymous'
    img.src = slide.url
    return img
  })
  const { texture, ctx } = createCanvasTexture(640, 360, (c) => {
    c.fillStyle = '#0f172a'
    c.fillRect(0, 0, 640, 360)
  })
  let current = -1
  const drawSlide = (index: number) => {
    const slide = slides[index]
    if (!slide) return
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, 640, 360)
    const img = images[index]
    if (img && img.complete && img.naturalWidth > 0) {
      const ratio = Math.max(640 / img.naturalWidth, 360 / img.naturalHeight)
      const dw = img.naturalWidth * ratio
      const dh = img.naturalHeight * ratio
      ctx.drawImage(img, (640 - dw) / 2, (360 - dh) / 2, dw, dh)
    } else {
      const hue = (index * 73 + 190) % 360
      const gradient = ctx.createLinearGradient(0, 0, 640, 360)
      gradient.addColorStop(0, `hsl(${hue}, 75%, 48%)`)
      gradient.addColorStop(1, '#0b1220')
      ctx.fillStyle = gradient
      ctx.fillRect(0, 0, 640, 360)
      ctx.strokeStyle = 'rgba(255,255,255,0.18)'
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath()
        ctx.arc(110 + i * 90, 180 + Math.sin(i) * 60, 42, 0, Math.PI * 2)
        ctx.stroke()
      }
    }
    ctx.fillStyle = 'rgba(2,6,23,0.65)'
    roundRectPath(ctx, 20, 286, 600, 54, 14)
    ctx.fill()
    ctx.fillStyle = '#f8fafc'
    ctx.font = "bold 26px 'Microsoft YaHei', sans-serif"
    ctx.textBaseline = 'middle'
    ctx.fillText(slide.title || `轮播 ${index + 1} / ${slides.length}`, 40, 314, 560)
    for (let i = 0; i < slides.length; i += 1) {
      ctx.fillStyle = i === index ? '#38bdf8' : 'rgba(255,255,255,0.35)'
      ctx.beginPath()
      ctx.arc(600 - (slides.length - 1 - i) * 20, 38, 6, 0, Math.PI * 2)
      ctx.fill()
    }
    texture.needsUpdate = true
  }
  drawSlide(0)
  current = 0
  const imagesReady = () => {
    if (current >= 0) drawSlide(current)
  }
  images.forEach((img) => {
    if (!img) return
    img.onload = imagesReady
    img.onerror = imagesReady
  })
  const group = new THREE.Group()
  group.add(
    ...createFramedScreen(width, height, createScreenMaterial(texture), {
      frameGap: 0.14,
      frameDepth: 0.07,
      frameZ: -0.055,
      frameColor: node.material?.color ?? '#1e293b',
      frameMetalness: 0.6,
      frameRoughness: 0.3,
    }),
  )
  return {
    object: group,
    update: (elapsed) => {
      const index = Math.floor((elapsed * 1000) / Math.max(500, cfg.intervalMs)) % slides.length
      if (index !== current) {
        current = index
        drawSlide(index)
      }
    },
    dispose: () => texture.dispose(),
  }
}

export function buildTextPanel(node: Node3D): BuiltContent {
  const cfg = node.textPanel ?? {
    text: '3D 文本框',
    fontSize: 28,
    color: '#f8fafc',
    backgroundColor: '#0f172a',
    borderColor: DEFAULT_ACCESSORY,
    width: 3.2,
    height: 1.4,
  }
  const width = Math.max(0.5, cfg.width)
  const height = Math.max(0.3, cfg.height)
  const canvasW = 768
  const canvasH = Math.max(128, Math.round((canvasW * height) / width))
  const { texture } = createCanvasTexture(canvasW, canvasH, (c) => {
    c.clearRect(0, 0, canvasW, canvasH)
    c.fillStyle = cfg.backgroundColor
    roundRectPath(c, 4, 4, canvasW - 8, canvasH - 8, 20)
    c.fill()
    c.lineWidth = 5
    c.strokeStyle = cfg.borderColor
    c.stroke()
    c.fillStyle = cfg.color
    const scaledSize = Math.max(10, Math.round((cfg.fontSize / 28) * (canvasH * 0.34)))
    c.font = `bold ${scaledSize}px 'Microsoft YaHei', 'PingFang SC', sans-serif`
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    const lines = cfg.text.split('\n')
    const lineHeight = scaledSize * 1.25
    const startY = canvasH / 2 - ((lines.length - 1) * lineHeight) / 2
    lines.forEach((line, index) => {
      c.fillText(line, canvasW / 2, startY + index * lineHeight, canvasW - 48)
    })
  })
  const material = new THREE.MeshBasicMaterial({ map: texture, transparent: true, side: THREE.DoubleSide, depthWrite: false })
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material)
  face.position.z = 0.021
  const back = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 0.04),
    solidMaterial('#0f172a', { metalness: 0.2, roughness: 0.7 }),
  )
  const group = new THREE.Group()
  group.add(back, face)
  return { object: group }
}
