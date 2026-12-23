import * as THREE from 'three'

export interface BuildContext {
  mode: 'edit' | 'preview'
  clippingPlanes: THREE.Plane[]
  shadowMapSize: number
  getCamera?: () => THREE.Camera
}

export interface BuiltContent {
  object: THREE.Object3D
  update?: (elapsed: number, delta: number) => void
  dispose?: () => void
}
