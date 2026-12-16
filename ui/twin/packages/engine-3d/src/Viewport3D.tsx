import {
  Environment,
  GizmoHelper,
  GizmoViewport,
  Grid,
  Lightformer,
  MeshReflectorMaterial,
  OrbitControls,
  OrthographicCamera,
  PerspectiveCamera,
  Sky,
  TransformControls,
} from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Bloom, DepthOfField, EffectComposer, Vignette } from '@react-three/postprocessing'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'

import { CameraRoamController, MeasureOverlay3D, WeatherSystem } from './Effects3D'
import { SceneNode3D } from './SceneNode3D'

import type {
  Camera3DSpec,
  CameraBookmark,
  Environment3DSpec,
  KeyframeTrack,
  Node3D,
  NodeEventTrigger,
  SceneLayer,
  Transform3D,
  Vec3,
} from '@twin-studio/schema'

export type TransformToolMode = 'translate' | 'rotate' | 'scale'
export type TransformSpace = 'world' | 'local'

export interface PerfStats3D {
  fps: number
  drawCalls: number
  triangles: number
}

export interface Viewport3DProps {
  nodes: Node3D[]
  camera: Camera3DSpec
  environment: Environment3DSpec
  mode: 'edit' | 'preview'
  selectedId: string | null
  selectedIds?: string[]
  layers?: SceneLayer[]
  animations?: KeyframeTrack[]
  animationPlaying?: boolean
  animationTime?: number
  transformMode: TransformToolMode
  transformSpace: TransformSpace
  snapEnabled: boolean
  roamActive?: boolean
  roamPath?: Vec3[]
  activeBookmark?: CameraBookmark | null
  measureActive?: boolean
  measurePoints?: Vec3[]
  onMeasurePoint?: (pt: Vec3) => void
  onSelect: (id: string | null, multi?: boolean) => void
  onTransformChange: (id: string, transform: Transform3D) => void
  onNodeEvent?: (nodeId: string, trigger: NodeEventTrigger) => void
  onCaptureReady?: (capture: () => string) => void
  onCameraQueryReady?: (query: () => { position: Vec3; target: Vec3 }) => void
  onExportGlbReady?: (exportGlb: () => Promise<Blob>) => void
  onPerfStats?: (stats: PerfStats3D) => void
}

function ToneMappingSync({ environment }: { environment: Environment3DSpec }) {
  const { gl } = useThree()
  useEffect(() => {
    gl.localClippingEnabled = true
    gl.toneMapping =
      environment.toneMapping === 'reinhard'
        ? THREE.ReinhardToneMapping
        : environment.toneMapping === 'neutral'
          ? THREE.NeutralToneMapping
          : THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = environment.exposure
  }, [gl, environment.toneMapping, environment.exposure])
  return null
}

function SnapshotBridge({
  onCaptureReady,
  onCameraQueryReady,
  onExportGlbReady,
  onPerfStats,
  exportRootRef,
}: {
  onCaptureReady?: (fn: () => string) => void
  onCameraQueryReady?: (fn: () => { position: Vec3; target: Vec3 }) => void
  onExportGlbReady?: (fn: () => Promise<Blob>) => void
  onPerfStats?: (stats: PerfStats3D) => void
  exportRootRef: React.RefObject<THREE.Group | null>
}) {
  const { gl, scene, camera } = useThree()
  const frameCountRef = useRef(0)
  const lastReportRef = useRef(performance.now())

  useFrame(() => {
    if (!onPerfStats) return
    frameCountRef.current += 1
    const now = performance.now()
    const elapsed = now - lastReportRef.current
    if (elapsed >= 600) {
      const fps = Math.round((frameCountRef.current * 1000) / elapsed)
      frameCountRef.current = 0
      lastReportRef.current = now
      onPerfStats({
        fps,
        drawCalls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
      })
    }
  })

  useEffect(() => {
    if (onCaptureReady) {
      onCaptureReady(() => {
        gl.render(scene, camera)
        return gl.domElement.toDataURL('image/png')
      })
    }
    if (onCameraQueryReady) {
      onCameraQueryReady(() => {
        const dir = new THREE.Vector3()
        camera.getWorldDirection(dir)
        const target = camera.position.clone().addScaledVector(dir, 12)
        return {
          position: [
            Number(camera.position.x.toFixed(2)),
            Number(camera.position.y.toFixed(2)),
            Number(camera.position.z.toFixed(2)),
          ],
          target: [Number(target.x.toFixed(2)), Number(target.y.toFixed(2)), Number(target.z.toFixed(2))],
        }
      })
    }
    if (onExportGlbReady) {
      onExportGlbReady(async () => {
        const root = exportRootRef.current ?? scene
        const exporter = new GLTFExporter()
        const buffer = await new Promise<ArrayBuffer>((resolve, reject) => {
          exporter.parse(
            root,
            (res) => resolve(res as ArrayBuffer),
            (err) => reject(err),
            { binary: true },
          )
        })
        return new Blob([buffer], { type: 'model/gltf-binary' })
      })
    }
  }, [gl, scene, camera, onCaptureReady, onCameraQueryReady, onExportGlbReady, exportRootRef])
  return null
}

function AnimationRunner({
  tracks,
  playing,
  time,
  refs,
}: {
  tracks: KeyframeTrack[]
  playing: boolean
  time: number
  refs: React.RefObject<Map<string, THREE.Object3D>>
}) {
  const clockRef = useRef(0)
  useEffect(() => {
    clockRef.current = time
  }, [time])

  useFrame((_, delta) => {
    if (tracks.length === 0) return
    if (playing) clockRef.current += Math.min(delta, 0.05)
    const t = playing ? clockRef.current : time
    for (const track of tracks) {
      const obj = refs.current?.get(track.nodeId)
      if (!obj) continue
      const progress = track.loop
        ? (t % track.duration) / track.duration
        : Math.min(1, t / track.duration)
      const val = track.from + (track.to - track.from) * progress
      if (track.property === 'rotationY') obj.rotation.y = val
      else if (track.property === 'positionY') obj.position.y = val
      else if (track.property === 'scale') obj.scale.setScalar(Math.max(0.05, val))
    }
  })
  return null
}

function SceneContents({
  nodes,
  camera,
  environment,
  mode,
  selectedId,
  selectedIds = [],
  layers = [],
  animations = [],
  animationPlaying = false,
  animationTime = 0,
  transformMode,
  transformSpace,
  snapEnabled,
  roamActive = false,
  roamPath = [],
  activeBookmark = null,
  measureActive = false,
  measurePoints = [],
  onMeasurePoint,
  onSelect,
  onTransformChange,
  onNodeEvent,
  onCaptureReady,
  onCameraQueryReady,
  onExportGlbReady,
  onPerfStats,
}: Viewport3DProps) {
  const refs = useRef<Map<string, THREE.Object3D>>(new Map())
  const exportRootRef = useRef<THREE.Group | null>(null)
  const [selectedObject, setSelectedObject] = useState<THREE.Object3D | null>(null)
  const hiddenLayerIds = useMemo(
    () => new Set(layers.filter((l) => !l.visible).map((l) => l.id)),
    [layers],
  )
  const lockedLayerIds = useMemo(
    () => new Set(layers.filter((l) => l.locked).map((l) => l.id)),
    [layers],
  )

  const registerRef = useCallback((id: string, obj: THREE.Object3D | null) => {
    if (obj) refs.current.set(id, obj)
    else refs.current.delete(id)
  }, [])

  useEffect(() => {
    if (mode !== 'edit' || !selectedId) {
      setSelectedObject(null)
      return
    }
    const target = refs.current.get(selectedId) ?? null
    setSelectedObject(target)
  }, [mode, selectedId, nodes])

  const selectedNode = nodes.find((n) => n.id === selectedId)
  const rootNodes = nodes.filter((n) => !n.parentId)

  const clippingPlanes = useMemo(() => {
    const clip = nodes.find((n) => n.type === 'clipbox' && n.visible && n.clipbox?.enabled !== false)
    if (!clip) return []
    const [cx, cy, cz] = clip.transform.position
    const [sx, sy, sz] = clip.transform.scale
    const hw = ((clip.geometry?.width ?? 6) * sx) / 2
    const hh = ((clip.geometry?.height ?? 4) * sy) / 2
    const hd = ((clip.geometry?.depth ?? 6) * sz) / 2
    return [
      new THREE.Plane(new THREE.Vector3(-1, 0, 0), cx + hw),
      new THREE.Plane(new THREE.Vector3(1, 0, 0), -(cx - hw)),
      new THREE.Plane(new THREE.Vector3(0, -1, 0), cy + hh),
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -(cy - hh)),
      new THREE.Plane(new THREE.Vector3(0, 0, -1), cz + hd),
      new THREE.Plane(new THREE.Vector3(0, 0, 1), -(cz - hd)),
    ]
  }, [nodes])

  return (
    <>
      <color attach="background" args={[environment.backgroundColor]} />
      {environment.fogEnabled ? (
        <fog attach="fog" args={[environment.fogColor, environment.fogNear, environment.fogFar]} />
      ) : null}

      <ToneMappingSync environment={environment} />
      <SnapshotBridge
        onCaptureReady={onCaptureReady}
        onCameraQueryReady={onCameraQueryReady}
        onExportGlbReady={onExportGlbReady}
        onPerfStats={onPerfStats}
        exportRootRef={exportRootRef}
      />
      <AnimationRunner tracks={animations} playing={animationPlaying} time={animationTime} refs={refs} />
      <CameraRoamController roamActive={roamActive} roamPath={roamPath} bookmark={activeBookmark} />
      <WeatherSystem weather={environment.weather} />
      <MeasureOverlay3D points={measurePoints} />

      {camera.projection === 'orthographic' ? (
        <OrthographicCamera
          makeDefault
          position={camera.position}
          zoom={36}
          near={-500}
          far={camera.far}
        />
      ) : (
        <PerspectiveCamera
          makeDefault
          position={camera.position}
          fov={camera.fov}
          near={camera.near}
          far={camera.far}
        />
      )}

      <OrbitControls
        makeDefault
        enabled={!roamActive}
        target={camera.target}
        enableDamping
        dampingFactor={0.08}
      />

      {environment.skyEnabled ? <Sky sunPosition={[80, 40, 60]} /> : null}
      {environment.envPreset !== 'none' ? (
        <Suspense fallback={null}>
          <Environment resolution={256} frames={1}>
            <Lightformer
              form="rect"
              intensity={environment.envPreset === 'night' ? 0.6 : 1.8}
              color={
                environment.envPreset === 'sunset'
                  ? '#fb923c'
                  : environment.envPreset === 'warehouse'
                    ? '#e2e8f0'
                    : '#93c5fd'
              }
              position={[0, 12, 0]}
              rotation={[Math.PI / 2, 0, 0]}
              scale={[24, 24, 1]}
            />
            <Lightformer
              form="ring"
              intensity={1.4}
              color={environment.envPreset === 'sunset' ? '#fde047' : '#38bdf8'}
              position={[12, 6, 12]}
              scale={10}
            />
            <Lightformer
              form="rect"
              intensity={0.9}
              color="#64748b"
              position={[-12, 4, -10]}
              rotation={[0, Math.PI / 4, 0]}
              scale={[16, 8, 1]}
            />
          </Environment>
        </Suspense>
      ) : null}

      {environment.reflectorFloor ? (
        <mesh position={[0, -0.05, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[80, 80]} />
          <MeshReflectorMaterial
            blur={[300, 100]}
            resolution={512}
            mixBlur={0.9}
            mixStrength={35}
            roughness={0.8}
            depthScale={1.1}
            color="#0f172a"
            metalness={0.6}
          />
        </mesh>
      ) : null}

      {environment.showGrid ? (
        <Grid
          args={[environment.gridSize, environment.gridSize]}
          cellSize={1}
          cellThickness={0.6}
          cellColor="#1e293b"
          sectionSize={5}
          sectionThickness={1.2}
          sectionColor="#334155"
          fadeDistance={70}
          infiniteGrid
        />
      ) : null}

      <group ref={exportRootRef} name="TwinStudioSceneRoot">
        {rootNodes.map((node) => (
          <SceneNode3D
            key={node.id}
            node={node}
            childrenNodes={nodes.filter((n) => n.parentId === node.id)}
            allNodes={nodes}
            selectedId={selectedId}
            selectedIds={selectedIds}
            mode={mode}
            floorExpand={environment.floorExpand}
            explodeFactor={environment.explodeFactor ?? 0}
            hiddenLayerIds={hiddenLayerIds}
            lockedLayerIds={lockedLayerIds}
            clippingPlanes={clippingPlanes}
            measureActive={measureActive}
            onMeasurePoint={(pt) => onMeasurePoint?.(pt)}
            onSelect={(id, multi) => onSelect(id, multi)}
            onNodeEvent={onNodeEvent}
            registerRef={registerRef}
          />
        ))}
      </group>

      {mode === 'edit' && !measureActive && selectedObject && selectedNode && !selectedNode.locked ? (
        <TransformControls
          object={selectedObject}
          mode={transformMode}
          space={transformSpace}
          translationSnap={snapEnabled ? 0.5 : null}
          rotationSnap={snapEnabled ? Math.PI / 12 : null}
          scaleSnap={snapEnabled ? 0.25 : null}
          onMouseUp={() => {
            if (!selectedId || !selectedObject) return
            onTransformChange(selectedId, {
              position: [
                Number(selectedObject.position.x.toFixed(3)),
                Number(selectedObject.position.y.toFixed(3)),
                Number(selectedObject.position.z.toFixed(3)),
              ],
              rotation: [
                Number(selectedObject.rotation.x.toFixed(3)),
                Number(selectedObject.rotation.y.toFixed(3)),
                Number(selectedObject.rotation.z.toFixed(3)),
              ],
              scale: [
                Number(selectedObject.scale.x.toFixed(3)),
                Number(selectedObject.scale.y.toFixed(3)),
                Number(selectedObject.scale.z.toFixed(3)),
              ],
            })
          }}
        />
      ) : null}

      {mode === 'edit' ? (
        <GizmoHelper alignment="bottom-right" margin={[72, 72]}>
          <GizmoViewport axisColors={['#ef4444', '#22c55e', '#3b82f6']} labelColor="#f8fafc" />
        </GizmoHelper>
      ) : null}

      {environment.bloomEnabled || environment.dofEnabled || environment.vignetteEnabled ? (
        <EffectComposer multisampling={4}>
          <Bloom
            luminanceThreshold={environment.bloomThreshold}
            intensity={environment.bloomEnabled ? environment.bloomIntensity : 0}
            radius={environment.bloomRadius}
            mipmapBlur
          />
          {environment.dofEnabled ? (
            <DepthOfField focusDistance={0.02} focalLength={0.05} bokehScale={2.5} />
          ) : (
            <></>
          )}
          {environment.vignetteEnabled ? <Vignette eskil={false} offset={0.2} darkness={0.65} /> : <></>}
        </EffectComposer>
      ) : null}
    </>
  )
}

export function Viewport3D(props: Viewport3DProps) {
  return (
    <div className="absolute inset-0 h-full w-full select-none">
      <Canvas
        style={{ width: '100%', height: '100%', display: 'block' }}
        shadows
        dpr={[1, 2]}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        onPointerMissed={() => {
          if (props.mode === 'edit' && !props.measureActive) props.onSelect(null)
        }}
      >
        <Suspense fallback={null}>
          <SceneContents {...props} />
        </Suspense>
      </Canvas>
    </div>
  )
}
