import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { ViewHelper } from 'three/examples/jsm/helpers/ViewHelper.js'

import { easeInOutCubic } from './animations'

import type { Camera3DSpec, CameraBookmark, Vec3 } from '@twin-studio/schema'

type ActiveCamera = THREE.PerspectiveCamera | THREE.OrthographicCamera

interface CameraTween {
  fromPos: THREE.Vector3
  toPos: THREE.Vector3
  fromTarget: THREE.Vector3
  toTarget: THREE.Vector3
  start: number
  duration: number
}

const VIEW_HELPER_FONT = "11px 'Microsoft YaHei', sans-serif"

export interface CameraControllerOptions {
  firstPerson: boolean
  onCameraSwitch?: (camera: ActiveCamera) => void
}

/** Owns both cameras, orbit controls, view gizmo, camera tweens, roam path and first-person movement. */
export class CameraController {
  readonly perspectiveCamera: THREE.PerspectiveCamera
  readonly orthoCamera: THREE.OrthographicCamera
  private activeCamera: ActiveCamera
  private readonly orbit: OrbitControls
  private viewHelper: ViewHelper
  private readonly domElement: HTMLElement
  private readonly onCameraSwitch?: (camera: ActiveCamera) => void

  private width = 1
  private height = 1
  private lastCameraSig = ''
  private lastBookmarkId: string | null = null
  private cameraTween: CameraTween | null = null
  private roamCurve: THREE.CatmullRomCurve3 | null = null
  private roamDistance = 0
  private firstPersonYaw = 0
  private firstPersonPitch = 0
  private firstPersonEnabled: boolean
  private lookDrag: { x: number; y: number } | null = null
  private readonly keys = new Set<string>()

  private readonly onKeyDownBound: (event: KeyboardEvent) => void
  private readonly onKeyUpBound: (event: KeyboardEvent) => void
  private readonly onBlurBound: () => void

  constructor(domElement: HTMLElement, initialSpec: Camera3DSpec, options: CameraControllerOptions) {
    this.domElement = domElement
    this.firstPersonEnabled = options.firstPerson
    this.onCameraSwitch = options.onCameraSwitch

    this.perspectiveCamera = new THREE.PerspectiveCamera(45, 1, 0.1, 2000)
    this.orthoCamera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 2000)
    this.activeCamera = initialSpec.projection === 'orthographic' ? this.orthoCamera : this.perspectiveCamera

    this.orbit = new OrbitControls(this.activeCamera, domElement)
    this.orbit.enableDamping = true
    this.orbit.dampingFactor = 0.08
    this.orbit.screenSpacePanning = true
    this.orbit.minDistance = 0.8
    this.orbit.maxDistance = 500
    this.orbit.maxPolarAngle = Math.PI * 0.495

    this.viewHelper = new ViewHelper(this.activeCamera, domElement)
    this.viewHelper.setLabelStyle(VIEW_HELPER_FONT, '#e2e8f0', 14)

    this.onKeyDownBound = (event) => this.handleKeyDown(event)
    this.onKeyUpBound = (event) => this.handleKeyUp(event)
    this.onBlurBound = () => this.keys.clear()
    window.addEventListener('keydown', this.onKeyDownBound)
    window.addEventListener('keyup', this.onKeyUpBound)
    window.addEventListener('blur', this.onBlurBound)
  }

  get camera(): ActiveCamera {
    return this.activeCamera
  }

  resize(width: number, height: number): void {
    this.width = width
    this.height = height
    this.updateAspect()
  }

  applyCamera(spec: Camera3DSpec, bookmark: CameraBookmark | null, force: boolean): void {
    const sig = JSON.stringify(spec)
    const bookmarkChanged = (bookmark?.id ?? null) !== this.lastBookmarkId
    if (bookmarkChanged) {
      this.lastBookmarkId = bookmark?.id ?? null
      if (bookmark) this.startCameraTween(bookmark.position, bookmark.target)
    }

    const projectionChanged = (spec.projection === 'orthographic' ? this.orthoCamera : this.perspectiveCamera) !== this.activeCamera
    if (force || projectionChanged) {
      this.switchCamera(spec.projection === 'orthographic' ? this.orthoCamera : this.perspectiveCamera)
    }

    if (!force && sig === this.lastCameraSig) return
    this.lastCameraSig = sig

    this.perspectiveCamera.fov = spec.fov
    this.perspectiveCamera.near = spec.near
    this.perspectiveCamera.far = spec.far
    this.orthoCamera.near = spec.near
    this.orthoCamera.far = spec.far

    this.camera.position.fromArray(spec.position)
    this.orbit.target.fromArray(spec.target)
    this.camera.lookAt(this.orbit.target)
    this.cameraTween = null
    this.updateAspect()
    this.orbit.update()
  }

  private switchCamera(next: ActiveCamera): void {
    if (next === this.activeCamera) return
    this.activeCamera = next
    this.orbit.object = next
    this.viewHelper.dispose()
    this.viewHelper = new ViewHelper(next, this.domElement)
    this.viewHelper.setLabelStyle(VIEW_HELPER_FONT, '#e2e8f0', 14)
    this.onCameraSwitch?.(next)
    this.updateAspect()
  }

  private startCameraTween(position: Vec3, target: Vec3): void {
    const toPos = new THREE.Vector3().fromArray(position)
    const toTarget = new THREE.Vector3().fromArray(target)
    this.cameraTween = {
      fromPos: this.camera.position.clone(),
      toPos,
      fromTarget: this.orbit.target.clone(),
      toTarget,
      start: performance.now(),
      duration: 650,
    }
  }

  cancelTween(): void {
    this.cameraTween = null
  }

  private updateAspect(): void {
    const aspect = this.width / Math.max(1, this.height)
    this.perspectiveCamera.aspect = aspect
    this.perspectiveCamera.updateProjectionMatrix()
    const dist = Math.max(4, this.camera.position.distanceTo(this.orbit.target))
    const half = Math.max(2, dist * Math.tan(THREE.MathUtils.degToRad(this.perspectiveCamera.fov / 2)))
    const ortho = this.orthoCamera
    ortho.left = -half * aspect
    ortho.right = half * aspect
    ortho.top = half
    ortho.bottom = -half
    ortho.updateProjectionMatrix()
  }

  setFirstPersonState(prev: boolean, next: boolean): void {
    if (!prev && next) {
      const dir = new THREE.Vector3()
      this.camera.getWorldDirection(dir)
      this.firstPersonYaw = Math.atan2(-dir.x, -dir.z)
      this.firstPersonPitch = Math.asin(Math.max(-1, Math.min(1, dir.y)))
    }
    this.firstPersonEnabled = next
  }

  startLookDrag(x: number, y: number): void {
    this.lookDrag = { x, y }
  }

  updateLookDrag(x: number, y: number): void {
    if (!this.firstPersonEnabled || !this.lookDrag) return
    const dx = x - this.lookDrag.x
    const dy = y - this.lookDrag.y
    this.lookDrag = { x, y }
    this.firstPersonYaw -= dx * 0.004
    this.firstPersonPitch = Math.max(-1.45, Math.min(1.45, this.firstPersonPitch - dy * 0.004))
    const euler = new THREE.Euler(this.firstPersonPitch, this.firstPersonYaw, 0, 'YXZ')
    this.camera.quaternion.setFromEuler(euler)
  }

  endLookDrag(): void {
    this.lookDrag = null
  }

  private handleKeyDown(event: KeyboardEvent): void {
    if (!this.firstPersonEnabled) return
    const target = event.target as HTMLElement | null
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
    this.keys.add(event.key.toLowerCase())
  }

  private handleKeyUp(event: KeyboardEvent): void {
    this.keys.delete(event.key.toLowerCase())
  }

  updateRoamPath(path: Vec3[], roamActive: boolean, pathChanged: boolean): void {
    if (pathChanged) this.roamCurve = null
    if (roamActive && !this.roamCurve && path.length >= 2) {
      this.roamCurve = new THREE.CatmullRomCurve3(
        path.map((p) => new THREE.Vector3(p[0], p[1], p[2])),
        path.length > 2,
      )
      this.roamDistance = 0
    }
    if (!roamActive) this.roamCurve = null
  }

  updateMotion(delta: number, roamActive: boolean, firstPerson: boolean): void {
    const now = performance.now()
    if (this.cameraTween) {
      const tween = this.cameraTween
      const t = Math.min(1, (now - tween.start) / tween.duration)
      const e = easeInOutCubic(t)
      this.camera.position.lerpVectors(tween.fromPos, tween.toPos, e)
      this.orbit.target.lerpVectors(tween.fromTarget, tween.toTarget, e)
      this.camera.lookAt(this.orbit.target)
      if (t >= 1) this.cameraTween = null
    }

    if (roamActive && this.roamCurve) {
      const length = Math.max(1, this.roamCurve.getLength())
      this.roamDistance += delta * Math.max(2, length / 14)
      let t = (this.roamDistance / length) % 1
      if (t < 0) t += 1
      const position = this.roamCurve.getPointAt(t)
      const look = this.roamCurve.getPointAt((t + 0.015) % 1)
      this.camera.position.copy(position)
      this.orbit.target.copy(look)
      this.camera.lookAt(look)
      this.firstPersonYaw = Math.atan2(position.x - look.x, position.z - look.z)
    }

    if (firstPerson) {
      const speed = (this.keys.has('shift') ? 14 : 7) * delta
      const forward = new THREE.Vector3(-Math.sin(this.firstPersonYaw), 0, -Math.cos(this.firstPersonYaw))
      const right = new THREE.Vector3(Math.cos(this.firstPersonYaw), 0, -Math.sin(this.firstPersonYaw))
      const move = new THREE.Vector3()
      if (this.keys.has('w') || this.keys.has('arrowup')) move.add(forward)
      if (this.keys.has('s') || this.keys.has('arrowdown')) move.sub(forward)
      if (this.keys.has('d') || this.keys.has('arrowright')) move.add(right)
      if (this.keys.has('a') || this.keys.has('arrowleft')) move.sub(right)
      if (this.keys.has('e')) move.y += 1
      if (this.keys.has('q')) move.y -= 1
      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(speed)
        this.camera.position.add(move)
      }
      const euler = new THREE.Euler(this.firstPersonPitch, this.firstPersonYaw, 0, 'YXZ')
      this.camera.quaternion.setFromEuler(euler)
    }
  }

  setOrbitEnabled(enabled: boolean): void {
    this.orbit.enabled = enabled
  }

  updateOrbit(): void {
    if (this.orbit.enabled) this.orbit.update()
  }

  handleViewHelperClick(event: PointerEvent): boolean {
    this.viewHelper.center.copy(this.orbit.target)
    return this.viewHelper.handleClick(event)
  }

  renderViewHelper(renderer: THREE.WebGLRenderer, delta: number): void {
    this.viewHelper.center.copy(this.orbit.target)
    if (this.viewHelper.animating) {
      this.viewHelper.update(delta)
      this.camera.lookAt(this.orbit.target)
    }
    const prevAutoClear = renderer.autoClear
    renderer.autoClear = false
    this.viewHelper.render(renderer)
    renderer.autoClear = prevAutoClear
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound)
    window.removeEventListener('keyup', this.onKeyUpBound)
    window.removeEventListener('blur', this.onBlurBound)
    this.orbit.dispose()
    this.viewHelper.dispose()
  }
}
