import * as THREE from 'three'
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js'
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js'
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

import { disposeObject3D } from '../utils'
import { solidMaterial } from '../materials'

import type { Node3D } from '@twin-studio/schema'
import type { BuiltContent } from './types'

/** Loads an external 3D model (glTF/GLB/OBJ/FBX/PLY) asynchronously with placeholder/error feedback. */
export function buildExternalModel(node: Node3D): BuiltContent {
  const model = node.model
  const group = new THREE.Group()
  const placeholderGeometry = new THREE.BoxGeometry(1.2, 1.2, 1.2)
  const placeholderMaterial = solidMaterial('#38bdf8', { wireframe: true, metalness: 0.2, roughness: 0.6 })
  const placeholder = new THREE.Mesh(placeholderGeometry, placeholderMaterial)
  group.add(placeholder)
  if (!model) return { object: group }

  let disposed = false
  let loaded: THREE.Object3D | null = null
  let mixer: THREE.AnimationMixer | null = null
  let dracoLoader: DRACOLoader | null = null

  const finish = (object: THREE.Object3D) => {
    if (disposed) {
      disposeObject3D(object)
      return
    }
    loaded = object
    object.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        child.castShadow = node.castShadow
        child.receiveShadow = node.receiveShadow
      }
    })
    group.remove(placeholder)
    placeholderGeometry.dispose()
    placeholderMaterial.dispose()
    group.add(object)
  }

  const fail = () => {
    if (disposed) return
    group.remove(placeholder)
    placeholderGeometry.dispose()
    placeholderMaterial.dispose()
    const errorMesh = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), solidMaterial('#ef4444', { wireframe: true }))
    group.add(errorMesh)
  }

  const url = model.url
  const format = model.format
  if (format === 'gltf' || format === 'glb') {
    const loader = new GLTFLoader()
    dracoLoader = new DRACOLoader()
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/')
    loader.setDRACOLoader(dracoLoader)
    loader.setMeshoptDecoder(MeshoptDecoder)
    loader.load(
      url,
      (gltf) => {
        if (gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(gltf.scene)
          gltf.animations.forEach((clip) => mixer?.clipAction(clip).play())
        }
        finish(gltf.scene)
      },
      undefined,
      fail,
    )
  } else if (format === 'obj') {
    new OBJLoader().load(url, finish, undefined, fail)
  } else if (format === 'fbx') {
    new FBXLoader().load(
      url,
      (fbx) => {
        if (fbx.animations.length > 0) {
          mixer = new THREE.AnimationMixer(fbx)
          fbx.animations.forEach((clip) => mixer?.clipAction(clip).play())
        }
        finish(fbx)
      },
      undefined,
      fail,
    )
  } else if (format === 'ply') {
    new PLYLoader().load(
      url,
      (geometry) => {
        geometry.computeVertexNormals()
        const hasColor = Boolean(geometry.getAttribute('color'))
        const object: THREE.Object3D =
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
        finish(object)
      },
      undefined,
      fail,
    )
  }

  return {
    object: group,
    update: (_elapsed, delta) => {
      mixer?.update(Math.min(delta, 0.05))
    },
    dispose: () => {
      disposed = true
      if (loaded) disposeObject3D(loaded)
      dracoLoader?.dispose()
    },
  }
}
