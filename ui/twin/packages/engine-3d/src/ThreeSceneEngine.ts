import * as THREE from 'three'
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js'

import { SceneEnvironment } from './environment'
import { CameraController } from './engine/camera'
import { captureViewport, exportSceneGlb, queryCameraPose } from './engine/exporters'
import { InteractionController } from './engine/interaction'
import { NodeManager } from './engine/nodes'
import { Overlays } from './engine/overlays'
import { PathEditController } from './engine/path-edit'
import { PlacementController } from './engine/placement'
import { PostProcessing } from './engine/postprocessing'
import { transformsEqual } from './engine/records'
import { roundVec3 } from './utils'

import type { Transform3D } from '@twin-studio/schema'
import type { DragOverride } from './engine/records'
import type {
  PerfStats3D,
  TransformSpace,
  TransformToolMode,
  Viewport3DCaptureFn,
  Viewport3DProps,
} from './types'

/** Imperative Three.js scene engine hosting the 3D editor viewport. */
export class ThreeSceneEngine {
  private readonly container: HTMLElement
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene: THREE.Scene
  private readonly environment: SceneEnvironment
  private readonly post: PostProcessing
  private readonly cameraController: CameraController
  private readonly nodes: NodeManager
  private readonly overlays: Overlays
  private readonly placement: PlacementController
  private readonly pathEdit: PathEditController
  private readonly transformControls: TransformControls
  private readonly interaction: InteractionController
  private readonly hemiLight: THREE.HemisphereLight
  private readonly sunLight: THREE.DirectionalLight

  private props: Viewport3DProps
  private width = 1
  private height = 1
  private rafId = 0
  private lastTime = 0
  private elapsed = 0
  private playTime = 0
  private frames = 0
  private lastDrawCalls = 0
  private lastTriangles = 0
  private lastStatsTime = 0
  private lastEnvSig = ''
  private dragOverride: DragOverride | null = null
  private resizeObserver: ResizeObserver | null = null
  private disposed = false

  constructor(container: HTMLElement, props: Viewport3DProps) {
    this.container = container
    this.props = props

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    this.renderer.localClippingEnabled = true
    this.renderer.info.autoReset = false
    this.renderer.outputColorSpace = THREE.SRGBColorSpace
    const domElement = this.renderer.domElement
    domElement.style.width = '100%'
    domElement.style.height = '100%'
    domElement.style.display = 'block'
    domElement.style.outline = 'none'
    domElement.style.touchAction = 'none'
    container.appendChild(domElement)

    this.scene = new THREE.Scene()
    this.scene.name = 'twin-scene'

    this.hemiLight = new THREE.HemisphereLight('#bae6fd', '#1e293b', 0.3)
    this.sunLight = new THREE.DirectionalLight('#fff7ed', 2.1)
    this.sunLight.position.set(24, 36, 18)
    this.sunLight.target.position.set(0, 1, 0)
    this.sunLight.castShadow = true
    this.sunLight.shadow.mapSize.set(2048, 2048)
    this.sunLight.shadow.camera.left = -35
    this.sunLight.shadow.camera.right = 35
    this.sunLight.shadow.camera.top = 35
    this.sunLight.shadow.camera.bottom = -35
    this.sunLight.shadow.camera.near = 0.5
    this.sunLight.shadow.camera.far = 160
    this.sunLight.shadow.bias = -0.0004
    this.sunLight.shadow.normalBias = 0.02
    this.scene.add(this.hemiLight, this.sunLight, this.sunLight.target)

    this.post = new PostProcessing(this.renderer)
    this.cameraController = new CameraController(domElement, props.camera, {
      firstPerson: Boolean(props.firstPerson),
      onCameraSwitch: (next) => {
        this.transformControls.camera = next
        this.post.reset()
        this.post.ensure(this.scene, next, this.props.environment, this.width, this.height)
      },
    })
    this.nodes = new NodeManager(this.scene, () => this.cameraController.camera)
    this.overlays = new Overlays(this.scene)
    this.environment = new SceneEnvironment(this.scene, this.renderer)

    this.transformControls = new TransformControls(this.cameraController.camera, domElement)
    this.transformControls.setSize(0.9)
    this.transformControls.addEventListener('dragging-changed', this.handleDraggingChanged)
    this.transformControls.addEventListener('objectChange', this.handleTransformObjectChange)
    this.scene.add(this.transformControls.getHelper())

    this.interaction = new InteractionController({
      domElement,
      nodeRoot: this.nodes.root,
      getProps: () => this.props,
      getCamera: () => this.cameraController.camera,
      getRecords: () => this.nodes.records,
      camera: this.cameraController,
      isTransformDragging: () => this.transformControls.dragging,
      isPlacementActive: () => this.placement.isActive(),
    })
    this.placement = new PlacementController({
      domElement,
      scene: this.scene,
      nodeRoot: this.nodes.root,
      getProps: () => this.props,
      getCamera: () => this.cameraController.camera,
      getClippingPlanes: () => this.nodes.clippingPlanes,
    })
    this.pathEdit = new PathEditController({
      container,
      domElement,
      scene: this.scene,
      getProps: () => this.props,
      getCamera: () => this.cameraController.camera,
      getRecords: () => this.nodes.records,
      setOrbitEnabled: (enabled) => this.cameraController.setOrbitEnabled(enabled),
    })

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize())
      this.resizeObserver.observe(container)
    }

    this.registerReadyCallbacks(props)
    this.handleResize()
    this.applyEnvironment(props, true)
    this.applyCamera(props, true)
    this.nodes.sync(props)
    this.placement.sync(props)
    this.pathEdit.sync(props)
    this.updateOverlays()
    this.updateTransformControls()

    this.lastTime = performance.now()
    this.lastStatsTime = this.lastTime
    this.rafId = requestAnimationFrame((time) => this.animate(time))
  }

  private registerReadyCallbacks(props: Viewport3DProps): void {
    props.onCaptureReady?.(this.captureImage)
    props.onCameraQueryReady?.(this.queryCamera)
    props.onExportGlbReady?.(this.exportGlb)
  }

  private readonly captureImage: Viewport3DCaptureFn = (options) =>
    captureViewport(options, {
      renderer: this.renderer,
      camera: this.cameraController.camera,
      width: this.width,
      height: this.height,
      syncComposerSize: (width, height, ratio) => this.post.setSize(width, height, ratio),
      renderMainFrame: () => this.renderMainFrame(),
    })

  private readonly queryCamera = (): { position: [number, number, number]; target: [number, number, number] } =>
    queryCameraPose(this.cameraController.camera)

  private readonly exportGlb = (): Promise<Blob> => exportSceneGlb(this.nodes.root)

  setProps(next: Viewport3DProps): void {
    if (this.disposed) return
    const prev = this.props
    this.props = next
    if (this.dragOverride) {
      const overrideId = this.dragOverride.id
      const found = next.nodes.find((n) => n.id === overrideId)
      const override = this.dragOverride
      if (!found || transformsEqual(found.transform, override.transform)) {
        this.dragOverride = null
      }
    }

    if (
      prev.onCaptureReady !== next.onCaptureReady ||
      prev.onCameraQueryReady !== next.onCameraQueryReady ||
      prev.onExportGlbReady !== next.onExportGlbReady
    ) {
      this.registerReadyCallbacks(next)
    }
    if (!prev.animationPlaying && next.animationPlaying) {
      this.playTime = next.animationTime ?? this.playTime
    }
    this.cameraController.setFirstPersonState(Boolean(prev.firstPerson), Boolean(next.firstPerson))

    this.applyEnvironment(next, false)
    this.applyCamera(next, false)
    this.nodes.sync(next)
    this.placement.sync(next)
    this.pathEdit.sync(next)
    this.updateOverlays()
    this.updateTransformControls()
  }

  private applyEnvironment(props: Viewport3DProps, force: boolean): void {
    const env = props.environment
    const sig = JSON.stringify(env)
    if (!force && sig === this.lastEnvSig) return
    this.lastEnvSig = sig

    this.environment.sync(env)
    const gl = this.renderer
    gl.toneMapping =
      env.toneMapping === 'reinhard'
        ? THREE.ReinhardToneMapping
        : env.toneMapping === 'neutral'
          ? THREE.NeutralToneMapping
          : THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = env.exposure
    gl.shadowMap.enabled = true

    const sun = this.environment.getSunConfig(env.envPreset, env.weather)
    this.sunLight.color.set(sun.color)
    this.sunLight.intensity = sun.intensity
    this.hemiLight.intensity = env.weather === 'sunny' ? 0.3 : 0.22

    this.post.ensure(this.scene, this.cameraController.camera, env, this.width, this.height)
  }

  private applyCamera(props: Viewport3DProps, force: boolean): void {
    this.cameraController.applyCamera(props.camera, props.activeBookmark ?? null, force)
  }

  private handleResize(): void {
    if (this.disposed) return
    const width = Math.max(1, this.container.clientWidth)
    const height = Math.max(1, this.container.clientHeight)
    this.width = width
    this.height = height
    const ratio = Math.min(window.devicePixelRatio || 1, 2)
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(width, height, false)
    this.cameraController.resize(width, height)
    this.post.setSize(width, height, ratio)
  }

  private readonly handleDraggingChanged = (event: { value: unknown }): void => {
    const dragging = Boolean(event.value)
    this.cameraController.setOrbitEnabled(
      !dragging && !this.props.roamActive && !this.props.firstPerson && !this.placement.isActive(),
    )
    if (dragging) this.cameraController.cancelTween()
  }

  private readonly handleTransformObjectChange = (): void => {
    const id = this.props.selectedId
    if (!id) return
    const record = this.nodes.records.get(id)
    if (!record) return
    const transform: Transform3D = {
      position: roundVec3(record.wrapper.position),
      rotation: [
        Number(record.wrapper.rotation.x.toFixed(4)),
        Number(record.wrapper.rotation.y.toFixed(4)),
        Number(record.wrapper.rotation.z.toFixed(4)),
      ],
      scale: roundVec3(record.wrapper.scale),
    }
    this.dragOverride = { id, transform }
    this.props.onTransformChange(id, transform)
  }

  private updateTransformControls(): void {
    const tc = this.transformControls
    const edit = this.props.mode === 'edit' && !this.props.roamActive && !this.props.firstPerson
    const id = this.props.selectedId
    const record = id ? this.nodes.records.get(id) : undefined
    const helper = tc.getHelper()
    const attachable = Boolean(edit && !this.placement.isActive() && record && !record.node.locked && record.node.visible)
    if (attachable && record) {
      if (tc.object !== record.wrapper) tc.attach(record.wrapper)
      tc.enabled = true
      helper.visible = true
      tc.setMode(this.props.transformMode as TransformToolMode)
      tc.setSpace(this.props.transformSpace as TransformSpace)
      const snap = this.props.snapEnabled
      tc.setTranslationSnap(snap ? 0.5 : null)
      tc.setRotationSnap(snap ? THREE.MathUtils.degToRad(15) : null)
      tc.setScaleSnap(snap ? 0.1 : null)
    } else {
      if (tc.object) tc.detach()
      tc.enabled = false
      helper.visible = false
    }
  }

  private updateOverlays(): void {
    const roamPathChanged = this.overlays.update(this.props)
    this.cameraController.updateRoamPath(this.props.roamPath ?? [], Boolean(this.props.roamActive), roamPathChanged)
    this.cameraController.setOrbitEnabled(
      !this.props.roamActive &&
        !this.props.firstPerson &&
        !this.transformControls.dragging &&
        !this.placement.isActive() &&
        !this.pathEdit.isDragging(),
    )
  }

  private resolvePlayTime(): number {
    if (this.props.animationPlaying) {
      if (this.playTime <= 0) this.playTime = this.props.animationTime ?? 0
      return this.playTime
    }
    return this.props.animationTime ?? 0
  }

  private animate(time: number): void {
    if (this.disposed) return
    this.rafId = requestAnimationFrame((next) => this.animate(next))
    const delta = Math.min(0.1, Math.max(0, (time - this.lastTime) / 1000))
    this.lastTime = time
    this.elapsed += delta

    if (this.props.animationPlaying) this.playTime += delta

    this.cameraController.updateMotion(delta, Boolean(this.props.roamActive), Boolean(this.props.firstPerson))
    this.nodes.updateWrapperTransforms(
      this.props,
      this.transformControls.dragging,
      this.dragOverride,
      this.resolvePlayTime(),
    )
    this.scene.updateMatrixWorld(true)
    this.nodes.updateClipPlanes()
    this.nodes.updateContentAnimations(this.elapsed, delta)
    this.environment.update(this.elapsed, delta)
    this.cameraController.updateOrbit()
    this.overlays.updateSelection(this.props, this.nodes.records)

    this.renderer.info.reset()
    this.renderMainFrame()
    this.lastDrawCalls = this.renderer.info.render.calls
    this.lastTriangles = this.renderer.info.render.triangles

    this.cameraController.renderViewHelper(this.renderer, delta)
    this.reportPerf(time)
  }

  private renderMainFrame(): void {
    this.post.render(
      this.scene,
      this.cameraController.camera,
      this.props.environment,
      this.width,
      this.height,
    )
  }

  private reportPerf(time: number): void {
    this.frames += 1
    const elapsed = time - this.lastStatsTime
    if (elapsed < 600) return
    const fps = Math.round((this.frames * 1000) / elapsed)
    this.frames = 0
    this.lastStatsTime = time
    const stats: PerfStats3D = {
      fps,
      drawCalls: this.lastDrawCalls,
      triangles: this.lastTriangles,
    }
    this.props.onPerfStats?.(stats)
  }

  dispose(): void {
    if (this.disposed) return
    this.disposed = true
    cancelAnimationFrame(this.rafId)
    this.resizeObserver?.disconnect()

    this.interaction.dispose()
    this.placement.dispose()
    this.pathEdit.dispose()
    this.cameraController.dispose()
    this.transformControls.removeEventListener('dragging-changed', this.handleDraggingChanged)
    this.transformControls.removeEventListener('objectChange', this.handleTransformObjectChange)
    this.transformControls.detach()
    this.transformControls.dispose()
    this.post.dispose()
    this.nodes.dispose()
    this.environment.dispose()
    this.overlays.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
