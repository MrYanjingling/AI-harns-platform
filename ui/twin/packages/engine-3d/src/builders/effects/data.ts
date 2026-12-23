import * as THREE from 'three'

import { createCanvasTexture, roundRectPath } from '../../utils'
import { solidMaterial } from '../../materials'

import type { Node3D } from '@twin-studio/schema'
import type { BuiltContent } from '../types'

function buildHeatmap3d(node: Node3D): BuiltContent {
  const width = node.geometry?.width ?? 10
  const depth = node.geometry?.depth ?? 8
  const intensity = node.heatmap3d?.intensity ?? 1.2
  const heightScale = node.heatmap3d?.heightScale ?? 1.6
  const segments = 40
  const geometry = new THREE.PlaneGeometry(width, depth, segments, segments)
  geometry.rotateX(-Math.PI / 2)
  const position = geometry.attributes.position as THREE.BufferAttribute
  const colors = new Float32Array(position.count * 3)
  const hotspots: [number, number, number][] = [
    [-width * 0.22, -depth * 0.15, 1.0],
    [width * 0.18, depth * 0.12, 0.85],
    [0, -depth * 0.25, 0.7],
    [-width * 0.1, depth * 0.28, 0.65],
  ]
  const color = new THREE.Color()
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i)
    const z = position.getZ(i)
    let heat = 0
    for (const [hx, hz, amp] of hotspots) {
      const d2 = (x - hx) ** 2 + (z - hz) ** 2
      heat += amp * Math.exp(-d2 / (Math.min(width, depth) * 0.8))
    }
    const norm = Math.min(1, heat * intensity * 0.65)
    position.setY(i, norm * heightScale)
    color.setHSL((1 - norm) * 0.66, 0.95, 0.45 + norm * 0.12)
    colors[i * 3] = color.r
    colors[i * 3 + 1] = color.g
    colors[i * 3 + 2] = color.b
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  const mesh = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.86, roughness: 0.35, metalness: 0.15, side: THREE.DoubleSide }),
  )
  return { object: mesh }
}

function makeLabelSprite(text: string, accent: string, scale = [1.35, 0.34]): THREE.Sprite {
  const { texture } = createCanvasTexture(384, 96, (ctx) => {
    ctx.clearRect(0, 0, 384, 96)
    roundRectPath(ctx, 6, 8, 372, 80, 18)
    ctx.fillStyle = 'rgba(2, 6, 23, 0.86)'
    ctx.fill()
    ctx.strokeStyle = accent
    ctx.lineWidth = 3
    ctx.stroke()
    ctx.fillStyle = '#e2e8f0'
    ctx.font = "bold 38px 'Microsoft YaHei', sans-serif"
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 192, 50, 340)
  })
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: texture, transparent: true, depthWrite: false }))
  const [scaleX, scaleY] = scale
  sprite.scale.set(scaleX ?? 1.35, scaleY ?? 0.34, 1)
  return sprite
}

function buildChart3d(node: Node3D): BuiltContent {
  const kind = node.chart3d?.kind ?? 'bar'
  const values = node.chart3d?.values ?? [42, 78, 56, 92, 64, 85]
  const labels = node.chart3d?.labels ?? values.map((_, i) => `${i + 1}#`)
  const color = node.chart3d?.color ?? '#38bdf8'
  const group = new THREE.Group()
  const maxValue = Math.max(1, ...values)
  const gap = 1.15
  const startX = -((values.length - 1) * gap) / 2
  const palette = [color, '#34d399', '#f59e0b', '#a78bfa', '#22d3ee', '#fb7185']

  const base = new THREE.Mesh(
    new THREE.BoxGeometry(values.length * gap + 1.2, 0.1, 2.2),
    solidMaterial('#0f172a', { roughness: 0.6, metalness: 0.4 }),
  )
  base.position.y = 0.05
  base.receiveShadow = node.receiveShadow
  group.add(base)

  values.forEach((value, index) => {
    const height = (value / maxValue) * 4.2 + 0.3
    const x = startX + index * gap
    const itemColor = palette[index % palette.length]!
    const mesh =
      kind === 'bubble'
        ? new THREE.Mesh(
            new THREE.SphereGeometry(0.25 + (value / maxValue) * 0.35, 20, 20),
            new THREE.MeshStandardMaterial({
              color: itemColor,
              emissive: itemColor,
              emissiveIntensity: 0.7,
              transparent: true,
              opacity: 0.88,
              roughness: 0.2,
              metalness: 0.4,
            }),
          )
        : new THREE.Mesh(
            new THREE.BoxGeometry(0.68, height, 0.68),
            new THREE.MeshStandardMaterial({
              color: itemColor,
              emissive: itemColor,
              emissiveIntensity: 0.45,
              roughness: 0.25,
              metalness: 0.5,
            }),
          )
    mesh.position.set(x, kind === 'bubble' ? height : 0.1 + height / 2, 0)
    mesh.castShadow = node.castShadow
    group.add(mesh)
    const label = makeLabelSprite(`${labels[index] ?? `#${index + 1}`}: ${value}`, itemColor)
    label.position.set(x, kind === 'bubble' ? height + 0.7 : height + 0.55, 0)
    group.add(label)
  })
  return { object: group }
}

function buildWebview3d(node: Node3D): BuiltContent {
  const width = (node.webview?.width ?? 480) / 120
  const height = (node.webview?.height ?? 300) / 120
  const url = node.webview?.url
  const { texture } = createCanvasTexture(768, 480, (ctx) => {
    ctx.fillStyle = '#020617'
    ctx.fillRect(0, 0, 768, 480)
    ctx.strokeStyle = '#0ea5e9'
    ctx.lineWidth = 4
    ctx.strokeRect(4, 4, 760, 472)
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(16, 16, 736, 64)
    ctx.fillStyle = '#38bdf8'
    ctx.font = "bold 30px 'Microsoft YaHei', sans-serif"
    ctx.textBaseline = 'middle'
    ctx.fillText('WebView3D · 空间内嵌大屏', 34, 49, 520)
    ctx.fillStyle = '#34d399'
    ctx.font = 'bold 20px monospace'
    ctx.fillText('ONLINE', 668, 48)
    const cards: Array<[string, string, string]> = [
      ['总功率', '428 kW', '#38bdf8'],
      ['PUE', '1.24', '#34d399'],
      ['告警', '0', '#f59e0b'],
      ['在线设备', '96', '#a78bfa'],
    ]
    cards.forEach(([label, value, accent], index) => {
      const x = 24 + index * 184
      roundRectPath(ctx, x, 104, 168, 128, 16)
      ctx.fillStyle = '#0f172a'
      ctx.fill()
      ctx.strokeStyle = accent
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fillStyle = '#94a3b8'
      ctx.font = "22px 'Microsoft YaHei', sans-serif"
      ctx.fillText(label, x + 18, 140)
      ctx.fillStyle = accent
      ctx.font = 'bold 38px monospace'
      ctx.fillText(value, x + 18, 196, 140)
    })
    ctx.fillStyle = '#0f172a'
    roundRectPath(ctx, 24, 252, 720, 190, 16)
    ctx.fill()
    ctx.strokeStyle = '#334155'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.strokeStyle = '#38bdf8'
    ctx.lineWidth = 4
    ctx.beginPath()
    for (let x = 44; x <= 724; x += 12) {
      const y = 360 + Math.sin(x * 0.03) * 38 + Math.sin(x * 0.011) * 20
      if (x === 44) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    ctx.fillStyle = '#64748b'
    ctx.font = '20px monospace'
    ctx.fillText(url ? `SRC: ${url}` : '可在属性面板填入网页 URL 嵌入 3D 空间', 44, 424, 680)
  })
  const group = new THREE.Group()
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.16, height + 0.16, 0.14),
    solidMaterial('#1e293b', { metalness: 0.7, roughness: 0.3 }),
  )
  frame.position.z = -0.07
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture }))
  panel.position.z = 0.012
  group.add(frame, panel)
  return { object: group }
}

function buildVideoWall(node: Node3D): BuiltContent {
  const color = node.material?.color ?? '#38bdf8'
  const { texture } = createCanvasTexture(512, 288, (ctx) => {
    ctx.fillStyle = '#020617'
    ctx.fillRect(0, 0, 512, 288)
    const labels = ['CAM-01 大门道闸', 'CAM-02 机房通道', 'CAM-03 冷站主机', 'CAM-04 屋顶光伏']
    const accents = ['#38bdf8', '#34d399', '#f59e0b', '#a78bfa']
    for (let i = 0; i < 4; i += 1) {
      const x = (i % 2) * 252 + 8
      const y = Math.floor(i / 2) * 140 + 8
      ctx.fillStyle = '#0f172a'
      ctx.fillRect(x, y, 244, 132)
      ctx.strokeStyle = accents[i]!
      ctx.lineWidth = 2
      ctx.strokeRect(x, y, 244, 132)
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.arc(x + 16, y + 18, 4, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e2e8f0'
      ctx.font = 'bold 14px sans-serif'
      ctx.fillText(labels[i]!, x + 28, y + 23)
      ctx.fillStyle = '#64748b'
      ctx.font = '12px monospace'
      ctx.fillText('1080P · 30FPS · LIVE', x + 16, y + 112)
    }
  })
  const group = new THREE.Group()
  // Preserve the original group offset so the housing, panel and stand keep their relative layout.
  group.position.y = 1.8
  group.add(
    new THREE.Mesh(new THREE.BoxGeometry(6.4, 3.6, 0.22), solidMaterial('#1e293b', { metalness: 0.75, roughness: 0.3 })),
  )
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 3.35), new THREE.MeshBasicMaterial({ map: texture }))
  panel.position.set(0, 1.8, 0.12)
  const stand = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.16, 0.8), solidMaterial(color, { metalness: 0.6, roughness: 0.3 }))
  stand.position.y = 0.08
  group.add(panel, stand)
  return { object: group }
}

export { buildChart3d, buildHeatmap3d, buildVideoWall, buildWebview3d }
