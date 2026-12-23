import * as THREE from 'three'

import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'

import type { Environment3DSpec } from '@twin-studio/schema'

type SceneCamera = THREE.PerspectiveCamera | THREE.OrthographicCamera

const VIGNETTE_SHADER = {
  uniforms: {
    tDiffuse: { value: null as THREE.Texture | null },
    offset: { value: 1.0 },
    darkness: { value: 1.1 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 offset;
    uniform float darkness;
    uniform sampler2D tDiffuse;
    varying vec2 vUv;
    void main() {
      vec4 texel = texture2D(tDiffuse, vUv);
      vec2 uv = (vUv - vec2(0.5)) * vec2(offset.x, offset.y);
      float vig = max(0.0, 1.0 - dot(uv, uv) * darkness);
      gl_FragColor = vec4(texel.rgb * mix(0.35, 1.0, vig), texel.a);
    }
  `,
}

/** Owns the post-processing pass chain (DOF, bloom, vignette) and rebuilds it from the environment spec. */
export class PostProcessing {
  private composer: EffectComposer | null = null
  private signature = ''

  constructor(private readonly renderer: THREE.WebGLRenderer) {}

  reset(): void {
    this.signature = ''
  }

  ensure(scene: THREE.Scene, camera: SceneCamera, env: Environment3DSpec, width: number, height: number): void {
    const signature = JSON.stringify([
      camera instanceof THREE.OrthographicCamera ? 'ortho' : 'persp',
      env.bloomEnabled,
      env.bloomThreshold,
      env.bloomIntensity,
      env.bloomRadius,
      env.dofEnabled ?? false,
      env.vignetteEnabled ?? false,
    ])
    if (signature === this.signature && this.composer) return
    this.signature = signature
    this.composer?.dispose()
    const composer = new EffectComposer(this.renderer)
    composer.addPass(new RenderPass(scene, camera))
    if (env.dofEnabled) {
      composer.addPass(new BokehPass(scene, camera, { focus: 14, aperture: 0.00015, maxblur: 0.012 }))
    }
    if (env.bloomEnabled) {
      composer.addPass(
        new UnrealBloomPass(new THREE.Vector2(width, height), env.bloomIntensity, env.bloomRadius, env.bloomThreshold),
      )
    }
    if (env.vignetteEnabled) composer.addPass(new ShaderPass(VIGNETTE_SHADER))
    composer.addPass(new OutputPass())
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    composer.setSize(width, height)
    this.composer = composer
  }

  setSize(width: number, height: number, ratio: number): void {
    if (!this.composer) return
    this.composer.setPixelRatio(ratio)
    this.composer.setSize(width, height)
  }

  render(scene: THREE.Scene, camera: SceneCamera, env: Environment3DSpec, width: number, height: number): void {
    this.ensure(scene, camera, env, width, height)
    if (this.composer) {
      this.composer.render()
    } else {
      this.renderer.render(scene, camera)
    }
  }

  dispose(): void {
    this.composer?.dispose()
  }
}
