import { Html } from '@react-three/drei'
import { useFrame, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js'

import {
  AudioSource3DMesh,
  Chart3DMesh,
  ClonerArrayMesh,
  DissolveMesh,
  ExtrudedText3DMesh,
  FlagWaveMesh,
  FloatingObjectMesh,
  Heatmap3DMesh,
  Hotspot3DMesh,
  LightningArcMesh,
  LodDetailMesh,
  OrbitTrack3DMesh,
  TrailPathMesh,
  VideoWall3DMesh,
  VolumetricCloudMesh,
  WebView3DMesh,
} from './AdvancedNodes3D'
import { ProceduralDevice3D } from './DeviceModels3D'
import {
  CsgMesh,
  GaussianSplatNode,
  Gis3DTilesRenderer,
  GisFloodSurface,
  GisFlyLine,
  GisGeoJsonBuildings,
  ParticleEmitter,
  VegetationGroup,
  WaterSurface,
} from './Effects3D'

import type { Node3D, NodeEventTrigger, PbrMaterialSpec } from '@twin-studio/schema'

function ExternalModel({
  url,
  format,
  castShadow,
  receiveShadow,
}: {
  url: string
  format: 'gltf' | 'glb' | 'obj' | 'fbx' | 'ply'
  castShadow: boolean
  receiveShadow: boolean
}) {
  const [object, setObject] = useState<THREE.Object3D | null>(null)
  const [error, setError] = useState<string | null>(null)
  const mixerRef = useRef<THREE.AnimationMixer | null>(null)

  useFrame((_, delta) => {
    mixerRef.current?.update(Math.min(delta, 0.05))
  })

  useEffect(() => {
    let disposed = false
    setError(null)
    setObject(null)

    const applyShadow = (root: THREE.Object3D) => {
      root.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          child.castShadow = castShadow
          child.receiveShadow = receiveShadow
        }
      })
    }

    if (format === 'gltf' || format === 'glb') {
      const loader = new GLTFLoader()
      const draco = new DRACOLoader()
      draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/')
      loader.setDRACOLoader(draco)
      loader.setMeshoptDecoder(MeshoptDecoder)
      loader.load(
        url,
        (gltf) => {
          if (disposed) return
          applyShadow(gltf.scene)
          if (gltf.animations.length > 0) {
            const mixer = new THREE.AnimationMixer(gltf.scene)
            gltf.animations.forEach((clip) => mixer.clipAction(clip).play())
            mixerRef.current = mixer
          }
          setObject(gltf.scene)
          draco.dispose()
        },
        undefined,
        () => {
          if (!disposed) setError('glTF/GLB 模型加载失败')
          draco.dispose()
        },
      )
    } else if (format === 'obj') {
      new OBJLoader().load(
        url,
        (obj) => {
          if (disposed) return
          applyShadow(obj)
          setObject(obj)
        },
        undefined,
        () => {
          if (!disposed) setError('OBJ 模型加载失败')
        },
      )
    } else if (format === 'fbx') {
      new FBXLoader().load(
        url,
        (fbx) => {
          if (disposed) return
          applyShadow(fbx)
          if (fbx.animations && fbx.animations.length > 0) {
            const mixer = new THREE.AnimationMixer(fbx)
            fbx.animations.forEach((clip) => mixer.clipAction(clip).play())
            mixerRef.current = mixer
          }
          setObject(fbx)
        },
        undefined,
        () => {
          if (!disposed) setError('FBX 模型加载失败')
        },
      )
    } else if (format === 'ply') {
      new PLYLoader().load(
        url,
        (geometry) => {
          if (disposed) return
          geometry.computeVertexNormals()
          const hasColor = Boolean(geometry.getAttribute('color'))
          const obj =
            geometry.index && geometry.index.count > 0
              ? new THREE.Mesh(
                  geometry,
                  new THREE.MeshStandardMaterial({
                    color: hasColor ? '#ffffff' : '#38bdf8',
                    vertexColors: hasColor,
                    roughness: 0.5,
                    metalness: 0.2,
                  }),
                )
              : new THREE.Points(
                  geometry,
                  new THREE.PointsMaterial({
                    size: 0.08,
                    color: hasColor ? '#ffffff' : '#38bdf8',
                    vertexColors: hasColor,
                  }),
                )
          applyShadow(obj)
          setObject(obj)
        },
        undefined,
        () => {
          if (!disposed) setError('PLY 点云/网格加载失败')
        },
      )
    }

    return () => {
      disposed = true
    }
  }, [url, format, castShadow, receiveShadow])

  if (error) {
    return (
      <mesh>
        <boxGeometry args={[1.5, 1.5, 1.5]} />
        <meshStandardMaterial color="#ef4444" wireframe />
        <Html center distanceFactor={14}>
          <div className="rounded bg-red-950/90 px-2 py-1 text-xs whitespace-nowrap text-red-200">
            {error}
          </div>
        </Html>
      </mesh>
    )
  }

  if (!object) {
    return (
      <mesh>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#38bdf8" wireframe />
      </mesh>
    )
  }

  return <primitive object={object} />
}

function PipeGeometry({ points, radius }: { points: [number, number, number][]; radius: number }) {
  const geometry = useMemo(() => {
    const vectors =
      points.length >= 2
        ? points.map(([x, y, z]) => new THREE.Vector3(x, y, z))
        : [new THREE.Vector3(-2, 0.5, 0), new THREE.Vector3(2, 0.5, 0)]
    const curve = new THREE.CatmullRomCurve3(vectors, false, 'catmullrom', 0.12)
    return new THREE.TubeGeometry(curve, Math.max(24, vectors.length * 16), radius, 16, false)
  }, [points, radius])

  useEffect(() => () => geometry.dispose(), [geometry])
  return <primitive object={geometry} attach="geometry" />
}

function VideoPanelMesh({ url, width, height }: { url?: string; width: number; height: number }) {
  const [texture, setTexture] = useState<THREE.Texture | null>(null)

  useEffect(() => {
    if (url) {
      const video = document.createElement('video')
      video.src = url
      video.crossOrigin = 'anonymous'
      video.loop = true
      video.muted = true
      video.playsInline = true
      void video.play().catch(() => undefined)
      const tex = new THREE.VideoTexture(video)
      setTexture(tex)
      return () => {
        video.pause()
        tex.dispose()
      }
    }
    // 无视频源时生成动态监控画面 Canvas 纹理
    const canvas = document.createElement('canvas')
    canvas.width = 512
    canvas.height = 288
    const ctx = canvas.getContext('2d')
    const tex = new THREE.CanvasTexture(canvas)
    setTexture(tex)
    let frame = 0
    const timer = window.setInterval(() => {
      if (!ctx) return
      frame += 1
      ctx.fillStyle = '#020617'
      ctx.fillRect(0, 0, 512, 288)
      ctx.strokeStyle = '#0ea5e9'
      ctx.lineWidth = 2
      ctx.strokeRect(8, 8, 496, 272)
      ctx.fillStyle = '#ef4444'
      ctx.beginPath()
      ctx.arc(32, 32, 6, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e2e8f0'
      ctx.font = 'bold 18px sans-serif'
      ctx.fillText('CAM-01 · 实时视频融合通道', 48, 38)
      ctx.fillStyle = '#38bdf8'
      ctx.font = '14px monospace'
      ctx.fillText(`REC  ${new Date().toLocaleTimeString()}  FRAME #${frame}`, 48, 66)
      ctx.strokeStyle = '#22d3ee'
      ctx.beginPath()
      for (let x = 24; x < 488; x += 8) {
        const y = 175 + Math.sin(x * 0.04 + frame * 0.2) * 32
        if (x === 24) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      }
      ctx.stroke()
      tex.needsUpdate = true
    }, 120)
    return () => {
      window.clearInterval(timer)
      tex.dispose()
    }
  }, [url])

  return (
    <mesh>
      <planeGeometry args={[width, height]} />
      <meshBasicMaterial map={texture ?? undefined} side={THREE.DoubleSide} />
    </mesh>
  )
}

function useConfiguredTexture(
  url: string | undefined,
  uvRepeat: [number, number],
  uvOffset: [number, number],
  isColor: boolean,
) {
  const tex = useMemo(() => {
    if (!url) return null
    const t = new THREE.TextureLoader().load(url)
    t.wrapS = THREE.RepeatWrapping
    t.wrapT = THREE.RepeatWrapping
    t.repeat.set(uvRepeat[0], uvRepeat[1])
    t.offset.set(uvOffset[0], uvOffset[1])
    if (isColor) t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [url, uvRepeat[0], uvRepeat[1], uvOffset[0], uvOffset[1], isColor])

  useEffect(() => () => tex?.dispose(), [tex])
  return tex
}

function PbrMaterial({
  spec,
  isSelected,
  clippingPlanes,
}: {
  spec?: PbrMaterialSpec
  isSelected: boolean
  clippingPlanes?: THREE.Plane[]
}) {
  const repeat: [number, number] = spec?.uvRepeat ?? [1, 1]
  const offset: [number, number] = spec?.uvOffset ?? [0, 0]
  const map = useConfiguredTexture(spec?.mapUrl, repeat, offset, true)
  const normalMap = useConfiguredTexture(spec?.normalMapUrl, repeat, offset, false)
  const roughnessMap = useConfiguredTexture(spec?.roughnessMapUrl, repeat, offset, false)
  const aoMap = useConfiguredTexture(spec?.aoMapUrl, repeat, offset, false)

  const color = spec?.color ?? '#3b82f6'
  const emissive = isSelected ? '#38bdf8' : (spec?.emissive ?? '#000000')
  const emissiveIntensity = isSelected
    ? Math.max(0.35, spec?.emissiveIntensity ?? 0)
    : (spec?.emissiveIntensity ?? 0)

  return (
    <meshStandardMaterial
      map={map ?? undefined}
      normalMap={normalMap ?? undefined}
      roughnessMap={roughnessMap ?? undefined}
      aoMap={aoMap ?? undefined}
      color={color}
      metalness={spec?.metalness ?? 0.15}
      roughness={spec?.roughness ?? 0.55}
      emissive={emissive}
      emissiveIntensity={emissiveIntensity}
      opacity={spec?.opacity ?? 1}
      alphaTest={spec?.alphaTest ?? 0}
      transparent={spec?.transparent || (spec?.opacity ?? 1) < 1}
      wireframe={spec?.wireframe ?? false}
      side={spec?.doubleSided ? THREE.DoubleSide : THREE.FrontSide}
      clippingPlanes={clippingPlanes && clippingPlanes.length > 0 ? clippingPlanes : undefined}
    />
  )
}

export interface SceneNode3DProps {
  node: Node3D
  childrenNodes: Node3D[]
  allNodes: Node3D[]
  selectedId: string | null
  selectedIds?: string[]
  mode: 'edit' | 'preview'
  floorExpand: number
  explodeFactor?: number
  hiddenLayerIds?: Set<string>
  lockedLayerIds?: Set<string>
  clippingPlanes?: THREE.Plane[]
  measureActive: boolean
  onMeasurePoint: (pt: [number, number, number]) => void
  onSelect: (id: string, multi?: boolean) => void
  onNodeEvent?: (nodeId: string, trigger: NodeEventTrigger) => void
  registerRef: (id: string, obj: THREE.Object3D | null) => void
}

export function SceneNode3D({
  node,
  childrenNodes,
  allNodes,
  selectedId,
  selectedIds = [],
  mode,
  floorExpand,
  explodeFactor = 0,
  hiddenLayerIds,
  lockedLayerIds,
  clippingPlanes,
  measureActive,
  onMeasurePoint,
  onSelect,
  onNodeEvent,
  registerRef,
}: SceneNode3DProps) {
  if (!node.visible || (node.layerId && hiddenLayerIds?.has(node.layerId))) return null

  const isLocked = node.locked || Boolean(node.layerId && lockedLayerIds?.has(node.layerId))
  const isSelected = mode === 'edit' && (selectedId === node.id || selectedIds.includes(node.id))
  const g = node.geometry

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    if (measureActive) {
      onMeasurePoint([
        Number(event.point.x.toFixed(2)),
        Number(event.point.y.toFixed(2)),
        Number(event.point.z.toFixed(2)),
      ])
      return
    }
    if (mode === 'preview') {
      onNodeEvent?.(node.id, 'click')
      return
    }
    if (isLocked) return
    onSelect(node.id, Boolean(event.nativeEvent.shiftKey))
  }

  // BIM 楼层抽屉展开偏移 + 一键爆炸分解偏移
  const storeyIdx = node.type === 'bim-storey' ? (node.bim?.storeyIndex ?? 0) : 0
  const canExplode = !node.parentId && !['floor', 'plane', 'light', 'water'].includes(node.type)
  const expScale = canExplode ? 1 + explodeFactor * 0.85 : 1
  const expY = canExplode ? explodeFactor * 2.2 : 0
  const pos: [number, number, number] = [
    node.transform.position[0] * expScale,
    node.transform.position[1] + storeyIdx * floorExpand * 2.2 + expY,
    node.transform.position[2] * expScale + (storeyIdx % 2 === 1 ? floorExpand * 2.8 : 0),
  ]

  const renderContent = () => {
    switch (node.type) {
      case 'group':
        return null
      case 'box':
      case 'wall':
      case 'floor':
      case 'cad-extrude':
      case 'bim-storey':
        return (
          <mesh
            castShadow={node.castShadow}
            receiveShadow={node.receiveShadow}
            onClick={handleClick}
          >
            <boxGeometry args={[g?.width ?? 2, g?.height ?? 2, g?.depth ?? 2]} />
            <PbrMaterial spec={node.material} isSelected={isSelected} clippingPlanes={clippingPlanes} />
          </mesh>
        )
      case 'csg-mesh':
        return (
          <mesh
            castShadow={node.castShadow}
            receiveShadow={node.receiveShadow}
            onClick={handleClick}
          >
            <CsgMesh node={node} />
            <PbrMaterial spec={node.material} isSelected={isSelected} clippingPlanes={clippingPlanes} />
          </mesh>
        )
      case 'video-panel':
        return (
          <group onClick={handleClick}>
            <VideoPanelMesh
              url={node.video?.url}
              width={g?.width ?? 4.8}
              height={g?.height ?? 2.7}
            />
          </group>
        )
      case 'sphere':
        return (
          <mesh
            castShadow={node.castShadow}
            receiveShadow={node.receiveShadow}
            onClick={handleClick}
          >
            <sphereGeometry args={[g?.radius ?? 1, 32, 24]} />
            <PbrMaterial spec={node.material} isSelected={isSelected} />
          </mesh>
        )
      case 'cylinder':
        return (
          <mesh
            castShadow={node.castShadow}
            receiveShadow={node.receiveShadow}
            onClick={handleClick}
          >
            <cylinderGeometry args={[g?.radius ?? 1, g?.radius ?? 1, g?.height ?? 2.5, 32]} />
            <PbrMaterial spec={node.material} isSelected={isSelected} />
          </mesh>
        )
      case 'cone':
        return (
          <mesh
            castShadow={node.castShadow}
            receiveShadow={node.receiveShadow}
            onClick={handleClick}
          >
            <coneGeometry args={[g?.radius ?? 1.2, g?.height ?? 2.4, 32]} />
            <PbrMaterial spec={node.material} isSelected={isSelected} />
          </mesh>
        )
      case 'torus':
        return (
          <mesh
            castShadow={node.castShadow}
            receiveShadow={node.receiveShadow}
            onClick={handleClick}
          >
            <torusGeometry args={[g?.radius ?? 1.2, g?.tube ?? 0.35, 20, 48]} />
            <PbrMaterial spec={node.material} isSelected={isSelected} />
          </mesh>
        )
      case 'capsule':
        return (
          <mesh
            castShadow={node.castShadow}
            receiveShadow={node.receiveShadow}
            onClick={handleClick}
          >
            <capsuleGeometry args={[g?.radius ?? 0.6, g?.height ?? 1.4, 12, 24]} />
            <PbrMaterial spec={node.material} isSelected={isSelected} />
          </mesh>
        )
      case 'plane':
        return (
          <mesh
            castShadow={node.castShadow}
            receiveShadow={node.receiveShadow}
            rotation={[-Math.PI / 2, 0, 0]}
            onClick={handleClick}
          >
            <planeGeometry args={[g?.width ?? 6, g?.depth ?? 6]} />
            <PbrMaterial
              spec={{ ...node.material, doubleSided: true } as PbrMaterialSpec}
              isSelected={isSelected}
            />
          </mesh>
        )
      case 'pipe':
        return (
          <mesh
            castShadow={node.castShadow}
            receiveShadow={node.receiveShadow}
            onClick={handleClick}
          >
            <PipeGeometry
              points={g?.points ?? [[-3, 0.5, 0], [3, 0.5, 0]]}
              radius={g?.radius ?? 0.2}
            />
            <PbrMaterial spec={node.material} isSelected={isSelected} />
          </mesh>
        )
      case 'water':
        return (
          <group onClick={handleClick}>
            <WaterSurface
              width={g?.width ?? 8}
              depth={g?.depth ?? 6}
              color={node.water?.color ?? '#0284c7'}
              waveSpeed={node.water?.waveSpeed ?? 1.2}
              waveHeight={node.water?.waveHeight ?? 0.15}
            />
          </group>
        )
      case 'particle':
        return (
          <group onClick={handleClick}>
            <ParticleEmitter
              kind={node.particle?.kind ?? 'fire'}
              count={node.particle?.count ?? 120}
              color={node.particle?.color ?? '#f97316'}
              speed={node.particle?.speed ?? 1.5}
            />
          </group>
        )
      case 'vegetation':
        return (
          <group onClick={handleClick}>
            <VegetationGroup
              count={node.vegetation?.count ?? 10}
              spread={node.vegetation?.spread ?? 6}
            />
          </group>
        )
      case 'gis-earth':
        return (
          <mesh onClick={handleClick}>
            <sphereGeometry args={[g?.radius ?? 8, 48, 36]} />
            <meshStandardMaterial color="#0369a1" metalness={0.35} roughness={0.45} wireframe={node.material?.wireframe ?? false} />
          </mesh>
        )
      case 'gis-geojson':
        return (
          <group onClick={handleClick}>
            <GisGeoJsonBuildings
              color={node.material?.color ?? '#1e3a8a'}
              tileLayer={node.gis?.tileLayer ?? 'dark'}
              centerLat={node.gis?.centerLat ?? 31.2304}
              centerLon={node.gis?.centerLon ?? 121.4737}
              zoom={node.gis?.zoom ?? 15}
            />
          </group>
        )
      case 'gis-flyline':
        return (
          <GisFlyLine
            from={node.gis?.from ?? [-8, 0.5, 6]}
            to={node.gis?.to ?? [0, 4, 0]}
            color={node.gis?.color ?? '#38bdf8'}
          />
        )
      case 'gis-flood':
        return (
          <GisFloodSurface
            width={g?.width ?? 24}
            depth={g?.depth ?? 24}
            floodLevel={node.gis?.floodLevel ?? 1.2}
            maxFloodLevel={node.gis?.maxFloodLevel ?? 5}
            color={node.gis?.color ?? '#0284c7'}
          />
        )
      case 'clipbox':
        return (
          <mesh onClick={handleClick}>
            <boxGeometry args={[g?.width ?? 6, g?.height ?? 4, g?.depth ?? 6]} />
            <meshBasicMaterial
              color={isSelected ? '#38bdf8' : '#f59e0b'}
              wireframe
              transparent
              opacity={0.75}
            />
          </mesh>
        )
      case 'gis-3dtiles':
        return (
          <group onClick={handleClick}>
            <Gis3DTilesRenderer
              tilesetUrl={node.gis?.tilesetUrl}
              centerLat={node.gis?.centerLat}
              centerLon={node.gis?.centerLon}
            />
          </group>
        )
      case 'splat':
        return (
          <group onClick={handleClick}>
            <GaussianSplatNode url={node.splat?.url} alphaTest={node.splat?.alphaTest ?? 0.1} />
          </group>
        )
      case 'heatmap3d':
        return (
          <group onClick={handleClick}>
            <Heatmap3DMesh
              width={g?.width ?? 10}
              depth={g?.depth ?? 8}
              intensity={node.heatmap3d?.intensity}
              heightScale={node.heatmap3d?.heightScale}
            />
          </group>
        )
      case 'chart3d':
        return (
          <group onClick={handleClick}>
            <Chart3DMesh
              kind={node.chart3d?.kind}
              values={node.chart3d?.values}
              labels={node.chart3d?.labels}
              color={node.chart3d?.color}
            />
          </group>
        )
      case 'cloner':
        return (
          <group onClick={handleClick}>
            <ClonerArrayMesh
              shape={node.cloner?.shape}
              rows={node.cloner?.rows}
              cols={node.cloner?.cols}
              spacingX={node.cloner?.spacingX}
              spacingZ={node.cloner?.spacingZ}
              color={node.cloner?.color}
            />
          </group>
        )
      case 'trail-path':
        return (
          <group onClick={handleClick}>
            <TrailPathMesh points={g?.points} color={node.material?.color ?? '#22d3ee'} />
          </group>
        )
      case 'webview3d':
        return (
          <group onClick={handleClick}>
            <WebView3DMesh
              url={node.webview?.url}
              width={node.webview?.width}
              height={node.webview?.height}
            />
          </group>
        )
      case 'text3d':
        return (
          <group onClick={handleClick}>
            <ExtrudedText3DMesh
              text={g?.text ?? node.billboard?.title ?? node.name}
              color={node.material?.color ?? node.billboard?.accentColor ?? '#38bdf8'}
            />
          </group>
        )
      case 'lightning':
        return (
          <group onClick={handleClick}>
            <LightningArcMesh color={node.material?.color ?? '#7dd3fc'} />
          </group>
        )
      case 'dissolve':
        return (
          <group onClick={handleClick}>
            <DissolveMesh
              progress={node.dissolve?.progress}
              edgeColor={node.dissolve?.edgeColor}
              color={node.material?.color ?? '#38bdf8'}
            />
          </group>
        )
      case 'flag':
        return (
          <group onClick={handleClick}>
            <FlagWaveMesh color={node.material?.color ?? '#ef4444'} />
          </group>
        )
      case 'floating':
        return (
          <group onClick={handleClick}>
            <FloatingObjectMesh color={node.material?.color ?? '#f59e0b'} />
          </group>
        )
      case 'cloud':
        return (
          <group onClick={handleClick}>
            <VolumetricCloudMesh />
          </group>
        )
      case 'lod-node':
        return (
          <group onClick={handleClick}>
            <LodDetailMesh color={node.material?.color ?? '#38bdf8'} />
          </group>
        )
      case 'device3d':
        return (
          <group onClick={handleClick}>
            <ProceduralDevice3D
              kind={node.device3d?.kind}
              accentColor={node.device3d?.accentColor ?? node.material?.color ?? '#38bdf8'}
            />
          </group>
        )
      case 'video-wall':
        return (
          <group onClick={handleClick}>
            <VideoWall3DMesh color={node.material?.color ?? '#38bdf8'} />
          </group>
        )
      case 'orbit-track':
        return (
          <group onClick={handleClick}>
            <OrbitTrack3DMesh color={node.material?.color ?? '#38bdf8'} />
          </group>
        )
      case 'hotspot3d':
        return (
          <group onClick={handleClick}>
            <Hotspot3DMesh color={node.material?.color ?? '#38bdf8'} />
          </group>
        )
      case 'audio3d':
        return (
          <group onClick={handleClick}>
            <AudioSource3DMesh color={node.material?.color ?? '#34d399'} />
          </group>
        )
      case 'billboard':
        return (
          <group onClick={handleClick}>
            {mode === 'edit' ? (
              <mesh>
                <sphereGeometry args={[0.25, 16, 16]} />
                <meshBasicMaterial color={node.billboard?.accentColor ?? '#38bdf8'} />
              </mesh>
            ) : null}
            <Html center distanceFactor={16} style={{ pointerEvents: mode === 'edit' ? 'auto' : 'none' }}>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  if (mode === 'edit') onSelect(node.id)
                }}
                className="min-w-36 rounded-lg border bg-slate-900/90 px-3 py-1.5 text-left shadow-xl backdrop-blur transition-transform hover:scale-105"
                style={{ borderColor: node.billboard?.accentColor ?? '#38bdf8' }}
              >
                <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <span
                    className="inline-block size-2 rounded-full"
                    style={{ backgroundColor: node.billboard?.accentColor ?? '#38bdf8' }}
                  />
                  {node.billboard?.title ?? node.name}
                </div>
                <div className="mt-0.5 text-[11px] text-slate-300">
                  {node.billboard?.subtitle ?? '状态正常'}
                </div>
              </button>
            </Html>
          </group>
        )
      case 'light': {
        const l = node.light
        const kind = l?.kind ?? 'point'
        return (
          <group>
            {kind === 'directional' ? (
              <directionalLight
                color={l?.color ?? '#ffffff'}
                intensity={l?.intensity ?? 2}
                castShadow={node.castShadow}
                shadow-mapSize-width={2048}
                shadow-mapSize-height={2048}
                shadow-camera-left={-25}
                shadow-camera-right={25}
                shadow-camera-top={25}
                shadow-camera-bottom={-25}
              />
            ) : kind === 'hemisphere' ? (
              <hemisphereLight
                args={[l?.color ?? '#93c5fd', l?.groundColor ?? '#0f172a', l?.intensity ?? 0.8]}
              />
            ) : kind === 'ambient' ? (
              <ambientLight color={l?.color ?? '#ffffff'} intensity={l?.intensity ?? 0.6} />
            ) : kind === 'spot' ? (
              <spotLight
                color={l?.color ?? '#ffffff'}
                intensity={l?.intensity ?? 4}
                distance={l?.distance ?? 40}
                angle={l?.angle ?? 0.6}
                penumbra={0.35}
                castShadow={node.castShadow}
              />
            ) : (
              <pointLight
                color={l?.color ?? '#ffffff'}
                intensity={l?.intensity ?? 3}
                distance={l?.distance ?? 30}
                castShadow={node.castShadow}
              />
            )}
            {mode === 'edit' && kind !== 'ambient' && kind !== 'hemisphere' ? (
              <mesh onClick={handleClick}>
                <octahedronGeometry args={[0.38]} />
                <meshBasicMaterial color={isSelected ? '#38bdf8' : (l?.color ?? '#fde047')} wireframe />
              </mesh>
            ) : null}
          </group>
        )
      }
      case 'model':
        return node.model ? (
          <group onClick={handleClick}>
            <ExternalModel
              url={node.model.url}
              format={node.model.format}
              castShadow={node.castShadow}
              receiveShadow={node.receiveShadow}
            />
          </group>
        ) : null
      default:
        return null
    }
  }

  return (
    <group
      ref={(obj) => registerRef(node.id, obj)}
      position={pos}
      rotation={node.transform.rotation}
      scale={node.transform.scale}
      onDoubleClick={(e) => {
        if (mode !== 'preview') return
        e.stopPropagation()
        onNodeEvent?.(node.id, 'dblclick')
      }}
      onPointerOver={(e) => {
        if (mode !== 'preview') return
        e.stopPropagation()
        onNodeEvent?.(node.id, 'mouseenter')
      }}
      onPointerOut={(e) => {
        if (mode !== 'preview') return
        e.stopPropagation()
        onNodeEvent?.(node.id, 'mouseleave')
      }}
      onPointerDown={(e) => {
        if (mode !== 'preview') return
        e.stopPropagation()
        onNodeEvent?.(node.id, 'mousedown')
      }}
      onPointerUp={(e) => {
        if (mode !== 'preview') return
        e.stopPropagation()
        onNodeEvent?.(node.id, 'mouseup')
      }}
    >
      {renderContent()}
      {childrenNodes.map((child) => (
        <SceneNode3D
          key={child.id}
          node={child}
          childrenNodes={allNodes.filter((n) => n.parentId === child.id)}
          allNodes={allNodes}
          selectedId={selectedId}
          selectedIds={selectedIds}
          mode={mode}
          floorExpand={floorExpand}
          explodeFactor={explodeFactor}
          hiddenLayerIds={hiddenLayerIds}
          lockedLayerIds={lockedLayerIds}
          clippingPlanes={clippingPlanes}
          measureActive={measureActive}
          onMeasurePoint={onMeasurePoint}
          onSelect={onSelect}
          onNodeEvent={onNodeEvent}
          registerRef={registerRef}
        />
      ))}
    </group>
  )
}
