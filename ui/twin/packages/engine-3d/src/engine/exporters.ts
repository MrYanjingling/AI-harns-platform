import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

import type { Vec3 } from '@twin-studio/schema'
import type { Viewport3DCaptureOptions } from '../types'

type ActiveCamera = THREE.PerspectiveCamera | THREE.OrthographicCamera

export interface CaptureDeps {
  renderer: THREE.WebGLRenderer
  camera: ActiveCamera
  width: number
  height: number
  syncComposerSize: (width: number, height: number, ratio: number) => void
  renderMainFrame: () => void
}

/** Renders the viewport (optionally resized) and returns a PNG data URL. */
export function captureViewport(options: Viewport3DCaptureOptions | undefined, deps: CaptureDeps): string {
  const { renderer, camera } = deps
  const targetW = Math.max(0, Math.round(Number(options?.width ?? 0)))
  const targetH = Math.max(0, Math.round(Number(options?.height ?? 0)))
  if (targetW <= 0 || targetH <= 0) {
    deps.renderMainFrame()
    return renderer.domElement.toDataURL('image/png')
  }
  const prevSize = new THREE.Vector2()
  renderer.getSize(prevSize)
  const prevRatio = renderer.getPixelRatio()
  const perspective = camera instanceof THREE.PerspectiveCamera ? camera : null
  const prevAspect = perspective?.aspect
  try {
    renderer.setPixelRatio(1)
    renderer.setSize(targetW, targetH, false)
    if (perspective) {
      perspective.aspect = targetW / targetH
      perspective.updateProjectionMatrix()
    }
    deps.syncComposerSize(targetW, targetH, 1)
    deps.renderMainFrame()
    return renderer.domElement.toDataURL('image/png')
  } finally {
    if (perspective && prevAspect !== undefined) {
      perspective.aspect = prevAspect
      perspective.updateProjectionMatrix()
    }
    renderer.setPixelRatio(prevRatio)
    renderer.setSize(prevSize.x, prevSize.y, false)
    deps.syncComposerSize(deps.width, deps.height, prevRatio)
    deps.renderMainFrame()
  }
}

export function queryCameraPose(camera: ActiveCamera): { position: Vec3; target: Vec3 } {
  const dir = new THREE.Vector3()
  camera.getWorldDirection(dir)
  const target = camera.position.clone().addScaledVector(dir, 12)
  const round = (value: number) => Number(value.toFixed(2))
  return {
    position: [round(camera.position.x), round(camera.position.y), round(camera.position.z)],
    target: [round(target.x), round(target.y), round(target.z)],
  }
}

/** Exports the scene node subtree as a binary glTF blob. */
export function exportSceneGlb(root: THREE.Object3D): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    const exporter = new GLTFExporter()
    exporter.parse(
      root,
      (result) => {
        if (result instanceof ArrayBuffer) {
          resolve(new Blob([result], { type: 'model/gltf-binary' }))
        } else {
          resolve(new Blob([JSON.stringify(result)], { type: 'model/gltf+json' }))
        }
      },
      (error) => {
        reject(error instanceof Error ? error : new Error(String(error)))
      },
      { binary: true },
    )
  })
}
