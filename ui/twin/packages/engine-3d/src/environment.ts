import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'

import { createCanvasTexture, hashString, seededRandom } from './utils'

import type { Environment3DSpec } from '@twin-studio/schema'

type EnvPreset = Environment3DSpec['envPreset']

const PRESET_STOPS: Record<EnvPreset, [string, string, string, string]> = {
  city: ['#0b1220', '#1d4ed8', '#7dd3fc', '#f8fafc'],
  sunset: ['#1c0a2e', '#c2410c', '#fdba74', '#fef3c7'],
  warehouse: ['#111827', '#334155', '#94a3b8', '#e2e8f0'],
  studio: ['#1f2937', '#64748b', '#e2e8f0', '#ffffff'],
  night: ['#020617', '#0f172a', '#1e3a8a', '#93c5fd'],
  none: ['#0b1220', '#0b1220', '#0b1220', '#0b1220'],
}

const SKY_STOPS: Record<EnvPreset, [string, string, string]> = {
  city: ['#0ea5e9', '#bae6fd', '#e0f2fe'],
  sunset: ['#f97316', '#f43f5e', '#312e81'],
  warehouse: ['#475569', '#94a3b8', '#cbd5e1'],
  studio: ['#334155', '#64748b', '#94a3b8'],
  night: ['#020617', '#0f172a', '#1e293b'],
  none: ['#0b1220', '#0b1220', '#0b1220'],
}

function makeEquirectEnvironment(preset: EnvPreset): THREE.Texture | null {
  if (preset === 'none') return null
  const [bottom, horizon, zenith, sun] = PRESET_STOPS[preset]
  const { texture } = createCanvasTexture(512, 256, (c) => {
    const gradient = c.createLinearGradient(0, 0, 0, 256)
    gradient.addColorStop(0, zenith)
    gradient.addColorStop(0.48, horizon)
    gradient.addColorStop(1, bottom)
    c.fillStyle = gradient
    c.fillRect(0, 0, 512, 256)
    if (preset === 'city') {
      c.fillStyle = '#0f172a'
      for (let x = 0; x < 512; x += 18) {
        const h = 18 + ((x * 37) % 42)
        c.fillRect(x, 128 - h, 14, h)
        c.fillStyle = 'rgba(250, 204, 21, 0.55)'
        c.fillRect(x + 4, 128 - h + 8, 3, 3)
        c.fillStyle = '#0f172a'
      }
    } else if (preset === 'warehouse') {
      c.fillStyle = 'rgba(15, 23, 42, 0.65)'
      c.fillRect(0, 104, 512, 28)
      c.fillStyle = 'rgba(226, 232, 240, 0.55)'
      for (let x = 24; x < 512; x += 96) c.fillRect(x, 20, 54, 8)
    } else if (preset === 'studio') {
      c.fillStyle = 'rgba(255, 255, 255, 0.9)'
      c.fillRect(70, 36, 110, 70)
      c.fillRect(320, 48, 130, 64)
    } else if (preset === 'night') {
      const rand = seededRandom(hashString('night-env'))
      c.fillStyle = 'rgba(255, 255, 255, 0.85)'
      for (let i = 0; i < 160; i += 1) {
        c.fillRect(rand() * 512, rand() * 110, 1.6, 1.6)
      }
    }
    const sunGradient = c.createRadialGradient(390, 56, 2, 390, 56, preset === 'night' ? 26 : 64)
    sunGradient.addColorStop(0, sun)
    sunGradient.addColorStop(1, 'rgba(255, 255, 255, 0)')
    c.fillStyle = sunGradient
    c.fillRect(250, 0, 262, 160)
  })
  texture.mapping = THREE.EquirectangularReflectionMapping
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

function makeSkyDome(preset: EnvPreset): THREE.Mesh {
  const [top, mid, bottom] = SKY_STOPS[preset]
  const { texture } = createCanvasTexture(64, 512, (ctx) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, 512)
    gradient.addColorStop(0, top)
    gradient.addColorStop(0.52, mid)
    gradient.addColorStop(1, bottom)
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 64, 512)
  })
  const material = new THREE.MeshBasicMaterial({ map: texture, side: THREE.BackSide, depthWrite: false, fog: false })
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 20), material)
  mesh.name = 'sky-dome'
  mesh.renderOrder = -10
  return mesh
}

interface WeatherSystem {
  points: THREE.Points
  positions: Float32Array
  count: number
  kind: 'rain' | 'snow'
  seeds: Float32Array
}

function makeWeather(kind: 'rain' | 'snow'): WeatherSystem {
  const count = kind === 'rain' ? 1400 : 900
  const positions = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  const rand = seededRandom(hashString(`weather-${kind}`))
  for (let i = 0; i < count; i += 1) {
    positions[i * 3] = (rand() - 0.5) * 46
    positions[i * 3 + 1] = rand() * 30
    positions[i * 3 + 2] = (rand() - 0.5) * 46
    seeds[i] = rand() * Math.PI * 2
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const material = new THREE.PointsMaterial({
    color: kind === 'rain' ? '#93c5fd' : '#f8fafc',
    size: kind === 'rain' ? 0.07 : 0.2,
    transparent: true,
    opacity: kind === 'rain' ? 0.55 : 0.82,
    depthWrite: false,
    sizeAttenuation: true,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  return { points, positions, count, kind, seeds }
}

export class SceneEnvironment {
  private readonly root = new THREE.Group()
  private readonly scene: THREE.Scene

  private grid: THREE.GridHelper | null = null
  private sky: THREE.Mesh | null = null
  private reflector: Reflector | null = null
  private weather: WeatherSystem | null = null
  private envTexture: THREE.Texture | null = null
  private envPreset: EnvPreset | null = null
  private lastSignature = ''
  private floorSize = 40

  constructor(scene: THREE.Scene, _renderer: THREE.WebGLRenderer) {
    this.scene = scene
    this.root.name = 'twin-environment'
    scene.add(this.root)
  }

  sync(spec: Environment3DSpec): void {
    const signature = JSON.stringify(spec)
    if (signature === this.lastSignature) return
    this.lastSignature = signature
    this.scene.background = new THREE.Color(spec.backgroundColor)
    if (spec.fogEnabled) {
      this.scene.fog = new THREE.Fog(spec.fogColor, spec.fogNear, spec.fogFar)
    } else {
      this.scene.fog = null
    }

    // Grid
    if (this.grid) {
      this.root.remove(this.grid)
      this.grid.geometry.dispose()
      const material = this.grid.material
      if (Array.isArray(material)) material.forEach((m) => m.dispose())
      else material.dispose()
      this.grid = null
    }
    if (spec.showGrid) {
      const size = Math.max(4, spec.gridSize)
      const divisions = Math.max(4, Math.min(120, Math.round(size / 1.25)))
      const grid = new THREE.GridHelper(size, divisions, '#38bdf8', '#334155')
      const material = grid.material
      if (Array.isArray(material)) material.forEach((m) => ((m as THREE.Material).transparent = true))
      else material.transparent = true
      const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material]
      gridMaterials.forEach((m) => {
        m.opacity = 0.35
        m.depthWrite = false
      })
      grid.position.y = 0.001
      grid.renderOrder = -1
      this.root.add(grid)
      this.grid = grid
    }

    // Sky dome
    if (this.sky) {
      this.root.remove(this.sky)
      this.sky.geometry.dispose()
      const material = this.sky.material as THREE.MeshBasicMaterial
      material.map?.dispose()
      material.dispose()
      this.sky = null
    }
    if (spec.skyEnabled) {
      this.sky = makeSkyDome(spec.envPreset)
      this.root.add(this.sky)
    }

    // Environment map
    if (this.envPreset !== spec.envPreset) {
      this.envTexture?.dispose()
      this.envTexture = makeEquirectEnvironment(spec.envPreset)
      this.scene.environment = this.envTexture
      this.envPreset = spec.envPreset
    }
    if (this.scene.environment !== this.envTexture) this.scene.environment = this.envTexture
    this.scene.environmentIntensity = 0.75

    // Reflective floor
    const wantReflector = Boolean(spec.reflectorFloor)
    if (wantReflector && (!this.reflector || this.floorSize !== spec.gridSize)) {
      if (this.reflector) {
        this.root.remove(this.reflector)
        this.reflector.dispose()
        this.reflector = null
      }
      const size = Math.max(8, spec.gridSize)
      this.floorSize = size
      this.reflector = new Reflector(new THREE.PlaneGeometry(size, size), {
        clipBias: 0.003,
        textureWidth: 1024,
        textureHeight: 1024,
        color: 0x1e293b,
      })
      this.reflector.rotation.x = -Math.PI / 2
      this.reflector.position.y = -0.015
      this.root.add(this.reflector)
    } else if (!wantReflector && this.reflector) {
      this.root.remove(this.reflector)
      this.reflector.dispose()
      this.reflector = null
    }

    // Weather
    const wantWeather = spec.weather === 'rain' || spec.weather === 'snow' ? spec.weather : null
    const currentKind = this.weather?.kind ?? null
    if (wantWeather !== currentKind) {
      if (this.weather) {
        this.root.remove(this.weather.points)
        this.weather.points.geometry.dispose()
        ;(this.weather.points.material as THREE.Material).dispose()
        this.weather = null
      }
      if (wantWeather) {
        this.weather = makeWeather(wantWeather)
        this.root.add(this.weather.points)
      }
    }
  }

  /** Syncs the key directional light with the weather / preset mood. */
  getSunConfig(preset: EnvPreset, weather: Environment3DSpec['weather']): { color: string; intensity: number } {
    if (weather !== 'sunny') return { color: '#cbd5e1', intensity: 0.45 }
    switch (preset) {
      case 'sunset':
        return { color: '#fdba74', intensity: 0.85 }
      case 'night':
        return { color: '#93c5fd', intensity: 0.3 }
      case 'studio':
        return { color: '#ffffff', intensity: 0.8 }
      case 'warehouse':
        return { color: '#e2e8f0', intensity: 0.75 }
      case 'none':
        return { color: '#ffffff', intensity: 0.7 }
      default:
        return { color: '#fff7ed', intensity: 0.9 }
    }
  }

  update(elapsed: number, delta: number): void {
    if (!this.weather) return
    const { positions, count, kind, seeds } = this.weather
    const dt = Math.min(delta, 0.06)
    if (kind === 'rain') {
      for (let i = 0; i < count; i += 1) {
        let y = (positions[i * 3 + 1] ?? 0) - dt * 22
        if (y < 0) {
          y = 30
          positions[i * 3] = (Math.random() - 0.5) * 46
          positions[i * 3 + 2] = (Math.random() - 0.5) * 46
        }
        positions[i * 3 + 1] = y
      }
    } else {
      for (let i = 0; i < count; i += 1) {
        let y = (positions[i * 3 + 1] ?? 0) - dt * 2.2
        if (y < 0) {
          y = 30
          positions[i * 3] = (Math.random() - 0.5) * 46
          positions[i * 3 + 2] = (Math.random() - 0.5) * 46
        }
        positions[i * 3 + 1] = y
        const seed = seeds[i] ?? 0
        positions[i * 3] = (positions[i * 3] ?? 0) + Math.sin(elapsed * 0.9 + seed) * dt * 0.6
      }
    }
    const attribute = this.weather.points.geometry.attributes.position as THREE.BufferAttribute
    attribute.needsUpdate = true
  }

  dispose(): void {
    this.scene.remove(this.root)
    if (this.grid) {
      this.grid.geometry.dispose()
      const material = this.grid.material
      if (Array.isArray(material)) material.forEach((m) => m.dispose())
      else material.dispose()
    }
    if (this.sky) {
      this.sky.geometry.dispose()
      const material = this.sky.material as THREE.MeshBasicMaterial
      material.map?.dispose()
      material.dispose()
    }
    if (this.reflector) {
      this.reflector.dispose()
    }
    if (this.weather) {
      this.weather.points.geometry.dispose()
      ;(this.weather.points.material as THREE.Material).dispose()
    }
    this.envTexture?.dispose()
  }
}
